import path from "path";
import fs from "fs-extra";
import chalk from "chalk";

const DEFAULT_REGISTRY_URL = "https://www.krito.in";

export function getRegistryUrl() {
  return (process.env.KRITO_REGISTRY_URL || DEFAULT_REGISTRY_URL).replace(
    /\/+$/,
    ""
  );
}

function toPascalCase(str) {
  return str
    .replace(/[^a-zA-Z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join("");
}

async function fetchJson(url) {
  const res = await fetch(url, {
    headers: {
      Accept: "application/json",
      "User-Agent": "krito-cli/2.2.0",
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg =
      data.error || `Registry returned HTTP ${res.status} for ${url}`;
    const err = new Error(msg);
    err.hint = data.hint;
    throw err;
  }
  return data;
}

export async function listRemoteComponents({ category, search } = {}) {
  const base = getRegistryUrl();
  const params = new URLSearchParams();
  if (category) params.set("category", category);
  if (search) params.set("search", search);

  const query = params.toString() ? `?${params.toString()}` : "";
  const url = `${base}/api/registry${query}`;

  console.log(chalk.gray(`\nFetching live components from ${base}...\n`));
  const data = await fetchJson(url);
  const components = data.components || [];

  if (components.length === 0) {
    console.log(chalk.yellow("No components matched your filter."));
    return;
  }

  console.log(
    chalk.cyan.bold(`Krito Live Component Registry (${components.length})\n`)
  );

  for (const item of components) {
    const badge =
      item.source === "mongodb"
        ? chalk.green("[live]")
        : chalk.gray("[core]");
    console.log(
      `  ${chalk.bold.white(item.slug.padEnd(22))} ${chalk.teal ? chalk.cyan(item.category.padEnd(14)) : chalk.cyan(item.category.padEnd(14))} ${badge}`
    );
    console.log(`    ${chalk.gray(item.summary)}\n`);
  }

  console.log(chalk.gray("Add any component directly into your project:"));
  console.log(chalk.cyan("  krito add <slug>"));
  console.log(chalk.gray("Or print its AI agent prompt:"));
  console.log(chalk.cyan("  krito prompt <slug>\n"));
}

export async function addRemoteComponent(slug, { targetDir } = {}) {
  if (!slug) {
    console.log(chalk.red("Please specify a component slug."));
    console.log(chalk.gray("Usage: krito add <slug>  (e.g. krito add button)"));
    process.exit(1);
  }

  const base = getRegistryUrl();
  const url = `${base}/api/registry/${encodeURIComponent(slug.toLowerCase())}`;

  console.log(
    chalk.gray(`\nFetching "${slug}" live from ${base} (no npm update required)...`)
  );

  const data = await fetchJson(url);
  const component = data.component;
  if (!component) {
    throw new Error(`Component "${slug}" was empty in registry response.`);
  }

  const cwd = process.cwd();
  const hasSrc = await fs.pathExists(path.join(cwd, "src"));
  const defaultDir = hasSrc
    ? path.join("src", "components", "krito")
    : path.join("components", "krito");
  const resolvedDir = path.resolve(cwd, targetDir || defaultDir);

  const hasTsConfig = await fs.pathExists(path.join(cwd, "tsconfig.json"));
  const ext = hasTsConfig ? "tsx" : "jsx";
  const fileName = `${toPascalCase(component.name)}.${ext}`;
  const outPath = path.join(resolvedDir, fileName);

  await fs.ensureDir(resolvedDir);
  await fs.writeFile(outPath, `${component.code.trim()}\n`, "utf8");

  console.log(
    chalk.greenBright(`\n✓ Added ${component.name} (${component.category})`)
  );
  console.log(chalk.gray(`  File: ${path.relative(cwd, outPath)}`));
  if (component.installCmd) {
    console.log(chalk.gray(`  Deps: ${chalk.cyan(component.installCmd)}`));
  }
  console.log(
    chalk.gray(`  Tip:  Run ${chalk.cyan(`krito prompt ${component.slug}`)} to get the AI agent prompt.\n`)
  );
}

export async function showRemotePrompt(slug) {
  if (!slug) {
    console.log(chalk.red("Please specify a component slug."));
    console.log(chalk.gray("Usage: krito prompt <slug>"));
    process.exit(1);
  }

  const base = getRegistryUrl();
  const url = `${base}/api/registry/${encodeURIComponent(slug.toLowerCase())}`;

  const data = await fetchJson(url);
  const component = data.component;
  if (!component) {
    throw new Error(`Component "${slug}" not found.`);
  }

  console.log(
    chalk.cyan.bold(`\n─── AI Agent Prompt for ${component.name} ───\n`)
  );
  console.log(component.aiPrompt);
  console.log(chalk.cyan.bold("\n───────────────────────────────────────────\n"));
}
