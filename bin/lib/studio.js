import http from "http";
import { execa } from "execa";
import chalk from "chalk";
import * as p from "@clack/prompts";
import { getRegistryUrl } from "./registry.js";

async function openBrowser(url) {
  const platform = process.platform;
  try {
    if (platform === "darwin") {
      await execa("open", [url]);
    } else if (platform === "win32") {
      await execa("cmd", ["/c", "start", "", url]);
    } else {
      await execa("xdg-open", [url]);
    }
    return true;
  } catch {
    return false;
  }
}

export async function launchKritoStudio(initialProject = "my-krito-app") {
  const baseUrl = getRegistryUrl();

  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      // Allow requests from krito.in and localhost dev
      const origin = req.headers.origin || "*";
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
      res.setHeader("Access-Control-Allow-Headers", "Content-Type");

      if (req.method === "OPTIONS") {
        res.writeHead(204);
        res.end();
        return;
      }

      if (req.method === "POST" && req.url === "/apply") {
        let body = "";
        req.on("data", (chunk) => {
          body += chunk;
          if (body.length > 100_000) {
            req.destroy();
          }
        });
        req.on("end", () => {
          try {
            const payload = JSON.parse(body);
            res.writeHead(200, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ ok: true }));
            server.close(() => resolve(payload));
          } catch {
            res.writeHead(400, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ error: "Invalid JSON payload" }));
          }
        });
        return;
      }

      res.writeHead(404);
      res.end("Not found");
    });

    const onSigInt = () => {
      server.close();
      p.cancel("Krito Studio session cancelled.");
      process.exit(0);
    };
    process.once("SIGINT", onSigInt);

    server.listen(0, "127.0.0.1", async () => {
      const address = server.address();
      if (!address || typeof address === "string") {
        reject(new Error("Could not start local Studio callback server."));
        return;
      }

      const callbackUrl = `http://127.0.0.1:${address.port}/apply`;
      const studioUrl = `${baseUrl}/studio?callback=${encodeURIComponent(callbackUrl)}&project=${encodeURIComponent(initialProject)}`;

      const s = p.spinner();
      s.start("Opening Krito Studio in your browser...");
      const opened = await openBrowser(studioUrl);
      s.stop(
        opened
          ? "Krito Studio opened in your browser."
          : "Open the link below in your browser:"
      );

      p.log.info(`${chalk.cyan.underline(studioUrl)}`);

      const waitSpinner = p.spinner();
      waitSpinner.start(
        "Waiting for you to pick libraries & click 'Install in Krito CLI'..."
      );

      server.once("close", () => {
        process.off("SIGINT", onSigInt);
        waitSpinner.stop("Received stack configuration from Krito Studio!");
      });
    });

    server.on("error", (err) => {
      process.off("SIGINT", onSigInt);
      reject(err);
    });
  });
}
