import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { act, api } from "../client";
import { Notice, PrivacyDetails } from "../Notice";
import { setPrefs } from "../prefs";
import { CONSENT_VERSION } from "../shared";
import { Card, Modal } from "../ui";

export function Consent({
  code,
  retentionHours,
  onDone,
}: {
  code: string;
  retentionHours: number;
  onDone: () => unknown;
}) {
  const navigate = useNavigate();
  const [read, setRead] = useState(false);
  const [agree, setAgree] = useState(false);
  const [privacy, setPrivacy] = useState(false);

  return (
    <Card className="flex flex-col gap-4">
      <Notice retentionHours={retentionHours} />
      <fieldset className="flex flex-col gap-3 border-t pt-4">
        <legend className="sr-only">Confirmations</legend>
        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            className="mt-1 size-6 shrink-0"
            checked={read}
            onChange={(e) => {
              setRead(e.target.checked);
              if (!e.target.checked) setAgree(false);
            }}
          />
          <span>I confirm that I have read and understood the complete attention letter.</span>
        </label>
        <label className={`flex items-start gap-3 ${read ? "cursor-pointer" : "opacity-50"}`}>
          <input
            type="checkbox"
            className="mt-1 size-6 shrink-0"
            disabled={!read}
            checked={agree}
            onChange={(e) => setAgree(e.target.checked)}
          />
          <span>
            I voluntarily agree to the described demonstration and authorized media transfers.
          </span>
        </label>
      </fieldset>
      <div className="flex flex-wrap gap-2">
        <button
          className="pr-btn pr-btn-primary"
          disabled={!read || !agree}
          onClick={() =>
            act(async () => {
              await api(`rooms/${code}/consent`, { read, agree, version: CONSENT_VERSION });
              await onDone();
            })
          }
        >
          Agree and Continue
        </button>
        <button
          className="pr-btn"
          onClick={() =>
            act(async () => {
              await api(`rooms/${code}/leave`, {});
              setPrefs({ lastRoom: "" });
              await navigate({ to: "/" });
            })
          }
        >
          Decline and Exit
        </button>
        <button className="pr-btn" onClick={() => setPrivacy(true)}>
          View Privacy Information
        </button>
      </div>
      <Modal open={privacy} onClose={() => setPrivacy(false)} title="Privacy information">
        <PrivacyDetails />
      </Modal>
    </Card>
  );
}
