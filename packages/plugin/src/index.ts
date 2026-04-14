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
  getRuntimeStatus,
  getRuntimeStatusTool,
  listCapabilities,
  listCapabilitiesTool,
  press,
  pressTool,
  type UiDriverSelector,
  type UiDriverTargetInput,
  typeText,
  typeTextTool,
} from "./core";

export * from "./core";

export interface RozeniteUiDriverAgentToolsProps {
  readonly enabled?: boolean;
  readonly pluginId?: string;
}

export function useRozeniteUiDriverAgentTools(
  props: RozeniteUiDriverAgentToolsProps = {},
): void {
  const pluginId = props.pluginId ?? ROZENITE_UI_DRIVER_PLUGIN_ID;

  useRozenitePluginAgentTool({
    pluginId,
    enabled: props.enabled,
    tool: findElementsTool,
    handler: (selector: UiDriverSelector) => findElements(selector),
  });

  useRozenitePluginAgentTool({
    pluginId,
    enabled: props.enabled,
    tool: getElementTool,
    handler: ({ elementId }: { readonly elementId: string }) =>
      getElement(elementId),
  });

  useRozenitePluginAgentTool({
    pluginId,
    enabled: props.enabled,
    tool: pressTool,
    handler: (input: UiDriverTargetInput) => press(input),
  });

  useRozenitePluginAgentTool({
    pluginId,
    enabled: props.enabled,
    tool: typeTextTool,
    handler: (
      input: UiDriverTargetInput & {
        readonly text: string;
      },
    ) => typeText(input),
  });

  useRozenitePluginAgentTool({
    pluginId,
    enabled: props.enabled,
    tool: clearTextTool,
    handler: (input: UiDriverTargetInput) => clearText(input),
  });

  useRozenitePluginAgentTool({
    pluginId,
    enabled: props.enabled,
    tool: focusTool,
    handler: (input: UiDriverTargetInput) => focus(input),
  });

  useRozenitePluginAgentTool({
    pluginId,
    enabled: props.enabled,
    tool: blurTool,
    handler: (input: UiDriverTargetInput) => blur(input),
  });

  useRozenitePluginAgentTool({
    pluginId,
    enabled: props.enabled,
    tool: listCapabilitiesTool,
    handler: () => listCapabilities(),
  });

  useRozenitePluginAgentTool({
    pluginId,
    enabled: props.enabled,
    tool: getRuntimeStatusTool,
    handler: () => getRuntimeStatus(),
  });
}

export function RozeniteUiDriverAgentTools(
  props: RozeniteUiDriverAgentToolsProps = {},
): React.JSX.Element | null {
  useRozeniteUiDriverAgentTools(props);
  return null;
}
