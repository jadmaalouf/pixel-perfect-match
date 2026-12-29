import { Minus, Plus } from "lucide-react";
import { useEffect, useState } from "react";

import { snapQty } from "@/lib/pricing";
import { useI18n } from "@/lib/store";
import type { Product } from "@/lib/types";

/** Manual entry is allowed; the value snaps to an orderable quantity on leaving the field. */
export function QtyInput({
  product,
  value,
  onChange,
}: {
  product: Product;
  value: number;
  onChange: (qty: number) => void;
}) {
  const { t } = useI18n();
  const [draft, setDraft] = useState(String(value));
  useEffect(() => setDraft(String(value)), [value]);
  const commit = (qty: number) => {
    const next = snapQty(qty, product.minQty, product.step);
    setDraft(String(next));
    onChange(next);
  };

  return (
    <div className="flex items-center gap-1" dir="ltr">
      <button
        type="button"
        className="btn !px-3"
        aria-label="-"
        onClick={() => commit(value - product.step)}
      >
        <Minus className="size-4" />
      </button>
      <input
        className="input !w-24 text-center"
        inputMode="decimal"
        aria-label={t("quantity")}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => commit(Number(draft))}
        onKeyDown={(e) => e.key === "Enter" && commit(Number(draft))}
      />
      <button
        type="button"
        className="btn !px-3"
        aria-label="+"
        onClick={() => commit(value + product.step)}
      >
        <Plus className="size-4" />
      </button>
    </div>
  );
}
