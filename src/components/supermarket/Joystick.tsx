import { useRef, useState, type PointerEvent } from "react";

const RADIUS = 44;

/** On-screen movement joystick for touch devices. Reports a -1..1 vector. */
export function Joystick({ onChange }: { onChange: (x: number, y: number) => void }) {
  const padRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });

  const update = (event: PointerEvent<HTMLDivElement>) => {
    const pad = padRef.current;
    if (!pad) return;
    const rect = pad.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = event.clientX - cx;
    let dy = event.clientY - cy;
    const distance = Math.hypot(dx, dy);
    if (distance > RADIUS) {
      dx = (dx / distance) * RADIUS;
      dy = (dy / distance) * RADIUS;
    }
    setKnob({ x: dx, y: dy });
    onChange(dx / RADIUS, dy / RADIUS);
  };

  const stop = () => {
    activeRef.current = null;
    setKnob({ x: 0, y: 0 });
    onChange(0, 0);
  };

  return (
    <div
      ref={padRef}
      role="application"
      aria-label="Move"
      className="relative h-28 w-28 touch-none select-none rounded-full border border-white/25 bg-[#14150f]/35 backdrop-blur-sm"
      onPointerDown={(event) => {
        activeRef.current = event.pointerId;
        event.currentTarget.setPointerCapture(event.pointerId);
        update(event);
      }}
      onPointerMove={(event) => {
        if (activeRef.current !== event.pointerId) return;
        update(event);
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onLostPointerCapture={stop}
    >
      <span className="pointer-events-none absolute inset-0 grid place-items-center">
        <span className="h-[1px] w-8 bg-white/20" />
        <span className="absolute h-8 w-[1px] bg-white/20" />
      </span>
      <span
        className="pointer-events-none absolute left-1/2 top-1/2 h-11 w-11 rounded-full bg-white/85 shadow-lg"
        style={{ transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))` }}
      />
    </div>
  );
}
