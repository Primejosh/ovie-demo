// Leads inbox.
// POST (public): the chat saves a new lead.
// GET / PUT (owner only, x-admin-pin header): read or update the inbox.
import { db, json, isAdmin, clean } from "../lib/store.mjs";

const MAX_LEADS = 1000;

export default async (req) => {
  const store = db();
  const list = (await store.get("leads", { type: "json" })) || [];

  if (req.method === "POST") {
    let b;
    try { b = await req.json(); } catch { return json(400, { error: "Bad request" }); }
    const lead = {
      id: crypto.randomUUID(),
      at: new Date().toISOString(),
      name: clean(b.name, 80) || "Customer",
      phone: clean(b.phone, 30),
      need: clean(b.need, 400),
      source: clean(b.source, 30) || "chat",
      done: false,
    };
    if (!/\d{7,}/.test(lead.phone.replace(/\D/g, ""))) return json(400, { error: "Phone number needed" });
    list.unshift(lead);
    await store.setJSON("leads", list.slice(0, MAX_LEADS));
    return json(200, { ok: true, id: lead.id });
  }

  if (!process.env.ADMIN_PIN) return json(503, { error: "ADMIN_PIN is not set" });
  if (!isAdmin(req)) return json(401, { error: "Wrong PIN" });

  if (req.method === "GET") return json(200, { leads: list });

  if (req.method === "PUT") {
    let b;
    try { b = await req.json(); } catch { return json(400, { error: "Bad request" }); }
    if (!Array.isArray(b.leads)) return json(400, { error: "leads must be a list" });
    const next = b.leads.slice(0, MAX_LEADS).map((l) => ({
      id: clean(l.id, 60), at: clean(l.at, 40), name: clean(l.name, 80), phone: clean(l.phone, 30),
      need: clean(l.need, 400), source: clean(l.source, 30), done: Boolean(l.done),
    }));
    await store.setJSON("leads", next);
    return json(200, { ok: true });
  }

  return json(405, { error: "Method not allowed" });
};

export const config = { path: "/api/leads" };
