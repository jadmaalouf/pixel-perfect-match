import { createFileRoute } from "@tanstack/react-router";
import { ChevronDown, HeartHandshake, MessageSquare, Send, ShieldCheck } from "lucide-react";
import { useState } from "react";

import { AppShell } from "@/components/app/AppShell";
import {
  Card,
  Field,
  InfoNote,
  LoadingBlock,
  PageHeader,
  PrimaryButton,
  Screen,
  SectionHeading,
  inputClass,
} from "@/components/app/ui";
import { api } from "@/lib/api";
import { useAppMutation, useRequireSession } from "@/lib/session";

export const Route = createFileRoute("/help")({
  head: () => ({
    meta: [
      { title: "Help and feedback — Caloryn" },
      {
        name: "description",
        content:
          "How allergy safety, nutrition estimates, scanning and meal planning work in Caloryn.",
      },
    ],
  }),
  component: HelpPage,
});

const FAQ: { question: string; answer: string }[] = [
  {
    question: "How does allergy safety work?",
    answer:
      "Caloryn compares the ingredients and allergens recorded for a recipe or product against the restrictions you saved in your profile. When a record has no allergen information, it is treated as unknown — never as safe. Records can be incomplete and recipes change, so always check the packaging or the original recipe before you cook for someone with an allergy.",
  },
  {
    question: "Why are the nutrition values estimates?",
    answer:
      "Values come from reference tables, package label records and sample catalogue data, per 100 g for ingredients and per serving for recipes. Portion sizes, brands and cooking methods vary, so treat every number as a guide rather than a measurement. Where Caloryn has no source, it leaves the value blank instead of guessing.",
  },
  {
    question: "Why can't I scan a photo, barcode or label here?",
    answer:
      "Photo recognition, barcode lookup and label OCR need external services that are not configured on this deployment. The scan screen therefore works from text search and manual entry, and Caloryn will not pretend to read a label it cannot see. You can still record a meal by typing what you ate.",
  },
  {
    question: "How do I plan meals?",
    answer:
      "Open Meal plan, pick a day and a slot, then add a recipe. You can generate a flexible plan from your preferences, swap a meal, mark it as prepared, and send the missing ingredients to your shopping list. Nothing is locked in — move or remove meals whenever life changes.",
  },
  {
    question: "How does the pantry work?",
    answer:
      "The Kitchen tab holds what you actually have: name, amount, unit, location and an optional best-before date. Recipes are matched against those ingredients so you can cook with what is already there, and anything close to its best-before date shows up as a reminder so less food goes to waste.",
  },
];

const TOPICS = [
  { value: "general", label: "General feedback" },
  { value: "catalogue", label: "Recipe or ingredient data" },
  { value: "safety", label: "Allergy or safety concern" },
  { value: "bug", label: "Something is broken" },
  { value: "idea", label: "Idea for a feature" },
];

function HelpPage() {
  const { session, loading } = useRequireSession();
  const [topic, setTopic] = useState("general");
  const [message, setMessage] = useState("");

  const sendFeedback = useAppMutation(
    (payload: { topic: string; message: string }) => api.feedback(payload.topic, payload.message),
    {
      successMessage: "Thank you — your feedback is saved",
      onSuccess: () => setMessage(""),
    },
  );

  if (loading || !session) {
    return (
      <AppShell>
        <Screen>
          <LoadingBlock label="Opening help" rows={3} />
        </Screen>
      </AppShell>
    );
  }

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const clean = message.trim();
    if (clean.length < 4 || sendFeedback.isPending) return;
    sendFeedback.mutate({ topic, message: clean });
  };

  return (
    <AppShell>
      <Screen>
        <PageHeader
          title="Help and feedback"
          subtitle="Plain answers about safety, numbers and what this deployment can actually do."
        />

        <section>
          <SectionHeading title="Common questions" hint="Tap a question to open it" />
          <div className="space-y-2.5">
            {FAQ.map((item) => (
              <details
                key={item.question}
                className="group rounded-2xl border border-border bg-white shadow-card"
              >
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-bold text-ink [&::-webkit-details-marker]:hidden">
                  <span>{item.question}</span>
                  <ChevronDown
                    className="size-4 shrink-0 text-ink-soft transition-transform group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>
                <p className="border-t border-border px-4 py-3 text-sm leading-relaxed text-ink-soft">
                  {item.answer}
                </p>
              </details>
            ))}
          </div>
        </section>

        <div className="mt-4">
          <InfoNote tone="warn">
            For serious allergy or medical concerns, speak to a qualified professional — a doctor,
            dietitian or allergist. Caloryn is a food reference, not medical advice, and it cannot
            confirm that a food is safe for you.
          </InfoNote>
        </div>

        <section className="mt-7">
          <SectionHeading title="Send feedback" hint="Tell us what worked and what did not" />
          <Card className="p-4">
            <form onSubmit={submit} className="space-y-3">
              <Field label="Topic">
                <select
                  value={topic}
                  onChange={(event) => setTopic(event.target.value)}
                  className={inputClass}
                >
                  {TOPICS.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field
                label="Your message"
                hint="Please do not include medical details. For a data issue, mention the recipe or ingredient name."
              >
                <textarea
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  rows={4}
                  required
                  placeholder="What would you like us to know?"
                  className={`${inputClass} py-3`}
                />
              </Field>
              <PrimaryButton
                type="submit"
                full
                loading={sendFeedback.isPending}
                disabled={message.trim().length < 4}
              >
                <Send className="size-4" aria-hidden="true" /> Send feedback
              </PrimaryButton>
              <p className="flex items-start gap-2 text-[11px] leading-relaxed text-ink-soft">
                <MessageSquare className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                <span>
                  Feedback is stored with your account so we can follow up. You can delete your
                  account and its data at any time in Settings.
                </span>
              </p>
            </form>
          </Card>
        </section>

        <section className="mt-7">
          <Card className="flex items-start gap-3 p-4">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700">
              <HeartHandshake className="size-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-sm font-extrabold text-ink">
                <ShieldCheck className="size-4 text-brand-600" aria-hidden="true" />
                How we handle safety questions
              </p>
              <p className="mt-1 text-xs leading-relaxed text-ink-soft">
                Safety feedback is reviewed before anything else. If a record is wrong or missing an
                allergen, tell us the recipe name — until it is corrected, treat that record as
                unknown rather than safe.
              </p>
            </div>
          </Card>
        </section>
      </Screen>
    </AppShell>
  );
}
