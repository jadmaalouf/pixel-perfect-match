// @vitest-environment node
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { handleApi } from "@/backend/api";
import { mediaPath, one } from "@/backend/db";
import { pickRounds } from "@/backend/game";
import { scrubVideoMetadata } from "@/backend/media";
import { CONSENT_VERSION, DEFAULT_SETTINGS, type RoomState } from "@/roulette/shared";

const dir = mkdtempSync(path.join(tmpdir(), "roulette-"));
beforeAll(() => {
  process.env["ROULETTE_DATA_DIR"] = dir;
  process.env["ADMIN_PASSWORD"] = "test-admin-password";
  vi.useFakeTimers({ toFake: ["Date"] });
});
afterAll(() => {
  vi.useRealTimers();
  rmSync(dir, { recursive: true, force: true });
});

const later = (ms: number) => vi.setSystemTime(Date.now() + ms);
const jpeg = (seed: string) => new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xe0]), seed]);

/** A tiny client that keeps its own cookies, like one device. */
function device() {
  const jar = new Map<string, string>();
  async function call<T = Record<string, unknown>>(url: string, body?: unknown, csrf = true) {
    const headers = new Headers({ cookie: [...jar].map(([k, v]) => `${k}=${v}`).join("; ") });
    if (body !== undefined && csrf) headers.set("x-pr", "1");
    const init: RequestInit = { method: body === undefined ? "GET" : "POST", headers };
    if (body instanceof FormData) init.body = body;
    else if (body !== undefined) init.body = JSON.stringify(body);
    const response = await handleApi(new Request(`http://app.test/api/${url}`, init));
    const set = response.headers.get("set-cookie")?.split(";")[0]?.split("=");
    if (set) jar.set(set[0]!, set[1]!);
    const json = response.headers.get("content-type")?.includes("json");
    return { status: response.status, data: (json ? await response.json() : null) as T };
  }
  return { call };
}
type Device = ReturnType<typeof device>;

async function player(name: string) {
  const d = device();
  await d.call("me", { name, avatar: "🦊", color: "#7C3AED" });
  return d;
}

const consent = (d: Device, code: string) =>
  d.call(`rooms/${code}/consent`, { read: true, agree: true, version: CONSENT_VERSION });

function upload(d: Device, code: string, seed: string) {
  const form = new FormData();
  form.set("file", jpeg(seed), "a.jpg");
  form.set("thumb", jpeg(`thumb-${seed}`), "t.jpg");
  return d.call(`rooms/${code}/media`, form);
}

const state = async (d: Device, code: string) =>
  (await d.call<RoomState>(`rooms/${code}/state`)).data;
const mine = async (d: Device, code: string) =>
  (await d.call<{ media: { id: string; review: string }[] }>(`rooms/${code}/media`)).data.media;

async function setup(count: number, rounds = 3) {
  later(120_000); // clear rate-limit windows between scenarios
  const host = await player("Host");
  const settings = { ...DEFAULT_SETTINGS, rounds, maxPlayers: 50 };
  const code = (await host.call<{ code: string }>("rooms", { name: "Class", settings })).data.code;
  const players = [host];
  for (let i = 1; i < count; i++) {
    const p = await player(`P${i}`);
    expect((await p.call(`rooms/${code}/join`, {})).status).toBe(200);
    players.push(p);
  }
  for (const [i, p] of players.entries()) {
    await consent(p, code);
    expect((await upload(p, code, `${code}-${i}`)).status).toBe(200);
    const [item] = await mine(p, code);
    await p.call(`rooms/${code}/media/review`, { ids: [item!.id], decision: "approved", batch: 1 });
    expect((await p.call(`rooms/${code}/ready`, { ready: true })).status).toBe(200);
  }
  return { code, host, players };
}

