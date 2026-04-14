import { describe, expect, test } from "bun:test";

import { withAgentInteractionLogging, type AgentInteractionLogger } from "./logging";

function createLogger(): {
  readonly logger: AgentInteractionLogger;
  readonly logs: unknown[][];
  readonly errors: unknown[][];
} {
  const logs: unknown[][] = [];
  const errors: unknown[][] = [];

  return {
    logger: {
      log: (...data) => {
        logs.push([...data]);
      },
      error: (...data) => {
        errors.push([...data]);
      },
    },
    logs,
    errors,
  };
}

describe("withAgentInteractionLogging", () => {
  test("logs readable call and result summaries when enabled", async () => {
    const { logger, logs, errors } = createLogger();
    const handler = withAgentInteractionLogging({
      enabled: true,
      pluginId: "@rozenite-ui-driver/plugin",
      toolName: "find-elements",
      logger,
      handler: async (input: { readonly mode: string; readonly value: string }) => ({
        status: "matched",
        count: 1,
        message: `${input.mode} selector "${input.value}" matched 1 element.`,
      }),
    });

    await expect(handler({ mode: "exact", value: "demo.form.message" })).resolves.toEqual({
      status: "matched",
      count: 1,
      message: 'exact selector "demo.form.message" matched 1 element.',
    });

    expect(errors).toHaveLength(0);
    expect(logs).toHaveLength(2);
    expect(logs[0]).toEqual([
      '[Rozenite UI Driver] Calling @rozenite-ui-driver/plugin.find-elements for selector exact "demo.form.message".',
    ]);
    expect(logs[1]?.[0]).toEqual(
      expect.stringContaining(
        "[Rozenite UI Driver] Completed @rozenite-ui-driver/plugin.find-elements in ",
      ),
    );
    expect(logs[1]?.[0]).toEqual(
      expect.stringContaining('exact selector "demo.form.message" matched 1 element.'),
    );
    expect(logs[1]).toHaveLength(1);
  });

  test("includes readable target details for action tools", async () => {
    const { logger, logs } = createLogger();
    const handler = withAgentInteractionLogging({
      enabled: true,
      pluginId: "@rozenite-ui-driver/plugin",
      toolName: "type-text",
      logger,
      handler: () => ({
        resolution: "resolved",
        message: 'Typed text into "demo.form.message" (rozenite-element-1).',
      }),
    });

    await expect(
      handler({
        selector: {
          mode: "exact",
          value: "demo.form.message",
        },
        text: "console log smoke test",
      }),
    ).resolves.toEqual({
      resolution: "resolved",
      message: 'Typed text into "demo.form.message" (rozenite-element-1).',
    });

    expect(logs[0]).toEqual([
      '[Rozenite UI Driver] Calling @rozenite-ui-driver/plugin.type-text for selector exact "demo.form.message" with text "console log smoke test".',
    ]);
  });

  test("logs readable errors and rethrows them when enabled", async () => {
    const { logger, logs, errors } = createLogger();
    const failure = new Error("boom");
    const handler = withAgentInteractionLogging({
      enabled: true,
      pluginId: "@rozenite-ui-driver/plugin",
      toolName: "press",
      logger,
      handler: () => {
        throw failure;
      },
    });

    await expect(handler({ elementId: "button" })).rejects.toThrow("boom");

    expect(logs).toHaveLength(1);
    expect(logs[0]).toEqual([
      '[Rozenite UI Driver] Calling @rozenite-ui-driver/plugin.press for elementId "button".',
    ]);
    expect(errors).toHaveLength(1);
    expect(errors[0]?.[0]).toEqual(
      expect.stringContaining("[Rozenite UI Driver] Failed @rozenite-ui-driver/plugin.press in "),
    );
    expect(errors[0]?.[0]).toEqual(expect.stringContaining("boom."));
    expect(errors[0]?.[1]).toBe(failure);
  });

  test("stays silent when disabled", async () => {
    const { logger, logs, errors } = createLogger();
    const handler = withAgentInteractionLogging({
      enabled: false,
      pluginId: "@rozenite-ui-driver/plugin",
      toolName: "get-runtime-status",
      logger,
      handler: () => ({ ready: true }),
    });

    await expect(handler({})).resolves.toEqual({ ready: true });
    expect(logs).toHaveLength(0);
    expect(errors).toHaveLength(0);
  });
});
