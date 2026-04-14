# rozenite-ui-driver

`rozenite-ui-driver` gives Rozenite agents a safe, `testID`-driven control surface for React Native apps. It rewrites supported `react-native` primitives to instrumented runtime components, registers mounted elements, and exposes agent tools for discovery, inspection, and interaction.

## What Rozenite agents can do

The plugin exposes these capabilities:

- Discover elements by `testID` with `exact`, `contains`, or `regex` selectors.
- Resolve a stable `elementId` for a single mounted element.
- Act on uniquely resolved elements with `press`, `type-text`, `clear-text`, `focus`, and `blur`.
- Inspect runtime state with registered element counts, duplicate `testID`s, selector modes, and available tools.
- Refuse unsafe actions when a selector is ambiguous, the element is disabled, unmounted, missing a handler, or otherwise unsupported.

Current tool surface:

- `find-elements`
- `get-element`
- `press`
- `type-text`
- `clear-text`
- `focus`
- `blur`
- `list-capabilities`
- `get-runtime-status`

## Supported React Native primitives

The Babel plugin rewrites these `react-native` imports to instrumented runtime wrappers:

- `Pressable`
- `TouchableOpacity`
- `TouchableHighlight`
- `TouchableWithoutFeedback`
- `TextInput`
- `Switch`

Action support is intentionally narrow:

- `press`: pressables, touchables, and switches
- `type-text`, `clear-text`, `focus`, `blur`: text inputs

Only mounted elements with a `testID` are registered.

## How it works

1. `@rozenite-ui-driver/babel-plugin` rewrites supported `react-native` imports in your app code.
2. `rozenite-ui-driver-runtime` registers mounted elements, capabilities, and stable runtime IDs.
3. `@rozenite-ui-driver/plugin` mounts Rozenite agent tools through `RozeniteUiDriverAgentTools`.

## Setup in Expo projects

Install the UI-driver packages in your app:

```bash
bun add @rozenite-ui-driver/plugin rozenite-ui-driver-runtime
bun add -d @rozenite-ui-driver/babel-plugin
```

If your app is not already set up for Rozenite, add the usual Rozenite packages as well:

```bash
bun add -d rozenite @rozenite/metro
```

Enable the Babel transform in `babel.config.cjs` or `babel.config.js`. The example app scopes the transform to the app source so `node_modules` stays untouched:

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
        plugins: [["@rozenite-ui-driver/babel-plugin", { enabled: true }]],
      },
    ],
  };
};
```

Wrap Metro with Rozenite in `metro.config.cjs` or `metro.config.js`:

```js
const { getDefaultConfig } = require("expo/metro-config");
const { withRozenite } = require("@rozenite/metro");

const config = getDefaultConfig(__dirname);

module.exports = withRozenite(config, {
  enabled: true,
});
```

If the Expo app lives inside a monorepo, also add `watchFolders` and `resolver.nodeModulesPaths` like the example app in `examples/expo-app/metro.config.cjs`.

Mount the tool registration component near the root of your app:

```tsx
import { RozeniteUiDriverAgentTools } from "@rozenite-ui-driver/plugin";

export default function App() {
  return (
    <>
      <RozeniteUiDriverAgentTools />
      {/* rest of app */}
    </>
  );
}
```

Then keep using normal React Native primitives with stable `testID`s:

```tsx
<Pressable testID="settings.save" onPress={handleSave} />
<TextInput testID="profile.name" value={name} onChangeText={setName} />
```

## Setup in React Native projects

The React Native setup is the same in principle:

1. Install `@rozenite-ui-driver/plugin`, `rozenite-ui-driver-runtime`, and `@rozenite-ui-driver/babel-plugin`.
2. Add the Babel plugin to your app Babel config and scope it to app source files.
3. Mount `RozeniteUiDriverAgentTools` near the app root.
4. Use stable `testID`s on supported primitives.
5. Merge Rozenite into Metro if your app is using Rozenite transport/debug tooling.

A minimal Metro setup looks like this:

```js
const { getDefaultConfig } = require("@react-native/metro-config");
const { withRozenite } = require("@rozenite/metro");

const config = getDefaultConfig(__dirname);

module.exports = withRozenite(config, {
  enabled: true,
});
```

## Local workspace commands

From the repo root:

```bash
bun install
bun run check
bun run dev:expo-app
```

`bun run check` uses `tsgo` from `@typescript/native-preview` for workspace typechecking.

## Example app

The Expo example app in `examples/expo-app` is wired to the local workspace packages and mounts `RozeniteUiDriverAgentTools` in `App.tsx`.

Demo selectors:

- `demo.form.message`
- `demo.actions.echo.primary`
- `demo.actions.echo.secondary`
- `demo.actions.reset`
- `demo.settings.notifications`

Selector examples:

```text
exact:    demo.actions.echo.primary
contains: demo.actions.echo
regex:    ^demo\.actions\.echo\.
```

See `examples/expo-app/README.md` for run instructions.
