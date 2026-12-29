import { useCurrency, useI18n, useLang, useStore, useTheme, type Theme } from "@/lib/store";
import type { Lang } from "@/lib/types";

const THEMES: { id: Theme; swatch: string }[] = [
  { id: "dark", swatch: "linear-gradient(135deg,#0d0d0d 55%,#242424 55%)" },
  { id: "light", swatch: "linear-gradient(135deg,#f2f2f2 55%,#fff 55%)" },
  { id: "glass", swatch: "linear-gradient(135deg,#6b5a2a,#2b2f36 45%,#5a6068)" },
];

export function Preferences() {
  const { t } = useI18n();
  const { settings } = useStore();
  const [theme, setTheme] = useTheme();
  const [lang, setLang] = useLang();
  const [currency, setCurrency] = useCurrency();

  return (
    <section className="panel grid gap-4 p-5">
      <h2>{t("appearance")}</h2>
      <div className="grid grid-cols-3 gap-3">
        {THEMES.map(({ id, swatch }) => (
          <button
            key={id}
            type="button"
            aria-pressed={theme === id}
            onClick={() => setTheme(id)}
            className="grid gap-2 rounded-xl border border-border p-2 text-sm aria-pressed:border-primary aria-pressed:ring-2 aria-pressed:ring-primary"
          >
            <span className="h-14 rounded-lg border border-border" style={{ background: swatch }} />
            {t(id)}
          </button>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="field">
          {t("language")}
          <select className="input" value={lang} onChange={(e) => setLang(e.target.value as Lang)}>
            <option value="en">English</option>
            <option value="ar">العربية</option>
            <option value="fr">Français</option>
          </select>
        </label>
        <label className="field">
          {t("currency")}
          <select
            className="input"
            value={currency}
            onChange={(e) => setCurrency(e.target.value as "USD" | "LBP")}
          >
            <option value="USD">USD</option>
            <option value="LBP" disabled={!settings.lbpRate}>
              LBP
            </option>
          </select>
        </label>
      </div>
      {settings.lbpRate && (
        <p className="text-sm text-muted-foreground">
          {t("rate")}: 1 USD = {settings.lbpRate} LBP ({settings.lbpRateDate}). {t("billedUsd")}
        </p>
      )}
    </section>
  );
}
