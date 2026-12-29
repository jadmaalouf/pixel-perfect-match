import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Bell, CalendarDays, CheckCheck, Clock, Info, Lightbulb } from "lucide-react";

import { AppShell } from "@/components/app/AppShell";
import {
  Card,
  EmptyState,
  ErrorBlock,
  InfoNote,
  LoadingBlock,
  PageHeader,
  Screen,
  SecondaryButton,
} from "@/components/app/ui";
import { api } from "@/lib/api";
import { errorMessage, useAppMutation, useRequireSession } from "@/lib/session";
import type { AppNotification } from "@/lib/types";

export const Route = createFileRoute("/notifications")({
  head: () => ({
    meta: [
      { title: "Notifications — Caloryn" },
      {
        name: "description",
        content: "Expiry reminders and plan nudges from your Caloryn kitchen.",
      },
    ],
  }),
  component: NotificationsPage,
});

const KIND_ICONS = {
  expiry: Clock,
  plan: CalendarDays,
  system: Info,
  tip: Lightbulb,
} as const;

function timeAgo(iso: string): string {
  const time = new Date(iso).getTime();
  if (Number.isNaN(time)) return "Recently";
  const minutes = Math.round((Date.now() - time) / 60_000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

function NotificationsPage() {
  const { session, loading } = useRequireSession();
  const navigate = useNavigate();

  const query = useQuery({
    queryKey: ["notifications"],
    queryFn: api.notifications,
    enabled: Boolean(session),
  });

  const markRead = useAppMutation((id?: string) => api.markRead(id), {
    invalidate: ["notifications"],
  });

  if (loading || !session) {
    return (
      <AppShell>
        <Screen>
          <LoadingBlock label="Opening notifications" rows={3} />
        </Screen>
      </AppShell>
    );
  }

  const notifications = query.data?.notifications ?? [];
  const unread = notifications.filter((item) => !item.read).length;

  const open = (item: AppNotification) => {
    if (!item.read) markRead.mutate(item.id);
    if (item.href) {
      /* Server-provided hrefs are internal app paths. */
      void navigate({ to: item.href as "/" });
    }
  };

  return (
    <AppShell>
      <Screen>
        <PageHeader
          title="Notifications"
          subtitle={
            unread > 0
              ? `${unread} unread — expiry reminders and gentle plan nudges.`
              : "Expiry reminders and gentle plan nudges."
          }
        />

        {notifications.length > 0 && (
          <div className="mb-3 flex items-center justify-between gap-3">
            <p className="text-xs font-semibold text-ink-soft">
              {unread > 0 ? `${unread} unread` : "All caught up"}
            </p>
            <button
              type="button"
              onClick={() => markRead.mutate(undefined)}
              disabled={unread === 0 || markRead.isPending}
              className="flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-white px-3 text-xs font-bold text-ink disabled:opacity-50"
            >
              <CheckCheck className="size-4" aria-hidden="true" />
              Mark all as read
            </button>
          </div>
        )}

        <div className="mb-4">
          <InfoNote>
            Reminders are controlled in{" "}
            <Link to="/settings" className="font-bold underline">
              Settings
            </Link>
            , where you can switch expiry reminders and plan nudges on or off for this device.
          </InfoNote>
        </div>

        {query.isLoading && <LoadingBlock label="Loading notifications" rows={3} />}

        {query.isError && (
          <ErrorBlock message={errorMessage(query.error)} onRetry={() => void query.refetch()} />
        )}

        {!query.isLoading && !query.isError && notifications.length === 0 && (
          <EmptyState
            icon={<Bell className="size-5" aria-hidden="true" />}
            title="Nothing to catch up on"
            body="This is where expiry reminders for your kitchen and meal-plan nudges will appear. Add food with a best-before date and reminders will show up a few days ahead."
          />
        )}

        {notifications.length > 0 && (
          <ul className="space-y-2.5">
            {notifications.map((item) => {
              const Icon = KIND_ICONS[item.kind] ?? Info;
              const actionable = !item.read || Boolean(item.href);
              const body = (
                <div className="flex items-start gap-3">
                  <div
                    className={
                      item.read
                        ? "flex size-10 shrink-0 items-center justify-center rounded-xl bg-surface text-ink-soft"
                        : "flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700"
                    }
                  >
                    <Icon className="size-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start gap-2">
                      <p className="flex-1 text-sm font-bold leading-snug text-ink">{item.title}</p>
                      {!item.read && (
                        <span className="mt-1 flex items-center gap-1">
                          <span className="size-2 rounded-full bg-brand-500" aria-hidden="true" />
                          <span className="sr-only">Unread</span>
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-ink-soft">{item.body}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-semibold text-ink-soft">
                        {timeAgo(item.createdAt)}
                      </span>
                      {item.href && (
                        <span className="rounded-md bg-brand-50 px-2 py-0.5 text-[10px] font-bold text-brand-800">
                          Open
                        </span>
                      )}
                      {!item.read && (
                        <span className="rounded-md bg-surface px-2 py-0.5 text-[10px] font-bold text-ink-soft">
                          Tap to mark as read
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
              return (
                <li key={item.id}>
                  <Card
                    className={
                      item.read
                        ? "overflow-hidden"
                        : "overflow-hidden border-brand-200 bg-brand-50/30"
                    }
                  >
                    {actionable ? (
                      <button
                        type="button"
                        onClick={() => open(item)}
                        className="w-full p-3.5 text-left"
                      >
                        {body}
                      </button>
                    ) : (
                      <div className="p-3.5">{body}</div>
                    )}
                  </Card>
                </li>
              );
            })}
          </ul>
        )}

        <div className="mt-5">
          <SecondaryButton full onClick={() => void query.refetch()}>
            Refresh notifications
          </SecondaryButton>
        </div>
      </Screen>
    </AppShell>
  );
}
