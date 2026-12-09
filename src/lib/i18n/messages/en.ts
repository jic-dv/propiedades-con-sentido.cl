import type { Messages } from "../translate";
import { column } from "./compose";
import { CMS } from "./entries-cms";
import { PROPERTY } from "./entries-property";
import { UI } from "./entries-ui";

export const en: Messages = column(0, UI, CMS, PROPERTY);
