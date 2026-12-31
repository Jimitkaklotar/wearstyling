/** The site's public address: set by you, or by Vercel, or your own computer. */
export const siteUrl = () => {
  const own = process.env.NEXT_PUBLIC_SITE_URL;
  if (own) return own.replace(/\/$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return vercel ? `https://${vercel}` : "http://localhost:3000";
};
