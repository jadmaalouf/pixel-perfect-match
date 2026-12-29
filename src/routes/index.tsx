import { createFileRoute } from "@tanstack/react-router";
import { Home } from "@/roulette/pages/Home";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Privacy Roulette" },
      {
        name: "description",
        content: "A multiplayer guessing game with a cybersecurity awareness lesson.",
      },
    ],
    links: [{ rel: "manifest", href: "/manifest.webmanifest" }],
  }),
  component: Home,
});
