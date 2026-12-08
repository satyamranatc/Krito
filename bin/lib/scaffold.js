import path from "path";
import fs from "fs-extra";
import { execa } from "execa";
import chalk from "chalk";
import * as p from "@clack/prompts";
import {
  createSeoIndexHtml,
  createRobotsTxt,
  createSitemapXml,
  createGitignore,
  createStarterApp,
  createServerJs,
  DB_CONFIG_TEMPLATE,
  HEALTH_ROUTE_TEMPLATE,
} from "./templates.js";

export function validateProjectName(name) {
  if (name === ".") return { valid: true };
  if (!name || name.length > 214) {
    return { valid: false, reason: "Name must be between 1 and 214 characters." };
  }
  if (/^[._]/.test(name)) {
    return { valid: false, reason: "Name cannot start with a dot or underscore." };
  }
  if (!/^[a-z0-9._~-]+$/.test(name)) {
    return {
      valid: false,
      reason:
        "Use lowercase letters, numbers, hyphens, dots, underscores, or tildes only.",
    };
  }
  return { valid: true };
}

async function setupFrontend(
  targetDir,
  appName,
  { useTypeScript = true, frontendTools = [], extraFrontendPackages = [] } = {}
) {
  const s = p.spinner();
  const parentDir = path.dirname(targetDir);
  const folderName = path.basename(targetDir);
  const viteTemplate = useTypeScript ? "react-ts" : "react";

  await fs.ensureDir(parentDir);

  s.start(`Creating Vite + React (${useTypeScript ? "TypeScript" : "JS"}) app...`);
  await execa(
    "npm",
    ["create", "vite@latest", folderName, "--", "--template", viteTemplate],
    { cwd: parentDir, stdio: "pipe" }
  );
  s.stop("Vite + React scaffolded.");

  const baseDeps = ["react-router-dom", "axios", "lucide-react"];
  const extraDeps = [...extraFrontendPackages];
  if (frontendTools.includes("motion")) extraDeps.push("motion");
  if (frontendTools.includes("sonner")) extraDeps.push("sonner");
  if (frontendTools.includes("zustand")) extraDeps.push("zustand");

  const uniqueDeps = Array.from(new Set([...baseDeps, ...extraDeps]));

  s.start(
    `Installing Tailwind CSS v4 + ${uniqueDeps.join(", ")}...`
  );
  await execa("npm", ["install"], { cwd: targetDir, stdio: "pipe" });
  await execa("npm", ["install", ...uniqueDeps], {
    cwd: targetDir,
    stdio: "pipe",
  });
  await execa("npm", ["install", "-D", "tailwindcss", "@tailwindcss/vite"], {
    cwd: targetDir,
    stdio: "pipe",
  });
  s.stop("Frontend dependencies installed.");

  // Configure Tailwind Vite plugin
  const viteConfigName = useTypeScript ? "vite.config.ts" : "vite.config.js";
  const viteConfigPath = path.join(targetDir, viteConfigName);
  if (await fs.pathExists(viteConfigPath)) {
    let viteConfig = await fs.readFile(viteConfigPath, "utf8");
    if (!viteConfig.includes("@tailwindcss/vite")) {
      viteConfig = viteConfig.replace(
        "import { defineConfig } from 'vite'",
        "import { defineConfig } from 'vite'\nimport tailwindcss from '@tailwindcss/vite'"
      );
      viteConfig = viteConfig.includes("plugins: [")
        ? viteConfig.replace("plugins: [", "plugins: [\n    tailwindcss(),")
        : viteConfig.replace(
            "export default defineConfig({",
            "export default defineConfig({\n  plugins: [tailwindcss()],"
          );
      await fs.writeFile(viteConfigPath, viteConfig, "utf8");
    }
  }

  // Tailwind v4 entry + SEO-ready index.html, robots.txt, sitemap.xml
  const appExt = useTypeScript ? "tsx" : "jsx";
  await fs.outputFile(
    path.join(targetDir, "src", "index.css"),
    `@import "tailwindcss";\n`
  );
  await fs.outputFile(
    path.join(targetDir, "index.html"),
    createSeoIndexHtml(appName, useTypeScript)
  );
  await fs.outputFile(
    path.join(targetDir, "public", "robots.txt"),
    createRobotsTxt()
  );
  await fs.outputFile(
    path.join(targetDir, "public", "sitemap.xml"),
    createSitemapXml()
  );
  await fs.outputFile(
    path.join(targetDir, "src", `App.${appExt}`),
    createStarterApp(appName, { hasSonner: frontendTools.includes("sonner") })
  );

  const frontendEnv = `VITE_API_URL=http://localhost:5000\nVITE_APP_NAME=${appName}\n`;
  await fs.outputFile(path.join(targetDir, ".env"), frontendEnv);
  await fs.outputFile(path.join(targetDir, ".env.example"), frontendEnv);
}

