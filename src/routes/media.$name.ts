import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { createFileRoute } from "@tanstack/react-router";

import { UPLOAD_DIR } from "@/server/db.server";

// Public product photos only; names are server-generated.
export const Route = createFileRoute("/media/$name")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const ext = /^[\w-]+\.(jpg|png|webp)$/.exec(params.name)?.[1];
        if (!ext) return new Response("Not found", { status: 404 });
        try {
          const file = await readFile(join(UPLOAD_DIR, params.name));
          return new Response(new Uint8Array(file), {
            headers: {
              "content-type": ext === "jpg" ? "image/jpeg" : `image/${ext}`,
              "x-content-type-options": "nosniff",
              "cache-control": "public, max-age=31536000, immutable",
            },
          });
        } catch {
          return new Response("Not found", { status: 404 });
        }
      },
    },
  },
});
