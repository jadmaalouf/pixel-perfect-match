import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Barcode, Camera, FileText } from "lucide-react";
import { useState } from "react";

import { AppShell } from "@/components/app/AppShell";
import {
  Card,
  Chip,
  InfoNote,
  LoadingBlock,
  PageHeader,
  PrimaryButton,
  Screen,
} from "@/components/app/ui";
import { BarcodeLookup } from "@/components/scan/BarcodeLookup";
import { PhotoPanel } from "@/components/scan/PhotoPanel";
import { useRequireSession } from "@/lib/session";

export const Route = createFileRoute("/scan/")({
  head: () => ({
    meta: [
      { title: "Scan food — Caloryn" },
      {
        name: "description",
        content:
          "Add a meal with a photo, a barcode or a nutrition label. Every value is a clearly-labelled estimate you can correct.",
      },
    ],
  }),
  component: ScanPage,
});

type Tab = "photo" | "barcode" | "label";

const TABS: { id: Tab; label: string; icon: typeof Camera }[] = [
  { id: "photo", label: "Photo", icon: Camera },
  { id: "barcode", label: "Barcode", icon: Barcode },
  { id: "label", label: "Label", icon: FileText },
];

function ScanPage() {
  const { loading, ready } = useRequireSession();
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>("photo");

  if (loading || !ready) {
    return (
      <AppShell>
        <Screen>
          <LoadingBlock label="Opening the scanner" rows={3} />
        </Screen>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <Screen>
        <PageHeader
          title="Scan food"
          subtitle="Three honest ways to add a meal. Caloryn only states what it can source."
        />

        <div
          role="group"
          aria-label="How do you want to add this food?"
          className="mb-4 grid grid-cols-3 gap-2"
        >
          {TABS.map(({ id, label, icon: Icon }) => (
            <Chip
              key={id}
              active={tab === id}
              onClick={() => setTab(id)}
              className="min-h-11 w-full justify-center"
            >
              <Icon className="size-4" aria-hidden="true" />
              {label}
            </Chip>
          ))}
        </div>

        {tab === "photo" && (
          <section aria-label="Photo">
            <PhotoPanel
              onContinue={(slug) => {
                void navigate({ to: "/scan/review", search: { dish: slug, kind: "photo" } });
              }}
            />
          </section>
        )}

        {tab === "barcode" && (
          <section aria-label="Barcode">
            <BarcodeLookup />
          </section>
        )}

        {tab === "label" && (
          <section aria-label="Nutrition label" className="space-y-4">
            <Card className="space-y-3 p-4">
              <h2 className="text-base font-extrabold text-ink">Read a nutrition label</h2>
              <p className="text-sm leading-relaxed text-ink-soft">
                Automatic label reading (OCR) is not configured on this deployment, so Caloryn will
                not pretend to read the panel for you. You type the numbers, and they are stored as
                label data that needs confirmation.
              </p>
              <ul className="space-y-1.5 text-xs leading-relaxed text-ink-soft">
                <li>· Serving size and energy in kcal</li>
                <li>· Protein, carbohydrate, fat, sugar and sodium</li>
                <li>· Ingredient list and the allergen statement</li>
              </ul>
              <PrimaryButton full onClick={() => void navigate({ to: "/scan/label" })}>
                <FileText className="size-4" aria-hidden="true" /> Enter label values
              </PrimaryButton>
            </Card>
            <InfoNote>
              Typed label values are only as good as the label you are reading. Keep the package
              nearby while you enter them.
            </InfoNote>
          </section>
        )}
      </Screen>
    </AppShell>
  );
}
