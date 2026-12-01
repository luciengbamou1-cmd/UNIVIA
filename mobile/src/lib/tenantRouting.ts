const SCHOOL_ROUTES: Record<string, string> = {
  "/api/scan/context": "/scan/context",
  "/api/scan": "/scan",
  "/api/dashboard": "/scan/dashboard",
};

export function schoolScopedApiPath(path: string, slug: string | null): string | null {
  const queryIndex = path.search(/[?#]/);
  const pathname = queryIndex < 0 ? path : path.slice(0, queryIndex);
  const suffix = queryIndex < 0 ? "" : path.slice(queryIndex);
  const route = SCHOOL_ROUTES[pathname];

  if (!route) return path;
  if (!slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return null;

  return "/api/schools/" + encodeURIComponent(slug) + route + suffix;
}
