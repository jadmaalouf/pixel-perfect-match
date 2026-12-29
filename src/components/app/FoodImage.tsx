import { useId } from "react";

import { cn } from "@/lib/utils";

/**
 * Caloryn food asset library.
 *
 * One consistent visual treatment for every food in the app: a soft neutral
 * tile, a light source from the top-left, layered gradients and a soft contact
 * shadow. The same `imageKey` always renders the identical artwork, so a
 * tomato looks the same in the pantry, a recipe and a scan result.
 * Unknown keys fall back to a neutral placeholder instead of a mismatched image.
 */

interface FoodImageProps {
  imageKey?: string | null;
  alt: string;
  className?: string;
  rounded?: "lg" | "xl" | "full" | "none";
}

type Shape =
  | "round"
  | "long"
  | "leaf"
  | "bowl"
  | "bread"
  | "bottle"
  | "jar"
  | "egg"
  | "meat"
  | "fish"
  | "cup"
  | "nuts"
  | "spice"
  | "cheese"
  | "butter"
  | "pizza"
  | "sandwich"
  | "pastry"
  | "placeholder";

interface Art {
  shape: Shape;
  color: string;
  dark?: string;
  accent?: string;
  leaf?: boolean;
}

const ART: Record<string, Art> = {
  tomato: { shape: "round", color: "#e2574c", dark: "#b83b34", accent: "#4f9b3c", leaf: true },
  cucumber: { shape: "long", color: "#7fb84a", dark: "#4f8a2c" },
  onion: { shape: "round", color: "#e8dcc9", dark: "#c2ad91", accent: "#8c9c5a" },
  garlic: { shape: "round", color: "#f2ece0", dark: "#d4c9b6", accent: "#c9b98f" },
  potato: { shape: "round", color: "#cfa870", dark: "#a37b46" },
  carrot: { shape: "long", color: "#d98a3c", dark: "#a9621f", accent: "#5f9b3f", leaf: true },
  zucchini: { shape: "long", color: "#6fa84b", dark: "#3f6f2a" },
  eggplant: { shape: "long", color: "#6a4a7c", dark: "#452c53", accent: "#5f9b3f", leaf: true },
  pepper: { shape: "round", color: "#d94f45", dark: "#a83229", accent: "#5f9b3f", leaf: true },
  cauliflower: { shape: "round", color: "#f0ecdf", dark: "#cfc7b3", accent: "#8aa85e" },
  pumpkin: { shape: "round", color: "#d98a3c", dark: "#a9621f", accent: "#5f9b3f", leaf: true },
  greens: { shape: "leaf", color: "#4f9b3c", dark: "#2f6b23" },
  lettuce: { shape: "leaf", color: "#7fbf4a", dark: "#4b8a2b" },
  herb: { shape: "leaf", color: "#3f8f3a", dark: "#276124" },
  zaatar: { shape: "spice", color: "#5f8a3a", dark: "#3d6224", accent: "#c9b98f" },
  citrus: { shape: "round", color: "#e8c33c", dark: "#b99a1e", accent: "#f6e6a0" },
  apple: { shape: "round", color: "#c94a3f", dark: "#94302a", accent: "#5f9b3f", leaf: true },
  banana: { shape: "long", color: "#e8c94a", dark: "#bfa22a", accent: "#8a7a2a" },
  grapes: { shape: "round", color: "#7a4a8c", dark: "#4f2c5c", accent: "#5f9b3f", leaf: true },
  berry: { shape: "round", color: "#cf3f4a", dark: "#97232c", accent: "#5f9b3f", leaf: true },
  pomegranate: { shape: "round", color: "#b83a44", dark: "#87232c", accent: "#5f9b3f", leaf: true },
  melon: { shape: "round", color: "#6fa84b", dark: "#3f6f2a", accent: "#e2645c" },
  fig: { shape: "round", color: "#7a4a6a", dark: "#4f2c44", accent: "#5f9b3f", leaf: true },
  dates: { shape: "long", color: "#7a4a2a", dark: "#4f2c14" },
  avocado: { shape: "round", color: "#4f8a3a", dark: "#2f5c22", accent: "#d9d06a" },
  grain: { shape: "bowl", color: "#d9c08a", dark: "#b39a63", accent: "#f0e6cc" },
  rice: { shape: "bowl", color: "#f0ece0", dark: "#cfc7b3", accent: "#ffffff" },
  oats: { shape: "bowl", color: "#dcc9a0", dark: "#b39a63", accent: "#f0e6cc" },
  flour: { shape: "jar", color: "#f2ece0", dark: "#cfc7b3", accent: "#b39a63" },
  pasta: { shape: "bowl", color: "#e8cf8a", dark: "#bfa256", accent: "#f6e8c0" },
  bread: { shape: "bread", color: "#d9a85f", dark: "#a8763a", accent: "#f0dcb0" },
  flatbread: { shape: "bread", color: "#e2b878", dark: "#b3853f", accent: "#f6e6c4" },
  pastry: { shape: "pastry", color: "#e0b271", dark: "#b3853f", accent: "#f6e6c4" },
  legumes: { shape: "bowl", color: "#c2a05a", dark: "#8f6f33", accent: "#e8d9a8" },
  chickpeas: { shape: "bowl", color: "#d9c48a", dark: "#a89058", accent: "#f0e6cc" },
  beans: { shape: "bowl", color: "#9a5a44", dark: "#6a3428", accent: "#d9b9a8" },
  yogurt: { shape: "bowl", color: "#f4f2ea", dark: "#d6d2c4", accent: "#ffffff" },
  cream: { shape: "bowl", color: "#f6f0e0", dark: "#ddd2b8", accent: "#ffffff" },
  milk: { shape: "bottle", color: "#f6f4ee", dark: "#d6d2c4", accent: "#cfe3f0" },
  cheese: { shape: "cheese", color: "#f0d98a", dark: "#c9ae56", accent: "#f8ecc0" },
  butter: { shape: "butter", color: "#f2e2a8", dark: "#cdb871", accent: "#f8f0cc" },
  egg: { shape: "egg", color: "#f6f0e0", dark: "#d6cbb2", accent: "#e8b23c" },
  meat: { shape: "meat", color: "#b85a4a", dark: "#8a3a2c", accent: "#e0a090" },
  grilled: { shape: "meat", color: "#a8543c", dark: "#74301f", accent: "#d99a70" },
  chicken: { shape: "meat", color: "#e0b58a", dark: "#b3875a", accent: "#f2d6b8" },
  fish: { shape: "fish", color: "#8fb3c2", dark: "#5c8494", accent: "#d6e6ec" },
  shrimp: { shape: "fish", color: "#e0997a", dark: "#b3654a", accent: "#f6d0bc" },
  oil: { shape: "bottle", color: "#e8d98a", dark: "#c2b060", accent: "#5f9b3f" },
  tahini: { shape: "jar", color: "#dcc48a", dark: "#b39a63", accent: "#f0e6cc" },
  paste: { shape: "jar", color: "#b8443c", dark: "#8a2a24", accent: "#d96a5c" },
  jar: { shape: "jar", color: "#c9a86a", dark: "#a0803f", accent: "#e8d6a8" },
  honey: { shape: "jar", color: "#d9a63c", dark: "#a87a1e", accent: "#f2d98a" },
  sugar: { shape: "jar", color: "#f6f2e8", dark: "#d6d0c0", accent: "#ffffff" },
  salt: { shape: "jar", color: "#f8f8f4", dark: "#dcdcd4", accent: "#ffffff" },
  spice: { shape: "spice", color: "#b85a2a", dark: "#8a3a14", accent: "#e0a070" },
  nuts: { shape: "nuts", color: "#c9a06a", dark: "#96703f", accent: "#e8d0a8" },
  sesame: { shape: "nuts", color: "#e8dcc0", dark: "#c2b492", accent: "#f6f0e0" },
  coffee: { shape: "cup", color: "#6a4a34", dark: "#3f2a1a", accent: "#d9c0a0" },
  tea: { shape: "cup", color: "#b8763c", dark: "#8a4f1e", accent: "#e0b88a" },
  juice: { shape: "cup", color: "#e2a83c", dark: "#b87a1e", accent: "#f6d98a" },
  sweet: { shape: "pastry", color: "#d9a86a", dark: "#a87a3c", accent: "#f6e0b8" },
  dip: { shape: "bowl", color: "#e8dcc0", dark: "#c2b492", accent: "#8aa85e" },
  salad: { shape: "bowl", color: "#6fa84b", dark: "#3f6f2a", accent: "#d94f45" },
  soup: { shape: "bowl", color: "#d9923c", dark: "#a8621e", accent: "#f0c88a" },
  bowl: { shape: "bowl", color: "#d9c08a", dark: "#a89058", accent: "#8aa85e" },
  stew: { shape: "bowl", color: "#b8703c", dark: "#8a4a1e", accent: "#d9a86a" },
  pizza: { shape: "pizza", color: "#e2b878", dark: "#b3853f", accent: "#c94a3f" },
  sandwich: { shape: "sandwich", color: "#e2b878", dark: "#b3853f", accent: "#7fbf4a" },
  produce: { shape: "leaf", color: "#6fa84b", dark: "#3f6f2a" },
  water: { shape: "cup", color: "#cfe3f0", dark: "#9fbccd", accent: "#eef6fa" },
};

