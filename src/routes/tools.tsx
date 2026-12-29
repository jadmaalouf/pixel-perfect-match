import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { useI18n } from "@/lib/store";

export const Route = createFileRoute("/tools")({ component: Tools });

function Tools() {
  const { t } = useI18n();
  const [tile, setTile] = useState({ length: "5", width: "4", box: "1.44", waste: "10" });
  const [paint, setPaint] = useState({ area: "60", coats: "2", coverage: "10" });

  const area = Number(tile.length) * Number(tile.width);
  const boxes = Math.ceil((area * (1 + Number(tile.waste) / 100)) / Number(tile.box) - 1e-9);
  const litres = (Number(paint.area) * Number(paint.coats)) / Number(paint.coverage);
  const show = (n: number) => (Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : "—");

  return (
    <>
      <h1>{t("tools")}</h1>
      <div className="grid gap-4 md:grid-cols-2">
        <section className="panel grid content-start gap-3 p-5">
          <h2>{t("tileCalc")}</h2>
          {(["length", "width", "box", "waste"] as const).map((key) => (
            <NumberField
              key={key}
              label={t(key === "box" ? "boxCoverage" : key)}
              value={tile[key]}
              onChange={(value) => setTile({ ...tile, [key]: value })}
            />
          ))}
          <p>
            {t("area_")}: <strong>{show(area)} m²</strong>
          </p>
          <p>
            {t("boxes")}: <strong className="text-2xl text-accent-text">{show(boxes)}</strong>
          </p>
        </section>
        <section className="panel grid content-start gap-3 p-5">
          <h2>{t("paintCalc")}</h2>
          {(["area", "coats", "coverage"] as const).map((key) => (
            <NumberField
              key={key}
              label={t(key === "area" ? "wallArea" : key)}
              value={paint[key]}
              onChange={(value) => setPaint({ ...paint, [key]: value })}
            />
          ))}
          <p>
            {t("litres")}: <strong className="text-2xl text-accent-text">{show(litres)}</strong>
          </p>
        </section>
      </div>
      <p className="text-sm text-muted-foreground">{t("estimate")}</p>
    </>
  );
}

function NumberField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="field">
      {label}
      <input
        className="input"
        type="number"
        min="0"
        step="any"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}
