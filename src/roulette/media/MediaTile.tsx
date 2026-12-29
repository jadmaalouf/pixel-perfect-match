import { Check, Maximize2, Play } from "lucide-react";
import type { MediaView } from "../shared";
import { Modal } from "../ui";

export const REVIEW_LABEL = {
  unreviewed: "Not reviewed",
  approved: "Approved",
  skipped: "Skipped",
  excluded: "Excluded",
};

export function MediaTile({
  item,
  index,
  selecting,
  selected,
  onToggle,
  onOpen,
  caption,
}: {
  item: MediaView;
  index: number;
  selecting?: boolean;
  selected?: boolean;
  onToggle?: () => void;
  onOpen: () => void;
  caption?: string;
}) {
  const name = `${item.type} ${index + 1}, ${REVIEW_LABEL[item.review]}`;
  return (
    <div className="relative">
      <button
        type="button"
        className="pr-tile block w-full"
        aria-pressed={selecting ? selected : undefined}
        aria-label={`${selecting ? "Select" : "Open"} ${name}`}
        onClick={selecting ? onToggle : onOpen}
      >
        <img src={`/api/media/${item.id}/thumb`} alt="" loading="lazy" decoding="async" />
        {item.type === "video" && (
          <span className="absolute inset-0 m-auto grid size-10 place-items-center rounded-full bg-black/60 text-white">
            <Play className="size-5" aria-hidden />
          </span>
        )}
        {selected && (
          <span className="absolute left-1 top-1 grid size-7 place-items-center rounded-full bg-[#facc15] text-black">
            <Check className="size-5" aria-hidden />
          </span>
        )}
        <span className="absolute inset-x-0 bottom-0 truncate bg-black/70 px-2 py-1 text-xs text-white">
          {caption ?? REVIEW_LABEL[item.review]}
          {item.sample && " · sample"}
        </span>
      </button>
      {selecting && (
        <button
          type="button"
          onClick={onOpen}
          aria-label={`Preview ${name}`}
          className="absolute right-1 top-1 grid size-9 cursor-pointer place-items-center rounded-full bg-black/70 text-white"
        >
          <Maximize2 className="size-4" />
        </button>
      )}
    </div>
  );
}

export function MediaPreview({ item, onClose }: { item: MediaView | null; onClose: () => void }) {
  if (!item) return null;
  const src = `/api/media/${item.id}/file`;
  return (
    <Modal
      open
      onClose={onClose}
      title={item.type === "photo" ? "Photo preview" : "Video preview"}
      wide
    >
      {item.type === "photo" ? (
        <img
          src={src}
          alt="Sample media"
          className="mx-auto max-h-[70vh] rounded-2xl object-contain"
        />
      ) : (
        <video
          src={src}
          controls
          autoPlay
          playsInline
          className="mx-auto max-h-[70vh] w-full rounded-2xl"
        />
      )}
    </Modal>
  );
}
