import { dictPart1 } from "./dict1";
import { dictPart2 } from "./dict2";
import { dictPart3 } from "./dict3";
import { dictPart4 } from "./dict4";
import { dictPart5 } from "./dict5";
import { dict6_existing } from "./dict6_existing";
import { dict6a } from "./dict6a";
import { dict6b } from "./dict6b";
import { dict6c } from "./dict6c";
import { dict6d } from "./dict6d";
import { dictCustomer } from "./dictCustomer";
import { adminCoreTranslations } from "../../../translations/adminCore";

export const adminTranslations: Record<string, { en: string; si?: string; ta?: string }> = {
  ...adminCoreTranslations,
  ...dict6_existing,
  ...dictPart1,
  ...dictPart2,
  ...dictPart3,
  ...dictPart4,
  ...dictPart5,
  ...dict6a,
  ...dict6b,
  ...dict6c,
  ...dict6d,
  ...dictCustomer
};

