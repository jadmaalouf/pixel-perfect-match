import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { saveProduct, uploadImage } from "@/lib/api/admin";
import { errorMessage } from "@/lib/store";
import { UNITS, type AdminProduct, type Category } from "@/lib/types";

import { toCents, useAction } from "./shared";

/** "a: b" per line, used for tiers and specifications. */
const pairs = (text: string) =>
  text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [key = "", ...rest] = line.split(":");
      return [key.trim(), rest.join(":").trim()] as const;
    });

const toBase64 = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

type Props = { product: AdminProduct | null; categories: Category[]; onClose: () => void };

export function ProductEditor({ product, categories, onClose }: Props) {
  const act = useAction();
  const [images, setImages] = useState(product?.images ?? []);
  const [uploading, setUploading] = useState(false);

  async function upload(files: FileList | null) {
    setUploading(true);
    try {
      for (const file of files ?? []) {
        const url = await uploadImage({ data: { base64: await toBase64(file) } });
        setImages((current) => [...current, url]);
      }
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setUploading(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "");
    const localized = (name: string) => ({
      en: text(`${name}_en`),
      ar: text(`${name}_ar`),
      fr: text(`${name}_fr`),
    });
    const saved = await act(() =>
      saveProduct({
        data: {
          id: product?.id ?? null,
          sku: text("sku"),
          brand: text("brand"),
          categoryId: Number(text("category")),
          name: localized("name"),
          description: localized("description"),
          unit: text("unit") as (typeof UNITS)[number],
          priceCents: toCents(text("price")),
          costCents: text("cost") ? toCents(text("cost")) : null,
          minQty: Number(text("minQty")),
          step: Number(text("step")),
          stock: Number(text("stock")),
          toOrder: form.has("toOrder"),
          tiers: pairs(text("tiers")).map(([qty, price]) => ({
            minQty: Number(qty),
            priceCents: toCents(price),
          })),
          specs: pairs(text("specs")).map(([label, value]) => ({ label, value })),
          images,
          status: text("status") as AdminProduct["status"],
        },
      }),
    );
    if (saved) onClose();
  }

  const input = (
    label: string,
    name: string,
    value: string | number | undefined,
    extra: React.InputHTMLAttributes<HTMLInputElement> = {},
  ) => (
    <label className="field">
      {label}
      <input className="input" name={name} defaultValue={value} {...extra} />
    </label>
  );
  const number = { type: "number", step: "any", min: 0, required: true };

  return (
    <form onSubmit={submit} className="panel grid gap-3 p-5 sm:grid-cols-3">
      <h2 className="sm:col-span-3">{product ? `Edit ${product.sku}` : "New product"}</h2>
      {input("Name (English)", "name_en", product?.name.en, { required: true })}
      {input("Name (Arabic)", "name_ar", product?.name.ar, { dir: "rtl" })}
      {input("Name (French)", "name_fr", product?.name.fr)}
      {input("SKU", "sku", product?.sku, { required: true })}
      {input("Brand", "brand", product?.brand)}
      <label className="field">
        Category
        <select className="input" name="category" defaultValue={product?.categoryId}>
          {categories
            .filter((c) => !c.archived)
            .map((c) => (
              <option key={c.id} value={c.id}>
                {c.name.en}
              </option>
            ))}
        </select>
      </label>
      {(["en", "ar", "fr"] as const).map((lang) => (
        <label key={lang} className="field">
          Description ({lang.toUpperCase()})
          <textarea
            className="input"
            name={`description_${lang}`}
            rows={3}
            defaultValue={product?.description[lang]}
            dir={lang === "ar" ? "rtl" : "ltr"}
          />
        </label>
      ))}
      {input("Selling price (USD)", "price", product ? product.priceCents / 100 : undefined, {
        ...number,
        min: 0.01,
      })}
      {input(
        "Cost (private, optional)",
        "cost",
        product?.costCents != null ? product.costCents / 100 : undefined,
        { ...number, required: false },
      )}
      <label className="field">
        Unit
        <select className="input" name="unit" defaultValue={product?.unit}>
          {UNITS.map((u) => (
            <option key={u}>{u}</option>
          ))}
        </select>
      </label>
      {input("Minimum quantity", "minQty", product?.minQty ?? 1, number)}
      {input("Quantity increment", "step", product?.step ?? 1, number)}
      {input("Stock on hand", "stock", product?.stock ?? 0, number)}
      <label className="field">
        Quantity tiers — one "from quantity: price" per line
        <textarea
          className="input"
          name="tiers"
          rows={3}
          placeholder="50: 6.20"
          defaultValue={product?.tiers.map((t) => `${t.minQty}: ${t.priceCents / 100}`).join("\n")}
        />
      </label>
      <label className="field sm:col-span-2">
        Specifications — one "label: value" per line
        <textarea
          className="input"
          name="specs"
          rows={3}
          placeholder="Thickness: 18 mm"
          defaultValue={product?.specs.map((s) => `${s.label}: ${s.value}`).join("\n")}
        />
      </label>
      <div className="grid gap-2 sm:col-span-3">
        <label className="field">
          Photos (JPG, PNG or WebP, under 4 MB). The first is the cover.
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            onChange={(e) => upload(e.target.files)}
          />
        </label>
        {uploading && <p role="status">Uploading…</p>}
        <div className="flex flex-wrap gap-2">
          {images.map((src, i) => (
            <div key={src} className="grid gap-1 text-xs">
              <img src={src} alt={`Product ${i + 1}`} className="size-24 rounded-lg object-cover" />
              <button
                type="button"
                disabled={i === 0}
                className="disabled:opacity-40"
                onClick={() => setImages([src, ...images.filter((x) => x !== src)])}
              >
                {i === 0 ? "Cover" : "Make cover"}
              </button>
              <button
                type="button"
                className="text-destructive"
                onClick={() => setImages(images.filter((x) => x !== src))}
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="toOrder" defaultChecked={product?.toOrder} /> Available to
        order (stock not limited)
      </label>
      <label className="field">
        Visibility
        <select className="input" name="status" defaultValue={product?.status ?? "draft"}>
          <option value="draft">Draft</option>
          <option value="published">Published</option>
          <option value="archived">Archived</option>
        </select>
      </label>
      <div className="flex items-end gap-2">
        <button className="btn btn-primary" disabled={uploading}>
          Save product
        </button>
        <button type="button" className="btn" onClick={onClose}>
          Cancel
        </button>
      </div>
    </form>
  );
}
