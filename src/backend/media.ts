// Upload validation, review decisions, deletion and authorized delivery.
import { createReadStream, statSync, writeFileSync } from "node:fs";
import { Readable } from "node:stream";
import { z } from "zod";
import {
  BATCH_SIZE,
  LIMITS,
  type MediaType,
  type MediaView,
  type Review,
} from "../roulette/shared";
import { all, deleteFiles, logEvent, mediaPath, newId, one, run } from "./db";
import { fail, rateLimit, sha256 } from "./http";
import { hasConsent, membership, parse } from "./rooms";

export type MediaRow = {
  id: string;
  room_id: string;
  participant_id: string;
  type: MediaType;
  mime: string;
  size: number;
  review: Review;
  batch: number | null;
  sample: number;
  created_at: number;
};

export const toMediaView = (m: MediaRow): MediaView => ({
  id: m.id,
  type: m.type,
  review: m.review,
  batch: m.batch,
  sample: Boolean(m.sample),
  size: m.size,
  createdAt: m.created_at,
});

/** Identifies a file by its content, never by the name or type the client claims. */
export function sniff(b: Uint8Array): { mime: string; type: MediaType } | undefined {
  const text = (from: number, to: number) => String.fromCharCode(...b.subarray(from, to));
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { mime: "image/jpeg", type: "photo" };
  if (b[0] === 0x89 && text(1, 4) === "PNG") return { mime: "image/png", type: "photo" };
  if (text(0, 4) === "RIFF" && text(8, 12) === "WEBP") return { mime: "image/webp", type: "photo" };
  if (text(4, 8) === "ftyp") {
    const brand = text(8, 12);
    if (/^(heic|heix|mif1|msf1|avif)/.test(brand)) return undefined; // converted in the browser
    return { mime: brand.startsWith("qt") ? "video/quicktime" : "video/mp4", type: "video" };
  }
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) {
    return { mime: "video/webm", type: "video" };
  }
  return undefined;
}

/**
 * Blanks MP4/MOV user-data and metadata boxes (where phones store GPS location).
 * Boxes are renamed to "free" and zeroed in place so media offsets stay valid.
 */
export function scrubVideoMetadata(data: Buffer, start = 0, end = data.length) {
  let at = start;
  while (at + 8 <= end) {
    let size = data.readUInt32BE(at);
    let header = 8;
    if (size === 1 && at + 16 <= end) {
      size = Number(data.readBigUInt64BE(at + 8));
      header = 16;
    } else if (size === 0) size = end - at;
    if (size < header || at + size > end) return;
    const name = data.toString("latin1", at + 4, at + 8);
    if (name === "udta" || name === "meta") {
      data.write("free", at + 4, "latin1");
      data.fill(0, at + header, at + size);
    } else if (name === "moov" || name === "trak") {
      scrubVideoMetadata(data, at + header, at + size);
    }
    at += size;
  }
}

export async function upload(request: Request, code: string) {
  const { room, me, user } = membership(request, code);
  if (!hasConsent(me.id)) fail(403, "Consent is required before any media can be transferred.");
  rateLimit(`upload:${me.id}`, 600, 60_000);
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > LIMITS.videoBytes + LIMITS.thumbBytes + 10_000)
    fail(413, "That file is too large.");
  const form = await request.formData().catch(() => fail(400, "The upload was interrupted."));
  const file = form.get("file");
  const thumb = form.get("thumb");
  if (!(file instanceof Blob) || !(thumb instanceof Blob)) return fail(400, "Missing file.");

  const data = Buffer.from(await file.arrayBuffer());
  const kind = sniff(data) ?? fail(415, "Unsupported or damaged file.");
  const limit = kind.type === "photo" ? LIMITS.photoBytes : LIMITS.videoBytes;
  if (data.length > limit)
    fail(413, `That ${kind.type} is over the ${limit / 1024 / 1024} MB limit.`);
  const preview = Buffer.from(await thumb.arrayBuffer());
  if (preview.length > LIMITS.thumbBytes || sniff(preview)?.mime !== "image/jpeg") {
    fail(415, "Invalid thumbnail.");
  }

  // Consent may have been withdrawn while the bytes were arriving.
  if (!hasConsent(me.id)) fail(403, "Consent was withdrawn.");
  const hash = sha256(data);
  if (one("SELECT 1 FROM media WHERE participant_id = ? AND hash = ?", me.id, hash)) {
    return { duplicate: true };
  }
  const usage = one<{ count: number; bytes: number }>(
    `SELECT (SELECT COUNT(*) FROM media WHERE participant_id = ?) AS count,
            (SELECT COALESCE(SUM(size), 0) FROM media WHERE room_id = ?) AS bytes`,
    me.id,
    room.id,
  )!;
  if (usage.count >= LIMITS.filesPerPlayer) fail(409, "You reached the file limit for one player.");
  if (usage.bytes + data.length > LIMITS.roomBytes) fail(409, "This room's storage is full.");

  if (kind.mime === "video/mp4" || kind.mime === "video/quicktime") scrubVideoMetadata(data);
  const id = newId();
  writeFileSync(mediaPath(id, "file"), data, { mode: 0o600 });
  writeFileSync(mediaPath(id, "thumb"), preview, { mode: 0o600 });
  run(
    "INSERT INTO media (id, room_id, participant_id, type, mime, size, hash, sample, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
    id,
    room.id,
    me.id,
    kind.type,
    kind.mime,
    data.length,
    hash,
    form.get("sample") === "1" ? 1 : 0,
    Date.now(),
  );
  run("UPDATE participants SET ready = 0 WHERE id = ?", me.id);
  logEvent(room.id, "media_submitted", `${user.name} added a ${kind.type}`);
  return { duplicate: false };
}

