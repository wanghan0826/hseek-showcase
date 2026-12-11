export { COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";

// Generate login URL at runtime so redirect URI reflects the current origin.
export const getLoginUrl = (returnPath?: string) => {
  const oauthPortalUrl = import.meta.env.VITE_OAUTH_PORTAL_URL;
  const appId = import.meta.env.VITE_APP_ID;

  // Fallback to /login page if OAuth portal URL is not configured
  if (!oauthPortalUrl || !appId) {
    return returnPath ? `/login?return=${encodeURIComponent(returnPath)}` : "/login";
  }

  try {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const redirectUri = `${origin}/api/oauth/callback`;
    const state = btoa(JSON.stringify({ origin, returnPath: returnPath ?? "/" }));
    const url = new URL(`${oauthPortalUrl}/app-auth`);
    url.searchParams.set("appId", appId);
    url.searchParams.set("redirectUri", redirectUri);
    url.searchParams.set("state", state);
    url.searchParams.set("type", "signIn");
    return url.toString();
  } catch {
    return returnPath ? `/login?return=${encodeURIComponent(returnPath)}` : "/login";
  }
};
