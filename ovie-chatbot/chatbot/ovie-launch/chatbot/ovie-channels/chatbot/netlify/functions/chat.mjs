// Web chat AI replies. The page sends the full prompt; the key stays on the server.
import { json } from "../lib/store.mjs";
import { askClaude } from "../lib/reply.mjs";

export default async (req) => {
  if (req.method === "GET") return json(200, { ok: Boolean(process.env.ANTHROPIC_API_KEY) });
  if (req.method !== "POST") return json(405, { error: "Method not allowed" });
  if (!process.env.ANTHROPIC_API_KEY) return json(503, { error: "AI key not configured" });
  let prompt = "";
  try { ({ prompt } = await req.json()); } catch { return json(400, { error: "Bad request" }); }
  if (typeof prompt !== "string" || !prompt.trim()) return json(400, { error: "Empty prompt" });
  try {
    const out = await askClaude(prompt);
    return json(200, out);
  } catch (e) {
    return json(502, { error: "AI service unavailable" });
  }
};

export const config = { path: "/api/chat" };
