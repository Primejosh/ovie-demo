// Shared reply logic for the web chat and WhatsApp.
import { db } from "./store.mjs";

export const DEFAULTS = {
  name: "Ochara 360", bot: "Ada", web: "", tone: "Professional and concise", contact: "", color: "#0f766e",
  about: "Ochara 360 is a cleaning, facility and relocation company based in Abuja.",
  prices: "", faq: "",
  welcome: "Hi, I'm Ada from Ochara 360. How can I help?",
};

export async function getSettings() {
  const s = await db().get("settings", { type: "json" });
  return { ...DEFAULTS, ...(s || {}) };
}

export function buildPrompt(c, history, channel = "web chat") {
  const hist = history.map((m) => (m.r === "me" ? "Customer: " : "Assistant: ") + m.t).join("\n");
  return `You are ${c.bot || "the assistant"}, the customer assistant for ${c.name} on ${channel}. Reply to the customer's latest message.

BUSINESS INFO
About: ${c.about}
Services and prices:
${c.prices}
FAQs and policies:
${c.faq}
Human hand-off contact: ${c.contact || "none given; say the team will reach out"}

RULES
- Tone: ${c.tone}. Write like a real chat: 1 to 4 short sentences, plain text, no markdown or asterisks.
- Answer only from the business info. Quote prices exactly as listed; where a price says it is quoted or "from", explain the final price is confirmed after details. Never invent prices, addresses, hours or promises.
- When the customer wants to book, order, inspect, move or get a quote, collect their name, phone number and what they need (location, size, date). Once you have name and phone, save the lead, then confirm the team will reach out.
- Stay on this business's topics.

CONVERSATION
${hist}`;
}

const SYSTEM = `You are a business's customer chat assistant. Follow the business info and rules in the user message.
Always answer with ONLY a JSON object, no other text:
{"reply": "<your chat reply>", "lead": null}
When the customer has given BOTH their name and phone number in the conversation and wants to book, order, inspect, move or get a quote, and you have not already saved them, set "lead" to {"name": "...", "phone": "...", "need": "<what they want>"} and say in the reply that the team will reach out.`;

export async function askClaude(prompt) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return null;
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({
      model: process.env.AI_MODEL || "claude-haiku-5-5",
      max_tokens: 400,
      system: SYSTEM,
      messages: [{ role: "user", content: prompt.slice(-12000) }],
    }),
  });
  const data = await r.json();
  if (!r.ok) throw new Error(data?.error?.message || "AI request failed");
  const text = (data.content || []).filter((c) => c.type === "text").map((c) => c.text).join("").trim();
  try {
    const out = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
    return { reply: String(out.reply || "").trim(), lead: out.lead || null };
  } catch {
    return { reply: text, lead: null };
  }
}

// Knowledge-base replies, used when no AI key is set.
const STOP = new Set("the a an and or for to of in on is are do you your i me my we our can how what much does with have any it this that be at please want would like get".split(" "));
const words = (s) => (s.toLowerCase().match(/[a-z0-9₦]+/g) || []).filter((w) => w.length > 2 && !STOP.has(w)).map((w) => w.replace(/(ing|es|s)$/, ""));
const INTENT = /book|order|schedule|inspect|appoint|reserve|quote|estimate|fitting|catering|hire|i need|i want|move from|relocat/i;

// known: { name, phone } when the channel already knows who is writing (WhatsApp).
export function localReply(c, text, state, known) {
  const first = (known?.name || "").split(" ")[0];
  if (known?.phone && (INTENT.test(text) || state.await)) {
    const lead = { name: known.name || "WhatsApp customer", phone: known.phone, need: state.await ? `${state.need} — ${text}` : text };
    state.await = false;
    return {
      reply: `Thanks${first ? " " + first : ""}! I've passed your request to the ${c.name} team and they'll contact you on this WhatsApp number to confirm details and the final price. To speed things up, share the location, size and preferred date if you haven't already.`,
      lead,
    };
  }
  const phone = text.match(/(\+?\d[\d\s-]{8,}\d)/);
  if (state.await && phone) {
    const name = text.replace(phone[0], "").replace(/[,.\-:]|my name is|i am|i'm|name|phone|number/gi, " ").replace(/\s+/g, " ").trim() || "Customer";
    state.await = false;
    return { reply: `Thank you, ${name.split(" ")[0]}! I've passed your request to the team and they'll reach out shortly.`, lead: { name, phone: phone[0].trim(), need: state.need } };
  }
  if (INTENT.test(text)) {
    state.await = true; state.need = text;
    return { reply: "I'd be glad to help. Please share your name and phone number, plus the location, size and date, and our team will get back to you with a quote.", lead: null };
  }
  const q = words(text);
  if (!q.length) return { reply: c.welcome, lead: null };
  const lines = [...c.prices.split("\n"), ...(c.faq + " " + c.about).split(/(?<=[.!?])\s+/)].map((s) => s.trim()).filter(Boolean);
  const scored = lines.map((l) => { const lw = words(l); return [l, q.filter((w) => lw.some((x) => x.startsWith(w) || w.startsWith(x))).length]; })
    .filter((x) => x[1]).sort((a, b) => b[1] - a[1]);
  if (!scored.length) return { reply: `Good question. I'll have the ${c.name} team confirm that for you${c.contact ? ` (${c.contact})` : ""}. Would you like a quote?`, lead: null };
  return { reply: scored.filter((x) => x[1] === scored[0][1]).slice(0, 3).map((x) => x[0]).join("\n") + "\n\nWould you like a quote?", lead: null };
}

export async function saveLead(l, source) {
  const store = db();
  const list = (await store.get("leads", { type: "json" })) || [];
  list.unshift({
    id: crypto.randomUUID(), at: new Date().toISOString(),
    name: String(l.name || "Customer").slice(0, 80), phone: String(l.phone || "").slice(0, 30),
    need: String(l.need || "").slice(0, 400), source, done: false,
  });
  await store.setJSON("leads", list.slice(0, 1000));
}
