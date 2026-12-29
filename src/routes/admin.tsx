import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/roulette/admin/AdminPage";

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [{ title: "Administrator — Privacy Roulette" }] }),
  component: AdminPage,
});
