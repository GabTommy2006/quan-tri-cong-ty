import { cache } from "react";
import { cookies } from "next/headers";
import {
  LANG_COOKIE_NAME,
  THEME_COOKIE_NAME,
  type Locale,
  type ThemeMode,
} from "./i18n";

export const getUserPreferences = cache(
  async (): Promise<{ theme: ThemeMode; lang: Locale }> => {
    const cookieStore = await cookies();
    const rawTheme = cookieStore.get(THEME_COOKIE_NAME)?.value;
    const rawLang = cookieStore.get(LANG_COOKIE_NAME)?.value;

    const theme: ThemeMode = rawTheme === "dark" ? "dark" : "light";
    const lang: Locale = rawLang === "en" ? "en" : "vi";

    return { theme, lang };
  }
);
