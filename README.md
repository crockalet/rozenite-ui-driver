# rozenite-ui-driver

## Description

`rozenite-ui-driver` gives Rozenite agents a safe, `testID`-driven way to find and interact with React Native UI. It instruments supported primitives at build time, registers mounted elements at runtime, and exposes agent tools for discovery, inspection, and interaction.

Supported primitives today: `Pressable`, `TouchableOpacity`, `TouchableHighlight`, `TouchableWithoutFeedback`, `TextInput`, `Switch`, and read-only `Text`. Only mounted elements with a `testID` are registered.

Element lookups now include a serializable `snapshot`, action tools return `feedback` with target `before` / `after` snapshots plus cross-element `changedElements`, and `get-changes-since` lets agents query registry deltas by revision cursor.

## Demo

See the recorded walkthrough: [`docs/rozenite-ui-driver-demo.mp4`](./docs/rozenite-ui-driver-demo.mp4)

## Setup

Install the package in your app, along with the usual Rozenite Metro integration if you are not already using it:

```bash
bun add rozenite-ui-driver
bun add -d rozenite @rozenite/metro
```

Mount the agent tools near the root of your app:

```tsx
import { RozeniteUiDriverAgentTools } from "rozenite-ui-driver";

export default function App() {
  return (
    <>
      <RozeniteUiDriverAgentTools />
      {/* rest of app */}
    </>
  );
}
```

Keep using normal React Native primitives, but give the elements you want agents to drive stable `testID`s:

```tsx
<Pressable testID="settings.save" onPress={handleSave} />
<TextInput testID="profile.name" value={name} onChangeText={setName} />
<Text testID="profile.status">{statusMessage}</Text>
```

## Agent workflow

For most interactions, agents can now stay inside the UI-driver surface:

1. `find-elements` to discover by `testID`
2. `get-element` to inspect a known element and read its current `snapshot`
3. `press`, `type-text`, `clear-text`, `focus`, or `blur` to act and inspect `feedback.target.before`, `feedback.target.after`, and `feedback.changedElements`
4. `get-changes-since` with the returned `currentRevision` cursor when the agent wants compact follow-up deltas instead of re-reading all matches

`get-runtime-status` also returns the current registry revision so agents can establish an initial cursor before acting.

## Config

Enable the Babel transform in `babel.config.js` or `babel.config.cjs` and scope it to app source files so `node_modules` stays untouched:

```js
const path = require("node:path");

module.exports = function (api) {
  api.cache(true);

  const appRoot = __dirname;

  return {
    presets: ["babel-preset-expo"],
    overrides: [
      {
        test(filename) {
          return (
            typeof filename === "string" &&
            filename.startsWith(appRoot + path.sep) &&
            !filename.includes(`${path.sep}node_modules${path.sep}`)
          );
        },
        plugins: [["rozenite-ui-driver/babel", { enabled: true }]],
      },
    ],
  };
};
```

If your app uses Rozenite transport/debug tooling, wrap Metro with `withRozenite`:

```js
const { getDefaultConfig } = require("expo/metro-config");
const { withRozenite } = require("@rozenite/metro");

const config = getDefaultConfig(__dirname);

module.exports = withRozenite(config, {
  enabled: true,
});
```

For monorepos, add `watchFolders` and `resolver.nodeModulesPaths` the same way as the example apps in `examples/expo-app/metro.config.cjs` and `examples/expo-app-sdk55/metro.config.cjs`.

If you want each agent tool call mirrored into the app console, mount:

```tsx
<RozeniteUiDriverAgentTools logAgentInteractions />
```

## Example apps

Run `bun install` at the repo root first so the local workspace packages are built and available to both demos.

- `examples/expo-app`: Expo 56 canary / React Native 0.85
- `examples/expo-app-sdk55`: Expo 55 / React Native 0.83
