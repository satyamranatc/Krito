#!/usr/bin/env node

import chalk from "chalk";
import * as p from "@clack/prompts";
import { createRequire } from "module";
import { scaffoldProject, validateProjectName } from "./lib/scaffold.js";
import {
  listRemoteComponents,
  addRemoteComponent,
  showRemotePrompt,
} from "./lib/registry.js";
import { launchKritoStudio } from "./lib/studio.js";

const require = createRequire(import.meta.url);
const pkg = require("../package.json");

const args = process.argv.slice(2);

function printHelp() {
  console.log(`
${chalk.cyan.bold(`Krito CLI v${pkg.version}`)} — Interactive Scaffolder, Krito Studio & Live UI Registry
${chalk.gray("Website: https://www.krito.in/  ·  Author: Satyam Rana (https://www.satyamrana.in/)")}

${chalk.bold("Interactive Wizard & Visual Web Builder:")}
  ${chalk.cyan("krito")}                                Launch interactive wizard (Frontend / Backend / Full-Stack / Studio)
  ${chalk.cyan("krito studio [project-name]")}          Open Krito Studio on krito.in, check libraries, and install in one go

${chalk.bold("Direct Non-Interactive Modes:")}
  ${chalk.cyan("krito <name> --frontend --yes")}        Frontend only (Vite + React + Tailwind v4 + SEO)
  ${chalk.cyan("krito <name> --backend --yes")}         Backend only (Express + MongoDB + Helmet)
  ${chalk.cyan("krito <name> --fullstack --yes")}       Full-stack with default tools
  ${chalk.cyan("krito <name> --packages a,b --yes")}    Install extra npm libraries (e.g. react-toastify,react-tabs)

${chalk.bold("Live Component Registry (auto-synced with https://www.krito.in, zero npm updates):")}
  ${chalk.cyan("krito list [--category <slug>]")}       List all live components from krito.in
  ${chalk.cyan("krito add <slug> [--dir <path>]")}      Download a component directly into your project
  ${chalk.cyan("krito prompt <slug>")}                  Print the AI Agent Prompt for Cursor / Claude / Copilot

${chalk.bold("Options:")}
  ${chalk.cyan("-f, --frontend")}                       Frontend-only scaffolding mode
  ${chalk.cyan("-b, --backend")}                        Backend-only scaffolding mode
  ${chalk.cyan("--packages <a,b>")}                     Extra frontend npm packages (comma-separated)
  ${chalk.cyan("--backend-packages <a,b>")}             Extra backend npm packages (comma-separated)
  ${chalk.cyan("--js")}                                 Use JavaScript instead of TypeScript
  ${chalk.cyan("-y, --yes")}                            Skip interactive prompts
  ${chalk.cyan("-v, --version")}                        Show CLI version
  ${chalk.cyan("-h, --help")}                           Show this help menu
`);
}

function getFlagValue(argv, flag) {
  const idx = argv.indexOf(flag);
  if (idx === -1 || idx + 1 >= argv.length) return undefined;
  return argv[idx + 1];
}

