import { createFileRoute } from "@tanstack/react-router";
import { Join } from "@/roulette/pages/Join";

export const Route = createFileRoute("/join")({
  validateSearch: (search: Record<string, unknown>): { code?: string } =>
    typeof search["code"] === "string" ? { code: search["code"].toUpperCase().slice(0, 6) } : {},
  head: () => ({ meta: [{ title: "Join a game — Privacy Roulette" }] }),
  component: JoinRoute,
});

function JoinRoute() {
  return <Join initialCode={Route.useSearch().code ?? ""} />;
}
