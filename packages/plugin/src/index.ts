import * as React from "react";

import { useRozenitePluginAgentTool } from "@rozenite/agent-bridge";

import {
  ROZENITE_UI_DRIVER_PLUGIN_ID,
  blur,
  blurTool,
  clearText,
  clearTextTool,
  findElements,
  findElementsTool,
  focus,
  focusTool,
  getElement,
  getElementTool,
  getChangesSince,
  getChangesSinceTool,
  getRuntimeStatus,
  getRuntimeStatusTool,
  listCapabilities,
  listCapabilitiesTool,
  press,
  pressTool,
  type UiDriverSelector,
  type UiDriverActionToolResult,
  type UiDriverTargetInput,
  typeText,
  typeTextTool,
} from "./core";
import { withAgentInteractionLogging } from "./logging";
import { settleActionToolResult } from "./settle-action-feedback";
import { getUiDriverRegistry } from "@rozenite-ui-driver/runtime/registry";

export * from "./core";
export * from "./logging";

export interface RozeniteUiDriverAgentToolsProps {
  readonly enabled?: boolean;
  readonly logAgentInteractions?: boolean;
  readonly pluginId?: string;
}

async function runSettledAction(
  action: () => UiDriverActionToolResult,
): Promise<UiDriverActionToolResult> {
  const baselineRevision = getUiDriverRegistry().getRevision();
  return settleActionToolResult(action(), baselineRevision);
}

export function useRozeniteUiDriverAgentTools(props: RozeniteUiDriverAgentToolsProps = {}): void {
  const pluginId = props.pluginId ?? ROZENITE_UI_DRIVER_PLUGIN_ID;
  const logAgentInteractions = props.logAgentInteractions ?? false;

  useRozenitePluginAgentTool({
    pluginId,
    enabled: props.enabled,
    tool: findElementsTool,
    handler: withAgentInteractionLogging({
      enabled: logAgentInteractions,
      pluginId,
      toolName: findElementsTool.name,
      handler: (selector: UiDriverSelector) => findElements(selector),
    }),
  });

  useRozenitePluginAgentTool({
    pluginId,
    enabled: props.enabled,
    tool: getElementTool,
    handler: withAgentInteractionLogging({
      enabled: logAgentInteractions,
      pluginId,
      toolName: getElementTool.name,
      handler: ({ elementId }: { readonly elementId: string }) => getElement(elementId),
    }),
  });

  useRozenitePluginAgentTool({
    pluginId,
    enabled: props.enabled,
    tool: pressTool,
    handler: withAgentInteractionLogging({
      enabled: logAgentInteractions,
      pluginId,
      toolName: pressTool.name,
      handler: (input: UiDriverTargetInput) => runSettledAction(() => press(input)),
    }),
  });

  useRozenitePluginAgentTool({
    pluginId,
    enabled: props.enabled,
    tool: typeTextTool,
    handler: withAgentInteractionLogging({
      enabled: logAgentInteractions,
      pluginId,
      toolName: typeTextTool.name,
      handler: (
        input: UiDriverTargetInput & {
          readonly text: string;
        },
      ) => runSettledAction(() => typeText(input)),
    }),
  });

  useRozenitePluginAgentTool({
    pluginId,
    enabled: props.enabled,
    tool: clearTextTool,
    handler: withAgentInteractionLogging({
      enabled: logAgentInteractions,
      pluginId,
      toolName: clearTextTool.name,
      handler: (input: UiDriverTargetInput) => runSettledAction(() => clearText(input)),
    }),
  });

  useRozenitePluginAgentTool({
    pluginId,
    enabled: props.enabled,
    tool: focusTool,
    handler: withAgentInteractionLogging({
      enabled: logAgentInteractions,
      pluginId,
      toolName: focusTool.name,
      handler: (input: UiDriverTargetInput) => runSettledAction(() => focus(input)),
    }),
  });

  useRozenitePluginAgentTool({
    pluginId,
    enabled: props.enabled,
    tool: blurTool,
    handler: withAgentInteractionLogging({
      enabled: logAgentInteractions,
      pluginId,
      toolName: blurTool.name,
      handler: (input: UiDriverTargetInput) => runSettledAction(() => blur(input)),
    }),
  });

  useRozenitePluginAgentTool({
    pluginId,
    enabled: props.enabled,
    tool: listCapabilitiesTool,
    handler: withAgentInteractionLogging({
      enabled: logAgentInteractions,
      pluginId,
      toolName: listCapabilitiesTool.name,
      handler: () => listCapabilities(),
    }),
  });

  useRozenitePluginAgentTool({
    pluginId,
    enabled: props.enabled,
    tool: getRuntimeStatusTool,
    handler: withAgentInteractionLogging({
      enabled: logAgentInteractions,
      pluginId,
      toolName: getRuntimeStatusTool.name,
      handler: () => getRuntimeStatus(),
    }),
  });

  useRozenitePluginAgentTool({
    pluginId,
    enabled: props.enabled,
    tool: getChangesSinceTool,
    handler: withAgentInteractionLogging({
      enabled: logAgentInteractions,
      pluginId,
      toolName: getChangesSinceTool.name,
      handler: (input: { readonly sinceRevision: number }) => getChangesSince(input),
    }),
  });
}

export function RozeniteUiDriverAgentTools(
  props: RozeniteUiDriverAgentToolsProps = {},
): React.JSX.Element | null {
  useRozeniteUiDriverAgentTools(props);
  return null;
}
