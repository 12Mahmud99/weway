import { Platform } from "react-native";
import type { MapViewProps } from "./types";

const Impl =
  Platform.OS === "web"
    ? require("./MapView.web").default
    : require("./MapView.native").default;

export default Impl as React.ComponentType<MapViewProps>;