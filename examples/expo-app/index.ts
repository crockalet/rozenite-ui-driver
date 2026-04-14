import { registerRootComponent } from "expo";
import MessageQueue from "react-native/Libraries/BatchedBridge/MessageQueue";

import App from "./App";

// React Native 0.85 no longer exposes MessageQueue globally, but parts of the
// current DevTools stack still probe for it during early runtime setup.
if (!("MessageQueue" in globalThis)) {
  Object.defineProperty(globalThis, "MessageQueue", {
    configurable: true,
    value: MessageQueue,
  });
}

registerRootComponent(App);
