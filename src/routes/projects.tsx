import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { AuthForm } from "@/components/warche/AuthForm";
import { createProject, deleteProject, getMine, saveProjectItems } from "@/lib/api/shop";
import { priceLines } from "@/lib/cart";
import { errorMessage, useCart, useI18n, useStore } from "@/lib/store";
import type { Project } from "@/lib/types";

export const Route = createFileRoute("/projects")({
  loader: () => getMine(),
  component: Projects,
});

function Projects() {
  const { t } = useI18n();
  const { user } = useStore();
  const { projects } = Route.useLoaderData();
  const router = useRouter();

  if (!user) {
    return (
      <>
        <h1>{t("projects")}</h1>
        <p>{t("signInNeeded")}</p>
        <AuthForm />
      </>
    );
  }

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const budget = Number(form.get("budget"));
    try {
      await createProject({
        data: {
          name: String(form.get("name")),
          location: String(form.get("location")),
          budgetCents: budget > 0 ? Math.round(budget * 100) : null,
        },
      });
      formElement.reset();
      await router.invalidate();
    } catch (error) {
      toast.error(errorMessage(error));
    }
  }

  return (
    <>
      <h1>{t("projects")}</h1>
      <form onSubmit={create} className="panel grid gap-3 p-5 sm:grid-cols-4">
        <input
          className="input"
          name="name"
          placeholder={t("projectName")}
          aria-label={t("projectName")}
          required
        />
        <input
          className="input"
          name="location"
          placeholder={t("location")}
          aria-label={t("location")}
        />
        <input
          className="input"
          name="budget"
          type="number"
          min="0"
          step="0.01"
          placeholder={t("budget")}
          aria-label={t("budget")}
        />
        <button className="btn btn-primary">{t("newProject")}</button>
      </form>
      {!projects.length && <p className="text-muted-foreground">{t("noProjects")}</p>}
      {projects.map((p) => (
        <ProjectPanel key={p.id} project={p} />
      ))}
    </>
  );
}

function ProjectPanel({ project }: { project: Project }) {
  const { t, l, money } = useI18n();
  const { products } = useStore();
  const cart = useCart();
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const { priced, subtotalCents } = priceLines(project.items, products);
  const over = project.budgetCents !== null && subtotalCents > project.budgetCents;

  async function act(work: () => Promise<unknown>) {
    try {
      await work();
      await router.invalidate();
    } catch (error) {
      toast.error(errorMessage(error));
    }
  }

  return (
    <section className="panel grid gap-3 p-5">
      <div className="flex flex-wrap justify-between gap-2">
        <div>
          <h2>{project.name}</h2>
          <p className="text-sm text-muted-foreground">{project.location}</p>
        </div>
        <p className="text-end">
          {t("planned")}: <strong>{money(subtotalCents)}</strong>
          {project.budgetCents !== null && ` / ${money(project.budgetCents)}`}
          {over && <span className="block text-sm text-destructive">⚠ {t("overBudget")}</span>}
        </p>
      </div>
      {project.budgetCents !== null && (
        <progress
          className="h-2 w-full accent-[#ffb800]"
          max={project.budgetCents}
          value={subtotalCents}
        />
      )}
      {!priced.length && <p className="text-sm text-muted-foreground">{t("noItems")}</p>}
      {priced.map(({ product, productId, qty, totalCents }) => (
        <div
          key={productId}
          className="flex items-center gap-3 border-t border-border pt-2 text-sm"
        >
          <span className="flex-1">
            {qty} {product?.unit} · {product ? l(product.name) : t("unavailable")}
          </span>
          <span>{money(totalCents)}</span>
          <button
            className="text-destructive"
            onClick={() =>
              act(() =>
                saveProjectItems({
                  data: {
                    projectId: project.id,
                    items: project.items.filter((i) => i.productId !== productId),
                  },
                }),
              )
            }
          >
            {t("remove")}
          </button>
        </div>
      ))}
      <div className="flex flex-wrap gap-2">
        <button
          className="btn btn-primary"
          disabled={!priced.some((i) => i.product)}
          onClick={() => {
            for (const item of priced) if (item.product) cart.add(item.product, item.qty);
            toast.success(t("added"));
          }}
        >
          {t("allToCart")}
        </button>
        <button
          className={`btn ${confirming ? "!text-destructive" : ""}`}
          onClick={() =>
            confirming
              ? act(() => deleteProject({ data: { projectId: project.id } }))
              : setConfirming(true)
          }
          onBlur={() => setConfirming(false)}
        >
          {t("delete")}
          {confirming && " ?"}
        </button>
      </div>
    </section>
  );
}
