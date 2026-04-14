import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

interface PluginPackageJson {
  readonly name?: string;
  readonly version?: string;
  readonly description?: string;
}

const packageRoot = import.meta.dir;
const distDir = path.join(packageRoot, "dist");

const packageJson = JSON.parse(
  await readFile(path.join(packageRoot, "package.json"), "utf8"),
) as PluginPackageJson;

const manifest = {
  name: packageJson.name ?? "@rozenite-ui-driver/plugin",
  version: packageJson.version ?? "0.0.0",
  description: packageJson.description ?? "Rozenite UI driver agent tools and DevTools panel",
  panels: [
    {
      name: "UI Driver",
      source: "/panel.html",
    },
  ],
};

const panelHtml = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Rozenite UI Driver</title>
    <style>
      :root {
        color-scheme: dark;
        font-family:
          Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont,
          "Segoe UI", sans-serif;
      }

      body {
        margin: 0;
        background: #111827;
        color: #f9fafb;
      }

      main {
        max-width: 42rem;
        margin: 0 auto;
        padding: 24px;
      }

      h1 {
        margin: 0 0 8px;
        font-size: 24px;
      }

      p {
        margin: 0 0 16px;
        line-height: 1.5;
        color: #d1d5db;
      }

      .card {
        border: 1px solid #374151;
        border-radius: 14px;
        background: #1f2937;
        padding: 16px;
        margin-top: 16px;
      }

      code {
        font-family:
          ui-monospace, SFMono-Regular, SFMono-Regular, Menlo, Monaco, Consolas,
          "Liberation Mono", "Courier New", monospace;
        color: #93c5fd;
      }

      ul {
        margin: 12px 0 0;
        padding-left: 20px;
        color: #e5e7eb;
      }

      li + li {
        margin-top: 8px;
      }
    </style>
  </head>
  <body>
    <main>
      <h1>Rozenite UI Driver</h1>
      <p>
        This package exposes agent tools from the running React Native app and
        ships this lightweight panel so <code>@rozenite/metro</code> can
        discover it as a Rozenite plugin.
      </p>

      <section class="card">
        <strong>Agent-first workflow</strong>
        <ul>
          <li>Mount <code>RozeniteUiDriverAgentTools</code> in the app root.</li>
          <li>Use <code>rozenite agent</code> to find elements and perform actions.</li>
          <li>
            Target elements by <code>testID</code> with exact, contains, or
            regex selectors.
          </li>
        </ul>
      </section>
    </main>
  </body>
</html>
`;

await rm(distDir, { recursive: true, force: true });
await mkdir(distDir, { recursive: true });
await writeFile(
  path.join(distDir, "rozenite.json"),
  JSON.stringify(manifest, null, 2) + "\n",
  "utf8",
);
await writeFile(path.join(distDir, "panel.html"), panelHtml, "utf8");
