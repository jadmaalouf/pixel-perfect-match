import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import type { ReactNode } from "react";
import { afterAll, describe, expect, it, vi } from "vitest";

import { handleApi } from "@/backend/api";
import { AdminPage } from "@/roulette/admin/AdminPage";
import { CONSENT_VERSION, DEFAULT_SETTINGS } from "@/roulette/shared";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: ReactNode }) => <a href="/">{children}</a>,
}));

const dir = mkdtempSync(path.join(tmpdir(), "roulette-ui-"));
const jar = new Map<string, string>();

/** Sends the component's requests to the real server code. */
async function request(url: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  headers.set("cookie", [...jar].map(([k, v]) => `${k}=${v}`).join("; "));
  headers.set("x-pr", "1");
  const response = await handleApi(new Request(`http://app.test${url}`, { ...init, headers }));
  const set = response.headers.get("set-cookie")?.split(";")[0]?.split("=");
  if (set) jar.set(set[0]!, set[1]!);
  return response;
}
const post = (url: string, body: unknown) =>
  request(url, { method: "POST", body: JSON.stringify(body) });

afterAll(() => {
  cleanup();
  vi.unstubAllGlobals();
  rmSync(dir, { recursive: true, force: true });
});

describe("administrator dashboard", () => {
  it("signs in, lists a session and opens every section", async () => {
    process.env["ROULETTE_DATA_DIR"] = dir;
    process.env["ADMIN_PASSWORD"] = "test-admin-password";
    vi.stubGlobal("fetch", request);
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
    await post("/api/me", { name: "Teacher Host", avatar: "🦊", color: "#7C3AED" });
    const created = await post("/api/rooms", { name: "Class demo", settings: DEFAULT_SETTINGS });
    const { code } = (await created.json()) as { code: string };
    await post(`/api/rooms/${code}/consent`, { read: true, agree: true, version: CONSENT_VERSION });

    render(
      <QueryClientProvider client={new QueryClient()}>
        <AdminPage />
      </QueryClientProvider>,
    );
    fireEvent.change(await screen.findByLabelText("Administrator password"), {
      target: { value: "test-admin-password" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
    fireEvent.click(await screen.findByRole("button", { name: /Class demo/ }));
    expect(await screen.findByText("No authorized media here.")).toBeInTheDocument();
    for (const tab of ["Skipped", "Excluded", "Approved", "Activity timeline"]) {
      fireEvent.click(screen.getByRole("tab", { name: tab }));
    }
    expect(screen.getByText("consent completed")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: "Participants & consent" }));
    expect(screen.getByText("Teacher Host")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Presentation mode" }));
    expect(screen.getByText("What was shared")).toBeInTheDocument();
  });
});
