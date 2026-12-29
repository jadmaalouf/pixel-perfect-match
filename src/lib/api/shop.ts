import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { currentUser, requireUser } from "@/server/auth.server";
import { all, get, now, run } from "@/server/db.server";
import { toOrder, toProject, toQuote } from "@/server/mappers.server";
import { placeOrder } from "@/server/orders.server";

const id = z.number().int().positive();
const line = z.object({ productId: id, qty: z.number().positive().max(1_000_000) });
const text = (max: number) => z.string().trim().max(max);

/** The signed-in customer's own records. Every query is scoped by user id. */
export const getMine = createServerFn({ method: "GET" }).handler(() => {
  const user = currentUser();
  if (!user) return { orders: [], projects: [], quotes: [] };
  return {
    orders: all("SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC", user.id).map(toOrder),
    projects: all("SELECT * FROM projects WHERE user_id = ? ORDER BY id DESC", user.id).map(
      toProject,
    ),
    quotes: all("SELECT * FROM quotes WHERE user_id = ? ORDER BY id DESC", user.id).map(toQuote),
  };
});

export const createOrder = createServerFn({ method: "POST" })
  .validator(
    z.object({
      lines: z.array(line).min(1).max(100),
      zoneId: id,
      idemKey: z.string().min(8).max(64),
      expectedTotalCents: z.number().int().nonnegative(),
      address: z.object({
        contact: text(100).min(1),
        phone: text(30).min(6),
        details: text(500).min(5),
        notes: text(500),
      }),
    }),
  )
  .handler(({ data }) => placeOrder(requireUser().id, data));

export const requestCancel = createServerFn({ method: "POST" })
  .validator(z.object({ orderId: id }))
  .handler(({ data }) => {
    run(
      "UPDATE orders SET cancel_requested = 1 WHERE id = ? AND user_id = ? AND status NOT IN ('delivered','cancelled')",
      data.orderId,
      requireUser().id,
    );
  });

export const createProject = createServerFn({ method: "POST" })
  .validator(
    z.object({
      name: text(100).min(1),
      location: text(200),
      budgetCents: z.number().int().positive().nullable(),
    }),
  )
  .handler(({ data }) => {
    run(
      "INSERT INTO projects (user_id, name, location, budget_cents, items, created_at) VALUES (?, ?, ?, ?, '[]', ?)",
      requireUser().id,
      data.name,
      data.location,
      data.budgetCents,
      now(),
    );
  });

export const saveProjectItems = createServerFn({ method: "POST" })
  .validator(z.object({ projectId: id, items: z.array(line).max(300) }))
  .handler(({ data }) => {
    run(
      "UPDATE projects SET items = ? WHERE id = ? AND user_id = ?",
      JSON.stringify(data.items),
      data.projectId,
      requireUser().id,
    );
  });

export const deleteProject = createServerFn({ method: "POST" })
  .validator(z.object({ projectId: id }))
  .handler(({ data }) => {
    run("DELETE FROM projects WHERE id = ? AND user_id = ?", data.projectId, requireUser().id);
  });

export const requestQuote = createServerFn({ method: "POST" })
  .validator(z.object({ request: text(3000).min(5), location: text(200).min(2) }))
  .handler(({ data }) => {
    run(
      "INSERT INTO quotes (user_id, status, request, location, created_at) VALUES (?, 'pending', ?, ?, ?)",
      requireUser().id,
      data.request,
      data.location,
      now(),
    );
  });

export const answerQuote = createServerFn({ method: "POST" })
  .validator(z.object({ quoteId: id, accept: z.boolean() }))
  .handler(({ data }) => {
    const user = requireUser();
    const quote = get(
      "SELECT * FROM quotes WHERE id = ? AND user_id = ? AND status = 'offered'",
      data.quoteId,
      user.id,
    );
    if (!quote) throw new Error("This offer is no longer open.");
    if (data.accept && String(quote["valid_until"]) < now().slice(0, 10)) {
      throw new Error("This offer has expired.");
    }
    run(
      "UPDATE quotes SET status = ? WHERE id = ?",
      data.accept ? "accepted" : "declined",
      data.quoteId,
    );
  });
