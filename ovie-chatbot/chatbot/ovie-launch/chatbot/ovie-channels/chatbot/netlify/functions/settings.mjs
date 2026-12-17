// Assistant settings (business info, prices, FAQs, tone, colour).
// GET (public): the chat loads the business's knowledge.
// PUT (owner only, x-admin-pin header): save changes from the dashboard.
import { db, json, isAdmin, clean } from "../lib/store.mjs";

const FIELDS = { name: 80, bot: 40, web: 120, about: 3000, prices: 4000, faq: 4000, tone: 60, contact: 120, welcome: 300, color: 9 };

export default async (req) => {
  const store = db();

  if (req.method === "GET") {
    const settings = await store.get("settings", { type: "json" });
    return json(200, {
      settings: settings || null,
      ai: Boolean(process.env.ANTHROPIC_API_KEY),
      admin: Boolean(process.env.ADMIN_PIN),
      whatsapp: Boolean(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID && process.env.WHATSAPP_VERIFY_TOKEN),
      waNumber: String(process.env.WHATSAPP_DISPLAY_NUMBER || "").replace(/[^\d]/g, ""),
    });
  }

  if (req.method === "PUT") {
    if (!process.env.ADMIN_PIN) return json(503, { error: "ADMIN_PIN is not set" });
    if (!isAdmin(req)) return json(401, { error: "Wrong PIN" });
    let b;
    try { b = await req.json(); } catch { return json(400, { error: "Bad request" }); }
    const s = {};
    for (const [k, max] of Object.entries(FIELDS)) s[k] = clean(b[k], max);
    // keep line breaks in long fields
    for (const k of ["about", "prices", "faq"]) s[k] = String(b[k] ?? "").slice(0, FIELDS[k]);
    if (!/^#[0-9a-f]{6}$/i.test(s.color)) s.color = "#0f766e";
    await store.setJSON("settings", s);
    return json(200, { ok: true });
  }

  return json(405, { error: "Method not allowed" });
};

export const config = { path: "/api/settings" };
