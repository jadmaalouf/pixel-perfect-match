// Original, fictional demonstration media drawn on the spot, so the app can be
// tried without touching anyone's personal files.
const SCENES = ["🏔️", "🏖️", "🌆", "🚲", "🎈", "🍕", "🐈", "🚀", "🌵", "⛵", "🎸", "🌷"];

function draw(context: CanvasRenderingContext2D, seed: number, frame = 0) {
  const { width, height } = context.canvas;
  const hue = (seed * 137) % 360;
  const gradient = context.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, `hsl(${hue} 80% 45%)`);
  gradient.addColorStop(1, `hsl(${(hue + 80) % 360} 80% 30%)`);
  context.fillStyle = gradient;
  context.fillRect(0, 0, width, height);
  for (let i = 0; i < 7; i++) {
    context.fillStyle = `hsl(${(hue + i * 47) % 360} 90% 70% / 0.35)`;
    context.beginPath();
    context.arc(
      (seed * (i + 3) * 53 + frame * 6) % width,
      (seed * (i + 7) * 31) % height,
      width / 14 + i * 4,
      0,
      7,
    );
    context.fill();
  }
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.font = `${height / 2.4}px serif`;
  context.fillText(SCENES[seed % SCENES.length]!, width / 2 + Math.sin(frame / 6) * 40, height / 2);
  context.fillStyle = "white";
  context.font = `bold ${height / 16}px sans-serif`;
  context.fillText(`FICTIONAL SAMPLE #${seed % 10000}`, width / 2, height * 0.9);
}

function canvas(width: number, height: number) {
  const element = document.createElement("canvas");
  element.width = width;
  element.height = height;
  return element;
}

function photo(seed: number) {
  const element = canvas(1200, 900);
  draw(element.getContext("2d")!, seed);
  return new Promise<File>((resolve) =>
    element.toBlob(
      (blob) => resolve(new File([blob!], `sample-${seed}.png`, { type: "image/png" })),
      "image/png",
    ),
  );
}

async function video(seed: number): Promise<File | undefined> {
  const element = canvas(640, 480);
  const context = element.getContext("2d")!;
  const type = ["video/webm", "video/mp4"].find(
    (t) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(t),
  );
  if (!type) return undefined;
  draw(context, seed);
  const recorder = new MediaRecorder(element.captureStream(20), { mimeType: type });
  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => chunks.push(e.data);
  const stopped = new Promise((resolve) => (recorder.onstop = resolve));
  let frame = 0;
  const timer = setInterval(() => draw(context, seed, frame++), 50);
  recorder.start();
  await new Promise((resolve) => setTimeout(resolve, 3000));
  clearInterval(timer);
  recorder.stop();
  await stopped;
  return new File(chunks, `sample-${seed}.${type.split("/")[1]}`, { type });
}

export async function makeSamples() {
  const base = Math.floor(Math.random() * 1_000_000);
  const files = await Promise.all([0, 1, 2, 3, 4].map((i) => photo(base + i)));
  const clip = await video(base + 5);
  return clip ? [...files, clip] : files;
}
