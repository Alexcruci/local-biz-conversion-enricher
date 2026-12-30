import { load } from "cheerio";

const EMAIL_RE = /\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b/g;
const PHONE_RE = /(?:\+\d{1,3}[\s.-]?)?\(?\d{2,4}\)?[\s.-]\d{3,4}[\s.-]\d{3,5}/g;
const IGNORE_EMAIL_RE = /(example\.com|sentry\.io|wixpress\.com|schema\.org|w3\.org|\.png$|\.jpg$|\.webp$)/i;

const BOOKING_TOOLS = [
  { name: "Calendly", re: /calendly\.com/i },
  { name: "Cal.com", re: /cal\.com\//i },
  { name: "Acuity", re: /acuityscheduling\.com/i },
  { name: "Fresha", re: /fresha\.com/i },
  { name: "Treatwell", re: /treatwell\./i },
  { name: "Doctolib", re: /doctolib\./i },
  { name: "Mindbody", re: /mindbodyonline\.com/i },
  { name: "Booksy", re: /booksy\.com/i },
  { name: "OpenTable", re: /opentable\.com/i },
  { name: "TheFork", re: /thefork\./i }
];

const CHAT_TOOLS = [
  { name: "Intercom", re: /widget\.intercom\.io/i },
  { name: "Crisp", re: /client\.crisp\.chat/i },
  { name: "Tawk.to", re: /embed\.tawk\.to/i },
  { name: "Drift", re: /js\.driftt\.com/i },
  { name: "HubSpot Chat", re: /js\.hs-scripts\.com|hubspot-messages/i },
  { name: "Zendesk", re: /static\.zdassets\.com/i },
  { name: "Tidio", re: /code\.tidio\.co/i },
  { name: "WhatsApp Widget", re: /wa\.me\/|api\.whatsapp\.com/i }
];

const CMS_SIGNATURES = [
  { name: "WordPress", re: /wp-content\/|wp-includes\/|name=["']generator["'][^>]*wordpress/i },
  { name: "Shopify", re: /cdn\.shopify\.com|Shopify\.theme/i },
  { name: "Wix", re: /static\.wixstatic\.com|wixsite\.com/i },
  { name: "Squarespace", re: /static1\.squarespace\.com/i },
  { name: "Webflow", re: /assets-global\.website-files\.com|data-wf-site/i },
  { name: "Framer", re: /framerusercontent\.com/i },
  { name: "Next.js", re: /__NEXT_DATA__|\/_next\/static/i },
  { name: "Joomla", re: /\/media\/jui\/|name=["']generator["'][^>]*joomla/i }
];

const LEGACY_SUBDOMAIN_RE = /\.(wixsite\.com|jimdofree\.com|blogspot\.com|wordpress\.com|weebly\.com|sites\.google\.com)$/i;

function normalizeUrl(raw) {
  const s = String(raw || "").trim();
  if (!s) return null;
  try {
    return new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
  } catch {
    return null;
  }
}

async function fetchSite(url, timeoutMs) {
  const start = Date.now();
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      redirect: "follow",
      headers: { "User-Agent": "AgentForge-Conversion-Enricher/1.0 (+https://alexcruci.github.io/agentforge/)" },
      signal: ctrl.signal
    });
    const html = await res.text();
    return { ok: res.ok, status: res.status, finalUrl: res.url, html, responseTimeMs: Date.now() - start, fetchStatus: res.ok ? "ok" : "http_error" };
  } catch (err) {
    const isTimeout = err?.name === "AbortError" || /abort|timeout/i.test(err?.message || "");
    return { ok: false, status: 0, finalUrl: url, html: "", responseTimeMs: Date.now() - start, fetchStatus: isTimeout ? "timeout" : "network_error", error: err.message };
  } finally {
    clearTimeout(t);
  }
}

export async function enrichLocalBusiness(rawUrl, timeoutMs = 10000) {
  const checkedAt = new Date().toISOString();
  const parsed = normalizeUrl(rawUrl);
  if (!parsed) return { checkedAt, fetchStatus: "invalid_url", inputUrl: rawUrl, error: "Invalid URL", agencyOpportunityScore: 0 };

  const res = await fetchSite(parsed.href, timeoutMs);
  if (!res.ok || !res.html) {
    return {
      checkedAt,
      fetchStatus: res.fetchStatus,
      url: parsed.href,
      hostname: parsed.hostname,
      httpStatus: res.status,
      responseTimeMs: res.responseTimeMs,
      error: res.error || `HTTP ${res.status}`,
      agencyOpportunityScore: 85,
      salesTrigger: "Website unreachable or returning HTTP error — prime redesign/hosting lead."
    };
  }

  const html = res.html;
  const $ = load(html);

  const isHttps = res.finalUrl.startsWith("https://");
  const isLegacySubdomain = LEGACY_SUBDOMAIN_RE.test(parsed.hostname);
  const hasMobileViewport = Boolean($('meta[name="viewport"]').length);
  const hasContactForm = Boolean($("form").length);

  const bookingTools = BOOKING_TOOLS.filter((b) => b.re.test(html)).map((b) => b.name);
  const chatTools = CHAT_TOOLS.filter((c) => c.re.test(html)).map((c) => c.name);
  const cmsDetected = CMS_SIGNATURES.filter((c) => c.re.test(html)).map((c) => c.name);

  const hasAnalytics = /googletagmanager\.com|google-analytics\.com|plausible\.io|posthog|mixpanel/i.test(html);
  const hasMetaPixel = /connect\.facebook\.net|fbq\s*\(/i.test(html);
  const hasGoogleAds = /googleadservices\.com|AW-\d+/i.test(html);

  // Contacts
  const emails = new Set();
  $('a[href^="mailto:"]').each((_, el) => {
    const e = ($(el).attr("href") || "").replace(/^mailto:/i, "").split("?")[0].trim().toLowerCase();
    if (e && !IGNORE_EMAIL_RE.test(e)) emails.add(e);
  });
  for (const m of (html.match(EMAIL_RE) || [])) {
    const e = m.toLowerCase();
    if (!IGNORE_EMAIL_RE.test(e)) emails.add(e);
  }

  const phones = new Set();
  $('a[href^="tel:"]').each((_, el) => {
    const p = ($(el).attr("href") || "").replace(/^tel:/i, "").trim();
    if (p.length >= 7) phones.add(p);
  });
  if (phones.size === 0) {
    const bodyText = $("body").text();
    for (const m of (bodyText.match(PHONE_RE) || []).slice(0, 3)) {
      if (m.replace(/\D/g, "").length >= 8) phones.add(m.trim());
    }
  }

  const socials = {};
  $("a[href]").each((_, el) => {
    const href = $(el).attr("href") || "";
    if (!socials.whatsapp && /(wa\.me\/|api\.whatsapp\.com)/i.test(href)) socials.whatsapp = href;
    if (!socials.instagram && /instagram\.com\//i.test(href)) socials.instagram = href;
    if (!socials.facebook && /facebook\.com\//i.test(href)) socials.facebook = href;
    if (!socials.linkedin && /linkedin\.com\/(company|in)\//i.test(href)) socials.linkedin = href;
  });

  // Agency Opportunity Score (0-100): higher = stronger conversion gap to pitch!
  let opp = 0;
  const gaps = [];
  if (!isHttps) { opp += 25; gaps.push("not using HTTPS"); }
  if (isLegacySubdomain) { opp += 25; gaps.push("free legacy subdomain"); }
  if (!hasMobileViewport) { opp += 20; gaps.push("not mobile-responsive"); }
  if (bookingTools.length === 0) { opp += 18; gaps.push("no online booking widget"); }
  if (chatTools.length === 0) { opp += 15; gaps.push("no live chat or WhatsApp widget"); }
  if (!hasAnalytics) { opp += 10; gaps.push("no analytics tracking"); }
  if (res.responseTimeMs > 2500) { opp += 10; gaps.push(`slow server TTFB (${res.responseTimeMs}ms)`); }
  const agencyOpportunityScore = Math.min(100, opp);

  const salesTrigger = gaps.length
    ? `Conversion gaps (${agencyOpportunityScore}/100 opportunity): ${gaps.slice(0, 4).join(", ")}.`
    : "Modern conversion stack already installed.";

  return {
    checkedAt,
    fetchStatus: res.fetchStatus,
    url: res.finalUrl,
    hostname: parsed.hostname,
    title: $("title").first().text().trim(),
    httpStatus: res.status,
    responseTimeMs: res.responseTimeMs,
    agencyOpportunityScore,
    salesTrigger,
    isHttps,
    isLegacySubdomain,
    hasMobileViewport,
    hasContactForm,
    missingBookingWidget: bookingTools.length === 0,
    bookingTools,
    missingLiveChat: chatTools.length === 0,
    chatTools,
    cmsDetected,
    hasAnalytics,
    runningPaidAdsSignals: hasMetaPixel || hasGoogleAds,
    primaryEmail: Array.from(emails)[0] || null,
    emails: Array.from(emails).slice(0, 5),
    phones: Array.from(phones).slice(0, 3),
    ...socials
  };
}

if (process.argv.includes("--local")) {
  const target = process.argv[process.argv.indexOf("--local") + 1] || "https://alexcruci.github.io/agentforge/";
  console.log(JSON.stringify(await enrichLocalBusiness(target, 10000), null, 2));
} else {
  const { Actor } = await import("apify");
  await Actor.init();
  const input = (await Actor.getInput()) || {};
  const urls = Array.isArray(input.urls) ? input.urls : [];
  const concurrency = Math.max(1, Math.min(20, Number(input.concurrency) || 5));
  const timeoutMs = Math.max(3000, Math.min(30000, (Number(input.timeoutSecs) || 10) * 1000));

  for (let i = 0; i < urls.length; i += concurrency) {
    const batch = urls.slice(i, i + concurrency);
    const results = await Promise.all(batch.map((u) => enrichLocalBusiness(u, timeoutMs)));
    await Actor.pushData(results);
  }
  await Actor.exit();
}
