import { describe, expect, test } from "bun:test";

import rozeniteUiDriverBabelPlugin from "../src/index.ts";

const FIXTURE_NAMES = [
  "transforms-supported-elements",
  "transforms-aliases-and-merges-runtime-imports",
  "skips-elements-without-testid",
  "skips-non-react-native-components",
] as const;

const BABEL_CORE_PROMISE = loadBabelCore();

async function readFixture(
  fixtureName: (typeof FIXTURE_NAMES)[number],
  fileName: "input.tsx" | "output.tsx",
): Promise<string> {
  return Bun.file(new URL(`./fixtures/${fixtureName}/${fileName}`, import.meta.url)).text();
}

async function loadBabelCore() {
  return import(new URL("../../../node_modules/@babel/core/lib/index.js", import.meta.url).href);
}

async function transform(code: string, fileName: string): Promise<string> {
  const { transformSync } = await BABEL_CORE_PROMISE;
  const result = transformSync(code, {
    babelrc: false,
    configFile: false,
    filename: fileName,
    generatorOpts: {
      comments: false,
      compact: false,
    },
    parserOpts: {
      plugins: ["jsx", "typescript"],
      sourceType: "module",
    },
    plugins: [rozeniteUiDriverBabelPlugin],
  });

  return result?.code ?? "";
}

async function canonicalize(code: string, fileName: string): Promise<string> {
  const { transformSync } = await BABEL_CORE_PROMISE;
  const result = transformSync(code, {
    babelrc: false,
    configFile: false,
    filename: fileName,
    generatorOpts: {
      comments: false,
      compact: false,
    },
    parserOpts: {
      plugins: ["jsx", "typescript"],
      sourceType: "module",
    },
  });

  return result?.code ?? "";
}

describe("rozeniteUiDriverBabelPlugin", () => {
  for (const fixtureName of FIXTURE_NAMES) {
    test(fixtureName, async () => {
      const [input, expectedOutput] = await Promise.all([
        readFixture(fixtureName, "input.tsx"),
        readFixture(fixtureName, "output.tsx"),
      ]);

      const transformed = await transform(input, `${fixtureName}.tsx`);
      const canonicalExpected = await canonicalize(expectedOutput, `${fixtureName}.expected.tsx`);

      expect(transformed).toBeDefined();
      expect(await canonicalize(transformed, `${fixtureName}.actual.tsx`)).toBe(canonicalExpected);
    });
  }

  test("can be disabled", async () => {
    const { transformSync } = await BABEL_CORE_PROMISE;
    const input = [
      'import { Pressable } from "react-native";',
      "",
      'export const Example = () => <Pressable testID="cta" />;',
    ].join("\n");

    expect(
      transformSync(input, {
        babelrc: false,
        configFile: false,
        filename: "disabled.tsx",
        generatorOpts: {
          comments: false,
          compact: false,
        },
        parserOpts: {
          plugins: ["jsx", "typescript"],
          sourceType: "module",
        },
        plugins: [[rozeniteUiDriverBabelPlugin, { enabled: false }]],
      })?.code ?? "",
    ).toBe(await canonicalize(input, "disabled.expected.tsx"));
  });
});