export function myMedia(request: Request, code: string) {
  const { me } = membership(request, code);
  return {
    media: all<MediaRow>(
      "SELECT * FROM media WHERE participant_id = ? ORDER BY created_at, rowid",
      me.id,
    ).map(toMediaView),
  };
}

const ids = z.array(z.string()).min(1).max(LIMITS.filesPerPlayer);

function deleteOwn(participantId: string, mediaIds: string[]) {
  const gone = mediaIds.filter(
    (id) => run("DELETE FROM media WHERE id = ? AND participant_id = ?", id, participantId).changes,
  );
  deleteFiles(gone);
  return gone.length;
}

/** Permanently removes chosen items ("Remove from demonstration"). */
export function removeMedia(request: Request, code: string, input: unknown) {
  const { room, me, user } = membership(request, code);
  const count = deleteOwn(me.id, parse(z.object({ ids }), input).ids);
  if (count) logEvent(room.id, "media_removed", `${user.name} deleted ${count} items`);
  return { removed: count };
}

/**
 * approve: may be shown in the game. exclude: kept for the administrator but never shown;
 * only accepted with an explicit retention authorization. skip: left undecided.
 */
export function reviewMedia(request: Request, code: string, input: unknown) {
  const { room, me, user } = membership(request, code);
  if (!hasConsent(me.id)) fail(403, "Consent is required.");
  const change = parse(
    z.object({
      ids,
      decision: z.enum(["approved", "excluded", "skipped"]),
      retain: z.boolean().optional(),
      batch: z.number().int().min(1).max(100),
    }),
    input,
  );
  if (change.decision === "excluded" && change.retain !== true) {
    fail(400, "Excluded media is only kept with your explicit authorization.");
  }
  let count = 0;
  for (const id of change.ids) {
    count += Number(
      run(
        "UPDATE media SET review = ?, batch = ? WHERE id = ? AND participant_id = ?",
        change.decision,
        change.batch,
        id,
        me.id,
      ).changes,
    );
  }
  if (count) logEvent(room.id, "media_categorized", `${user.name}: ${count} ${change.decision}`);
  return { updated: count };
}

/** Anything still undecided becomes "skipped". */
export function finishReview(request: Request, code: string) {
  const { room, me, user } = membership(request, code);
  if (!hasConsent(me.id)) fail(403, "Consent is required.");
  const rows = all<MediaRow>(
    "SELECT * FROM media WHERE participant_id = ? ORDER BY created_at, rowid",
    me.id,
  );
  rows.forEach((row, index) => {
    if (row.review !== "unreviewed") return;
    run(
      "UPDATE media SET review = 'skipped', batch = ? WHERE id = ?",
      Math.floor(index / BATCH_SIZE) + 1,
      row.id,
    );
  });
  logEvent(room.id, "review_completed", `${user.name} finished reviewing`);
  return { ok: true };
}

/** Streams a stored file, honouring Range requests so phones can play video. */
export function sendMedia(request: Request, media: MediaRow, kind: "file" | "thumb") {
  const path = mediaPath(media.id, kind);
  const size = statSync(path).size;
  const headers = new Headers({
    "content-type": kind === "thumb" ? "image/jpeg" : media.mime,
    "cache-control": "private, no-store",
    "x-content-type-options": "nosniff",
    "accept-ranges": "bytes",
  });
  let start = 0;
  let end = size - 1;
  let status = 200;
  const range = request.headers.get("range")?.match(/^bytes=(\d*)-(\d*)$/);
  if (range && (range[1] || range[2])) {
    if (range[1]) {
      start = Number(range[1]);
      if (range[2]) end = Math.min(Number(range[2]), end);
    } else start = Math.max(0, size - Number(range[2]));
    if (start > end) return new Response(null, { status: 416 });
    status = 206;
    headers.set("content-range", `bytes ${start}-${end}/${size}`);
  }
  headers.set("content-length", String(end - start + 1));
  const stream = Readable.toWeb(createReadStream(path, { start, end })) as ReadableStream;
  return new Response(stream, { status, headers });
}
