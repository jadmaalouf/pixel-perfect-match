import { createFileRoute } from "@tanstack/react-router";
import { Privacy } from "@/roulette/pages/Info";

export const Route = createFileRoute("/privacy")({
  head: () => ({ meta: [{ title: "Privacy information — Privacy Roulette" }] }),
  component: Privacy,
});
