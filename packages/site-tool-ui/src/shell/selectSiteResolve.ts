export type SiteResolveQuery =
  | { via: "host"; host: string }
  | { via: "slug"; slug: string };

/**
 * Host wins when env, session storage, or a non-local browser host is set.
 * Otherwise the `site_slug` query, then the env slug.
 */
export function selectSiteResolve(input: {
  envHost?: string | null;
  storedHost?: string | null;
  browserHost?: string | null;
  querySlug?: string | null;
  envSlug: string;
}): SiteResolveQuery {
  const envHost = (input.envHost || "").trim();
  const storedHost = (input.storedHost || "").trim();
  const browserHost = (input.browserHost || "").trim();
  const hostCandidate =
    envHost ||
    storedHost ||
    (browserHost && browserHost !== "localhost" && browserHost !== "127.0.0.1" ? browserHost : "");

  if (hostCandidate) return { via: "host", host: hostCandidate };
  return { via: "slug", slug: input.querySlug || input.envSlug };
}
