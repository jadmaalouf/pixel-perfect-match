import { createFileRoute } from "@tanstack/react-router";
import { Demonstration } from "@/roulette/pages/Info";

export const Route = createFileRoute("/demonstration")({
  head: () => ({ meta: [{ title: "Cybersecurity demonstration — Privacy Roulette" }] }),
  component: Demonstration,
});
