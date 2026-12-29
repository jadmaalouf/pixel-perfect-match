import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { AdminOverview } from "@/backend/admin";
import { act, api, ApiError } from "../client";
import { MAX_RETENTION_HOURS } from "../shared";
import { Card, Screen, Spinner } from "../ui";
import { SessionDetail } from "./SessionDetail";

function Login({ onDone }: { onDone: () => unknown }) {
  const [password, setPassword] = useState("");
  return (
    <Card>
      <form
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          void act(async () => {
            await api("admin/login", { password });
            await onDone();
          });
        }}
      >
        <label className="flex flex-col gap-1">
          <span>Administrator password</span>
          <input
            type="password"
            className="pr-input"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        <button className="pr-btn pr-btn-primary">Sign in</button>
      </form>
    </Card>
  );
}

function Dashboard({ data, refresh }: { data: AdminOverview; refresh: () => unknown }) {
  const [selected, setSelected] = useState("");
  const [hours, setHours] = useState(data.retentionHours);
  const active = data.rooms.filter((r) => r.status !== "closed");
  const sum = (pick: (r: AdminOverview["rooms"][number]) => number) =>
    active.reduce((n, r) => n + pick(r), 0);
  const cards: [string, string | number][] = [
    ["Active sessions", active.length],
    ["Connected participants", sum((r) => r.connected)],
    ["Consented participants", sum((r) => r.consented)],
    ["Authorized photos", sum((r) => r.stats.photos)],
    ["Authorized videos", sum((r) => r.stats.videos)],
    ["Approved", sum((r) => r.stats.approved)],
    ["Skipped", sum((r) => r.stats.skipped)],
    ["Excluded (retained)", sum((r) => r.stats.excluded)],
    ["Awaiting review", sum((r) => r.stats.unreviewed)],
    ["Stored files", data.storage.files],
    ["Storage used", `${(data.storage.bytes / 1024 / 1024).toFixed(1)} MB`],
  ];
  const chart = active.slice(0, 10).map((r) => ({
    name: r.code,
    Approved: r.stats.approved,
    Skipped: r.stats.skipped,
    Excluded: r.stats.excluded,
  }));

  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
        {cards.map(([label, value]) => (
          <Card key={label} className="!p-4">
            <div className="text-3xl font-black tabular-nums">{value}</div>
            <div className="pr-soft text-sm">{label}</div>
          </Card>
        ))}
      </div>

      {chart.length > 0 && (
        <Card>
          <h2 className="mb-2 font-extrabold">Media categories by room</h2>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={chart}>
              <XAxis dataKey="name" stroke="currentColor" />
              <YAxis allowDecimals={false} stroke="currentColor" />
              <Tooltip contentStyle={{ background: "#0f172a", color: "#fff", borderRadius: 12 }} />
              <Bar dataKey="Approved" stackId="a" fill="#22c55e" />
              <Bar dataKey="Skipped" stackId="a" fill="#facc15" />
              <Bar dataKey="Excluded" stackId="a" fill="#ec4899" />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      )}

      <Card>
        <h2 className="mb-2 text-lg font-extrabold">Demonstration sessions</h2>
        {!data.rooms.length && <p className="pr-soft">No rooms yet.</p>}
        <ul className="flex max-h-96 flex-col gap-2 overflow-auto">
          {data.rooms.map((r) => (
            <li key={r.id}>
              <button
                className={`pr-btn w-full !justify-between !rounded-2xl ${selected === r.id ? "pr-btn-primary" : ""}`}
                aria-pressed={selected === r.id}
                onClick={() => setSelected(r.id)}
              >
                <span>
                  {r.name} · {r.code}
                </span>
                <span className="text-sm">
                  {r.status} · {r.connected} online · {r.consented} consented · {r.stats.imported}{" "}
                  files
                  {r.round ? ` · round ${r.round}` : ""}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </Card>

      {selected && <SessionDetail key={selected} id={selected} onGone={() => setSelected("")} />}

      <Card>
        <h2 className="mb-2 text-lg font-extrabold">Data retention</h2>
        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void act(async () => {
              await api("admin/settings", { retentionHours: hours });
              await refresh();
            }, "Retention updated");
          }}
        >
          <label className="flex flex-col gap-1">
            <span>Delete media after (1–{MAX_RETENTION_HOURS} hours)</span>
            <input
              type="number"
              className="pr-input"
              min={1}
              max={MAX_RETENTION_HOURS}
              required
              value={hours}
              onChange={(e) => setHours(e.target.valueAsNumber)}
            />
          </label>
          <button className="pr-btn pr-btn-primary">Save</button>
        </form>
      </Card>
    </>
  );
}

export function AdminPage() {
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ["admin", "overview"],
    queryFn: () => api<AdminOverview>("admin/overview"),
    retry: false,
    refetchInterval: (q) => (q.state.error ? false : 3000),
  });
  const signedOut = query.error instanceof ApiError && query.error.status === 401;
  const refresh = () => client.resetQueries({ queryKey: ["admin"] });

  return (
    <Screen back wide>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="pr-title text-3xl font-black">Cybersecurity administrator</h1>
        {query.data && !signedOut && (
          <button
            className="pr-btn"
            onClick={() =>
              act(async () => {
                await api("admin/logout", {});
                await refresh();
              })
            }
          >
            Sign out
          </button>
        )}
      </div>
      <p className="pr-soft">
        You observe and teach; you don't play. Only media that participants authorized and haven't
        withdrawn appears here.
      </p>
      {signedOut ? (
        <Login onDone={refresh} />
      ) : query.data ? (
        <Dashboard data={query.data} refresh={refresh} />
      ) : query.isError ? (
        <Card>{query.error.message}</Card>
      ) : (
        <Spinner />
      )}
    </Screen>
  );
}
