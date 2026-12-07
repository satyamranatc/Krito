#!/usr/bin/env node

import chalk from "chalk";
import { createRequire } from "module";
import { scaffoldProject } from "./lib/scaffold.js";
import {
  listRemoteComponents,
  addRemoteComponent,
  showRemotePrompt,
} from "./lib/registry.js";

const require = createRequire(import.meta.url);
const pkg = require("../package.json");

const args = process.argv.slice(2);

function printHelp() {
  console.log(`
${chalk.cyan.bold(`Krito CLI v${pkg.version}`)} — Full-Stack Scaffolder & Live UI Component Registry
${chalk.gray("Website: https://www.krito.in/  ·  Author: Satyam Rana (https://www.satyamrana.in/)")}

${chalk.bold("Project Scaffolding:")}
  ${chalk.cyan("krito <project-name>")}                 Scaffold full-stack app (frontend + backend)
  ${chalk.cyan("krito <project-name> --frontend")}      Scaffold frontend only (Vite + React + Tailwind v4 + SEO)
  ${chalk.cyan("krito <project-name> --backend")}       Scaffold backend only (Express + MongoDB + Helmet)
  ${chalk.cyan("krito . [--frontend | --backend]")}     Scaffold inside the current directory

${chalk.bold("Live Component Registry (auto-synced with https://www.krito.in, zero npm updates):")}
  ${chalk.cyan("krito list [--category <slug>]")}       List all live components from krito.in
  ${chalk.cyan("krito add <slug> [--dir <path>]")}      Download a component directly into your project
  ${chalk.cyan("krito prompt <slug>")}                  Print the AI Agent Prompt for Cursor / Claude / Copilot

${chalk.bold("Options:")}
  ${chalk.cyan("-f, --frontend")}                       Frontend-only scaffolding mode
  ${chalk.cyan("-b, --backend")}                        Backend-only scaffolding mode
  ${chalk.cyan("-v, --version")}                        Show CLI version
  ${chalk.cyan("-h, --help")}                           Show this help menu
`);
}

function getFlagValue(argv, flag) {
  const idx = argv.indexOf(flag);
  if (idx === -1 || idx + 1 >= argv.length) return undefined;
  return argv[idx + 1];
}

async function main() {
  if (args.length === 0 || args.includes("--help") || args.includes("-h")) {
    printHelp();
    return;
  }

  if (args.includes("--version") || args.includes("-v")) {
    console.log(`krito v${pkg.version}`);
    return;
  }

  const command = args[0];

  try {
    if (command === "list" || command === "components") {
      const category = getFlagValue(args, "--category") || getFlagValue(args, "-c");
      const search = getFlagValue(args, "--search") || getFlagValue(args, "-s");
      await listRemoteComponents({ category, search });
      return;
    }

    if (command === "add") {
      const slug = args[1];
      const targetDir = getFlagValue(args, "--dir") || getFlagValue(args, "-d");
      await addRemoteComponent(slug, { targetDir });
      return;
    }

    if (command === "prompt") {
      const slug = args[1];
      await showRemotePrompt(slug);
      return;
    }

    // Support both `krito my-app --frontend` and `krito create my-app --frontend`
    const projectArg = command === "create" ? args[1] : command;
    if (!projectArg || projectArg.startsWith("-")) {
      console.log(chalk.red("Please provide a project name or '.'"));
      printHelp();
      process.exit(1);
    }

    const isFrontendOnly = args.includes("--frontend") || args.includes("-f");
    const isBackendOnly = args.includes("--backend") || args.includes("-b");

    if (isFrontendOnly && isBackendOnly) {
      console.log(
        chalk.red("Choose either --frontend or --backend, or omit both for full-stack.")
      );
      process.exit(1);
    }

    const mode = isFrontendOnly
      ? "frontend"
      : isBackendOnly
        ? "backend"
        : "fullstack";

    await scaffoldProject(projectArg, mode);
  } catch (err) {
    console.error(chalk.red(`\nError: ${err.message || err}`));
    if (err.hint) {
      console.log(chalk.gray(`Hint: ${err.hint}`));
    }
    process.exit(1);
  }
}

main();
