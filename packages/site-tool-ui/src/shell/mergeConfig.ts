import type { CSSProperties } from "react";
import type { ResolvedSite } from "@arbin/commerce-sdk";
import type { SiteTheme, SiteToolConfig } from "../configs";

export function mergeConfig(base: SiteToolConfig, site: ResolvedSite): SiteToolConfig {
  const brand = site.brand;
  const theme = { ...base.theme, ...(brand.theme || {}) };
  const tagline =
    (brand.copy?.tagline as { en?: string; zh?: string } | undefined) || base.tagline;
  const description =
    (brand.copy?.description as { en?: string; zh?: string } | undefined) || base.description;
  return {
    ...base,
    brand: brand.brand_name || base.brand,
    tagline: {
      en: tagline.en || base.tagline.en,
      zh: tagline.zh || base.tagline.zh,
    },
    description: {
      en: description.en || base.description.en,
      zh: description.zh || base.description.zh,
    },
    theme: {
      accent: theme.accent || base.theme.accent,
      accentSoft: theme.accentSoft || base.theme.accentSoft,
      ink: theme.ink || base.theme.ink,
      muted: theme.muted || base.theme.muted,
      surface: theme.surface || base.theme.surface,
      canvas: theme.canvas || base.theme.canvas,
      displayFont: theme.displayFont || base.theme.displayFont,
      bodyFont: theme.bodyFont || base.theme.bodyFont,
    },
  };
}

export type BrandThemeStyle = CSSProperties & {
  "--brand-accent": string;
  "--accent-soft": string;
  "--ink": string;
  "--brand-muted": string;
  "--surface": string;
  "--canvas": string;
  "--display": string;
  "--body": string;
};

/** Tool-surface palette. Keeps shadcn `--accent` / `--muted` untouched. */
export function brandThemeStyle(theme: SiteTheme): BrandThemeStyle {
  return {
    "--brand-accent": theme.accent,
    "--accent-soft": theme.accentSoft,
    "--ink": theme.ink,
    "--brand-muted": theme.muted,
    "--surface": theme.surface,
    "--canvas": theme.canvas,
    "--display": theme.displayFont,
    "--body": theme.bodyFont,
  };
}
