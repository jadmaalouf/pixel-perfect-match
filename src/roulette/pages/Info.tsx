import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { useMe } from "../client";
import { Presentation } from "../Education";
import { Notice, PrivacyDetails } from "../Notice";
import { MAX_RETENTION_HOURS, retentionText, type DemoStats } from "../shared";
import { Card, Screen } from "../ui";

export function HowToPlay() {
  const steps = [
    ["Create or join", "The host creates a room and shares the code, link or QR code."],
    [
      "Read and agree",
      "Read the attention letter and confirm both statements. You can decline and leave.",
    ],
    ["Add sample media", "Import a few non-sensitive test files, or generate fictional samples."],
    ["Review", "Go through them in batches of 20: approve, skip, or exclude."],
    ["Get ready", "Confirm you're ready. The host starts when at least 2 players are."],
    [
      "Guess",
      "Pick who owns each photo or video before time runs out. Faster is worth more; streaks add a bonus.",
    ],
    [
      "Learn",
      "After the results, open the educational summary to see what was shared and what could be seen.",
    ],
  ];
  return (
    <Screen back>
      <h1 className="pr-title text-4xl font-black">How to play</h1>
      <ol className="flex flex-col gap-3">
        {steps.map(([title, text], i) => (
          <li
            key={title}
            className="pr-card pr-enter flex gap-4 p-4"
            style={{ animationDelay: `${i * 60}ms` }}
          >
            <span className="pr-title text-3xl font-black">{i + 1}</span>
            <div>
              <h2 className="font-extrabold">{title}</h2>
              <p className="pr-soft">{text}</p>
            </div>
          </li>
        ))}
      </ol>
      <Link to="/create" className="pr-btn pr-btn-primary">
        Create a game
      </Link>
    </Screen>
  );
}

const EXAMPLE: DemoStats = {
  players: 4,
  imported: 48,
  photos: 40,
  videos: 8,
  appeared: 10,
  approved: 30,
  skipped: 11,
  excluded: 7,
  unreviewed: 0,
};

export function Demonstration() {
  const me = useMe();
  const [presenting, setPresenting] = useState(false);
  return (
    <Screen back>
      <h1 className="pr-title text-4xl font-black">Cybersecurity demonstration</h1>
      <Card>
        <Notice retentionHours={me.data?.retentionHours ?? MAX_RETENTION_HOURS} />
      </Card>
      <button className="pr-btn pr-btn-pink" onClick={() => setPresenting(true)}>
        Preview the lesson (fictional example numbers)
      </button>
      <Link to="/admin" className="pr-btn">
        Administrator sign-in
      </Link>
      {presenting && <Presentation stats={EXAMPLE} onClose={() => setPresenting(false)} />}
    </Screen>
  );
}

export function Privacy() {
  const me = useMe();
  return (
    <Screen back>
      <h1 className="pr-title text-4xl font-black">Privacy information</h1>
      <Card>
        <PrivacyDetails />
      </Card>
      <Card>
        <h2 className="mb-2 font-extrabold">Retention</h2>
        <p>{retentionText(me.data?.retentionHours ?? MAX_RETENTION_HOURS)}</p>
      </Card>
      <p className="pr-soft">
        To manage what you shared in a room, open that room and choose Privacy.
      </p>
    </Screen>
  );
}
