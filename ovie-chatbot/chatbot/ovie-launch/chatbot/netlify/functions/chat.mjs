// Serverless function that keeps the AI key on the server.
// Set ANTHROPIC_API_KEY in Netlify: Site configuration > Environment variables.
// Optional: AI_MODEL to use a different Claude model.

const MODEL = process.env.AI_MODEL || "claude-haiku-5-5";
const MAX_PROMPT = 12000;

const SYSTEM = `You are a business's customer chat assistant. Follow the business info and rules in the user message.
Always answer with ONLY a JSON object, no other text:
{"reply": "<your chat reply>", "lead": null}
When the customer has given BOTH their name and phone number in the conversation and wants to book, order, inspect or get a quote, and you have not already saved them, set "lead" to {"name": "...", "phone": "...", "need": "<what they want>"} and say in the reply that the team will reach out.`;

const json = (status, body) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

export default async (req) => {
  const key = process.env.ANTHROPIC_API_KEY;

  // Health check: the page calls GET to see if live AI is set up.
  if (req.method === "GET") return json(200, { ok: Boolean(key) });
  if (req.method !== "POST") return json(405, { error: "Method not allowed" });
  if (!key) return json(503, { error: "AI key not configured" });

  let prompt = "";
  try {
    ({ prompt } = await req.json());
  } catch {
    return json(400, { error: "Bad request" });
  }
  if (typeof prompt !== "string" || !prompt.trim()) return json(400, { error: "Empty prompt" });
  prompt = prompt.slice(-MAX_PROMPT);

  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key": key,
        "anthropic-version": "2023-06-01",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 400,
        system: SYSTEM,
        messages: [{ role: "user", content: prompt }],
      }),
    });
    const data = await r.json();
    if (!r.ok) return json(502, { error: data?.error?.message || "AI request failed" });

    const text = (data.content || []).filter((c) => c.type === "text").map((c) => c.text).join("").trim();
    let out;
    try {
      out = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
    } catch {
      out = { reply: text, lead: null };
    }
    return json(200, { reply: String(out.reply || "").trim(), lead: out.lead || null });
  } catch (e) {
    return json(502, { error: "AI service unreachable" });
  }
};

export const config = { path: "/api/chat" };
