export interface AgentInteractionLogger {
  readonly log: (...data: readonly unknown[]) => void;
  readonly error: (...data: readonly unknown[]) => void;
}

declare const console: AgentInteractionLogger;

export interface AgentInteractionLoggingOptions<TInput, TOutput> {
  readonly enabled?: boolean;
  readonly pluginId: string;
  readonly toolName: string;
  readonly handler: (args: TInput) => Promise<TOutput> | TOutput;
  readonly logger?: AgentInteractionLogger;
}

const LOG_PREFIX = "[Rozenite UI Driver]";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function quote(value: string): string {
  return `"${value}"`;
}

function truncate(value: string, maxLength = 48): string {
  if (value.length <= maxLength) {
    return value;
  }

  return `${value.slice(0, maxLength - 3)}...`;
}

function ensureSentence(value: string): string {
  const trimmed = value.trim();

  if (trimmed.length === 0) {
    return "";
  }

  return /[.!?]$/.test(trimmed) ? trimmed : `${trimmed}.`;
}

function formatSelector(value: unknown): string | null {
  if (!isRecord(value) || typeof value.mode !== "string" || typeof value.value !== "string") {
    return null;
  }

  return `selector ${value.mode} ${quote(value.value)}`;
}

function formatTarget(value: unknown): string | null {
  if (!isRecord(value)) {
    return null;
  }

  if (typeof value.elementId === "string") {
    return `elementId ${quote(value.elementId)}`;
  }

  return formatSelector(value.selector);
}

function formatCallSuffix(toolName: string, input: unknown): string {
  if (toolName === "find-elements") {
    const selector = formatSelector(input);
    return selector ? ` for ${selector}` : "";
  }

  if (toolName === "get-element" && isRecord(input) && typeof input.elementId === "string") {
    return ` for elementId ${quote(input.elementId)}`;
  }

  if (toolName === "type-text" && isRecord(input)) {
    const target = formatTarget(input);
    const text = typeof input.text === "string" ? ` with text ${quote(truncate(input.text))}` : "";

    return `${target ? ` for ${target}` : ""}${text}`;
  }

  const target = formatTarget(input);
  return target ? ` for ${target}` : "";
}

function formatResultSummary(result: unknown): string {
  if (isRecord(result)) {
    if (typeof result.message === "string") {
      return ensureSentence(result.message);
    }

    if (typeof result.status === "string") {
      return ensureSentence(`Status: ${result.status}`);
    }

    if (typeof result.resolution === "string") {
      return ensureSentence(`Resolution: ${result.resolution}`);
    }
  }

  return "Completed.";
}

export function withAgentInteractionLogging<TInput, TOutput>(
  options: AgentInteractionLoggingOptions<TInput, TOutput>,
): (args: TInput) => Promise<TOutput> {
  const logger = options.logger ?? console;
  const toolLabel = `${options.pluginId}.${options.toolName}`;

  return async (args: TInput) => {
    if (options.enabled) {
      logger.log(`${LOG_PREFIX} Calling ${toolLabel}${formatCallSuffix(options.toolName, args)}.`);
    }

    const startedAt = Date.now();

    try {
      const result = await options.handler(args);

      if (options.enabled) {
        logger.log(
          `${LOG_PREFIX} Completed ${toolLabel} in ${Date.now() - startedAt}ms. ${formatResultSummary(result)}`,
        );
      }

      return result;
    } catch (error) {
      if (options.enabled) {
        logger.error(
          `${LOG_PREFIX} Failed ${toolLabel} in ${Date.now() - startedAt}ms. ${ensureSentence(error instanceof Error ? error.message : String(error))}`,
          error,
        );
      }

      throw error;
    }
  };
}
