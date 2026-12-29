import { createHash, randomBytes } from "node:crypto";

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export const fail = (status: number, message: string): never => {
  throw new HttpError(status, message);
};

export const sha256 = (data: string | Uint8Array) =>
  createHash("sha256").update(data).digest("hex");
export const newToken = () => randomBytes(32).toString("hex");

export function readCookie(request: Request, name: string) {
  const match = request.headers.get("cookie")?.match(new RegExp(`(?:^|;\\s*)${name}=([a-f0-9]+)`));
  return match?.[1];
}

export function cookie(request: Request, name: string, value: string, maxAge: number) {
  const secure =
    request.headers.get("x-forwarded-proto") === "https" || request.url.startsWith("https:");
  return `${name}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure ? "; Secure" : ""}`;
}

const buckets = new Map<string, { count: number; reset: number }>();

/** Fixed-window limiter; enough for a single server process. */
export function rateLimit(key: string, max: number, windowMs: number) {
  const now = Date.now();
  if (buckets.size > 10_000) {
    for (const [k, b] of buckets) if (b.reset < now) buckets.delete(k);
  }
  const bucket = buckets.get(key);
  if (!bucket || bucket.reset < now) {
    buckets.set(key, { count: 1, reset: now + windowMs });
    return;
  }
  if (++bucket.count > max) fail(429, "Too many attempts. Please wait a moment and try again.");
}

export async function body(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return fail(400, "Invalid request body.");
  }
}
