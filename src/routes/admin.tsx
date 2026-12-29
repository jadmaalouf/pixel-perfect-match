import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import type { FormEvent } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { Catalog } from "@/components/warche/admin/Catalog";
import { Orders, Quotes } from "@/components/warche/admin/Operations";
import { Overview } from "@/components/warche/admin/Overview";
import { Setup } from "@/components/warche/admin/Setup";
import { adminLogin, adminLogout, getAdmin } from "@/lib/api/admin";
import { errorMessage } from "@/lib/store";

const TABS = ["overview", "orders", "quotes", "catalog", "setup"] as const;

export const Route = createFileRoute("/admin")({
  validateSearch: (search) => z.object({ tab: z.enum(TABS).optional() }).parse(search),
  loader: () => getAdmin(),
  component: Admin,
});

function Admin() {
  const data = Route.useLoaderData();
  const { tab = "overview" } = Route.useSearch();
  const router = useRouter();

  if (!data) return <AdminSignIn />;

  return (
    <div className="space-y-4" dir="ltr" lang="en">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="me-auto">Carbon Studio</h1>
        <button
          className="btn"
          onClick={async () => {
            await adminLogout();
            await router.invalidate();
          }}
        >
          Sign out
        </button>
      </div>
      <nav className="flex gap-2 overflow-x-auto py-1">
        {TABS.map((name) => (
          <Link
            key={name}
            to="/admin"
            search={{ tab: name }}
            className="chip capitalize"
            aria-pressed={tab === name}
          >
            {name}
          </Link>
        ))}
      </nav>
      {tab === "overview" && <Overview data={data} />}
      {tab === "orders" && <Orders data={data} />}
      {tab === "quotes" && <Quotes data={data} />}
      {tab === "catalog" && <Catalog data={data} />}
      {tab === "setup" && <Setup data={data} />}
    </div>
  );
}

function AdminSignIn() {
  const router = useRouter();
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      await adminLogin({
        data: { username: String(form.get("username")), password: String(form.get("password")) },
      });
      await router.invalidate();
    } catch (error) {
      toast.error(errorMessage(error));
    }
  }
  return (
    <form onSubmit={submit} className="panel mx-auto grid max-w-sm gap-3 p-5" dir="ltr">
      <h1>Admin sign-in</h1>
      <label className="field">
        Username
        <input className="input" name="username" autoComplete="username" required />
      </label>
      <label className="field">
        Password
        <input
          className="input"
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
      </label>
      <button className="btn btn-primary">Sign in</button>
    </form>
  );
}
