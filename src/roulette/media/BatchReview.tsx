import { useState } from "react";
import { act, api } from "../client";
import { BATCH_SIZE, type MediaView } from "../shared";
import { Modal } from "../ui";
import { MediaPreview, MediaTile } from "./MediaTile";

export function BatchReview({
  code,
  media,
  onChanged,
  onFinish,
}: {
  code: string;
  media: MediaView[];
  onChanged: () => Promise<unknown>;
  onFinish: () => void;
}) {
  const [page, setPage] = useState(0);
  const [selecting, setSelecting] = useState(true);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [preview, setPreview] = useState<MediaView | null>(null);
  const [excluding, setExcluding] = useState(false);
  const [busy, setBusy] = useState(false);

  const total = Math.max(1, Math.ceil(media.length / BATCH_SIZE));
  const current = Math.min(page, total - 1);
  const items = media.slice(current * BATCH_SIZE, (current + 1) * BATCH_SIZE);
  const picked = items.filter((m) => selected.has(m.id)).map((m) => m.id);
  const reviewed = media.filter((m) => m.review !== "unreviewed").length;

  const run = async (task: () => Promise<unknown>) => {
    setBusy(true);
    const ok = await act(async () => {
      await task();
      await onChanged();
    });
    setBusy(false);
    if (ok) setSelected(new Set());
    return ok;
  };
  const decide = (ids: string[], decision: "approved" | "excluded" | "skipped", retain?: boolean) =>
    api(`rooms/${code}/media/review`, { ids, decision, retain, batch: current + 1 });

  const next = () =>
    run(async () => {
      const passed = items.filter((m) => m.review === "unreviewed").map((m) => m.id);
      if (passed.length) await decide(passed, "skipped");
    }).then((ok) => ok && setPage(current + 1));

  return (
    <div className="flex flex-col gap-3">
      <div>
        <h2 className="text-lg font-extrabold">
          Batch {current + 1} of {total}
        </h2>
        <p className="pr-soft text-sm">
          {reviewed} of {media.length} reviewed. Items you pass over are marked Skipped. The
          administrator can still see skipped items; remove them if you don't want that.
        </p>
        <progress
          className="h-2 w-full accent-[#ec4899]"
          max={media.length || 1}
          value={reviewed}
          aria-label="Review progress"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          className="pr-btn"
          aria-pressed={selecting}
          onClick={() => setSelecting(!selecting)}
        >
          {selecting ? "Selecting: on" : "Select"}
        </button>
        <button
          className="pr-btn"
          disabled={!selecting}
          onClick={() =>
            setSelected(
              picked.length === items.length ? new Set() : new Set(items.map((m) => m.id)),
            )
          }
        >
          {picked.length === items.length && items.length ? "Clear selection" : "Select all"}
        </button>
        <button
          className="pr-btn pr-btn-primary"
          disabled={busy || !picked.length}
          onClick={() => run(() => decide(picked, "approved"))}
        >
          Approve ({picked.length})
        </button>
        <button
          className="pr-btn pr-btn-pink"
          disabled={busy || !picked.length}
          onClick={() => setExcluding(true)}
        >
          Exclude from gameplay
        </button>
      </div>

      <div key={current} className="pr-grid pr-enter">
        {items.map((item, i) => (
          <MediaTile
            key={item.id}
            item={item}
            index={current * BATCH_SIZE + i}
            selecting={selecting}
            selected={selected.has(item.id)}
            onToggle={() =>
              setSelected((old) => {
                const copy = new Set(old);
                if (!copy.delete(item.id)) copy.add(item.id);
                return copy;
              })
            }
            onOpen={() => setPreview(item)}
          />
        ))}
      </div>

      <div className="flex flex-wrap justify-between gap-2">
        <button
          className="pr-btn"
          disabled={busy || current === 0}
          onClick={() => setPage(current - 1)}
        >
          Previous
        </button>
        <button className="pr-btn" disabled={busy || current >= total - 1} onClick={next}>
          Next
        </button>
        <button
          className="pr-btn pr-btn-gold"
          disabled={busy}
          onClick={() =>
            run(() => api(`rooms/${code}/media/finish`, {})).then((ok) => ok && onFinish())
          }
        >
          Finish Review
        </button>
      </div>

      <MediaPreview item={preview} onClose={() => setPreview(null)} />
      <Modal
        open={excluding}
        onClose={() => setExcluding(false)}
        title={`Exclude ${picked.length} from gameplay`}
      >
        <p className="pr-soft">
          Excluded items are never shown to players. Keeping them is a separate choice: the
          cybersecurity administrator would still be able to view them until deletion.
        </p>
        <div className="mt-4 flex flex-col gap-2">
          <button
            className="pr-btn pr-btn-pink"
            onClick={() => {
              setExcluding(false);
              run(() => decide(picked, "excluded", true));
            }}
          >
            I authorize keeping them for the demonstration
          </button>
          <button
            className="pr-btn pr-btn-danger"
            onClick={() => {
              setExcluding(false);
              run(() => api(`rooms/${code}/media/remove`, { ids: picked }));
            }}
          >
            Don't keep them: delete now
          </button>
          <button className="pr-btn" onClick={() => setExcluding(false)}>
            Cancel
          </button>
        </div>
      </Modal>
    </div>
  );
}
