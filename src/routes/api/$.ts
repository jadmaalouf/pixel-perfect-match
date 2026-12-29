import { createFileRoute } from "@tanstack/react-router";

// The database code is imported lazily so it never reaches the browser bundle.
const handle = async ({ request }: { request: Request }) =>
  (await import("@/backend/api")).handleApi(request);

export const Route = createFileRoute("/api/$")({
  server: { handlers: { GET: handle, POST: handle } },
});
