import { createFileRoute } from "@tanstack/react-router";
import { SupermarketApp } from "@/components/supermarket/SupermarketApp";

export const Route = createFileRoute("/supermarket")({
  head: () => ({
    meta: [
      { title: "Lebanese Supermarket Simulator — demo store" },
      {
        name: "description",
        content:
          "A standalone first-person grocery shopping demo: walk one aisle, pick 50 products off the shelves, check a paper list and watch a simulated till. No orders or payments.",
      },
      { property: "og:title", content: "Lebanese Supermarket Simulator" },
      {
        property: "og:description",
        content:
          "Push a cart down one quiet aisle and fill it yourself — a simulated Lebanese grocery store.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SupermarketPage,
});

function SupermarketPage() {
  return <SupermarketApp />;
}
