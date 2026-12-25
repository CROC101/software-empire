/**
 * A shared cookie (Domain=…) does not replace a host-only one of the same name written before
 * COOKIE_DOMAIN was set: the browser keeps both and sends the old one first, so a theme switch
 * snapped back. Writing the shared value also expires that host-only twin.
 */
export function dropHostOnlyTwin(name: string, cookieDomain?: string): void {
  if (cookieDomain) document.cookie = `${name}=; Path=/; Max-Age=0; SameSite=Lax`;
}
