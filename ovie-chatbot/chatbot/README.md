# Ovie — AI front desk

A chatbot for small businesses. The owner adds their services, prices and FAQs, and the assistant answers customers on their website and collects leads.

## What's in this repo

- `index.html`: the whole app (dashboard, live preview, knowledge base, leads, channels)
- `netlify/functions/chat.mjs`: a server function that calls the AI, so the API key never reaches the browser
- `netlify.toml`: Netlify settings

There is no build step and nothing to install.

## Deploy on Netlify

1. Push this folder to a new GitHub repository.
2. In Netlify, choose **Add new site → Import an existing project → GitHub**, and pick the repo. Leave the build command empty and the publish directory as `.`.
3. Go to **Site configuration → Environment variables** and add `ANTHROPIC_API_KEY` with your key from console.anthropic.com.
4. Redeploy. The sidebar badge shows **AI live** when the key is working.

Without the key, the site still runs in **Basic mode**. It answers straight from the prices and FAQs, and it still collects leads.

## Notes

- Set a monthly spend limit in the Anthropic console. The chat endpoint is public, so anyone with the link can use it.
- In this demo, each visitor's settings and leads are saved only in their own browser. A production version would store them in a database and email new leads to the owner.
- To use a different model, set `AI_MODEL` in the environment variables.
