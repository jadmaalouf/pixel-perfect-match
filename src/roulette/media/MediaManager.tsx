import { useQueryClient } from "@tanstack/react-query";
import { ImagePlus, Sparkles } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { act, api, ApiError, useMyMedia } from "../client";
import type { MediaView } from "../shared";
import { Card, Confirm, Spinner } from "../ui";
import { BatchReview } from "./BatchReview";
import { MediaPreview, MediaTile } from "./MediaTile";
import { ACCEPT, prepare, send } from "./process";
import { makeSamples } from "./samples";

type Job = { id: number; file: File; sample: boolean; progress: number; error?: string };

/** Uploads one file at a time so large imports stay within memory. */
function useUploads(code: string, onUploaded: () => unknown) {
  const [jobs, setJobs] = useState<Job[]>([]);
  const queue = useRef<Job[]>([]);
  const running = useRef<{ id: number; abort: AbortController } | null>(null);
  const counter = useRef(0);

  const patch = (id: number, change: Partial<Job>) =>
    setJobs((all) => all.map((j) => (j.id === id ? { ...j, ...change } : j)));
  const drop = (id: number) => setJobs((all) => all.filter((j) => j.id !== id));

  async function work() {
    if (running.current) return;
    for (let job = queue.current.shift(); job; job = queue.current.shift()) {
      const abort = new AbortController();
      running.current = { id: job.id, abort };
      try {
        const data = await prepare(job.file);
        let result;
        for (let attempt = 1; !result; attempt++) {
          try {
            const id = job.id;
            result = await send(
              code,
              data,
              job.sample,
              (progress) => patch(id, { progress }),
              abort.signal,
            );
          } catch (error) {
            // Only dropped connections are retried automatically.
            if (!(error instanceof ApiError && error.status === 0) || attempt >= 3) throw error;
            await new Promise((resolve) => setTimeout(resolve, attempt * 1500));
          }
        }
        if (result.duplicate) toast.info(`${job.file.name} was already imported.`);
        drop(job.id);
        await onUploaded();
      } catch (error) {
        if (abort.signal.aborted) drop(job.id);
        else
          patch(job.id, {
            error: error instanceof Error ? error.message : "Upload failed.",
            progress: 0,
          });
      }
    }
    running.current = null;
  }

  return {
    jobs,
    add(files: File[], sample: boolean) {
      const added = files.map((file) => ({ id: ++counter.current, file, sample, progress: 0 }));
      queue.current.push(...added);
      setJobs((all) => [...all, ...added]);
      void work();
    },
    retry(job: Job) {
      patch(job.id, { error: undefined as never });
      queue.current.push(job);
      void work();
    },
    cancel(id: number) {
      queue.current = queue.current.filter((j) => j.id !== id);
      if (running.current?.id === id) running.current.abort.abort();
      drop(id);
    },
  };
}

