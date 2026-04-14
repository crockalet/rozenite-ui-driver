import { existsSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";

const repoRoot = path.join(import.meta.dir, "..");
const canaryAppPackageJson = path.join(repoRoot, "examples", "expo-app", "package.json");

if (!existsSync(canaryAppPackageJson)) {
  process.exit(0);
}

const canaryAppPackage = JSON.parse(readFileSync(canaryAppPackageJson, "utf8")) as {
  dependencies?: Record<string, string>;
};
const expoVersion = canaryAppPackage.dependencies?.expo;

if (typeof expoVersion !== "string" || !expoVersion.includes("canary")) {
  process.exit(0);
}

// Bun can nest duplicate Expo installs under these packages on canary releases,
// and expo-doctor treats those duplicates as an invalid dependency graph.
const nestedNodeModuleDirs = [
  path.join(repoRoot, "node_modules", "@expo", "vector-icons", "node_modules"),
  path.join(repoRoot, "node_modules", "expo-font", "node_modules"),
  path.join(repoRoot, "node_modules", "@expo", "dom-webview", "node_modules"),
];

for (const directory of nestedNodeModuleDirs) {
  if (existsSync(directory)) {
    rmSync(directory, {
      force: true,
      recursive: true,
    });
  }
}
