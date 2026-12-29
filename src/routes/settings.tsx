import { createFileRoute } from "@tanstack/react-router";
import { SettingsPage } from "@/roulette/pages/SettingsPage";

export const Route = createFileRoute("/settings")({
  head: () => ({ meta: [{ title: "Settings — Privacy Roulette" }] }),
  component: SettingsPage,
});
