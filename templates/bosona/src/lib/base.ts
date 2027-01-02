// Set when the site is served from a folder, such as /tpl/bosona.
export const base = process.env.TEMPLATE_BASE || "";
export const link = (path: string) => (path.startsWith("/") ? base + path : path);
export const here = () => decodeURIComponent(location.pathname.slice(base.length)) || "/";
