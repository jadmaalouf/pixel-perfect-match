import { createFileRoute } from "@tanstack/react-router";

import { AppShell } from "@/components/app/AppShell";
import { InfoNote, LoadingBlock, PageHeader, Screen } from "@/components/app/ui";
import { BarcodeLookup } from "@/components/scan/BarcodeLookup";
import { useRequireSession } from "@/lib/session";

export const Route = createFileRoute("/scan/barcode")({
  head: () => ({
    meta: [{ title: "Barcode lookup — Caloryn" }],
  }),
  component: BarcodePage,
});

function BarcodePage() {
  const { loading, ready } = useRequireSession();

  if (loading || !ready) {
    return (
      <AppShell>
        <Screen>
          <LoadingBlock label="Opening the barcode entry" rows={3} />
        </Screen>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <Screen>
        <PageHeader
          title="Barcode"
          subtitle="Type the number from the package. Only a few sample products exist here, and each result says so."
          back="/scan"
        />
        <div className="space-y-4">
          <InfoNote tone="warn">
            This is not a live barcode database. Known barcodes return sample catalogue records
            marked “Sample data — check the package”; anything else needs a label entry or a manual
            add.
          </InfoNote>
          <BarcodeLookup />
        </div>
      </Screen>
    </AppShell>
  );
}
