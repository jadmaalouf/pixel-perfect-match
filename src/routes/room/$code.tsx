import { createFileRoute } from "@tanstack/react-router";
import { RoomPage } from "@/roulette/room/RoomPage";
import { Screen } from "@/roulette/ui";

export const Route = createFileRoute("/room/$code")({
  head: () => ({ meta: [{ title: "Game room — Privacy Roulette" }] }),
  component: RoomRoute,
});

function RoomRoute() {
  const code = Route.useParams().code.toUpperCase();
  return (
    <Screen back>
      <RoomPage key={code} code={code} />
    </Screen>
  );
}
