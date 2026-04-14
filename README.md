# rozenite-ui-driver

## Description

`rozenite-ui-driver` gives Rozenite agents a safe, `testID`-driven way to find and interact with React Native UI. It instruments supported primitives at build time, registers mounted elements at runtime, and exposes agent tools for discovery, inspection, and interaction.

Supported primitives today: `Pressable`, `TouchableOpacity`, `TouchableHighlight`, `TouchableWithoutFeedback`, `TextInput`, and `Switch`. Only mounted elements with a `testID` are registered.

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
```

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

- `examples/expo-app`: Expo 56 canary / React Native 0.85
- `examples/expo-app-sdk55`: Expo 55 / React Native 0.83
