import { adminApi, isAdmin } from "./admin";
import { one, run } from "./db";
import { answer, hostAction, roomState, roundMedia, startGame } from "./game";
import { body, fail, HttpError } from "./http";
import {
  finishReview,
  myMedia,
  removeMedia,
  reviewMedia,
  sendMedia,
  upload,
  type MediaRow,
} from "./media";
import {
  createRoom,
  currentUser,
  joinRoom,
  membership,
  recordConsent,
  removeParticipant,
  retentionHours,
  saveProfile,
  setReady,
  sweep,
  withdraw,
} from "./rooms";

let lastSweep = 0;
function maintain() {
  if (Date.now() - lastSweep < 15_000) return;
  lastSweep = Date.now();
  sweep();
}
// Enforce retention even when nobody is using the app.
const timers = globalThis as typeof globalThis & {
  __rouletteSweep?: ReturnType<typeof setInterval>;
};
if (timers.__rouletteSweep) clearInterval(timers.__rouletteSweep);
timers.__rouletteSweep = setInterval(() => sweep(), 60_000);
timers.__rouletteSweep.unref?.();

/** Stored media is visible to its owner and the administrator only. */
function storedMedia(request: Request, id: string, kind: string) {
  if (kind !== "file" && kind !== "thumb") fail(404, "Not found.");
  const media = one<MediaRow>("SELECT * FROM media WHERE id = ?", id);
  const user = currentUser(request);
  const owns =
    media &&
    user &&
    one(
      "SELECT 1 FROM participants WHERE id = ? AND user_id = ? AND removed = 0",
      media.participant_id,
      user.id,
    );
  if (!media || !(owns || isAdmin(request))) return fail(404, "That media isn't available.");
  return sendMedia(request, media, kind as "file" | "thumb");
}

async function route(request: Request, path: string[]): Promise<unknown> {
  const post = request.method === "POST";
  const [root, a, b, c] = path;

  if (root === "me") {
    if (!post) return { user: currentUser(request) ?? null, retentionHours: retentionHours() };
    const { user, setCookie } = saveProfile(request, await body(request));
    return Response.json({ user }, setCookie ? { headers: { "set-cookie": setCookie } } : {});
  }
  if (root === "admin") return adminApi(request, path.slice(1));
  if (root === "media" && a && b && !post) return storedMedia(request, a, b);
  if (root === "rounds" && a && b === "media" && !post) return roundMedia(request, a);
  if (root !== "rooms") return fail(404, "Not found.");

  if (!a) return post ? createRoom(request, await body(request)) : fail(404, "Not found.");
  const code = a;
  switch (`${post ? "POST" : "GET"} ${b}${c ? `/${c}` : ""}`) {
    case "GET state":
      return roomState(request, code);
    case "GET media":
      return myMedia(request, code);
    case "POST join":
      return joinRoom(request, code);
    case "POST consent":
      return recordConsent(request, code, await body(request));
    case "POST withdraw": {
      const { me, user } = membership(request, code);
      withdraw(me, user.name);
      return { ok: true };
    }
    case "POST leave": {
      const { me, user } = membership(request, code);
      removeParticipant(me, user.name, false);
      run("DELETE FROM answers WHERE participant_id = ?", me.id);
      return { ok: true };
    }
    case "POST ready":
      return setReady(request, code, await body(request));
    case "POST start":
      return startGame(request, code);
    case "POST host":
      return hostAction(request, code, await body(request));
    case "POST answer":
      return answer(request, code, await body(request));
    case "POST media":
      return upload(request, code);
    case "POST media/remove":
      return removeMedia(request, code, await body(request));
    case "POST media/review":
      return reviewMedia(request, code, await body(request));
    case "POST media/finish":
      return finishReview(request, code);
    default:
      return fail(404, "Not found.");
  }
}

export async function handleApi(request: Request): Promise<Response> {
  try {
    // Cross-site pages can't add custom headers without a CORS preflight, which we never allow.
    if (
      request.method !== "GET" &&
      request.method !== "HEAD" &&
      request.headers.get("x-pr") !== "1"
    ) {
      fail(403, "Request blocked.");
    }
    maintain();
    const path = new URL(request.url).pathname
      .replace(/^\/api\//, "")
      .split("/")
      .filter(Boolean);
    const result = await route(request, path);
    return result instanceof Response
      ? result
      : Response.json(result, { headers: { "cache-control": "no-store" } });
  } catch (error) {
    if (error instanceof HttpError)
      return Response.json({ error: error.message }, { status: error.status });
    console.error(error);
    return Response.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
