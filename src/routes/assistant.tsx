import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle, Send, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { AppShell } from "@/components/app/AppShell";
import { FoodImage } from "@/components/app/FoodImage";
import {
  Card,
  Chip,
  ErrorBlock,
  InfoNote,
  LoadingBlock,
  PageHeader,
  PrimaryButton,
  Screen,
  inputClass,
} from "@/components/app/ui";
import { api } from "@/lib/api";
import { errorMessage, useAppMutation, useRequireSession } from "@/lib/session";
import type { DishWithSafety } from "@/lib/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/assistant")({
  head: () => ({
    meta: [
      { title: "Ask Caloryn — your food assistant" },
      {
        name: "description",
        content:
          "Ask about meals, swaps and what is in your kitchen. Answers come from the Caloryn catalogue and your own data.",
      },
    ],
  }),
  component: AssistantPage,
});

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  chips: string[];
  sources: string[];
  safety: string[];
  dishes: DishWithSafety[];
}

const GREETING: ChatMessage = {
  id: "greeting",
  role: "assistant",
  text: [
    "Hello — I'm Caloryn. I can suggest meals from your kitchen and meal plan, explain what is in a recipe, find swaps when an ingredient is missing, and check dishes against the restrictions you saved.",
    "No external AI service is connected on this deployment: every answer comes from the Caloryn catalogue and your own data, and I will say so when I do not have an answer instead of guessing.",
  ].join("\n\n"),
  chips: [
    "What can I cook tonight?",
    "What can I use instead of butter?",
    "Which recipes are safe for me?",
  ],
  sources: [],
  safety: [],
  dishes: [],
};

