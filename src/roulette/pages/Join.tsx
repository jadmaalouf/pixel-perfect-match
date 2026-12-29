import { useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { act, api } from "../client";
import { ProfileGate } from "../ProfileForm";
import { Card, Screen } from "../ui";

type Detector = { detect: (source: HTMLVideoElement) => Promise<{ rawValue: string }[]> };
const detectorClass = () =>
  (window as unknown as { BarcodeDetector?: new (o: { formats: string[] }) => Detector })
    .BarcodeDetector;

/** In-app QR reading where the browser supports it; phone cameras can open the link directly. */
function Scanner({ onCode }: { onCode: (code: string) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [on, setOn] = useState(false);
  const [supported, setSupported] = useState(false);
  useEffect(() => setSupported(Boolean(detectorClass())), []);

  useEffect(() => {
    if (!on) return;
    let stream: MediaStream | undefined;
    let timer: ReturnType<typeof setInterval>;
    let stopped = false;
    void act(async () => {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      if (stopped) return stream.getTracks().forEach((t) => t.stop());
      video.current!.srcObject = stream;
      await video.current!.play();
      const detector = new (detectorClass()!)({ formats: ["qr_code"] });
      timer = setInterval(async () => {
        const [found] = await detector.detect(video.current!).catch(() => []);
        const code = found?.rawValue.match(/[?&]code=([A-Z0-9]{6})/i)?.[1];
        if (code) {
          setOn(false);
          onCode(code.toUpperCase());
        }
      }, 400);
    });
    return () => {
      stopped = true;
      clearInterval(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [on, onCode]);

  if (!supported) {
    return (
      <p className="pr-soft text-sm">To join by QR code, scan it with your phone's camera app.</p>
    );
  }
  return (
    <div className="flex flex-col gap-2">
      <button type="button" className="pr-btn" onClick={() => setOn(!on)}>
        {on ? "Stop camera" : "Scan a QR code"}
      </button>
      {on && <video ref={video} muted playsInline className="rounded-2xl" />}
    </div>
  );
}

export function Join({ initialCode }: { initialCode: string }) {
  const navigate = useNavigate();
  const [code, setCode] = useState(initialCode);
  const [error, setError] = useState("");

  return (
    <Screen back>
      <h1 className="pr-title text-4xl font-black">Join a game</h1>
      <ProfileGate>
        <Card>
          <form
            className="flex flex-col gap-4"
            onSubmit={async (e) => {
              e.preventDefault();
              setError("");
              try {
                const joined = await api<{ code: string }>(
                  `rooms/${encodeURIComponent(code.trim())}/join`,
                  {},
                );
                await navigate({ to: "/room/$code", params: { code: joined.code } });
              } catch (failure) {
                setError(failure instanceof Error ? failure.message : "Could not join.");
              }
            }}
          >
            <label className="flex flex-col gap-1">
              <span>Room code</span>
              <input
                className="pr-input text-center !text-3xl font-black uppercase tracking-widest"
                value={code}
                maxLength={6}
                minLength={6}
                required
                autoComplete="off"
                onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
              />
            </label>
            {error && (
              <p role="alert" className="font-bold text-[#fb7185]">
                {error}
              </p>
            )}
            <button className="pr-btn pr-btn-primary text-lg">Join room</button>
            <Scanner onCode={setCode} />
          </form>
        </Card>
      </ProfileGate>
    </Screen>
  );
}
