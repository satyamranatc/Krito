export function createSeoIndexHtml(appName, useTypeScript = false) {
  const title = appName
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
  const entry = useTypeScript ? "/src/main.tsx" : "/src/main.jsx";

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
    <meta name="theme-color" content="#0d9488" />
    <title>${title} — Built with Krito</title>
    <meta
      name="description"
      content="${title} — Modern React & Tailwind CSS web application scaffolded with Krito CLI (https://www.krito.in/)."
    />
    <meta name="robots" content="index, follow" />
    <link rel="canonical" href="https://example.com/" />

    <!-- Open Graph -->
    <meta property="og:type" content="website" />
    <meta property="og:title" content="${title}" />
    <meta
      property="og:description"
      content="${title} — Modern React & Tailwind CSS web application scaffolded with Krito."
    />
    <meta property="og:url" content="https://example.com/" />

    <!-- Twitter Card -->
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${title}" />
    <meta
      name="twitter:description"
      content="${title} — Modern React & Tailwind CSS web application scaffolded with Krito."
    />
  </head>
  <body class="bg-white text-slate-900 antialiased">
    <div id="root"></div>
    <script type="module" src="${entry}"></script>
  </body>
</html>
`;
}

export function createRobotsTxt() {
  return `User-agent: *
Allow: /

Sitemap: https://example.com/sitemap.xml
`;
}

export function createSitemapXml() {
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>https://example.com/</loc>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
</urlset>
`;
}

export function createGitignore() {
  return `# Dependencies
node_modules/

# Environment
.env
.env.local
.env.*.local

# Build outputs
dist/
build/

# Logs & OS
*.log
.DS_Store
`;
}

export function createStarterApp(appName, { hasSonner = false } = {}) {
  const sonnerImport = hasSonner
    ? `import { Toaster, toast } from "sonner";\n`
    : "";
  const sonnerJsx = hasSonner
    ? `\n      <Toaster position="bottom-right" richColors />`
    : "";
  const toastButton = hasSonner
    ? `
          <button
            type="button"
            onClick={() => toast.success("Krito is ready to ship!")}
            className="inline-flex h-11 items-center gap-2 rounded-full border border-teal-600/20 bg-teal-50 px-5 text-sm font-medium text-teal-800 transition hover:bg-teal-100"
          >
            Test Toast
          </button>`
    : "";

  return `import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ArrowRight, Layers, Terminal } from "lucide-react";
${sonnerImport}
function HomePage() {
  return (
    <main className="min-h-dvh bg-white text-slate-900">
      <div className="mx-auto flex min-h-dvh max-w-4xl flex-col items-center justify-center px-6 py-20 text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-teal-600/20 bg-teal-50 px-4 py-1.5 text-sm font-medium text-teal-800">
          <Layers className="h-4 w-4" />
          <span>Scaffolded with Krito</span>
        </div>

        <h1 className="mt-6 text-4xl font-semibold tracking-tight text-slate-950 sm:text-6xl">
          Welcome to <span className="text-teal-600">${appName}</span>
        </h1>

        <p className="mt-4 max-w-xl text-lg text-slate-600">
          Vite, React, Tailwind CSS v4, React Router, Axios, Lucide React, and
          SEO metadata are pre-configured. Pull live UI components anytime with{" "}
          <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-sm text-teal-800">
            krito add &lt;component&gt;
          </code>
          .
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <a
            href="https://www.krito.in/components"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-11 items-center gap-2 rounded-full bg-teal-600 px-6 text-sm font-medium text-white transition hover:bg-teal-700"
          >
            Browse Krito Components
            <ArrowRight className="h-4 w-4" />
          </a>${toastButton}
          <div className="inline-flex h-11 items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-5 font-mono text-sm text-slate-700">
            <Terminal className="h-4 w-4 text-teal-600" />
            <span>krito list</span>
          </div>
        </div>
      </div>
    </main>
  );
}

export default function App() {
  return (
    <BrowserRouter>${sonnerJsx}
      <Routes>
        <Route path="/" element={<HomePage />} />
      </Routes>
    </BrowserRouter>
  );
}
`;
}

export function createServerJs({
  hasRateLimit = false,
  hasMorgan = false,
} = {}) {
  const rateLimitImport = hasRateLimit
    ? `import rateLimit from "express-rate-limit";\n`
    : "";
  const morganImport = hasMorgan ? `import morgan from "morgan";\n` : "";

  const rateLimitUse = hasRateLimit
    ? `\napp.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 100, standardHeaders: true, legacyHeaders: false }));`
    : "";
  const morganUse = hasMorgan ? `\napp.use(morgan("dev"));` : "";

  return `import express from "express";
import cors from "cors";
import helmet from "helmet";
import dotenv from "dotenv";
${rateLimitImport}${morganImport}import { connectDB } from "./config/dbConfig.js";
import healthRoutes from "./routes/healthRoutes.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Security & Core Middleware
app.use(helmet());${rateLimitUse}${morganUse}
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true,
  })
);
app.use(express.json({ limit: "1mb" }));

// Routes
app.get("/", (_req, res) => {
  res.json({
    status: "ok",
    message: "Krito API is live",
    docs: "https://www.krito.in/cli",
  });
});
app.use("/health", healthRoutes);

// 404 Handler
app.use((_req, res) => {
  res.status(404).json({ error: "Route not found" });
});

// Central Error Handler
app.use((err, _req, res, _next) => {
  console.error("Unhandled error:", err);
  res.status(err.status || 500).json({
    error: err.message || "Internal server error",
  });
});

const startServer = async () => {
  await connectDB();
  const server = app.listen(PORT, () => {
    console.log(\`Krito server running at http://localhost:\${PORT}\`);
  });

  const shutdown = () => {
    console.log("\\nShutting down gracefully...");
    server.close(() => process.exit(0));
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
};

startServer();
`;
}

export const DB_CONFIG_TEMPLATE = `import mongoose from "mongoose";

export const connectDB = async () => {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    console.warn("MONGO_URI not set — running without database connection.");
    return;
  }

  try {
    await mongoose.connect(uri);
    console.log(\`MongoDB connected: \${mongoose.connection.name}\`);
  } catch (error) {
    console.error("MongoDB connection failed:", error.message);
    process.exit(1);
  }
};
`;

export const HEALTH_ROUTE_TEMPLATE = `import { Router } from "express";

const router = Router();

router.get("/", (_req, res) => {
  res.json({
    status: "healthy",
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

export default router;
`;
