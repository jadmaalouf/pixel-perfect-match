import { createFileRoute, useRouter } from "@tanstack/react-router";
import type { FormEvent } from "react";
import { toast } from "sonner";

import { AuthForm } from "@/components/warche/AuthForm";
import { answerQuote, getMine, requestQuote } from "@/lib/api/shop";
import { errorMessage, useI18n, useStore } from "@/lib/store";

export const Route = createFileRoute("/quotes")({
  loader: () => getMine(),
  component: Quotes,
});

function Quotes() {
  const { t, tx, money } = useI18n();
  const { user } = useStore();
  const { quotes } = Route.useLoaderData();
  const router = useRouter();

  if (!user) {
    return (
      <>
        <h1>{t("requestQuote")}</h1>
        <p>{t("signInNeeded")}</p>
        <AuthForm />
      </>
    );
  }

  async function act(work: () => Promise<unknown>, success?: string) {
    try {
      await work();
      if (success) toast.success(success);
      await router.invalidate();
      return true;
    } catch (error) {
      toast.error(errorMessage(error));
      return false;
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const data = { request: String(form.get("request")), location: String(form.get("location")) };
    if (await act(() => requestQuote({ data }), t("sent"))) formElement.reset();
  }

  return (
    <>
      <h1>{t("requestQuote")}</h1>
      <form onSubmit={submit} className="panel grid gap-3 p-5">
        <label className="field">
          {t("describe")}
          <textarea className="input" name="request" rows={5} minLength={5} required />
        </label>
        <label className="field">
          {t("location")}
          <input className="input" name="location" minLength={2} required />
        </label>
        <button className="btn btn-primary">{t("send")}</button>
      </form>
      {quotes.map((q) => (
        <section key={q.id} className="panel grid gap-2 p-5">
          <div className="flex justify-between gap-2">
            <h2>{q.ref}</h2>
            <span className="text-accent-text">{tx(q.status)}</span>
          </div>
          <p className="whitespace-pre-wrap text-sm">{q.request}</p>
          <p className="text-sm text-muted-foreground">{q.location}</p>
          {q.offerCents !== null && (
            <div className="grid gap-1 border-t border-border pt-2">
              <strong className="text-lg">{money(q.offerCents)}</strong>
              <p className="whitespace-pre-wrap text-sm">{q.reply}</p>
              <p className="text-sm text-muted-foreground">
                {t("validUntil")} {q.validUntil}
              </p>
            </div>
          )}
          {q.status === "offered" && (
            <>
              <p className="text-xs text-muted-foreground">{t("quoteNote")}</p>
              <div className="flex gap-2">
                <button
                  className="btn btn-primary"
                  onClick={() => act(() => answerQuote({ data: { quoteId: q.id, accept: true } }))}
                >
                  {t("accept")}
                </button>
                <button
                  className="btn"
                  onClick={() => act(() => answerQuote({ data: { quoteId: q.id, accept: false } }))}
                >
                  {t("decline")}
                </button>
              </div>
            </>
          )}
        </section>
      ))}
    </>
  );
}
