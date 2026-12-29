import { useRouter } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { login, register } from "@/lib/api/account";
import { errorMessage, useI18n } from "@/lib/store";

export function AuthForm() {
  const { t } = useI18n();
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email"));
    const password = String(form.get("password"));
    setBusy(true);
    try {
      if (creating) await register({ data: { email, password, name: String(form.get("name")) } });
      else await login({ data: { email, password } });
      await router.invalidate();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="panel mx-auto grid w-full max-w-md gap-3 p-5">
      <div className="flex gap-2">
        <button
          type="button"
          className="chip"
          aria-pressed={!creating}
          onClick={() => setCreating(false)}
        >
          {t("signIn")}
        </button>
        <button
          type="button"
          className="chip"
          aria-pressed={creating}
          onClick={() => setCreating(true)}
        >
          {t("signUp")}
        </button>
      </div>
      {creating && (
        <label className="field">
          {t("name")}
          <input className="input" name="name" autoComplete="name" required />
        </label>
      )}
      <label className="field">
        {t("email")}
        <input className="input" name="email" type="email" autoComplete="email" required />
      </label>
      <label className="field">
        {t("password")}
        <input
          className="input"
          name="password"
          type={show ? "text" : "password"}
          minLength={8}
          autoComplete={creating ? "new-password" : "current-password"}
          required
        />
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} />{" "}
        {t("show")}
      </label>
      <button className="btn btn-primary" disabled={busy}>
        {creating ? t("signUp") : t("signIn")}
      </button>
    </form>
  );
}
