import { dict5a } from "./dict5a";
import { dict5b } from "./dict5b";
import { dict5c } from "./dict5c";

export { dict5a } from "./dict5a";
export { dict5b } from "./dict5b";
export { dict5c } from "./dict5c";

export const dictPart5: Record<string, { en: string; si?: string; ta?: string }> = {
  ...dict5a,
  ...dict5b,
  ...dict5c,
};
