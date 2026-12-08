# Krito (`krito` npm CLI) — by Satyam Rana

**Krito** (`v2.4.0`) is the official full-stack scaffolding CLI, **Krito Studio** visual stack builder, and live React & TypeScript UI component registry by **[Satyam Rana](https://www.satyamrana.in/)**.

- **Website:** [https://www.krito.in/](https://www.krito.in/)
- **Krito Studio (Visual UI Library Picker):** [https://www.krito.in/studio](https://www.krito.in/studio)
- **UI Components Catalog:** [https://www.krito.in/components](https://www.krito.in/components)
- **CLI Documentation:** [https://www.krito.in/cli](https://www.krito.in/cli)
- **VS Code Extension (`SatyamRana.krito`):** [Visual Studio Marketplace](https://marketplace.visualstudio.com/items?itemName=SatyamRana.krito) · [krito.in/vscode](https://www.krito.in/vscode)
- **Creator:** [Satyam Rana (satyamrana.in)](https://www.satyamrana.in/)

---

## Install `krito` from npm

```bash
npm install -g krito
# or run without installing globally:
npx krito@latest
```

Also works with **pnpm** and **bun**:

```bash
pnpm add -g krito
bun add -g krito
```

### One-Line Platform Installers
- **macOS / Linux:** `curl -fsSL https://www.krito.in/install.sh | bash`
- **Windows (PowerShell):** `irm https://www.krito.in/install.ps1 | iex`

---

## Krito Studio — Visual Library Picker (`krito studio`)

Launch **Krito Studio** directly from your terminal to pick React UI libraries (`React-Toastify`, `React Tabs`, `Sonner`, `Vaul`, `cmdk`, `Radix UI`, `Headless UI`, `Recharts`, `Motion`, `GSAP`, `React Hook Form`, `Zustand`, `TanStack Table`) and Express backend middleware (`Zod`, `JWT + bcryptjs`, `Morgan`, `express-rate-limit`, `Multer`) with checkboxes and install everything in one go:

```bash
krito studio my-app
```

---

## Interactive CLI & Direct Flags

```bash
# Interactive setup wizard
krito

# Direct non-interactive scaffolding
krito my-app --fullstack --yes
krito my-app --frontend --yes
krito my-api --backend --yes
krito my-app --frontend --packages react-toastify,sonner,motion --yes
```

---

## Live UI Component Registry (`krito.in`)

Install components and AI prompts synced live from [https://www.krito.in/components](https://www.krito.in/components):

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

## License

ISC — Created by **[Satyam Rana](https://www.satyamrana.in/)**.
