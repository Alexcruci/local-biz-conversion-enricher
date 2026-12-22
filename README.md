# Website Tech Stack, Booking & Contact Email Enricher

Designed to chain **directly after Google Maps Scraper** for web design, AI chatbot, SEO, and local marketing agencies using **Clay, n8n, or Make.com**.

Stop pitching blindly. Feed in 1,000 local business websites and instantly pinpoint which clinics, salons, contractors, and SMEs are **missing online booking widgets, missing live chat/WhatsApp, running non-HTTPS or legacy free subdomains**, complete with extracted emails, phones, and a **0–100 Agency Opportunity Score**.

## What It Detects Per Website
- **Online Booking Widgets:** Calendly, Cal.com, Acuity, Fresha, Treatwell, Doctolib, Mindbody, Booksy, OpenTable, TheFork (`missingBookingWidget`).
- **Live Chat & WhatsApp:** Intercom, Crisp, Tawk.to, Drift, HubSpot Chat, Zendesk, Tidio, WhatsApp (`wa.me`) (`missingLiveChat`).
- **CMS & Legacy Signals:** WordPress, Shopify, Wix, Squarespace, Webflow, Framer, Next.js, Joomla, free subdomains (`*.wixsite.com`, `*.jimdofree.com`), non-HTTPS, missing mobile viewport, slow TTFB (`responseTimeMs`).
- **Outreach Contacts:** `primaryEmail`, `emails`, `phones`, `whatsapp`, `instagram`, `facebook`, `linkedin`, `agencyOpportunityScore` (0–100), and `salesTrigger`.

## Example Input
```json
{
  "urls": [
    "https://example-dental-clinic.com",
    "https://example-plumber.com"
  ],
  "concurrency": 5,
  "timeoutSecs": 10
}
```

## Example Output
```json
{
  "url": "https://example-dental-clinic.com/",
  "agencyOpportunityScore": 53,
  "salesTrigger": "Conversion gaps (53/100 opportunity): no online booking widget, no live chat or WhatsApp widget, no analytics tracking.",
  "isHttps": true,
  "missingBookingWidget": true,
  "missingLiveChat": true,
  "cmsDetected": ["WordPress"],
  "primaryEmail": "appointments@example-dental-clinic.com",
  "phones": ["+1 555-234-5678"]
}
```

## More B2B Lead & Audit Actors by AgentForge
- [Shopify App Detector & Store Email Scraper](https://apify.com/agent-forge/shopify-ecommerce-app-cro-auditor)
- [Website Accessibility (WCAG/ADA) & GDPR Cookie Checker](https://apify.com/agent-forge/wcag-eaa-gdpr-lead-auditor)
- [EU Impressum, VAT Number & Company Email Scraper](https://apify.com/agent-forge/eu-impressum-legal-contact-finder)
- [llms.txt, AI Crawler (GPTBot/Claude) & Schema Checker](https://apify.com/agent-forge/geo-llms-txt-bulk-auditor)
