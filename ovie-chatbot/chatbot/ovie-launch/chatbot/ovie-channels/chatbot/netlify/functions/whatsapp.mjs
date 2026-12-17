// WhatsApp Cloud API webhook.
// Meta calls GET once to verify the webhook, then POSTs every incoming message.
// Environment variables:
//   WHATSAPP_VERIFY_TOKEN     any phrase you choose; paste the same phrase in Meta's webhook settings
//   WHATSAPP_TOKEN            access token from Meta (System User token for production)
//   WHATSAPP_PHONE_NUMBER_ID  the phone number ID from WhatsApp > API Setup
//   WHATSAPP_API_VERSION      optional, defaults to v27.0
import { db, json } from "../lib/store.mjs";
import { getSettings, buildPrompt, askClaude, localReply, saveLead } from "../lib/reply.mjs";

const VERSION = process.env.WHATSAPP_API_VERSION || "v27.0";

async function send(to, body) {
  const r = await fetch(`https://graph.facebook.com/${VERSION}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", to, type: "text", text: { body: body.slice(0, 4000) } }),
  });
  if (!r.ok) console.error("WhatsApp send failed", r.status, await r.text());
}

export default async (req) => {
  const url = new URL(req.url);

  if (req.method === "GET") {
    const ok = url.searchParams.get("hub.mode") === "subscribe" &&
      process.env.WHATSAPP_VERIFY_TOKEN &&
      url.searchParams.get("hub.verify_token") === process.env.WHATSAPP_VERIFY_TOKEN;
    return ok ? new Response(url.searchParams.get("hub.challenge") || "", { status: 200 }) : new Response("Forbidden", { status: 403 });
  }
  if (req.method !== "POST") return json(405, { error: "Method not allowed" });
  if (!process.env.WHATSAPP_TOKEN || !process.env.WHATSAPP_PHONE_NUMBER_ID) return json(200, { ok: true, note: "WhatsApp not configured" });

  let body;
  try { body = await req.json(); } catch { return json(200, { ok: true }); }
  const value = body?.entry?.[0]?.changes?.[0]?.value;
  const msg = value?.messages?.[0];
  if (!msg) return json(200, { ok: true }); // delivery/read status updates

  const store = db();
  // Meta can resend the same message; reply only once.
  const seen = (await store.get("wa-seen", { type: "json" })) || [];
  if (seen.includes(msg.id)) return json(200, { ok: true });
  await store.setJSON("wa-seen", [msg.id, ...seen].slice(0, 300));

  const from = msg.from;
  const name = value?.contacts?.[0]?.profile?.name || "";
  const text = msg.type === "text" ? msg.text?.body || "" :
    msg.type === "interactive" ? (msg.interactive?.button_reply?.title || msg.interactive?.list_reply?.title || "") : "";

  const c = await getSettings();
  if (!text) {
    await send(from, `Thanks for your message! I can only read text for now. Please type your question and I'll help right away.`);
    return json(200, { ok: true });
  }

  const key = `wa:${from}`;
  const convo = (await store.get(key, { type: "json" })) || { msgs: [], state: {} };
  if (!convo.msgs.length) convo.msgs.push({ r: "bot", t: c.welcome });
  convo.msgs.push({ r: "me", t: text });

  let out = null;
  try {
    out = await askClaude(buildPrompt(c, convo.msgs.slice(-14), "WhatsApp") +
      `\nThe customer is messaging on WhatsApp from +${from}${name ? ` and their WhatsApp name is ${name}` : ""}, so you already have their phone number; only ask for a name if you don't have one.`);
    if (out && out.lead) out.lead.phone = out.lead.phone || "+" + from;
  } catch (e) { console.error(e); }
  if (!out) out = localReply(c, text, convo.state, { name, phone: "+" + from });

  if (out.lead) await saveLead(out.lead, "WhatsApp");
  convo.msgs.push({ r: "bot", t: out.reply });
  convo.msgs = convo.msgs.slice(-20);
  await store.setJSON(key, convo);

  await send(from, out.reply);
  return json(200, { ok: true });
};

export const config = { path: "/api/whatsapp" };
