// Prepares a picked file in the browser: validation, photo re-encoding (which drops
// EXIF/GPS metadata), thumbnails, and an upload with progress and cancel.
import { ApiError } from "../client";
import { LIMITS } from "../shared";

export const ACCEPT =
  "image/jpeg,image/png,image/webp,image/heic,image/heif,video/mp4,video/quicktime,video/webm,.heic,.mov";

const toJpeg = (
  source: CanvasImageSource,
  width: number,
  height: number,
  max: number,
  quality: number,
) => {
  const scale = Math.min(1, max / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  canvas.getContext("2d")!.drawImage(source, 0, 0, canvas.width, canvas.height);
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Could not process this image."))),
      "image/jpeg",
      quality,
    ),
  );
};

async function preparePhoto(file: File) {
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error(
      /\.hei[cf]$/i.test(file.name)
        ? "This browser can't read HEIC. Choose a JPEG instead."
        : "This image is damaged or unsupported.",
    );
  });
  try {
    return {
      file: await toJpeg(bitmap, bitmap.width, bitmap.height, 1920, 0.85),
      thumb: await toJpeg(bitmap, bitmap.width, bitmap.height, 480, 0.72),
    };
  } finally {
    bitmap.close();
  }
}

async function prepareVideo(file: Blob) {
  const url = URL.createObjectURL(file);
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";
  try {
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(
        () => reject(new Error("This video took too long to read.")),
        15_000,
      );
      const done = () => {
        clearTimeout(timer);
        resolve();
      };
      video.onloadeddata = () => {
        video.onseeked = done;
        const target = Number.isFinite(video.duration) ? Math.min(0.2, video.duration / 2) : 0;
        if (target) video.currentTime = target;
        else done();
      };
      video.onerror = () => {
        clearTimeout(timer);
        reject(new Error("This video format can't be played in this browser."));
      };
      video.src = url;
    });
    return {
      file,
      thumb: await toJpeg(video, video.videoWidth || 320, video.videoHeight || 240, 480, 0.72),
    };
  } finally {
    video.removeAttribute("src");
    video.load();
    URL.revokeObjectURL(url);
  }
}

export async function prepare(file: File) {
  const video = file.type.startsWith("video/") || /\.(mp4|mov|webm)$/i.test(file.name);
  const image = file.type.startsWith("image/") || /\.(jpe?g|png|webp|hei[cf])$/i.test(file.name);
  if (!video && !image) throw new Error("Only photos and videos are accepted.");
  const limit = video ? LIMITS.videoBytes : LIMITS.photoBytes * 3;
  if (file.size > limit) throw new Error(`File is over the ${limit / 1024 / 1024} MB limit.`);
  return video ? prepareVideo(file) : preparePhoto(file);
}

export function send(
  code: string,
  data: { file: Blob; thumb: Blob },
  sample: boolean,
  onProgress: (fraction: number) => void,
  signal: AbortSignal,
) {
  return new Promise<{ duplicate: boolean }>((resolve, reject) => {
    const form = new FormData();
    form.set("file", data.file, "media");
    form.set("thumb", data.thumb, "thumb.jpg");
    if (sample) form.set("sample", "1");
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `/api/rooms/${code}/media`);
    xhr.setRequestHeader("x-pr", "1");
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    xhr.onload = () => {
      let body: { error?: string; duplicate?: boolean } = {};
      try {
        body = JSON.parse(xhr.responseText);
      } catch {
        // handled by the status check below
      }
      if (xhr.status === 200) resolve({ duplicate: Boolean(body.duplicate) });
      else reject(new ApiError(xhr.status, body.error ?? "Upload failed."));
    };
    xhr.onerror = () => reject(new ApiError(0, "Connection lost during upload."));
    xhr.onabort = () => reject(new ApiError(-1, "Cancelled."));
    signal.addEventListener("abort", () => xhr.abort());
    if (signal.aborted) return reject(new ApiError(-1, "Cancelled."));
    xhr.send(form);
  });
}
