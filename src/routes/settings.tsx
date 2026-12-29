import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  AlertTriangle,
  ChevronRight,
  Download,
  Info,
  LogOut,
  SlidersHorizontal,
  Trash2,
  UserRound,
} from "lucide-react";
import { useState } from "react";

import { AppShell } from "@/components/app/AppShell";
import { NotificationPreferencesSection } from "@/components/settings/NotificationPreferences";
import {
  Card,
  Field,
  InfoNote,
  LoadingBlock,
  PageHeader,
  Screen,
  SectionHeading,
  inputClass,
} from "@/components/app/ui";
import { api } from "@/lib/api";
import { todayISO } from "@/lib/date";
import { useAppMutation, useRequireSession, useSession } from "@/lib/session";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings and privacy — Caloryn" },
      {
        name: "description",
        content: "Manage your account, notification preferences, data export and deletion.",
      },
    ],
  }),
  component: SettingsPage,
});

const APP_VERSION = "1.0.0";

function downloadJson(data: Record<string, unknown>) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `caloryn-export-${todayISO()}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function SettingsPage() {
  const { session, loading } = useRequireSession();
  const { signOut } = useSession();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [typed, setTyped] = useState("");

  const exportData = useAppMutation(() => api.exportAccount(), {
    successMessage: "Your data export has downloaded",
    onSuccess: (data) => downloadJson(data),
  });

  const deleteAccount = useAppMutation(() => api.deleteAccount(), {
    successMessage: "Your account and its data have been deleted",
    onSuccess: () => {
      queryClient.clear();
      void navigate({ to: "/welcome" });
    },
  });

  if (loading || !session) {
    return (
      <AppShell>
        <Screen>
          <LoadingBlock label="Opening settings" rows={3} />
        </Screen>
      </AppShell>
    );
  }

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut();
    } finally {
      setSigningOut(false);
    }
  };

  const displayName = session.user.name || session.profile.displayName || "Not set";

  return (
    <AppShell>
      <Screen>
        <PageHeader
          title="Settings"
          subtitle="Your account, this device, and the data Caloryn keeps about you."
        />

        {/* Account */}
        <section>
          <SectionHeading title="Account" hint="Read-only here" />
          <Card className="p-4">
            <dl className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-surface text-ink-soft">
                  <UserRound className="size-5" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <dt className="text-[11px] font-bold uppercase tracking-wide text-ink-soft">
                    Name
                  </dt>
                  <dd className="truncate text-sm font-semibold text-ink">{displayName}</dd>
                </div>
              </div>
              <div className="border-t border-border pt-3">
                <dt className="text-[11px] font-bold uppercase tracking-wide text-ink-soft">
                  Email
                </dt>
                <dd className="truncate text-sm text-ink">{session.user.email}</dd>
              </div>
            </dl>
            <p className="mt-3 text-[11px] leading-relaxed text-ink-soft">
              Your email is used only to sign in. Change your name and how Caloryn addresses you in
              preferences.
            </p>

            <div className="mt-3">
              {confirmSignOut ? (
                <div className="rounded-xl border border-border bg-surface p-3">
                  <p className="text-xs font-semibold text-ink">Sign out of this device?</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-ink-soft">
                    Your kitchen, plan and journal stay saved to your account.
                  </p>
                  <div className="mt-2.5 flex gap-2">
                    <button
                      type="button"
                      onClick={() => void handleSignOut()}
                      disabled={signingOut}
                      className="min-h-11 flex-1 rounded-xl bg-ink px-3 text-xs font-bold text-white disabled:opacity-60"
                    >
                      {signingOut ? "Signing out…" : "Yes, sign out"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmSignOut(false)}
                      className="min-h-11 flex-1 rounded-xl border border-border bg-white px-3 text-xs font-bold text-ink"
                    >
                      Stay signed in
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmSignOut(true)}
                  className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-border bg-white px-4 text-sm font-bold text-ink transition-colors hover:bg-surface"
                >
                  <LogOut className="size-4" aria-hidden="true" /> Sign out
                </button>
              )}
            </div>
          </Card>
        </section>

        {/* Preferences */}
        <section className="mt-6">
          <SectionHeading title="Preferences" hint="Cuisines, allergies, goals and routine" />
          <Link to="/profile" className="block">
            <Card className="flex items-center gap-3 p-4">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                <SlidersHorizontal className="size-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-ink">Food preferences and restrictions</p>
                <p className="mt-0.5 text-xs leading-relaxed text-ink-soft">
                  {session.restrictions.length > 0
                    ? `${session.restrictions.length} saved restriction${session.restrictions.length === 1 ? "" : "s"} guide every suggestion.`
                    : "No restrictions saved yet — add allergies so safety checks have something to compare."}
                </p>
              </div>
              <ChevronRight className="size-4 shrink-0 text-ink-soft" aria-hidden="true" />
            </Card>
          </Link>
        </section>

        <NotificationPreferencesSection />

        {/* Privacy */}
        <section className="mt-6">
          <SectionHeading title="Privacy and your data" hint="You stay in control" />
          <Card className="p-4">
            <div className="flex items-start gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-surface text-ink-soft">
                <Download className="size-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-ink">Export your data</p>
                <p className="mt-0.5 text-xs leading-relaxed text-ink-soft">
                  Downloads a JSON file with your profile, restrictions, kitchen, meal plan,
                  shopping lists and journal.
                </p>
                <button
                  type="button"
                  onClick={() => exportData.mutate(undefined)}
                  disabled={exportData.isPending}
                  className="mt-2.5 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-border bg-white px-4 text-sm font-bold text-ink transition-colors hover:bg-surface disabled:opacity-60 sm:w-auto"
                >
                  <Download className="size-4" aria-hidden="true" />
                  {exportData.isPending ? "Preparing your file…" : "Download my data"}
                </button>
              </div>
            </div>

            <div className="mt-4 border-t border-border pt-4">
              <div className="flex items-start gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
                  <Trash2 className="size-5" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-ink">Delete my account</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-ink-soft">
                    Permanently removes your account and everything in it: kitchen, plan, journal,
                    shopping lists and restrictions. This cannot be undone.
                  </p>

                  {!confirmDelete ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="mt-2.5 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-destructive/30 bg-white px-4 text-sm font-bold text-destructive transition-colors hover:bg-destructive/5 sm:w-auto"
                    >
                      <Trash2 className="size-4" aria-hidden="true" /> Delete my account
                    </button>
                  ) : (
                    <div className="mt-2.5 rounded-xl border border-destructive/20 bg-destructive/5 p-3">
                      <p className="flex items-start gap-2 text-xs font-semibold text-ink">
                        <AlertTriangle
                          className="mt-0.5 size-3.5 shrink-0 text-destructive"
                          aria-hidden="true"
                        />
                        <span>
                          This is permanent. Consider downloading your data first. Type DELETE to
                          confirm.
                        </span>
                      </p>
                      <div className="mt-2.5">
                        <Field label="Type DELETE to confirm">
                          <input
                            value={typed}
                            onChange={(event) => setTyped(event.target.value)}
                            placeholder="DELETE"
                            autoComplete="off"
                            aria-label="Type DELETE to confirm account deletion"
                            className={inputClass}
                          />
                        </Field>
                      </div>
                      <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
                        <button
                          type="button"
                          onClick={() => deleteAccount.mutate(undefined)}
                          disabled={typed !== "DELETE" || deleteAccount.isPending}
                          className="min-h-11 flex-1 rounded-xl bg-destructive px-3 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {deleteAccount.isPending ? "Deleting…" : "Permanently delete my account"}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmDelete(false);
                            setTyped("");
                          }}
                          className="min-h-11 flex-1 rounded-xl border border-border bg-white px-3 text-xs font-bold text-ink"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </Card>
          <div className="mt-2.5">
            <InfoNote>
              Caloryn keeps only what it needs to plan meals and check allergens. No body analysis,
              no medical promises, and nothing is sold.
            </InfoNote>
          </div>
        </section>

        {/* About */}
        <section className="mt-6">
          <SectionHeading title="About Caloryn" hint={`Version ${APP_VERSION}`} />
          <Card className="p-4">
            <div className="flex items-start gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-surface text-ink-soft">
                <Info className="size-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-ink">Caloryn {APP_VERSION} · web</p>
                <p className="mt-1 text-xs leading-relaxed text-ink-soft">
                  A Lebanese-first food companion: a recipe and ingredient catalogue, a flexible
                  meal plan, a kitchen list and a food journal.
                </p>
                <p className="mt-2 rounded-lg bg-amber-50 px-2.5 py-2 text-[11px] leading-relaxed text-amber-900 ring-1 ring-amber-200">
                  Honest note: barcode lookup, photo recognition and label OCR are not configured on
                  this deployment. The scanner works from text search and manual entry, and Caloryn
                  will not pretend to read a label it cannot see.
                </p>
                <div className="mt-3 flex flex-wrap gap-3 text-xs font-bold text-brand-700">
                  <Link to="/help" className="underline">
                    Help and feedback
                  </Link>
                  <Link to="/notifications" className="underline">
                    Notifications
                  </Link>
                </div>
              </div>
            </div>
          </Card>
        </section>
      </Screen>
    </AppShell>
  );
}
