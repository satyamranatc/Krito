# Krito CLI ⚡

**Krito** (`v2.2.0`) is a modern scaffolding CLI and live UI component registry for React, Tailwind CSS v4, Express.js, and MongoDB.

- **Official Website:** [https://www.krito.in/](https://www.krito.in/)
- **Creator:** [Satyam Rana](https://www.satyamrana.in/) — *Curiosity is the real compiler.*

---

## What's New in v2.2.0

- **Frontend-Only Scaffolding (`--frontend`):** Vite + React + Tailwind CSS v4 + React Router + Axios + Lucide React + built-in **SEO best practices** (`index.html` Open Graph/Twitter/canonical tags, `robots.txt`, `sitemap.xml`).
- **Backend-Only Scaffolding (`--backend`):** Modular Express.js + MongoDB/Mongoose + **Helmet** security headers + CORS + Dotenv + Nodemon + `GET /health` + graceful `SIGINT`/`SIGTERM` shutdown.
- **Full-Stack Scaffolding (default):** Both `frontend/` and `backend/` in one command with automatic rollback on error or `Ctrl+C`.
- **Live Component Registry (`krito list`, `krito add`, `krito prompt`):** Automatically pulls new components published on [https://www.krito.in/](https://www.krito.in/) — **no npm update required** whenever new components are added!

---

## Installation

```bash
npm install -g krito
```

---

## Scaffolding Commands

```bash
# Full-stack MERN app (frontend + backend)
krito my-app

# Frontend only (Vite + React + Tailwind v4 + SEO)
krito my-frontend --frontend

# Backend only (Express + MongoDB + Helmet + Healthcheck)
krito my-api --backend

# Scaffold directly inside the current directory
krito .
krito . --frontend
krito . --backend
```

---

## Live Component Registry (Zero npm Updates)

Whenever a new component is published on [krito.in](https://www.krito.in/components), it is immediately available in the CLI:

```bash
# List all live components from krito.in
krito list
krito list --category overlays

# Download any component directly into src/components/krito/
krito add button
krito add dialog --dir src/ui

# Print the ready-to-paste AI Agent Prompt for Cursor / Claude / Copilot
krito prompt dialog
```

---

## Requirements

- **Node.js** `>= 18`
- **npm** `>= 8`
- **MongoDB** (for backend database)

---

## License

ISC — Created by **[Satyam Rana](https://www.satyamrana.in/)**.