function AssistantPage() {
  const { loading, ready } = useRequireSession();
  const [messages, setMessages] = useState<ChatMessage[]>([GREETING]);
  const [input, setInput] = useState("");
  const nextId = useRef(1);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const ask = useAppMutation((message: string) => api.assistant(message), {
    onSuccess: (data) => {
      setMessages((previous) => [
        ...previous,
        {
          id: `assistant-${nextId.current++}`,
          role: "assistant",
          text: data.reply.reply,
          chips: data.reply.chips,
          sources: data.reply.sources,
          safety: data.reply.safety,
          dishes: data.reply.dishes,
        },
      ]);
    },
  });

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, ask.isPending]);

  if (loading || !ready) {
    return (
      <AppShell>
        <Screen>
          <LoadingBlock label="Opening the assistant" rows={3} />
        </Screen>
      </AppShell>
    );
  }

  const send = (raw: string) => {
    const text = raw.trim();
    if (!text || ask.isPending) return;
    setMessages((previous) => [
      ...previous,
      {
        id: `user-${nextId.current++}`,
        role: "user",
        text,
        chips: [],
        sources: [],
        safety: [],
        dishes: [],
      },
    ]);
    setInput("");
    ask.mutate(text);
  };

  const lastAssistant = [...messages].reverse().find((message) => message.role === "assistant");
  const chips = ask.isPending ? [] : (lastAssistant?.chips ?? []);

  return (
    <AppShell>
      <Screen>
        <PageHeader
          title="Ask Caloryn"
          subtitle="A food assistant that works from the catalogue and your own kitchen — not from a live AI service."
        />

        <div className="space-y-4">
          <InfoNote tone="brand">
            No external AI service is connected here. Answers are built from the Caloryn catalogue,
            your pantry, plan and saved restrictions.
          </InfoNote>

          <div className="space-y-4" aria-live="polite" aria-label="Conversation">
            {messages.map((message) =>
              message.role === "user" ? (
                <div key={message.id} className="flex justify-end">
                  <p className="max-w-[85%] whitespace-pre-line break-words rounded-2xl rounded-br-md bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white">
                    {message.text}
                  </p>
                </div>
              ) : (
                <div key={message.id} className="flex gap-2">
                  <div className="mt-1 flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700">
                    <Sparkles className="size-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1 space-y-2">
                    <Card className="p-3.5">
                      <p className="whitespace-pre-line break-words text-sm leading-relaxed text-ink">
                        {message.text}
                      </p>
                      {message.sources.length > 0 && (
                        <p className="mt-2 text-[11px] leading-relaxed text-ink-soft">
                          Sources: {message.sources.join(" · ")}
                        </p>
                      )}
                    </Card>

                    {message.safety.length > 0 && (
                      <div className="rounded-xl bg-amber-50 px-3 py-2 text-[11px] leading-relaxed text-amber-900 ring-1 ring-amber-200">
                        <p className="flex items-center gap-1.5 font-bold">
                          <AlertTriangle className="size-3 shrink-0" aria-hidden="true" /> Safety
                          notes
                        </p>
                        <ul className="mt-1 space-y-1">
                          {message.safety.map((note) => (
                            <li key={note}>{note}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {message.dishes.length > 0 && (
                      <ul className="space-y-2">
                        {message.dishes.map((dish) => (
                          <li key={dish.id}>
                            <Link
                              to="/recipes/$slug"
                              params={{ slug: dish.slug }}
                              className="flex items-center gap-3 rounded-2xl border border-border bg-white p-2.5 shadow-card transition-colors hover:border-brand-200"
                            >
                              <FoodImage
                                imageKey={dish.imageKey}
                                alt={dish.name}
                                className="size-14 shrink-0"
                                rounded="lg"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-bold text-ink">{dish.name}</p>
                                <p className="mt-0.5 truncate text-xs text-ink-soft">
                                  {dish.prepMinutes + dish.cookMinutes} min ·{" "}
                                  {dish.nutritionPerServing
                                    ? `${dish.nutritionPerServing.energyKcal} kcal per serving`
                                    : "no nutrition data"}
                                </p>
                              </div>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              ),
            )}

            {ask.isPending && (
              <div className="flex gap-2">
                <div className="mt-1 flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700">
                  <Sparkles className="size-4" aria-hidden="true" />
                </div>
                <div className="flex items-center gap-1.5 rounded-2xl border border-border bg-white px-4 py-3 shadow-card">
                  <span className="sr-only">Caloryn is looking through the catalogue</span>
                  <span
                    className="size-1.5 animate-pulse rounded-full bg-ink-soft"
                    aria-hidden="true"
                  />
                  <span
                    className="size-1.5 animate-pulse rounded-full bg-ink-soft [animation-delay:150ms]"
                    aria-hidden="true"
                  />
                  <span
                    className="size-1.5 animate-pulse rounded-full bg-ink-soft [animation-delay:300ms]"
                    aria-hidden="true"
                  />
                </div>
              </div>
            )}
          </div>

          {ask.isError && (
            <ErrorBlock
              message={errorMessage(ask.error)}
              onRetry={() => {
                if (ask.variables) ask.mutate(ask.variables);
              }}
            />
          )}

          {chips.length > 0 && (
            <div
              className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 no-scrollbar"
              aria-label="Suggested questions"
            >
              {chips.map((chip) => (
                <Chip key={chip} onClick={() => send(chip)} className="min-h-11 shrink-0">
                  {chip}
                </Chip>
              ))}
            </div>
          )}

          <form
            onSubmit={(event) => {
              event.preventDefault();
              send(input);
            }}
            className="flex items-end gap-2"
          >
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Ask about a dish, a swap or your plan"
              aria-label="Your message to Caloryn"
              className={cn(inputClass, "flex-1")}
            />
            <PrimaryButton type="submit" disabled={!input.trim()} loading={ask.isPending}>
              <Send className="size-4" aria-hidden="true" />
              Send
            </PrimaryButton>
          </form>

          <p className="pb-2 text-center text-[11px] leading-relaxed text-ink-soft">
            Caloryn cannot taste, weigh or test food. Check labels and your own restrictions before
            eating.
          </p>

          <div ref={bottomRef} />
        </div>
      </Screen>
    </AppShell>
  );
}
