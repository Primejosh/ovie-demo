# Ovie — AI front desk

Ovie answers customer questions 24/7, quotes from the business's own price list, and turns enquiries into leads the team can call back.

## What's included

- **Landing page** (`/`): product homepage with features, how it works, industries and FAQ
- **Customer chat link** (`/#chat`): full-screen chat to share on Instagram, WhatsApp status, flyers and Google Business
- **Owner dashboard**: Overview, Live preview, Knowledge (services, prices, FAQs, tone, brand colour, industry templates), Leads inbox, Share & channels
- **Server functions** (`netlify/functions`):
  - `chat.mjs`: writes AI replies (key stays on the server)
  - `leads.mjs`: stores every lead from every customer
  - `settings.mjs`: stores the business knowledge, so edits reach all customers
- Data is stored in Netlify Blobs. There is no database to set up.

## Environment variables (Netlify → Project configuration → Environment variables)

| Name | What it does |
|---|---|
| `ADMIN_PIN` | The owner PIN for signing in to see all leads and publish knowledge changes. Pick something long. |
| `ANTHROPIC_API_KEY` | Turns on fully written AI replies. Without it, Ovie answers straight from the knowledge base. |
| `AI_MODEL` | Optional. Overrides the default AI model. |

Redeploy after adding or changing a variable.

## Deploy

Netlify base directory: `ovie-chatbot/chatbot`. Leave the build command empty. Netlify installs `package.json` automatically.

## Notes

- Set a monthly spending limit in the Anthropic console, because the chat is public.
- Coming next: website widget, WhatsApp Business and Instagram DM channels, and email or WhatsApp alerts for new leads.
