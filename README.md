# FitCheck

FitCheck is a social fashion app for Gen Z. Build an outfit, try it on with AI, and let your friends vote fire, yes or nah in real time.

---

## Our Approach

FitCheck is a **social fashion app** where you **discover trends, build outfits, see yourself in them with AI try-on, get group feedback in real time, and ask a personal AI style companion.**

It runs on a real Node/MongoDB API, not mocked local state.

| Area | Features |
|-------------------|--------------|
| **Fashion as Self-Expression** | Style Canvas, AI Virtual Try-On, AI Style Companion |
| **Creator Economy** | Style Hubs, Fashion Challenges, Real-Time Group Voting |
| **Building for Gen Alpha** | AI Style Companion, Real-Time Group Voting, Saved Collections |

---

## Features

| Feature | What it does | Problem it solves |
|---|---|---|
| **AI Virtual Try-On** | Upload a photo, pick up to 6 garments, get a real AI-generated image of you wearing the look (Gemini 2.5 Flash Image via OpenRouter) | Removes "will this look good on me?" uncertainty before purchase |
| **Real-Time Group Voting** (Vote Room) | Share a look to a live room; friends vote/react and leave moderated feedback comments instantly over WebSockets, behind a one-time 18+ confirmation | Brings the WhatsApp-style outfit debate into the app instead of losing that traffic off-platform |
| **Style Canvas** | Drag-and-drop outfit builder from catalog items, with category → subcategory browsing (e.g. Women → Tops) and item names shown on every card | Lets users compose and preview a full look before deciding |
| **Style Hubs** | Curated style communities (Y2K, Cottagecore, Streetwear, etc.) | Community-driven fashion discovery |
| **Fashion Challenges** | Themed styling challenges users can enter and get voted on | Creator-economy engagement, keeps users returning between purchases |
| **AI Style Companion** | Instant outfit scoring plus an AI-generated mentor tip | Quick, personalized styling feedback |
| **Saved Collections** | Save looks/products for later | Standard retention feature, Gen Alpha-friendly |

---

Demo Video => https://drive.google.com/drive/folders/1-2bF7BWoxl1n1H0g_z8cVHZXXVswdweZ?usp=sharing

---

## Tech Stack

- **Frontend**: React + Vite (`artifacts/fitcheck`)
- **API server**: Express + Socket.IO (`artifacts/api-server`)
- **Database**: MongoDB via Mongoose (`lib/db`)
- **AI**: OpenRouter — Gemini 2.5 Flash Image for virtual try-on, plus the Style Companion's mentor tip
- **Real-time**: Socket.IO/WebSockets for live group voting and reactions
- **Monorepo**: pnpm workspaces + Turborepo-style package layout

See `artifacts/fitcheck/architecture-diagram.svg` for the high-level architecture.

---

## How to Run It / See the Output

Prerequisites: Node 22+ (Node 24 recommended) and a MongoDB connection string (a free [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) cluster works). On Windows, run these commands in Git Bash.

```bash
cp .env.example .env
# open .env and set MONGODB_URI (required)
# optionally set OPENROUTER_API_KEY to enable AI try-on + mentor tips

./run.sh
```

This installs dependencies on first run, fills an empty database with the starter catalog, starts the API server, waits for it to be healthy, and starts the frontend — then opens `http://localhost:20978` in your browser automatically.

To put the products, hubs and challenges back to their starting state, run the command below. It replaces everything in those three collections, including challenge entries and votes.

```bash
MONGODB_URI="<connection string>" pnpm --filter @workspace/scripts run seed-mongo
```

Without `OPENROUTER_API_KEY` set, the app still runs; only AI try-on generation and the Style Companion's mentor tip are skipped.

---

## Why FitCheck

Today's shopping journey usually ends after a purchase. Users discover fashion inspiration on platforms like Instagram and Pinterest, discuss outfits in WhatsApp groups, and finally buy somewhere else, with everything spread across separate apps, with no way to see how a look actually suits them first.

Our goal is to bring **fashion discovery, real AI-powered try-on, live group collaboration, and community engagement** into one place that users return to even when they aren't actively shopping.
