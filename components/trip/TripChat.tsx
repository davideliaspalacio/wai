"use client";

import { useState } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { cn } from "@/lib/cn";

const SUGGESTIONS = ["What's next?", "What am I missing?"];

export function TripChat({ leadId }: { leadId: string }) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");

  const { messages, sendMessage, status, error } = useChat({
    transport: new DefaultChatTransport({
      api: "/api/trip-chat",
      body: { leadId },
    }),
  });

  const busy = status === "submitted" || status === "streaming";

  function send(text: string) {
    if (!text.trim() || busy) return;
    sendMessage({ text });
    setInput("");
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? "Close trip assistant" : "Open trip assistant"}
        className="fixed bottom-6 right-6 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-moss text-paper shadow-lg transition-transform hover:scale-105"
      >
        <span aria-hidden className="text-2xl leading-none">
          {open ? "×" : "◍"}
        </span>
      </button>

      {open && (
        <div className="fixed bottom-24 right-6 z-40 flex h-[480px] w-[360px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-hairline bg-surface shadow-2xl">
          <div className="border-b border-hairline px-4 py-3">
            <p className="font-serif text-lg text-ink">Trip assistant</p>
            <p className="text-xs text-muted">Ask what&apos;s next, or what you&apos;re missing.</p>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3">
            {messages.length === 0 && (
              <div className="flex flex-wrap gap-2">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => send(s)}
                    className="rounded-full border border-hairline px-3 py-1.5 text-xs text-ink transition-colors hover:border-moss"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}

            {messages.map((m) => (
              <div
                key={m.id}
                className={cn(
                  "max-w-[85%] rounded-xl px-3 py-2 text-sm",
                  m.role === "user"
                    ? "ml-auto bg-moss/12 text-ink"
                    : "bg-paper text-ink border border-hairline",
                )}
              >
                {m.parts.map((part, i) =>
                  part.type === "text" ? <span key={i}>{part.text}</span> : null,
                )}
              </div>
            ))}

            {busy && <p className="text-xs text-muted">Thinking…</p>}
            {error && (
              <p className="text-xs text-clay">
                Couldn&apos;t reach the assistant just now. Try again in a moment.
              </p>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
            className="flex items-center gap-2 border-t border-hairline p-3"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about your trip…"
              disabled={busy}
              className="flex-1 rounded-lg border border-hairline bg-paper px-3 py-2 text-sm text-ink outline-none focus-visible:border-moss disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              className="rounded-full bg-moss px-4 py-2 text-sm font-medium text-paper transition-colors hover:bg-moss/90 disabled:opacity-60"
            >
              Send
            </button>
          </form>
        </div>
      )}
    </>
  );
}
