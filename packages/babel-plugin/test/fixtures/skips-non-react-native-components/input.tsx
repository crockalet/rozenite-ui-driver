import { Pressable } from "some-other-library";
import { Switch } from "./Switch";

export const Example = () => (
  <>
    <Pressable testID="external-pressable" />
    <Switch testID="local-switch" />
  </>
);
