import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import type { AdminRoom } from "@/backend/admin";
import { act, api } from "../client";
import { Presentation } from "../Education";
import { Avatar, Card, Confirm, Spinner } from "../ui";
import { AdminMedia, type Category } from "./AdminMedia";

type Tab = Category | "participants" | "timeline";
const TABS: [Tab, string][] = [
  ["all", "Test gallery"],
  ["skipped", "Skipped"],
  ["excluded", "Excluded"],
  ["approved", "Approved"],
  ["participants", "Participants & consent"],
  ["timeline", "Activity timeline"],
];

const time = (ms: number) => new Date(ms).toLocaleString();

export function SessionDetail({ id, onGone }: { id: string; onGone: () => void }) {
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ["admin", "room", id],
    queryFn: () => api<AdminRoom>(`admin/rooms/${id}`),
    refetchInterval: 3000,
  });
  const [tab, setTab] = useState<Tab>("all");
  const [confirm, setConfirm] = useState<"end" | "delete" | null>(null);
  const [mediaId, setMediaId] = useState("");
  const [presenting, setPresenting] = useState(false);

  if (query.isError) return <Card>{query.error.message}</Card>;
  if (!query.data) return <Spinner label="Loading session" />;
  const data = query.data;
  const refresh = () => client.invalidateQueries({ queryKey: ["admin"] });

  return (
    <>
      <Card className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-black">
            {data.room.name} · {data.room.code} · {data.room.status}
          </h2>
          <div className="flex flex-wrap gap-2">
            <button className="pr-btn pr-btn-primary" onClick={() => setPresenting(true)}>
              Presentation mode
            </button>
            {data.room.status !== "closed" && (
              <button className="pr-btn pr-btn-pink" onClick={() => setConfirm("end")}>
                End demonstration
              </button>
            )}
            <button className="pr-btn pr-btn-danger" onClick={() => setConfirm("delete")}>
              Delete all data
            </button>
          </div>
        </div>
        <div className="flex flex-wrap gap-2" role="tablist">
          {TABS.map(([key, label]) => (
            <button
              key={key}
              role="tab"
              aria-selected={tab === key}
              className={`pr-btn ${tab === key ? "pr-btn-primary" : ""}`}
              onClick={() => setTab(key)}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === "participants" && (
          <ul className="flex flex-col gap-2">
            {data.participants.map((p) => (
              <li key={p.id} className="pr-solid flex flex-wrap items-center gap-3 rounded-2xl p-3">
                <Avatar avatar={p.avatar} color={p.color} />
                <span className="font-bold">{p.name}</span>
                <span className="pr-soft flex-1 text-sm">
                  {p.confirmed_at
                    ? `Consent ${p.version} at ${time(p.confirmed_at)}${p.withdrawn_at ? `, withdrawn ${time(p.withdrawn_at)}` : ""}`
                    : "No consent recorded"}
                </span>
                <span className="text-sm">
                  {p.removed
                    ? p.removed === 2
                      ? "Removed"
                      : "Left"
                    : p.ready
                      ? "Ready"
                      : "Not ready"}{" "}
                  · {p.score} pts
                </span>
              </li>
            ))}
          </ul>
        )}
        {tab === "timeline" && (
          <ol className="flex max-h-[60vh] flex-col gap-1 overflow-auto">
            {data.events.map((e) => (
              <li key={e.id} className="flex flex-wrap gap-x-3 border-b py-1">
                <time className="pr-soft text-sm tabular-nums">{time(e.created_at)}</time>
                <strong>{e.type.replaceAll("_", " ")}</strong>
                <span>{e.detail}</span>
              </li>
            ))}
          </ol>
        )}
        {tab !== "participants" && tab !== "timeline" && (
          <AdminMedia data={data} category={tab} onDelete={setMediaId} />
        )}
      </Card>

      {presenting && <Presentation stats={data.stats} onClose={() => setPresenting(false)} />}
      {mediaId && (
        <Confirm
          title="Delete this item?"
          message="It is permanently removed from the server."
          confirm="Delete"
          onClose={() => setMediaId("")}
          onConfirm={() =>
            act(async () => {
              await api(`admin/rooms/${id}/removeMedia`, { mediaId });
              await refresh();
            }, "Deleted")
          }
        />
      )}
      {confirm && (
        <Confirm
          title={confirm === "end" ? "End this demonstration?" : "Delete all demonstration data?"}
          message={
            confirm === "end"
              ? "The room closes and all its media is deleted. Anonymous totals and the timeline remain."
              : "The room, media, consent records and timeline are permanently deleted."
          }
          confirm={confirm === "end" ? "End and delete media" : "Delete everything"}
          onClose={() => setConfirm(null)}
          onConfirm={() =>
            act(async () => {
              await api(`admin/rooms/${id}/${confirm}`, {});
              if (confirm === "delete") onGone();
              await refresh();
            }, "Done")
          }
        />
      )}
    </>
  );
}
