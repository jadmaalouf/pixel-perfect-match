import { Volume2, VolumeX } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Modal } from "../ui";

type Props = {
  roundId: string;
  type: "photo" | "video";
  hidden: boolean;
  paused: boolean;
  /** Seconds since the round started, on the server's clock. */
  elapsed: () => number;
  clipSeconds: number;
};

export function RoundMedia({ roundId, type, hidden, paused, elapsed, clipSeconds }: Props) {
  const src = `/api/rounds/${roundId}/media`;
  const video = useRef<HTMLVideoElement>(null);
  const [zoom, setZoom] = useState(false);
  const [muted, setMuted] = useState(true);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  const [progress, setProgress] = useState(0);

  const clip = () => {
    const duration = video.current?.duration;
    return duration && Number.isFinite(duration) ? Math.min(duration, clipSeconds) : clipSeconds;
  };

  useEffect(() => {
    const element = video.current;
    if (!element) return;
    if (paused) element.pause();
    else {
      element.currentTime = elapsed() % clip();
      element.play().catch(() => undefined);
    }
    // Resynchronize only when the round or pause state changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paused, roundId, status]);

  if (type === "photo") {
    if (hidden) {
      return (
        <div className="pr-solid grid h-64 place-items-center rounded-3xl text-center">
          Photo hidden. Make your guess!
        </div>
      );
    }
    return (
      <>
        <button
          className="pr-pop block min-h-64 w-full cursor-zoom-in"
          onClick={() => setZoom(true)}
          aria-label="Zoom photo"
        >
          <img
            src={src}
            alt="Mystery photo"
            className="mx-auto max-h-[52vh] w-full rounded-3xl object-contain"
          />
        </button>
        <Modal open={zoom} onClose={() => setZoom(false)} title="Zoom" wide>
          <div className="max-h-[75vh] overflow-auto">
            <img src={src} alt="Mystery photo, enlarged" className="w-[200%] max-w-none" />
          </div>
        </Modal>
      </>
    );
  }

  return (
    <div className="pr-pop relative">
      <video
        ref={video}
        src={src}
        muted={muted}
        playsInline
        preload="auto"
        className="mx-auto max-h-[52vh] w-full rounded-3xl bg-black"
        onCanPlay={() => setStatus("ready")}
        onError={() => setStatus("failed")}
        onTimeUpdate={(e) => {
          const element = e.currentTarget;
          if (element.currentTime >= clip()) element.currentTime = 0;
          setProgress(element.currentTime / clip());
        }}
        onEnded={(e) => {
          e.currentTarget.currentTime = 0;
          e.currentTarget.play().catch(() => undefined);
        }}
      />
      {status !== "ready" && (
        <p role="status" className="absolute inset-0 grid place-items-center text-white">
          {status === "loading" ? "Loading video…" : "This device can't play this video format."}
        </p>
      )}
      <progress
        className="h-2 w-full accent-[#ec4899]"
        value={progress}
        max={1}
        aria-label="Video progress"
      />
      <div className="flex gap-2">
        <button className="pr-btn" onClick={() => setMuted(!muted)}>
          {muted ? (
            <VolumeX className="size-4" aria-hidden />
          ) : (
            <Volume2 className="size-4" aria-hidden />
          )}
          {muted ? "Unmute" : "Mute"}
        </button>
        <button
          className="pr-btn"
          disabled={paused}
          onClick={() => {
            const element = video.current!;
            if (element.paused) element.play().catch(() => undefined);
            else element.pause();
          }}
        >
          Play / Pause
        </button>
      </div>
    </div>
  );
}
