export function configuredSiteUrl() {
  const value = process.env.SITE_URL?.trim();
  return value ? value.replace(/\/+$/, "") : null;
}

export function siteUrlOrLocal() {
  return configuredSiteUrl() ?? "http://localhost:3000";
}
