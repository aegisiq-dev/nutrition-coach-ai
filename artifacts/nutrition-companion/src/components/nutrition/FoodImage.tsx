import { Image, StyleSheet, type ImageSourcePropType } from "react-native";

import type { FoodImageKey } from "@/models";
import { colors, radius } from "@/theme";

/** Bundled demonstration photos, so they load offline and ship with the app. */
const sources: Record<FoodImageKey, ImageSourcePropType> = {
  bhindi: require("../../../assets/images/food/bhindi.jpg"),
  biryani: require("../../../assets/images/food/biryani.jpg"),
  chai: require("../../../assets/images/food/chai.jpg"),
  chana: require("../../../assets/images/food/chana.jpg"),
  "daal-chawal": require("../../../assets/images/food/daal-chawal.jpg"),
  dahi: require("../../../assets/images/food/dahi.jpg"),
  dalia: require("../../../assets/images/food/dalia.jpg"),
  fish: require("../../../assets/images/food/fish.jpg"),
  "fruit-chaat": require("../../../assets/images/food/fruit-chaat.jpg"),
  karahi: require("../../../assets/images/food/karahi.jpg"),
  omelette: require("../../../assets/images/food/omelette.jpg"),
  "palak-paneer": require("../../../assets/images/food/palak-paneer.jpg"),
  paratha: require("../../../assets/images/food/paratha.jpg"),
  pulao: require("../../../assets/images/food/pulao.jpg"),
  roti: require("../../../assets/images/food/roti.jpg"),
  salad: require("../../../assets/images/food/salad.jpg"),
};

interface FoodImageProps {
  image: FoodImageKey;
  /** Described for screen readers, e.g. the dish name. */
  label: string;
  size?: number;
}

export function FoodImage({ image, label, size = 64 }: FoodImageProps) {
  return (
    <Image
      source={sources[image]}
      accessibilityLabel={`Photo of ${label}`}
      style={[styles.image, { width: size, height: size, borderRadius: size > 80 ? radius.lg : radius.md }]}
    />
  );
}

const styles = StyleSheet.create({ image: { backgroundColor: colors.surfaceAlt } });