export function FoodImage({ imageKey, alt, className, rounded = "xl" }: FoodImageProps) {
  const raw = useId().replace(/[:]/g, "");
  const art = ART[(imageKey ?? "").toLowerCase()] ?? ART["produce"];
  const g = (name: string) => `cal-${name}-${raw}`;
  const shape = art?.shape ?? "placeholder";
  const color = art?.color ?? "#cfd8c8";
  const dark = art?.dark ?? "#a8b4a0";
  const accent = art?.accent ?? "#e8efe2";

  const radius =
    rounded === "full"
      ? "9999px"
      : rounded === "none"
        ? "0"
        : rounded === "lg"
          ? "0.75rem"
          : "1rem";

  return (
    <div
      role="img"
      aria-label={alt}
      className={cn("relative isolate overflow-hidden bg-[#f5f7f1]", className)}
      style={{ borderRadius: radius }}
    >
      <svg viewBox="0 0 100 100" className="h-full w-full" aria-hidden="true">
        <defs>
          <radialGradient id={g("bg")} cx="30%" cy="22%" r="85%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#eef2e8" />
          </radialGradient>
          <linearGradient id={g("body")} x1="22%" y1="8%" x2="82%" y2="96%">
            <stop offset="0%" stopColor={color} />
            <stop offset="58%" stopColor={color} />
            <stop offset="100%" stopColor={dark} />
          </linearGradient>
          <linearGradient id={g("dark")} x1="20%" y1="10%" x2="80%" y2="95%">
            <stop offset="0%" stopColor={dark} />
            <stop offset="100%" stopColor={dark} stopOpacity="0.82" />
          </linearGradient>
          <linearGradient id={g("accent")} x1="25%" y1="15%" x2="75%" y2="90%">
            <stop offset="0%" stopColor={accent} />
            <stop offset="100%" stopColor={dark} />
          </linearGradient>
          <radialGradient id={g("shadow")} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#1b2a18" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#1b2a18" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={g("rim")} x1="10%" y1="0%" x2="90%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#e2e6dc" />
          </linearGradient>
        </defs>

        <rect width="100" height="100" fill={`url(#${g("bg")})`} />
        <ellipse cx="50" cy="84" rx="30" ry="7" fill={`url(#${g("shadow")})`} />

        {shape === "round" && (
          <g>
            <circle cx="50" cy="52" r="26" fill={`url(#${g("body")})`} />
            <ellipse
              cx="40"
              cy="41"
              rx="9"
              ry="6.5"
              fill="#ffffff"
              opacity="0.35"
              transform="rotate(-24 40 41)"
            />
            {art?.leaf && (
              <>
                <path d="M50 27c0-6 4-10 9-11 0 6-3 10-9 11z" fill={`url(#${g("accent")})`} />
                <path d="M50 27c-1-5-4-8-8-9 0 5 3 8 8 9z" fill={dark} opacity="0.75" />
                <path d="M50 26v6" stroke={dark} strokeWidth="2" strokeLinecap="round" />
              </>
            )}
            {art?.accent && !art?.leaf && (
              <circle cx="50" cy="26" r="3.4" fill={accent} opacity="0.9" />
            )}
          </g>
        )}

        {shape === "long" && (
          <g transform="rotate(-28 50 52)">
            <rect x="34" y="18" width="32" height="62" rx="16" fill={`url(#${g("body")})`} />
            <rect x="41" y="26" width="7" height="36" rx="3.5" fill="#ffffff" opacity="0.3" />
            {art?.leaf && (
              <path d="M50 18c-6-2-9-7-8-12 6 1 9 6 8 12z" fill={`url(#${g("accent")})`} />
            )}
          </g>
        )}

        {shape === "leaf" && (
          <g>
            <path
              d="M50 82c-20-8-28-24-24-40 3-13 15-22 28-24 6 12 8 26 2 38-4 9-3 17-6 26z"
              fill={`url(#${g("body")})`}
            />
            <path
              d="M50 82c-2-16-1-32 6-46"
              stroke={dark}
              strokeWidth="2.4"
              fill="none"
              strokeLinecap="round"
            />
            <path d="M50 58c-7-3-11-8-12-14 6 1 11 6 12 14z" fill={dark} opacity="0.55" />
            <path d="M52 44c6-3 9-8 9-14-6 2-9 7-9 14z" fill="#ffffff" opacity="0.28" />
          </g>
        )}

        {shape === "bowl" && (
          <g>
            <ellipse cx="50" cy="52" rx="31" ry="9" fill={`url(#${g("body")})`} />
            <path d="M19 52c0 17 14 27 31 27s31-10 31-27z" fill={`url(#${g("rim")})`} />
            <path d="M23 58c2 13 13 20 27 20s25-7 27-20z" fill="#ffffff" opacity="0.35" />
            <ellipse cx="50" cy="51" rx="27" ry="7" fill={`url(#${g("body")})`} />
            <ellipse cx="44" cy="49" rx="12" ry="3.6" fill={accent} opacity="0.85" />
            <circle cx="58" cy="50" r="2.6" fill="#ffffff" opacity="0.5" />
          </g>
        )}

        {shape === "bread" && (
          <g>
            <ellipse cx="50" cy="58" rx="32" ry="20" fill={`url(#${g("body")})`} />
            <ellipse cx="50" cy="54" rx="26" ry="15" fill={accent} opacity="0.55" />
            <path
              d="M32 50c6-4 12-5 18-5s12 1 18 5"
              stroke={dark}
              strokeWidth="2"
              fill="none"
              opacity="0.5"
            />
            <ellipse cx="40" cy="46" rx="7" ry="3.4" fill="#ffffff" opacity="0.35" />
          </g>
        )}

        {shape === "bottle" && (
          <g>
            <rect x="38" y="30" width="24" height="52" rx="9" fill={`url(#${g("body")})`} />
            <rect x="44" y="14" width="12" height="18" rx="4" fill={dark} />
            <rect x="43" y="11" width="14" height="6" rx="3" fill={accent} />
            <rect x="43" y="42" width="6" height="28" rx="3" fill="#ffffff" opacity="0.35" />
            <rect x="42" y="50" width="16" height="12" rx="3" fill="#ffffff" opacity="0.55" />
          </g>
        )}

        {shape === "jar" && (
          <g>
            <rect x="32" y="34" width="36" height="46" rx="8" fill={`url(#${g("body")})`} />
            <rect x="30" y="26" width="40" height="10" rx="4" fill={`url(#${g("rim")})`} />
            <rect x="37" y="44" width="7" height="26" rx="3.5" fill="#ffffff" opacity="0.32" />
            <rect x="42" y="54" width="18" height="12" rx="3" fill="#ffffff" opacity="0.5" />
          </g>
        )}

        {shape === "egg" && (
          <g>
            <path
              d="M50 22c13 0 22 17 22 30 0 13-10 22-22 22s-22-9-22-22c0-13 9-30 22-30z"
              fill={`url(#${g("body")})`}
            />
            <circle cx="50" cy="54" r="10" fill={`url(#${g("accent")})`} />
            <ellipse
              cx="42"
              cy="38"
              rx="6"
              ry="8"
              fill="#ffffff"
              opacity="0.4"
              transform="rotate(-18 42 38)"
            />
          </g>
        )}

        {shape === "meat" && (
          <g>
            <path
              d="M28 62c-6-10-2-24 10-30 13-6 27-1 32 10 5 12-2 24-14 28-11 4-23 1-28-8z"
              fill={`url(#${g("body")})`}
            />
            <path
              d="M36 56c-3-6 0-14 7-18"
              stroke={accent}
              strokeWidth="3"
              fill="none"
              opacity="0.65"
              strokeLinecap="round"
            />
            <path
              d="M48 60c-2-5 0-10 5-13"
              stroke={accent}
              strokeWidth="3"
              fill="none"
              opacity="0.5"
              strokeLinecap="round"
            />
            <ellipse
              cx="40"
              cy="42"
              rx="7"
              ry="4"
              fill="#ffffff"
              opacity="0.22"
              transform="rotate(-20 40 42)"
            />
          </g>
        )}

        {shape === "fish" && (
          <g>
            <path
              d="M24 52c9-13 26-19 40-13 6 2 9 6 12 11-3 5-6 9-12 11-14 6-31 0-40-9z"
              fill={`url(#${g("body")})`}
            />
            <path d="M76 50l12-10v24z" fill={dark} />
            <circle cx="38" cy="47" r="2.6" fill="#1b1f1b" opacity="0.7" />
            <path
              d="M46 46c8-2 15-1 20 2"
              stroke={accent}
              strokeWidth="2.4"
              fill="none"
              opacity="0.7"
              strokeLinecap="round"
            />
          </g>
        )}

        {shape === "cup" && (
          <g>
            <path d="M32 32h36l-4 40a8 8 0 0 1-8 7H44a8 8 0 0 1-8-7z" fill={`url(#${g("rim")})`} />
            <path d="M36 46h28l-3 26a5 5 0 0 1-5 4H44a5 5 0 0 1-5-4z" fill={`url(#${g("body")})`} />
            <ellipse cx="50" cy="46" rx="14" ry="4" fill={accent} opacity="0.9" />
            <rect x="38" y="54" width="5" height="18" rx="2.5" fill="#ffffff" opacity="0.35" />
            <path
              d="M69 46c8 0 8 12 0 12"
              stroke={`url(#${g("rim")})`}
              strokeWidth="4"
              fill="none"
            />
          </g>
        )}

        {shape === "nuts" && (
          <g>
            <ellipse cx="50" cy="64" rx="26" ry="10" fill={`url(#${g("shadow")})`} />
            <ellipse
              cx="38"
              cy="58"
              rx="10"
              ry="12"
              fill={`url(#${g("body")})`}
              transform="rotate(-18 38 58)"
            />
            <ellipse
              cx="58"
              cy="54"
              rx="10"
              ry="12"
              fill={`url(#${g("dark")})`}
              transform="rotate(14 58 54)"
            />
            <ellipse cx="49" cy="44" rx="9" ry="11" fill={`url(#${g("body")})`} />
            <path d="M49 34v20" stroke={accent} strokeWidth="1.6" opacity="0.6" />
            <ellipse cx="45" cy="40" rx="3" ry="4" fill="#ffffff" opacity="0.3" />
          </g>
        )}

        {shape === "spice" && (
          <g>
            <ellipse cx="50" cy="62" rx="24" ry="9" fill={dark} opacity="0.25" />
            <path d="M26 62c0-12 11-20 24-20s24 8 24 20z" fill={`url(#${g("body")})`} />
            <path d="M30 58c3-8 11-13 20-13s17 5 20 13z" fill={accent} opacity="0.55" />
            <ellipse cx="42" cy="50" rx="7" ry="3" fill="#ffffff" opacity="0.3" />
          </g>
        )}

        {shape === "cheese" && (
          <g>
            <path d="M28 62l24-26 22 12-22 26z" fill={`url(#${g("body")})`} />
            <path d="M28 62l22-12 24 12-22 12z" fill={`url(#${g("rim")})`} />
            <circle cx="42" cy="58" r="3" fill={accent} opacity="0.85" />
            <circle cx="54" cy="62" r="2.4" fill={accent} opacity="0.7" />
          </g>
        )}

        {shape === "butter" && (
          <g>
            <path d="M28 54h32l12 8-32 12-12-8z" fill={`url(#${g("body")})`} />
            <path d="M28 54l12 8v10l-12-8z" fill={dark} opacity="0.85" />
            <path d="M40 62l32-12v10l-32 12z" fill={accent} opacity="0.9" />
            <path
              d="M44 52h20"
              stroke="#ffffff"
              strokeWidth="2"
              opacity="0.5"
              strokeLinecap="round"
            />
          </g>
        )}

        {shape === "pizza" && (
          <g>
            <path d="M50 18l28 58-28-10-28 10z" fill={`url(#${g("body")})`} />
            <path d="M50 26l21 44-21-8-21 8z" fill={accent} opacity="0.85" />
            <circle cx="50" cy="46" r="4" fill={dark} opacity="0.6" />
            <circle cx="42" cy="60" r="3" fill={dark} opacity="0.5" />
            <circle cx="57" cy="58" r="3" fill={dark} opacity="0.5" />
          </g>
        )}

        {shape === "sandwich" && (
          <g>
            <path d="M24 42c8-8 44-8 52 0v8H24z" fill={`url(#${g("body")})`} />
            <rect x="24" y="50" width="52" height="10" fill={accent} />
            <path d="M24 60h52v4c-8 8-44 8-52 0z" fill={`url(#${g("body")})`} />
            <path d="M30 46h40" stroke={dark} strokeWidth="2" opacity="0.4" strokeLinecap="round" />
          </g>
        )}

        {shape === "pastry" && (
          <g>
            <path
              d="M28 60c0-14 10-24 22-24s22 10 22 24c0 8-10 12-22 12s-22-4-22-12z"
              fill={`url(#${g("body")})`}
            />
            <path
              d="M34 56c4-8 10-12 16-12s12 4 16 12"
              stroke={accent}
              strokeWidth="3"
              fill="none"
              opacity="0.8"
            />
            <circle cx="50" cy="44" r="3" fill={dark} opacity="0.5" />
            <ellipse cx="40" cy="52" rx="7" ry="3.4" fill="#ffffff" opacity="0.3" />
          </g>
        )}

        {shape === "placeholder" && (
          <g>
            <rect x="32" y="32" width="36" height="36" rx="10" fill="#e4e9de" />
            <path d="M50 42v12M44 48h12" stroke="#a8b4a0" strokeWidth="3" strokeLinecap="round" />
          </g>
        )}
      </svg>
    </div>
  );
}
