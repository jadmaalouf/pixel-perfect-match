// Cybersecurity administrator: password sign-in and read/delete access to authorized data.
import { timingSafeEqual, createHash } from "node:crypto";
import { z } from "zod";
import { MAX_RETENTION_HOURS } from "../roulette/shared";
import { all, deleteFiles, logEvent, one, run } from "./db";
import { body, cookie, fail, newToken, rateLimit, readCookie, sha256 } from "./http";
import { toMediaView, type MediaRow } from "./media";
import { latestGame } from "./game";
import {
  activeParticipants,
  closeRoom,
  parse,
  retentionHours,
  roomStats,
  settingsOf,
  type Room,
} from "./rooms";

const SESSION_SECONDS = 60 * 60 * 4;

export function isAdmin(request: Request) {
  const token = readCookie(request, "pr_admin");
  return Boolean(
    token &&
    one(
      "SELECT 1 FROM admin_sessions WHERE token_hash = ? AND expires_at > ?",
      sha256(token),
      Date.now(),
    ),
  );
}

async function login(request: Request) {
  const client = request.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  rateLimit(`admin:${client}`, 5, 60_000);
  rateLimit("admin:all", 30, 60_000);
  const expected = process.env["ADMIN_PASSWORD"];
  if (!expected || expected.length < 8) {
    return fail(
      503,
      "Administrator sign-in is off. Set ADMIN_PASSWORD (8+ characters) on the server.",
    );
  }
  const { password } = parse(z.object({ password: z.string().max(200) }), await body(request));
  const hash = (value: string) => createHash("sha256").update(value).digest();
  if (!timingSafeEqual(hash(password), hash(expected))) fail(401, "Wrong password.");
  const token = newToken();
  run("DELETE FROM admin_sessions WHERE expires_at <= ?", Date.now());
  run(
    "INSERT INTO admin_sessions VALUES (?, ?)",
    sha256(token),
    Date.now() + SESSION_SECONDS * 1000,
  );
  return Response.json(
    { ok: true },
    { headers: { "set-cookie": cookie(request, "pr_admin", token, SESSION_SECONDS) } },
  );
}

const statsOf = (room: Room) =>
  room.summary ? (JSON.parse(room.summary) as ReturnType<typeof roomStats>) : roomStats(room.id);

function overview() {
  const rooms = all<Room>("SELECT * FROM rooms ORDER BY created_at DESC");
  const summaries = rooms.map((room) => {
    const game = latestGame(room.id);
    const players = activeParticipants(room.id);
    return {
      id: room.id,
      code: room.code,
      name: room.name,
      status: room.status,
      createdAt: room.created_at,
      expiresAt: room.expires_at,
      connected:
        room.status === "closed"
          ? 0
          : players.filter((p) => Date.now() - p.last_seen < 6000).length,
      consented: one<{ n: number }>(
        "SELECT COUNT(DISTINCT participant_id) AS n FROM consents WHERE room_id = ? AND withdrawn_at IS NULL",
        room.id,
      )!.n,
      round: game ? `${game.round}/${game.total}` : null,
      stats: statsOf(room),
    };
  });
  const storage = one<{ bytes: number; files: number }>(
    "SELECT COALESCE(SUM(size), 0) AS bytes, COUNT(*) AS files FROM media",
  )!;
  return { rooms: summaries, storage, retentionHours: retentionHours() };
}

function roomDetail(roomId: string) {
  const room =
    one<Room>("SELECT * FROM rooms WHERE id = ?", roomId) ?? fail(404, "Session not found.");
  const usage = all<{ media_id: string; number: number }>(
    `SELECT r.media_id, r.number FROM rounds r JOIN games g ON g.id = r.game_id
     WHERE g.room_id = ? AND r.status != 'pending' AND r.media_id IS NOT NULL`,
    roomId,
  );
  return {
    room: {
      id: room.id,
      code: room.code,
      name: room.name,
      status: room.status,
      settings: settingsOf(room),
    },
    stats: statsOf(room),
    participants: all<{
      id: string;
      name: string;
      avatar: string;
      color: string;
      removed: number;
      ready: number;
      score: number;
      version: string | null;
      confirmed_at: number | null;
      withdrawn_at: number | null;
    }>(
      `SELECT p.id, u.name, u.avatar, u.color, p.removed, p.ready, p.score, c.version, c.confirmed_at, c.withdrawn_at
       FROM participants p JOIN users u ON u.id = p.user_id
       LEFT JOIN consents c ON c.id =
         (SELECT id FROM consents WHERE participant_id = p.id ORDER BY confirmed_at DESC, rowid DESC LIMIT 1)
       WHERE p.room_id = ? ORDER BY p.joined_at`,
      roomId,
    ),
    media: all<MediaRow>(
      "SELECT * FROM media WHERE room_id = ? ORDER BY created_at, rowid",
      roomId,
    ).map((m) => ({
      ...toMediaView(m),
      playerId: m.participant_id,
      rounds: usage.filter((u) => u.media_id === m.id).map((u) => u.number),
    })),
    events: all<{ id: string; type: string; detail: string; created_at: number }>(
      "SELECT id, type, detail, created_at FROM events WHERE room_id = ? ORDER BY created_at DESC, rowid DESC LIMIT 200",
      roomId,
    ),
  };
}

export type AdminOverview = ReturnType<typeof overview>;
export type AdminRoom = ReturnType<typeof roomDetail>;

export async function adminApi(request: Request, path: string[]): Promise<unknown> {
  const [section, id, action] = path;
  const post = request.method === "POST";
  if (section === "login" && post) return login(request);
  if (!isAdmin(request)) return fail(401, "Administrator sign-in required.");

  if (section === "logout" && post) {
    run(
      "DELETE FROM admin_sessions WHERE token_hash = ?",
      sha256(readCookie(request, "pr_admin")!),
    );
    return Response.json(
      { ok: true },
      { headers: { "set-cookie": cookie(request, "pr_admin", "", 0) } },
    );
  }
  if (section === "overview") return overview();
  if (section === "settings" && post) {
    const { retentionHours: hours } = parse(
      z.object({ retentionHours: z.number().int().min(1).max(MAX_RETENTION_HOURS) }),
      await body(request),
    );
    run(
      "INSERT INTO meta VALUES ('retentionHours', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
      String(hours),
    );
    // Shortening retention applies to existing rooms too; it never extends one.
    run("UPDATE rooms SET expires_at = MIN(expires_at, created_at + ?)", hours * 3_600_000);
    return { ok: true };
  }
  if (section === "rooms" && id) {
    if (!post) return roomDetail(id);
    if (action === "end") {
      closeRoom(id, "the administrator ended it");
      return { ok: true };
    }
    if (action === "delete") {
      const files = all<{ id: string }>("SELECT id FROM media WHERE room_id = ?", id).map(
        (m) => m.id,
      );
      run("DELETE FROM rooms WHERE id = ?", id);
      deleteFiles(files);
      return { ok: true };
    }
    if (action === "removeMedia") {
      const { mediaId } = parse(z.object({ mediaId: z.string() }), await body(request));
      if (run("DELETE FROM media WHERE id = ? AND room_id = ?", mediaId, id).changes) {
        deleteFiles([mediaId]);
        logEvent(id, "media_removed", "The administrator deleted 1 item");
      }
      return { ok: true };
    }
  }
  return fail(404, "Not found.");
}