export function MediaManager({ code, onDone }: { code: string; onDone: () => void }) {
  const client = useQueryClient();
  const media = useMyMedia(code);
  const changed = () => client.invalidateQueries({ queryKey: ["media", code] });
  const uploads = useUploads(code, changed);
  const [step, setStep] = useState<"gallery" | "review">("gallery");
  const [density, setDensity] = useState(130);
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [preview, setPreview] = useState<MediaView | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [generating, setGenerating] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  if (media.isError) return <Card>{media.error.message}</Card>;
  if (!media.data) return <Spinner label="Loading your gallery" />;
  const items = media.data;
  const bytes = items.reduce((sum, m) => sum + m.size, 0);
  const videos = items.filter((m) => m.type === "video").length;

  if (step === "review" && items.length) {
    return (
      <Card>
        <button className="pr-btn mb-3" onClick={() => setStep("gallery")}>
          Back to gallery
        </button>
        <BatchReview code={code} media={items} onChanged={changed} onFinish={onDone} />
      </Card>
    );
  }

  return (
    <Card className="flex flex-col gap-4">
      <div>
        <h2 className="text-lg font-extrabold">Your demonstration gallery</h2>
        <p className="pr-soft text-sm">
          Choose only non-sensitive test files. Everything you import here is visible to the
          cybersecurity administrator.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <input
          ref={input}
          type="file"
          multiple
          accept={ACCEPT}
          className="sr-only"
          aria-label="Choose photos and videos"
          onChange={(e) => {
            uploads.add([...(e.target.files ?? [])], false);
            e.target.value = "";
          }}
        />
        <button className="pr-btn pr-btn-primary" onClick={() => input.current?.click()}>
          <ImagePlus className="size-5" aria-hidden /> Import photos & videos
        </button>
        <button
          className="pr-btn"
          disabled={generating}
          onClick={async () => {
            setGenerating(true);
            await act(async () => uploads.add(await makeSamples(), true));
            setGenerating(false);
          }}
        >
          <Sparkles className="size-5" aria-hidden />{" "}
          {generating ? "Drawing samples…" : "Use fictional samples"}
        </button>
      </div>

      {uploads.jobs.length > 0 && (
        <ul className="flex max-h-56 flex-col gap-2 overflow-auto" aria-label="Transfers">
          {uploads.jobs.map((job) => (
            <li key={job.id} className="flex items-center gap-2 text-sm">
              <div className="min-w-0 flex-1">
                <div className="truncate">{job.file.name}</div>
                {job.error ? (
                  <div role="alert" className="font-bold text-[#fb7185]">
                    {job.error}
                  </div>
                ) : (
                  <progress
                    className="h-2 w-full accent-[#06b6d4]"
                    value={job.progress}
                    max={1}
                    aria-label={`Uploading ${job.file.name}`}
                  />
                )}
              </div>
              {job.error && (
                <button className="pr-btn" onClick={() => uploads.retry(job)}>
                  Retry
                </button>
              )}
              <button className="pr-btn" onClick={() => uploads.cancel(job.id)}>
                {job.error ? "Dismiss" : "Cancel"}
              </button>
            </li>
          ))}
        </ul>
      )}

      {items.length === 0 ? (
        <p className="pr-soft rounded-2xl border border-dashed p-8 text-center">
          Nothing imported yet. Pick a few test files, or use the fictional samples.
        </p>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p aria-live="polite" className="font-bold">
              {items.length} items · {items.length - videos} photos · {videos} video
              {videos === 1 ? "" : "s"} · {(bytes / 1024 / 1024).toFixed(1)} MB
            </p>
            <label className="flex items-center gap-2 text-sm">
              Thumbnail size
              <input
                type="range"
                min={90}
                max={260}
                value={density}
                onChange={(e) => setDensity(Number(e.target.value))}
              />
            </label>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              className="pr-btn"
              aria-pressed={selecting}
              onClick={() => {
                setSelecting(!selecting);
                setSelected(new Set());
              }}
            >
              {selecting ? "Cancel selection" : "Select"}
            </button>
            {selecting && (
              <button
                className="pr-btn pr-btn-danger"
                disabled={!selected.size}
                onClick={() => setConfirming(true)}
              >
                Remove from demonstration ({selected.size})
              </button>
            )}
          </div>
          <div
            className="pr-grid max-h-[60vh] overflow-y-auto p-1"
            style={{ "--thumb": `${density}px` } as React.CSSProperties}
          >
            {items.map((item, i) => (
              <MediaTile
                key={item.id}
                item={item}
                index={i}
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
          <div className="flex flex-wrap justify-end gap-2">
            <button
              className="pr-btn pr-btn-gold"
              disabled={uploads.jobs.some((j) => !j.error)}
              onClick={() => setStep("review")}
            >
              Done: review in batches
            </button>
          </div>
        </>
      )}

      <MediaPreview item={preview} onClose={() => setPreview(null)} />
      {confirming && (
        <Confirm
          title="Remove from demonstration?"
          message={`${selected.size} item(s) will be permanently deleted from the server.`}
          confirm="Delete"
          onClose={() => setConfirming(false)}
          onConfirm={() =>
            act(async () => {
              await api(`rooms/${code}/media/remove`, { ids: [...selected] });
              setSelected(new Set());
              setSelecting(false);
              await changed();
            }, "Deleted")
          }
        />
      )}
    </Card>
  );
}
