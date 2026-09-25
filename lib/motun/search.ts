/**
 * Prepares free-text user input for use inside a Postgres ILIKE pattern.
 * Strips characters that would break PostgREST's `.or()` filter syntax
 * (commas separate conditions, parens group them), then escapes the
 * ILIKE wildcards (`%`, `_`) so a literal search like "50%" or "a_b"
 * matches itself instead of being interpreted as a wildcard pattern.
 */
export function sanitizeIlikeQuery(raw: string): string {
  const stripped = raw.replace(/[,()]/g, " ").trim();
  return stripped.replace(/\\/g, "\\\\").replace(/%/g, "\\%").replace(/_/g, "\\_");
}
