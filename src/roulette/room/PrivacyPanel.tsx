import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { act, api, useMyMedia } from "../client";
import { Notice, PrivacyDetails } from "../Notice";
import { setPrefs } from "../prefs";
import type { RoomState } from "../shared";
import { Card, Confirm, Modal } from "../ui";

export function PrivacyPanel({ state, onReview }: { state: RoomState; onReview: () => void }) {
  const { code, retentionHours } = state.room;
  const navigate = useNavigate();
  const client = useQueryClient();
  const media = useMyMedia(code);
  const [confirm, setConfirm] = useState<"withdraw" | "leave" | null>(null);
  const [notice, setNotice] = useState(false);
  const count = (review: string) => media.data?.filter((m) => m.review === review).length ?? 0;
  const total = media.data?.length ?? 0;

  return (
    <Card className="flex flex-col gap-4">
      <h2 className="text-lg font-extrabold">Privacy controls</h2>
      <p role="status" className="pr-solid rounded-2xl p-4 font-bold">
        {total
          ? `Sharing: ${total} item(s) stored and visible to the administrator (${count("approved")} approved for play, ${count("skipped")} skipped, ${count("excluded")} excluded, ${count("unreviewed")} not reviewed).`
          : "Sharing: you have no media stored in this room."}
      </p>
      <div className="flex flex-col gap-2">
        <button className="pr-btn" onClick={onReview}>
          Review or remove my shared media
        </button>
        <button className="pr-btn" onClick={() => setNotice(true)}>
          Consent information
        </button>
        <button className="pr-btn pr-btn-danger" onClick={() => setConfirm("withdraw")}>
          Stop sharing and withdraw consent
        </button>
        <button className="pr-btn pr-btn-danger" onClick={() => setConfirm("leave")}>
          End participation (leave and delete my data)
        </button>
      </div>
      <PrivacyDetails />
      <Modal open={notice} onClose={() => setNotice(false)} title="Your consent">
        <Notice retentionHours={retentionHours} />
      </Modal>
      {confirm && (
        <Confirm
          title={confirm === "leave" ? "Leave the demonstration?" : "Withdraw consent?"}
          message="All media you transferred to this room will be permanently deleted."
          confirm={confirm === "leave" ? "Leave and delete" : "Withdraw and delete"}
          onClose={() => setConfirm(null)}
          onConfirm={() =>
            act(async () => {
              await api(`rooms/${code}/${confirm}`, {});
              client.removeQueries({ queryKey: ["media", code] });
              if (confirm === "leave") {
                setPrefs({ lastRoom: "" });
                await navigate({ to: "/" });
              } else await client.invalidateQueries({ queryKey: ["room", code] });
            }, "Your media was deleted")
          }
        />
      )}
    </Card>
  );
}
