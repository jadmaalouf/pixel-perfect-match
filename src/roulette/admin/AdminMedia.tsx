import { useEffect, useState } from "react";
import type { AdminRoom } from "@/backend/admin";
import { MediaPreview, MediaTile, REVIEW_LABEL } from "../media/MediaTile";
import type { Review } from "../shared";

export type Category = "all" | Exclude<Review, "unreviewed">;
const PAGE = 40;

/** The authorized collection, grouped by player (and by batch for skipped items). */
export function AdminMedia({
  data,
  category,
  onDelete,
}: {
  data: AdminRoom;
  category: Category;
  onDelete: (mediaId: string) => void;
}) {
  const [player, setPlayer] = useState("");
  const [type, setType] = useState("");
  const [review, setReview] = useState("");
  const [page, setPage] = useState(0);
  const [preview, setPreview] = useState<AdminRoom["media"][number] | null>(null);
  useEffect(() => setPage(0), [category, player, type, review]);

  const items = data.media
    .filter((m) => (category === "all" ? !review || m.review === review : m.review === category))
    .filter((m) => (!player || m.playerId === player) && (!type || m.type === type))
    .sort((a, b) => a.playerId.localeCompare(b.playerId) || (a.batch ?? 0) - (b.batch ?? 0));
  const pages = Math.max(1, Math.ceil(items.length / PAGE));
  const current = Math.min(page, pages - 1);
  const shown = items.slice(current * PAGE, (current + 1) * PAGE);
  const nameOf = (id: string) => data.participants.find((p) => p.id === id)?.name ?? "Unknown";
  const groups = new Map<string, typeof shown>();
  for (const item of shown) {
    const title =
      category === "skipped"
        ? `${nameOf(item.playerId)} · batch ${item.batch ?? "—"}`
        : nameOf(item.playerId);
    groups.set(title, [...(groups.get(title) ?? []), item]);
  }
  const videos = items.filter((m) => m.type === "video").length;
  const batches = new Set(items.map((m) => `${m.playerId}:${m.batch}`)).size;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <select
          className="pr-input !w-auto"
          aria-label="Player filter"
          value={player}
          onChange={(e) => setPlayer(e.target.value)}
        >
          <option value="">All players</option>
          {data.participants.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <select
          className="pr-input !w-auto"
          aria-label="Media type filter"
          value={type}
          onChange={(e) => setType(e.target.value)}
        >
          <option value="">Photos and videos</option>
          <option value="photo">Photos</option>
          <option value="video">Videos</option>
        </select>
        {category === "all" && (
          <select
            className="pr-input !w-auto"
            aria-label="Category filter"
            value={review}
            onChange={(e) => setReview(e.target.value)}
          >
            <option value="">All categories</option>
            {Object.entries(REVIEW_LABEL).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        )}
      </div>
      <p className="font-bold" aria-live="polite">
        {items.length} files · {items.length - videos} photos · {videos} videos
        {category === "skipped" && ` · ${batches} batches with skipped items`}
      </p>
      {!items.length && (
        <p className="pr-soft rounded-2xl border border-dashed p-8 text-center">
          No authorized media here.
        </p>
      )}
      {[...groups].map(([title, group]) => (
        <section key={title}>
          <h3 className="mb-1 font-extrabold">{title}</h3>
          <div className="pr-grid">
            {group.map((item, i) => (
              <div key={item.id}>
                <MediaTile
                  item={item}
                  index={i}
                  onOpen={() => setPreview(item)}
                  caption={
                    item.rounds.length
                      ? `${REVIEW_LABEL[item.review]} · round ${item.rounds.join(", ")}`
                      : REVIEW_LABEL[item.review]
                  }
                />
                <button
                  className="pr-btn mt-1 w-full !min-h-9 text-sm"
                  onClick={() => onDelete(item.id)}
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        </section>
      ))}
      {pages > 1 && (
        <div className="flex items-center justify-center gap-3">
          <button className="pr-btn" disabled={!current} onClick={() => setPage(current - 1)}>
            Previous
          </button>
          <span>
            Page {current + 1} of {pages}
          </span>
          <button
            className="pr-btn"
            disabled={current >= pages - 1}
            onClick={() => setPage(current + 1)}
          >
            Next
          </button>
        </div>
      )}
      <MediaPreview item={preview} onClose={() => setPreview(null)} />
    </div>
  );
}
