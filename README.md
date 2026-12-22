# Local Business Conversion & Tech Stack Lead Enricher

Built to chain directly after **Google Maps Scraper** in **Clay, n8n, Make.com, and AI agent workflows**.

Instead of only pulling raw emails, this ultra-fast HTTP/Cheerio Actor audits each local business website for **missing online booking widgets, missing live chat/WhatsApp, non-HTTPS, non-mobile viewports, and legacy subdomains**, extracts outreach contacts, and computes a **0–100 Agency Opportunity Score** + ready-to-use `salesTrigger`.

## What It Detects
- **Booking Widgets:** Calendly, Cal.com, Acuity, Fresha, Treatwell, Doctolib, Mindbody, Booksy, OpenTable, TheFork.
- **Live Chat / AI Chat:** Intercom, Crisp, Tawk.to, Drift, HubSpot Chat, Zendesk, Tidio, WhatsApp (`wa.me`).
- **CMS & Paid Ads Signals:** WordPress, Shopify, Wix, Squarespace, Webflow, Framer, Next.js, Joomla, Meta Pixel, Google Ads.
- **Enriched Contacts:** `primaryEmail`, `emails`, `phones`, `whatsapp`, `instagram`, `facebook`, `linkedin`.
