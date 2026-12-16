// Shared helpers for Ovie's server functions.
import { getStore } from "@netlify/blobs";

export const db = () => getStore("ovie");

export const json = (status, body) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

// Owner-only actions need the ADMIN_PIN set in Netlify's environment variables.
export const isAdmin = (req) => {
  const pin = process.env.ADMIN_PIN;
  return Boolean(pin) && req.headers.get("x-admin-pin") === pin;
};

export const clean = (v, max) => String(v ?? "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max);
