import { Pressable, Switch } from "react-native";

export const Example = () => (
  <>
    <Pressable onPress={handlePress} />
    <Switch value={enabled} />
  </>
);
