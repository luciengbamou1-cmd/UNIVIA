export function parsePlatformAuditScope(params: URLSearchParams): "platform" | null {
  const scopes = params.getAll("scope");
  if (scopes.length !== 1 || scopes[0] !== "platform") return null;
  if (params.has("schoolId") || params.has("school_id")) return null;
  return "platform";
}
