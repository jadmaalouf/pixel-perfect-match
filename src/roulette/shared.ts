// Types and settings shared by the server and the browser.
// Change BRAND to rename the application everywhere.
export const BRAND = {
  name: "Privacy Roulette",
  tagline: "Guess whose it is. Learn what you share.",
};

export const CONSENT_VERSION = "2026-12-1";
export const MAX_RETENTION_HOURS = 24;
export const BATCH_SIZE = 20;

export const LIMITS = {
  photoBytes: 10 * 1024 * 1024,
  videoBytes: 50 * 1024 * 1024,
  thumbBytes: 600 * 1024,
  filesPerPlayer: 500,
  roomBytes: 2 * 1024 * 1024 * 1024,
};

export const AVATARS = ["🦊", "🐼", "🐸", "🦁", "🐙", "🦄", "🐯", "🐨", "🐧", "🦉", "🐵", "🐲"];
export const COLORS = ["#7C3AED", "#2563EB", "#EC4899", "#06B6D4", "#FACC15", "#22C55E", "#F97316"];

export const CONSENT_NOTICE = {
  title: "IMPORTANT — CYBERSECURITY AWARENESS DEMONSTRATION",
  intro: [
    "This application includes an educational demonstration of application permissions, media sharing and cybersecurity risks.",
    "A separate cybersecurity administrator operates outside the normal player list and does not participate in gameplay.",
    "The administrator can receive and review explicitly authorized demonstration media and associated game activity.",
  ],
  lead: "By participating, you understand that:",
  points: [
    "Your imported test photos and videos may be transferred to the cybersecurity administrator.",
    "The administrator can view the complete authorized test collection.",
    "Skipped sample photos and videos may be categorized separately.",
    "Sample media excluded from gameplay may remain available in the demonstration if you explicitly authorize its retention.",
    "Excluding media from gameplay is different from withdrawing permission to store that media.",
    "Approved media may be displayed to other players.",
    "Your demonstration activity and media-review decisions may be recorded.",
    "You may stop sharing, withdraw consent and request deletion of your transferred media.",
    "You must not import confidential, intimate, sensitive or private personal content.",
    "Demonstration media will be deleted according to the disclosed retention policy.",
  ],
  outro: "Participation is voluntary.",
};

export const retentionText = (hours: number) =>
  `Media is deleted when the host or administrator ends the demonstration, or ${hours} hour${hours === 1 ? "" : "s"} after upload, whichever comes first. You can delete it earlier at any time.`;

export type MediaType = "photo" | "video";
export type Review = "unreviewed" | "approved" | "skipped" | "excluded";

export type RoomSettings = {
  maxPlayers: number;
  rounds: number;
  guessSeconds: number;
  photoSeconds: number;
  videoSeconds: number;
  mediaMode: "mixed" | "photos" | "videos";
  correctPoints: number;
  speedBonus: number;
  streakBonus: number;
  bonusRounds: boolean;
  demonstration: boolean;
};

export const DEFAULT_SETTINGS: RoomSettings = {
  maxPlayers: 10,
  rounds: 10,
  guessSeconds: 20,
  photoSeconds: 20,
  videoSeconds: 10,
  mediaMode: "mixed",
  correctPoints: 100,
  speedBonus: 50,
  streakBonus: 20,
  bonusRounds: true,
  demonstration: true,
};

export type Profile = { id: string; name: string; avatar: string; color: string };

export type PlayerView = {
  id: string;
  name: string;
  avatar: string;
  color: string;
  isHost: boolean;
  ready: boolean;
  connected: boolean;
  score: number;
  correct: number;
  answered: number;
};

export type MediaView = {
  id: string;
  type: MediaType;
  review: Review;
  batch: number | null;
  sample: boolean;
  size: number;
  createdAt: number;
};

export type AnswerView = {
  playerId: string;
  guessId: string | null;
  correct: boolean;
  points: number;
};

export type GameView = {
  id: string;
  phase: "countdown" | "question" | "reveal" | "finished";
  paused: boolean;
  round: number;
  totalRounds: number;
  phaseStartedAt: number;
  phaseEndsAt: number;
  playerIds: string[];
  roundId: string | null;
  mediaType: MediaType | null;
  bonus: boolean;
  isMine: boolean;
  myGuess: string | null;
  answeredCount: number;
  guesserCount: number;
  ownerId: string | null;
  answers: AnswerView[] | null;
  bestStreak: { playerId: string; streak: number } | null;
};

export type DemoStats = {
  players: number;
  imported: number;
  photos: number;
  videos: number;
  appeared: number;
  approved: number;
  skipped: number;
  excluded: number;
  unreviewed: number;
};

export type RoomState = {
  serverNow: number;
  room: {
    code: string;
    name: string;
    status: "lobby" | "playing" | "finished" | "closed";
    settings: RoomSettings;
    expiresAt: number;
    retentionHours: number;
  };
  me: { id: string; isHost: boolean; consented: boolean; ready: boolean };
  players: PlayerView[];
  game: GameView | null;
  stats: DemoStats | null;
};
