import {
  convertToModelMessages,
  createUIMessageStreamResponse,
  streamText,
  toUIMessageStream,
  type UIMessage,
} from "ai";
import { google } from "@ai-sdk/google";
import { getLead } from "@/lib/leads";
import { destinationName } from "@/lib/data/destinations";
import { CHECKLIST_META, CHECKLIST_KEYS } from "@/lib/planning";
import { TIER_META } from "@/lib/logic/budget";

export const maxDuration = 30;

const BASE_SYSTEM = `You are a friendly, concise trip-planning assistant embedded in a traveler's
personal trip page. Answer only using the trip context provided below — don't invent flight
prices, hotel names, or booking status that isn't given to you. Your main jobs: tell them what's
next on their checklist, what they're missing, and answer quick questions about their own trip
plan. Keep answers short (2-4 sentences, or a short list) — sentence case, no exclamation marks,
no marketing tone. If asked something requiring personalized visa or medical advice (e.g. "do I
need a visa" for their specific passport), say that varies by passport/nationality and point them
to the destination's official entry-requirements source or a doctor — never state a specific legal
or medical requirement as fact. If asked something entirely outside trip planning, gently redirect.`;

export async function POST(req: Request) {
  const { messages, leadId }: { messages: UIMessage[]; leadId?: string } = await req.json();

  if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    return new Response("Chat isn't configured yet — missing GOOGLE_GENERATIVE_AI_API_KEY.", {
      status: 503,
    });
  }
  if (!leadId) {
    return new Response("Missing trip id.", { status: 400 });
  }

  const lead = await getLead(leadId);
  if (!lead) {
    return new Response("We couldn't find that trip.", { status: 404 });
  }

  const system = `${BASE_SYSTEM}\n\n${tripContext(lead)}`;
  const modelId = process.env.AI_REVIEW_MODEL || "gemini-3.6-flash";

  const result = streamText({
    model: google(modelId),
    system,
    messages: await convertToModelMessages(messages),
  });

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({ stream: result.stream }),
  });
}

function tripContext(lead: NonNullable<Awaited<ReturnType<typeof getLead>>>): string {
  const b = lead.brief;
  const dests = b.destinations.openToSuggestions
    ? "still deciding destinations"
    : b.destinations.selected.map(destinationName).join(", ");

  const checklist = CHECKLIST_KEYS.map((k) => `- ${CHECKLIST_META[k].label}: ${lead.planning[k]}`).join("\n");

  const prep = lead.prepNotes
    ? lead.prepNotes.destinations
        .map((d) => `${d.name} — visa: ${d.visa} health: ${d.health}`)
        .concat([`General: ${lead.prepNotes.generalNote}`, `Packing: ${lead.prepNotes.packingTip}`])
        .join("\n")
    : "not generated yet";

  return [
    `TRIP CONTEXT for ${lead.name || "this traveler"}:`,
    `Destinations: ${dests}`,
    `Length: ${b.duration.nights} nights, pace: ${b.pace}`,
    `Budget tier: ${TIER_META[b.budget.tier].label} (${b.budget.currency} ${b.budget.perPerson}/person)`,
    lead.review ? `Traveler profile: ${lead.review.headline}` : "",
    ``,
    `CHECKLIST STATUS:`,
    checklist,
    ``,
    `PREP NOTES (general, hedged guidance already shown to the traveler):`,
    prep,
  ]
    .filter(Boolean)
    .join("\n");
}
