import { createFileRoute } from "@tanstack/react-router";

import { useI18n } from "@/lib/store";

export const Route = createFileRoute("/policies")({ component: Policies });

const DRAFTS = [
  [
    "Terms of service",
    "Warche is the customer-facing seller and procurement intermediary. An order is accepted once Warche confirms it.",
  ],
  [
    "Privacy",
    "We store only what is needed for your account, orders, projects and quotations. Cart and display preferences stay on your device.",
  ],
  [
    "Delivery",
    "Delivery areas and fees are shown before you place an order. Dates are confirmed by our team; there is no live tracking.",
  ],
  [
    "Cancellations and returns",
    "You can request a cancellation from the order page. Approval conditions are still to be decided by the owner.",
  ],
  ["Payment", "Cash on delivery only. No card details are collected."],
];

function Policies() {
  const { t } = useI18n();
  return (
    <>
      <h1>{t("policies")}</h1>
      <p className="panel border-primary p-4" role="note">
        ⚠ {t("draftPolicy")}
      </p>
      {DRAFTS.map(([title, body]) => (
        <section key={title} className="panel p-5" lang="en" dir="ltr">
          <h2>{title}</h2>
          <p className="mt-1 text-muted-foreground">{body}</p>
        </section>
      ))}
    </>
  );
}
