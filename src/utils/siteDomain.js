/**
 * Detect whether the app is running on the dedicated iPod Mongolia store domain
 * (ipodmongolia.store / Cloudflare Pages / Cloudflare Workers) rather than chuka.qzz.io.
 */
export function isIpodDedicatedSite() {
    if (import.meta.env.VITE_SITE_MODE === 'ipod') return true;
    if (typeof window === 'undefined') return false;
    const host = window.location.hostname.toLowerCase();
    return (
        host === 'ipodmongolia.store' ||
        host === 'www.ipodmongolia.store' ||
        host.endsWith('.pages.dev') ||
        host.endsWith('.workers.dev')
    );
}
