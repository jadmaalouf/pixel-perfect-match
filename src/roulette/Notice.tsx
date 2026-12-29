import { CONSENT_NOTICE, retentionText } from "./shared";

export function Notice({ retentionHours }: { retentionHours: number }) {
  return (
    <div className="flex flex-col gap-3 text-base leading-relaxed">
      <h2 className="text-xl font-extrabold text-[#facc15] [.pr[data-theme=light]_&]:text-[#92400e]">
        {CONSENT_NOTICE.title}
      </h2>
      {CONSENT_NOTICE.intro.map((line) => (
        <p key={line}>{line}</p>
      ))}
      <p className="font-bold">{CONSENT_NOTICE.lead}</p>
      <ul className="list-disc space-y-2 pl-6">
        {CONSENT_NOTICE.points.map((point) => (
          <li key={point}>{point}</li>
        ))}
      </ul>
      <p className="font-bold">{CONSENT_NOTICE.outro}</p>
      <p>
        <strong>Retention:</strong> {retentionText(retentionHours)}
      </p>
    </div>
  );
}

export function PrivacyDetails() {
  return (
    <div className="flex flex-col gap-3 leading-relaxed">
      <p>
        <strong>What is collected:</strong> your nickname and avatar, the sample files you choose in
        the file picker, your review decisions, consent time, answers and scores. Nothing else on
        your device is read: no contacts, messages, passwords or location.
      </p>
      <p>
        <strong>Who sees it:</strong> other players see only approved media during rounds. The
        cybersecurity administrator sees everything you imported that you have not deleted,
        including skipped items and items you chose to keep when excluding them.
      </p>
      <p>
        <strong>File metadata:</strong> photos are re-encoded on your device, which removes embedded
        location. Location boxes are blanked in MP4 and MOV files. WebM files are stored as they
        are.
      </p>
      <p>
        <strong>Your controls:</strong> remove single items, withdraw consent (deletes all your
        media), or leave the room (also deletes it). Deleted files are removed from the server, not
        just hidden.
      </p>
    </div>
  );
}
