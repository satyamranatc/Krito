# Krito CLI ⚡

**Krito** (`v2.3.0`) is a cross-platform interactive scaffolding CLI and live UI component registry for React, Tailwind CSS v4, Express.js, and MongoDB.

- **Official Website:** [https://www.krito.in/](https://www.krito.in/)
- **Creator:** [Satyam Rana](https://www.satyamrana.in/) — *Curiosity is the real compiler.*

---

## Global Installation (Any Platform)

### npm / pnpm / bun (macOS, Linux & Windows)
```bash
npm install -g krito
# or
pnpm add -g krito
# or
bun add -g krito
```

### Zero-Install (Run Instantly)
```bash
npx krito
```

### One-Line Platform Installers
- **macOS / Linux:**
  ```bash
  curl -fsSL https://www.krito.in/install.sh | bash
  ```
- **Windows (PowerShell):**
  ```powershell
  irm https://www.krito.in/install.ps1 | iex
  ```

---

## Interactive Setup Wizard

Run `krito` anywhere to launch the interactive wizard—it clearly asks you to choose:
1. **Stack:** `Full-Stack (Frontend + Backend)`, `Frontend Only`, or `Backend Only`
2. **Language:** `TypeScript` or `JavaScript`
3. **Extra Tools:**
   - **Frontend:** `Motion (Framer Motion)`, `Sonner Toasts` (pre-wired), `Zustand`
   - **Backend:** `express-rate-limit` (pre-wired), `Morgan` (pre-wired), `Zod`, `JWT + bcryptjs`

```bash
krito
```

### Direct Non-Interactive Flags
```bash
krito my-app --frontend --yes
krito my-api --backend --yes
krito my-app --fullstack --yes
krito . --frontend
```

---

## Live Component Registry (Zero npm Updates)

Whenever a new component is published on [https://www.krito.in/admin](https://www.krito.in/components), it is immediately available in the CLI without updating npm:

```bash
krito list
krito list --category overlays
krito add button
krito prompt dialog
```

---

## Requirements

- **Node.js** `>= 18`
- **npm** `>= 8` (or `pnpm` / `bun`)

---

## License

ISC — Created by **[Satyam Rana](https://www.satyamrana.in/)**.
