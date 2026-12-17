export const SITE_TOKEN_KEY = "arbin_site_token";

const DEFAULT_NEXT = "/tool";

export function buildLoginHref(nextPath: string): string {
  const next = nextPath.startsWith("/") ? nextPath : `/${nextPath}`;
  return `/login?next=${encodeURIComponent(next)}`;
}

/** Same-origin path only. Protocol-relative (`//` or `/\`) and absolute URLs fall back to `/tool`. */
export function safeNextPath(raw: string | null | undefined): string {
  if (raw == null) return DEFAULT_NEXT;
  let path = raw.trim();
  if (!path) return DEFAULT_NEXT;

  for (let i = 0; i < 3; i += 1) {
    let decoded: string;
    try {
      decoded = decodeURIComponent(path);
    } catch {
      return DEFAULT_NEXT;
    }
    if (decoded === path) break;
    path = decoded.trim();
  }

  if (!isSameOriginPath(path)) return DEFAULT_NEXT;
  return path;
}

export function resolvePostLoginPath(search: string): string {
  const query = search.startsWith("?") ? search.slice(1) : search;
  return safeNextPath(new URLSearchParams(query).get("next"));
}

export function accountLoginHref(token: string | null | undefined, currentPath: string): string | null {
  if (typeof token === "string" && token.trim()) return null;
  return buildLoginHref(currentPath);
}

export function readSiteToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(SITE_TOKEN_KEY);
  } catch {
    return null;
  }
}

function isSameOriginPath(path: string): boolean {
  if (!path.startsWith("/")) return false;
  if (path.startsWith("//") || path.startsWith("/\\")) return false;
  if (path.includes("\\")) return false;
  if (/[\u0000-\u001F\u007F]/.test(path)) return false;
  return true;
}
