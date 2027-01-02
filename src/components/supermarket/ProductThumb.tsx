import { useState } from "react";
import { KIND_LABEL } from "@/game/kinds";
import type { Product } from "@/game/products";

/**
 * Reference thumbnail with an honest fallback: the supplied photo links are
 * research references and may fail to load, so a neutral proxy swatch stands
 * in and the source page stays reachable.
 */
export function ProductThumb({
  product,
  className = "",
  rounded = "rounded-lg",
}: {
  product: Product;
  className?: string;
  rounded?: string;
}) {
  const [failed, setFailed] = useState(false);
  const photo = product.photos[0];

  if (!photo || failed) {
    return (
      <div
        className={`grid place-items-center ${rounded} ${className}`}
        style={{ backgroundColor: `${product.tint}1f`, color: "#14150f" }}
        aria-hidden="true"
      >
        <div className="px-1 text-center">
          <p className="text-[10px] font-semibold uppercase tracking-[0.08em] opacity-60">
            {product.id}
          </p>
          <p className="mt-0.5 line-clamp-2 text-[10.5px] font-medium leading-tight opacity-80">
            {KIND_LABEL[product.kind]}
          </p>
        </div>
      </div>
    );
  }

  return (
    <img
      src={photo.imageUrl}
      alt={photo.description || product.name}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${rounded} bg-white object-contain ${className}`}
    />
  );
}