describe("multiplayer game", () => {
  it.each([2, 5, 10, 20, 50])(
    "plays a full game with %i players",
    async (count) => {
      const { code, host, players } = await setup(count);
      expect((await players[1]!.call(`rooms/${code}/start`, {})).status).toBe(403);
      expect((await host.call(`rooms/${code}/start`, {})).status).toBe(200);

      for (let round = 1; round <= Math.min(3, count); round++) {
        later(round === 1 ? 4000 : 6100);
        const view = await state(host, code);
        expect(view.game).toMatchObject({ phase: "question", round, ownerId: null, answers: null });
        const views = await Promise.all(players.map((p) => state(p, code)));
        const owner = views.find((v) => v.game!.isMine)!.me.id;
        for (const [i, p] of players.entries()) {
          const reply = await p.call(`rooms/${code}/answer`, {
            roundId: view.game!.roundId,
            guessId: owner,
          });
          expect(reply.status).toBe(views[i]!.game!.isMine ? 409 : 200);
        }
        const reveal = await state(host, code);
        expect(reveal.game).toMatchObject({ phase: "reveal", ownerId: owner });
        expect(reveal.game!.answers).toHaveLength(count - 1);
        expect(reveal.game!.answers!.every((a) => a.correct && a.points >= 100)).toBe(true);
      }
      later(6100);
      let view = await state(host, code);
      if (view.game!.phase !== "finished") {
        later(21_000);
        await state(host, code);
        later(6100);
        view = await state(host, code);
      }
      expect(view.room.status).toBe("finished");
      expect(view.stats).toMatchObject({ players: count, imported: count, approved: count });
    },
    60_000,
  );

  it("rejects duplicate and late answers, and ignores client-sent scores", async () => {
    const { code, host, players } = await setup(3);
    await host.call(`rooms/${code}/start`, {});
    later(4000);
    const views = await Promise.all(players.map((p) => state(p, code)));
    const index = views.findIndex((v) => !v.game!.isMine);
    const guesser = players[index]!;
    const body = {
      roundId: views[0]!.game!.roundId,
      guessId: views[0]!.me.id,
      points: 99999,
      score: 99999,
    };
    expect((await guesser.call(`rooms/${code}/answer`, body)).status).toBe(200);
    expect((await guesser.call(`rooms/${code}/answer`, body)).status).toBe(409);
    expect((await state(guesser, code)).players.every((p) => p.score === 0)).toBe(true);
    later(30_000);
    const late = players.find((_, i) => i !== index && !views[i]!.game!.isMine)!;
    expect((await late.call(`rooms/${code}/answer`, body)).status).toBe(409);
    expect((await state(host, code)).players.every((p) => p.score < 400)).toBe(true);
  });

  it("alternates owners and repeats nothing before the collection is used up", () => {
    const media = ["a", "a", "a", "b"].map((participant_id, id) => ({ participant_id, id }));
    const picked = pickRounds(media, 6);
    expect(new Set(picked.slice(0, 4).map((m) => m.id)).size).toBe(4);
    expect(picked).toHaveLength(6);
  });
});

describe("privacy and security", () => {
  it("requires consent, a CSRF header and membership", async () => {
    later(120_000);
    const host = await player("Host");
    const code = (
      await host.call<{ code: string }>("rooms", { name: "A", settings: DEFAULT_SETTINGS })
    ).data.code;
    expect((await upload(host, code, "no-consent")).status).toBe(403);
    expect(
      (
        await host.call(`rooms/${code}/consent`, {
          read: true,
          agree: false,
          version: CONSENT_VERSION,
        })
      ).status,
    ).toBe(400);
    expect((await host.call(`rooms/${code}/leave`, {}, false)).status).toBe(403);
    const outsider = await player("Outsider");
    expect((await outsider.call(`rooms/${code}/state`)).status).toBe(403);
    expect((await device().call("admin/overview")).status).toBe(401);
    expect((await outsider.call("admin/login", { password: "nope" })).status).toBe(401);
    expect((await outsider.call("rooms/ZZZZZZ/join", {})).status).toBe(404);
  });

  it("protects stored media and deletes it on withdrawal", async () => {
    const { code, players } = await setup(2);
    const [owner, other] = players as [Device, Device];
    const [item] = await mine(owner, code);
    expect((await owner.call(`media/${item!.id}/file`)).status).toBe(200);
    expect((await other.call(`media/${item!.id}/file`)).status).toBe(404);
    expect((await device().call(`media/${item!.id}/thumb`)).status).toBe(404);

    const admin = device();
    expect((await admin.call("admin/login", { password: "test-admin-password" })).status).toBe(200);
    expect((await admin.call(`media/${item!.id}/file`)).status).toBe(200);

    expect(
      (
        await owner.call(`rooms/${code}/media/review`, {
          ids: [item!.id],
          decision: "excluded",
          batch: 1,
        })
      ).status,
    ).toBe(400);
    await owner.call(`rooms/${code}/withdraw`, {});
    expect(existsSync(mediaPath(item!.id, "file"))).toBe(false);
    expect((await admin.call(`media/${item!.id}/file`)).status).toBe(404);
    expect((await upload(owner, code, "again")).status).toBe(403);
  });

  it("deletes everything when the demonstration ends or retention expires", async () => {
    const first = await setup(2);
    const [item] = await mine(first.host, first.code);
    await first.host.call(`rooms/${first.code}/host`, { action: "endDemonstration" });
    expect(existsSync(mediaPath(item!.id, "file"))).toBe(false);
    expect((await first.host.call(`rooms/${first.code}/state`)).status).toBe(410);

    const second = await setup(2);
    const [kept] = await mine(second.host, second.code);
    later(25 * 3_600_000);
    await device().call("me");
    expect(existsSync(mediaPath(kept!.id, "file"))).toBe(false);
    expect(one("SELECT 1 FROM media WHERE id = ?", kept!.id)).toBeUndefined();
  });

  it("removes location metadata from MP4 files without moving the video data", () => {
    const box = (name: string, payload: Buffer) => {
      const head = Buffer.alloc(8);
      head.writeUInt32BE(payload.length + 8, 0);
      head.write(name, 4, "latin1");
      return Buffer.concat([head, payload]);
    };
    const file = Buffer.concat([
      box("moov", box("udta", Buffer.from("+33.89+35.50/"))),
      box("mdat", Buffer.from("frames")),
    ]);
    const length = file.length;
    scrubVideoMetadata(file);
    expect(file.toString("latin1")).not.toContain("+33.89");
    expect(file.toString("latin1")).toContain("frames");
    expect(file.length).toBe(length);
  });
});
