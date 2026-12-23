function httpUrl(name: string, value: string | undefined): string {
  if (!value || !URL.canParse(value) || !/^https?:$/.test(new URL(value).protocol)) {
    throw new Error(`${name} must be an http(s) URL`);
  }
  return value;
}

export const env = {
  hubUrl: httpUrl("VITE_HUB_URL", import.meta.env.VITE_HUB_URL),
  siteUrl: httpUrl("VITE_SITE_URL", import.meta.env.VITE_SITE_URL),
};
