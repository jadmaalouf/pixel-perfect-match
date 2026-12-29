import { createFileRoute } from "@tanstack/react-router";
import { Create } from "@/roulette/pages/Create";

export const Route = createFileRoute("/create")({
  head: () => ({ meta: [{ title: "Create a game — Privacy Roulette" }] }),
  component: Create,
});
