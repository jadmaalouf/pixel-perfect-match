import type { ButtonHTMLAttributes, ReactNode } from "react";

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "bg-[#c8f135] text-[#14150f] hover:bg-[#d4f75c] focus-visible:outline-[#14150f] shadow-sm",
  secondary:
    "bg-white text-[#14150f] border border-[#14150f]/15 hover:border-[#14150f]/40 hover:bg-white",
  ghost: "bg-transparent text-[#14150f]/75 hover:text-[#14150f] hover:bg-[#14150f]/5",
  danger: "bg-[#b4362a] text-white hover:bg-[#c44336]",
};

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: "sm" | "md" | "lg";
};

export function Button({
  variant = "secondary",
  size = "md",
  className = "",
  ...props
}: ButtonProps) {
  const sizing =
    size === "sm"
      ? "px-3 py-1.5 text-[13px] rounded-lg"
      : size === "lg"
        ? "px-6 py-3 text-[15px] rounded-xl"
        : "px-4 py-2 text-sm rounded-lg";
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-2 font-medium tracking-[-0.01em] transition-colors disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${sizing} ${VARIANTS[variant]} ${className}`}
    />
  );
}

export function Chip({
  active,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean; children: ReactNode }) {
  return (
    <button
      {...props}
      className={`rounded-full border px-3 py-1.5 text-[12.5px] font-medium transition-colors ${
        active
          ? "border-[#14150f] bg-[#14150f] text-[#f7f7f2]"
          : "border-[#14150f]/15 bg-white text-[#14150f]/75 hover:border-[#14150f]/40"
      }`}
    >
      {children}
    </button>
  );
}

export function Sheet({
  title,
  subtitle,
  onClose,
  children,
  footer,
  wide = false,
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
}) {
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-[#14150f]/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-6">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-2xl border border-[#14150f]/10 bg-[#fbfbf7] shadow-2xl sm:rounded-2xl ${
          wide ? "sm:max-w-3xl" : "sm:max-w-lg"
        }`}
      >
        <header className="flex items-start justify-between gap-4 border-b border-[#14150f]/10 px-5 py-4">
          <div>
            <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-[#14150f]">{title}</h2>
            {subtitle ? <p className="mt-0.5 text-[12.5px] text-[#14150f]/60">{subtitle}</p> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="-mr-1 -mt-1 rounded-lg p-1.5 text-[#14150f]/50 transition-colors hover:bg-[#14150f]/5 hover:text-[#14150f]"
          >
            <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
              <path
                d="M5 5l10 10M15 5L5 15"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                fill="none"
              />
            </svg>
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer ? (
          <footer className="border-t border-[#14150f]/10 px-5 py-3.5">{footer}</footer>
        ) : null}
      </div>
    </div>
  );
}

export function Money({ cents, className = "" }: { cents: number; className?: string }) {
  return <span className={`tabular-nums ${className}`}>${(cents / 100).toFixed(2)}</span>;
}

export function Toggle({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
  description?: string;
}) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 py-2.5">
      <span>
        <span className="block text-sm font-medium text-[#14150f]">{label}</span>
        {description ? (
          <span className="mt-0.5 block text-[12px] leading-snug text-[#14150f]/55">
            {description}
          </span>
        ) : null}
      </span>
      <span className="relative mt-0.5 inline-flex shrink-0">
        <input
          type="checkbox"
          className="peer sr-only"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
        />
        <span className="h-6 w-11 rounded-full bg-[#14150f]/15 transition-colors peer-checked:bg-[#4f7d31] peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#14150f]" />
        <span className="pointer-events-none absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
      </span>
    </label>
  );
}
