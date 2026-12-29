import { createFileRoute } from "@tanstack/react-router";
import { HowToPlay } from "@/roulette/pages/Info";

export const Route = createFileRoute("/how-to-play")({
  head: () => ({ meta: [{ title: "How to play — Privacy Roulette" }] }),
  component: HowToPlay,
});
