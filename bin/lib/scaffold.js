import path from "path";
import fs from "fs-extra";
import { execa } from "execa";
import chalk from "chalk";
import {
  createSeoIndexHtml,
  createRobotsTxt,
  createSitemapXml,
  createGitignore,
  createStarterAppJsx,
  SERVER_JS_TEMPLATE,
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

async function setupFrontend(targetDir, appName) {
  console.log(chalk.cyan("\n→ Setting up Vite + React + Tailwind v4 frontend..."));
  const parentDir = path.dirname(targetDir);
  const folderName = path.basename(targetDir);

  await fs.ensureDir(parentDir);

  await execa(
    "npm",
    ["create", "vite@latest", folderName, "--", "--template", "react"],
    { cwd: parentDir, stdio: "inherit" }
  );

  console.log(
    chalk.blue("→ Installing frontend packages (Tailwind v4, Router, Axios, Lucide)...")
  );
  await execa("npm", ["install"], { cwd: targetDir, stdio: "inherit" });
  await execa(
    "npm",
    ["install", "react-router-dom", "axios", "lucide-react"],
    { cwd: targetDir, stdio: "inherit" }
  );
  await execa(
    "npm",
    ["install", "-D", "tailwindcss", "@tailwindcss/vite"],
    { cwd: targetDir, stdio: "inherit" }
  );

  // Configure Tailwind Vite plugin
  const viteConfigPath = path.join(targetDir, "vite.config.js");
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
  await fs.outputFile(
    path.join(targetDir, "src", "index.css"),
    `@import "tailwindcss";\n`
  );
  await fs.outputFile(
    path.join(targetDir, "index.html"),
    createSeoIndexHtml(appName)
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
    path.join(targetDir, "src", "App.jsx"),
    createStarterAppJsx(appName)
  );

  const frontendEnv = `VITE_API_URL=http://localhost:5000\nVITE_APP_NAME=${appName}\n`;
  await fs.outputFile(path.join(targetDir, ".env"), frontendEnv);
  await fs.outputFile(path.join(targetDir, ".env.example"), frontendEnv);
}

async function setupBackend(targetDir, appName) {
  console.log(
    chalk.cyan("\n→ Setting up Express + MongoDB/Mongoose + Helmet backend...")
  );
  await fs.ensureDir(targetDir);

  for (const sub of ["routes", "models", "controllers", "middleware", "config"]) {
    await fs.ensureDir(path.join(targetDir, sub));
  }

  const backendEnv = `PORT=5000\nCLIENT_URL=http://localhost:5173\nMONGO_URI=mongodb://localhost:27017/${appName}\n`;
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
  await fs.outputFile(path.join(targetDir, "server.js"), SERVER_JS_TEMPLATE);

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

  console.log(
    chalk.blue("→ Installing backend packages (express, cors, helmet, mongoose, dotenv)...")
  );
  await execa(
    "npm",
    ["install", "express", "cors", "helmet", "mongoose", "dotenv"],
    { cwd: targetDir, stdio: "inherit" }
  );
  await execa("npm", ["install", "-D", "nodemon"], {
    cwd: targetDir,
    stdio: "inherit",
  });
}

export async function scaffoldProject(projectArg, mode = "fullstack") {
  const check = validateProjectName(projectArg);
  if (!check.valid) {
    console.log(chalk.red(`Invalid project name: ${check.reason}`));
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
      console.log(chalk.yellow("\nRolling back partial setup..."));
      await fs.remove(appPath);
    }
  };

  const onSigInt = async () => {
    console.log(chalk.yellow("\nSetup cancelled (SIGINT)."));
    await rollback();
    process.exit(130);
  };
  process.once("SIGINT", onSigInt);

  try {
    console.log(
      chalk.cyan(
        `\nKrito ⚡ Scaffolding ${chalk.bold(mode)} app: ${chalk.bold(appName)}\n`
      )
    );
    await fs.ensureDir(appPath);
    await fs.outputFile(path.join(appPath, ".gitignore"), createGitignore());

    if (mode === "frontend") {
      await setupFrontend(
        isCurrentDir ? path.join(appPath, "frontend") : appPath,
        appName
      );
    } else if (mode === "backend") {
      await setupBackend(
        isCurrentDir ? path.join(appPath, "backend") : appPath,
        appName
      );
    } else {
      await setupFrontend(path.join(appPath, "frontend"), appName);
      await setupBackend(path.join(appPath, "backend"), appName);
    }

    process.off("SIGINT", onSigInt);

    console.log(chalk.greenBright(`\n✓ Krito ${mode} setup complete!\n`));
    if (mode === "frontend") {
      console.log(
        chalk.yellow(
          isCurrentDir
            ? "  cd frontend && npm run dev"
            : `  cd ${projectArg} && npm run dev`
        )
      );
    } else if (mode === "backend") {
      console.log(
        chalk.yellow(
          isCurrentDir
            ? "  cd backend && npm run dev"
            : `  cd ${projectArg} && npm run dev`
        )
      );
    } else {
      const prefix = isCurrentDir ? "" : `${projectArg}/`;
      console.log(chalk.yellow(`  cd ${prefix}frontend && npm run dev`));
      console.log(chalk.yellow(`  cd ${prefix}backend && npm run dev`));
    }
    console.log(
      chalk.gray(
        `\nPull live UI components anytime (no npm update needed): ${chalk.cyan("krito list")} or ${chalk.cyan("krito add <slug>")}\n`
      )
    );
  } catch (err) {
    process.off("SIGINT", onSigInt);
    console.error(chalk.red("\nSetup failed:"), err.message || err);
    await rollback();
    process.exit(1);
  }
}