async function setupBackend(
  targetDir,
  appName,
  { backendTools = [], extraBackendPackages = [] } = {}
) {
  const s = p.spinner();
  await fs.ensureDir(targetDir);

  for (const sub of ["routes", "models", "controllers", "middleware", "config"]) {
    await fs.ensureDir(path.join(targetDir, sub));
  }

  const hasRateLimit =
    backendTools.includes("rate-limit") ||
    extraBackendPackages.includes("express-rate-limit");
  const hasMorgan =
    backendTools.includes("morgan") || extraBackendPackages.includes("morgan");
  const hasZod =
    backendTools.includes("zod") || extraBackendPackages.includes("zod");
  const hasAuth =
    backendTools.includes("auth") ||
    extraBackendPackages.includes("jsonwebtoken");

  const backendEnv = `PORT=5000\nCLIENT_URL=http://localhost:5173\nMONGO_URI=mongodb://localhost:27017/${appName}\n${hasAuth ? "JWT_SECRET=replace-with-strong-secret\n" : ""}`;
  await fs.outputFile(path.join(targetDir, ".env"), backendEnv);
  await fs.outputFile(path.join(targetDir, ".env.example"), backendEnv);
  await fs.outputFile(
    path.join(targetDir, "config", "dbConfig.js"),
    DB_CONFIG_TEMPLATE
  );
  await fs.outputFile(
    path.join(targetDir, "routes", "healthRoutes.js"),
    HEALTH_ROUTE_TEMPLATE
  );
  await fs.outputFile(
    path.join(targetDir, "server.js"),
    createServerJs({ hasRateLimit, hasMorgan })
  );

  const pkg = {
    name: `${appName}-backend`,
    version: "1.0.0",
    type: "module",
    main: "server.js",
    scripts: {
      start: "node server.js",
      dev: "nodemon server.js",
    },
  };
  await fs.outputFile(
    path.join(targetDir, "package.json"),
    `${JSON.stringify(pkg, null, 2)}\n`
  );

  const deps = ["express", "cors", "helmet", "mongoose", "dotenv", ...extraBackendPackages];
  if (hasRateLimit) deps.push("express-rate-limit");
  if (hasMorgan) deps.push("morgan");
  if (hasZod) deps.push("zod");
  if (hasAuth) deps.push("jsonwebtoken", "bcryptjs");

  const uniqueDeps = Array.from(new Set(deps));

  s.start(`Installing backend packages (${uniqueDeps.join(", ")})...`);
  await execa("npm", ["install", ...uniqueDeps], { cwd: targetDir, stdio: "pipe" });
  await execa("npm", ["install", "-D", "nodemon"], {
    cwd: targetDir,
    stdio: "pipe",
  });
  s.stop("Backend dependencies installed.");
}

export async function scaffoldProject(
  projectArg,
  {
    mode = "fullstack",
    useTypeScript = true,
    frontendTools = [],
    backendTools = [],
    extraFrontendPackages = [],
    extraBackendPackages = [],
  } = {}
) {
  const check = validateProjectName(projectArg);
  if (!check.valid) {
    p.cancel(`Invalid project name: ${check.reason}`);
    process.exit(1);
  }

  const isCurrentDir = projectArg === ".";
  const appPath = isCurrentDir
    ? process.cwd()
    : path.join(process.cwd(), projectArg);
  const appName = isCurrentDir ? path.basename(process.cwd()) : projectArg;

  const createdNewRoot = !isCurrentDir && !(await fs.pathExists(appPath));

  const rollback = async () => {
    if (createdNewRoot && (await fs.pathExists(appPath))) {
      p.log.warn("Rolling back partial setup...");
      await fs.remove(appPath);
    }
  };

  const onSigInt = async () => {
    await rollback();
    p.cancel("Setup cancelled.");
    process.exit(130);
  };
  process.once("SIGINT", onSigInt);

  try {
    await fs.ensureDir(appPath);
    await fs.outputFile(path.join(appPath, ".gitignore"), createGitignore());

    if (mode === "frontend") {
      await setupFrontend(
        isCurrentDir ? path.join(appPath, "frontend") : appPath,
        appName,
        { useTypeScript, frontendTools, extraFrontendPackages }
      );
    } else if (mode === "backend") {
      await setupBackend(
        isCurrentDir ? path.join(appPath, "backend") : appPath,
        appName,
        { backendTools, extraBackendPackages }
      );
    } else {
      await setupFrontend(path.join(appPath, "frontend"), appName, {
        useTypeScript,
        frontendTools,
        extraFrontendPackages,
      });
      await setupBackend(path.join(appPath, "backend"), appName, {
        backendTools,
        extraBackendPackages,
      });
    }

    process.off("SIGINT", onSigInt);

    const nextSteps = [];
    if (mode === "frontend") {
      nextSteps.push(
        isCurrentDir
          ? "cd frontend && npm run dev"
          : `cd ${projectArg} && npm run dev`
      );
    } else if (mode === "backend") {
      nextSteps.push(
        isCurrentDir
          ? "cd backend && npm run dev"
          : `cd ${projectArg} && npm run dev`
      );
    } else {
      const prefix = isCurrentDir ? "" : `${projectArg}/`;
      nextSteps.push(`cd ${prefix}frontend && npm run dev`);
      nextSteps.push(`cd ${prefix}backend && npm run dev`);
    }
    nextSteps.push("");
    nextSteps.push("Pull live UI components anytime (no npm update needed):");
    nextSteps.push("krito list");
    nextSteps.push("krito add <slug>");

    p.note(nextSteps.join("\n"), `Krito ${mode} setup complete`);
    p.outro(
      `${chalk.cyan("Ready to build!")} Docs & live components: ${chalk.underline("https://www.krito.in/")}`
    );
  } catch (err) {
    process.off("SIGINT", onSigInt);
    await rollback();
    p.cancel(`Setup failed: ${err.message || err}`);
    process.exit(1);
  }
}
