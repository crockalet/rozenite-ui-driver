import { existsSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";

const repoRoot = path.join(import.meta.dir, "..");
const canaryAppPackageJson = path.join(repoRoot, "examples", "expo-app", "package.json");
const vectorIconsNestedNodeModules = path.join(
  repoRoot,
  "node_modules",
  "@expo",
  "vector-icons",
  "node_modules",
);
const nestedExpoFontPackageJson = path.join(
  vectorIconsNestedNodeModules,
  "expo-font",
  "package.json",
);

if (!existsSync(canaryAppPackageJson) || !existsSync(nestedExpoFontPackageJson)) {
  process.exit(0);
}

const canaryAppPackage = JSON.parse(readFileSync(canaryAppPackageJson, "utf8")) as {
  dependencies?: Record<string, string>;
};
const expoVersion = canaryAppPackage.dependencies?.expo;

if (typeof expoVersion !== "string" || !expoVersion.includes("canary")) {
  process.exit(0);
}

const nestedExpoFontPackage = JSON.parse(readFileSync(nestedExpoFontPackageJson, "utf8")) as {
  version?: string;
};

if (
  typeof nestedExpoFontPackage.version === "string" &&
  nestedExpoFontPackage.version.includes("canary")
) {
  process.exit(0);
}

rmSync(vectorIconsNestedNodeModules, {
  force: true,
  recursive: true,
});