function parseCsvList(raw) {
  if (!raw) return [];
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function checkCancel(value) {
  if (p.isCancel(value)) {
    p.cancel("Operation cancelled.");
    process.exit(0);
  }
  return value;
}

async function runStudioFlow(initialProject) {
  p.intro(
    `${chalk.bgCyan.black.bold(" KRITO STUDIO ")} ${chalk.gray(`v${pkg.version} · https://www.krito.in/studio`)}`
  );

  const config = await launchKritoStudio(initialProject || "my-krito-app");
  await scaffoldProject(config.projectName || "my-krito-app", {
    mode: config.mode || "fullstack",
    useTypeScript: config.useTypeScript !== false,
    extraFrontendPackages: Array.isArray(config.frontendPackages)
      ? config.frontendPackages
      : [],
    extraBackendPackages: Array.isArray(config.backendPackages)
      ? config.backendPackages
      : [],
  });
}

async function runInteractiveWizard(initialProjectArg, presetMode) {
  p.intro(
    `${chalk.bgCyan.black.bold(" KRITO ")} ${chalk.gray(`v${pkg.version} · https://www.krito.in/`)}`
  );

  let mode = presetMode;
  if (!mode) {
    mode = checkCancel(
      await p.select({
        message: "How would you like to scaffold your project?",
        options: [
          {
            value: "studio",
            label: "Open Krito Studio (Web Visual Picker)",
            hint: "Pick checkboxes on krito.in/studio & install everything in one go",
          },
          {
            value: "fullstack",
            label: "Full-Stack (Frontend + Backend)",
            hint: "Vite + React + Tailwind v4 + Express + MongoDB",
          },
          {
            value: "frontend",
            label: "Frontend Only",
            hint: "Vite + React + Tailwind v4 + Router + Axios + SEO",
          },
          {
            value: "backend",
            label: "Backend Only",
            hint: "Express + MongoDB/Mongoose + Helmet + Healthcheck",
          },
        ],
      })
    );
  }

  if (mode === "studio") {
    const config = await launchKritoStudio(initialProjectArg || "my-krito-app");
    await scaffoldProject(config.projectName || "my-krito-app", {
      mode: config.mode || "fullstack",
      useTypeScript: config.useTypeScript !== false,
      extraFrontendPackages: Array.isArray(config.frontendPackages)
        ? config.frontendPackages
        : [],
      extraBackendPackages: Array.isArray(config.backendPackages)
        ? config.backendPackages
        : [],
    });
    return;
  }

  let projectArg = initialProjectArg;
  if (!projectArg) {
    projectArg = checkCancel(
      await p.text({
        message: "What is your project name?",
        placeholder: "my-krito-app (or '.' for current directory)",
        defaultValue: "my-krito-app",
        validate(value) {
          const v = value.trim() || "my-krito-app";
          const res = validateProjectName(v);
          return res.valid ? undefined : res.reason;
        },
      })
    );
  }

  let useTypeScript = true;
  let frontendTools = [];
  let backendTools = [];

  if (mode === "frontend" || mode === "fullstack") {
    useTypeScript = checkCancel(
      await p.confirm({
        message: "Use TypeScript for the frontend?",
        initialValue: true,
      })
    );

    frontendTools = checkCancel(
      await p.multiselect({
        message: "Select extra frontend tools (Space to toggle, Enter to confirm):",
        required: false,
        options: [
          {
            value: "motion",
            label: "Motion (Framer Motion)",
            hint: "Spring physics & fluid UI transitions",
          },
          {
            value: "sonner",
            label: "Sonner Toasts",
            hint: "Pre-wired sleek toast notifications",
          },
          {
            value: "zustand",
            label: "Zustand",
            hint: "Minimal global state management",
          },
        ],
      })
    );
  }

  if (mode === "backend" || mode === "fullstack") {
    backendTools = checkCancel(
      await p.multiselect({
        message: "Select extra backend tools (Space to toggle, Enter to confirm):",
        required: false,
        options: [
          {
            value: "rate-limit",
            label: "express-rate-limit",
            hint: "Built-in API rate limiting middleware",
          },
          {
            value: "morgan",
            label: "Morgan",
            hint: "Clean HTTP request logger",
          },
          {
            value: "zod",
            label: "Zod",
            hint: "Type-safe request & env schema validation",
          },
          {
            value: "auth",
            label: "JWT + bcryptjs",
            hint: "Auth-ready token & password hashing packages",
          },
        ],
      })
    );
  }

  await scaffoldProject(projectArg, {
    mode,
    useTypeScript,
    frontendTools,
    backendTools,
  });
}

async function main() {
  if (args.includes("--help") || args.includes("-h")) {
    printHelp();
    return;
  }

  if (args.includes("--version") || args.includes("-v")) {
    console.log(`krito v${pkg.version}`);
    return;
  }

  const command = args[0];

  try {
    if (command === "studio" || command === "web") {
      const initialProject =
        args[1] && !args[1].startsWith("-") ? args[1] : undefined;
      await runStudioFlow(initialProject);
      return;
    }

    if (command === "list" || command === "components") {
      const category =
        getFlagValue(args, "--category") || getFlagValue(args, "-c");
      const search = getFlagValue(args, "--search") || getFlagValue(args, "-s");
      await listRemoteComponents({ category, search });
      return;
    }

    if (command === "add") {
      const slug = args[1];
      const targetDir =
        getFlagValue(args, "--dir") || getFlagValue(args, "-d");
      await addRemoteComponent(slug, { targetDir });
      return;
    }

    if (command === "prompt") {
      const slug = args[1];
      await showRemotePrompt(slug);
      return;
    }

    const isFrontendOnly = args.includes("--frontend") || args.includes("-f");
    const isBackendOnly = args.includes("--backend") || args.includes("-b");
    const isFullstack = args.includes("--fullstack");
    const skipPrompts = args.includes("--yes") || args.includes("-y");
    const useJs = args.includes("--js");
    const extraFrontendPackages = parseCsvList(getFlagValue(args, "--packages"));
    const extraBackendPackages = parseCsvList(
      getFlagValue(args, "--backend-packages")
    );

    if (isFrontendOnly && isBackendOnly) {
      console.log(
        chalk.red("Choose either --frontend, --backend, or --fullstack.")
      );
      process.exit(1);
    }

    const rawProject =
      command === "create"
        ? args[1]
        : command && !command.startsWith("-")
          ? command
          : undefined;

    const presetMode = isFrontendOnly
      ? "frontend"
      : isBackendOnly
        ? "backend"
        : isFullstack
          ? "fullstack"
          : undefined;

    if (skipPrompts && rawProject) {
      await scaffoldProject(rawProject, {
        mode: presetMode || "fullstack",
        useTypeScript: !useJs,
        extraFrontendPackages,
        extraBackendPackages,
      });
      return;
    }

    await runInteractiveWizard(rawProject, presetMode);
  } catch (err) {
    console.error(chalk.red(`\nError: ${err.message || err}`));
    if (err.hint) {
      console.log(chalk.gray(`Hint: ${err.hint}`));
    }
    process.exit(1);
  }
}

main();
