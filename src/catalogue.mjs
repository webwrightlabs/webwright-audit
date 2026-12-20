// Every check, its plain label, the standard it maps to and the fix in one sentence.
// The README check table is generated from this file (npm run docs), so the two never drift.

export const CHECKS = {
  // AI readiness
  'ai.structured-data': { area: 'AI readiness', label: 'Structured data AI can read', ref: 'schema.org JSON-LD', fix: 'Add a JSON-LD block describing the business or page (Organization, WebSite, Product, Article) and validate it.' },
  'ai.readable-without-js': { area: 'AI readiness', label: 'Readable without JavaScript', ref: 'Server rendered content', fix: 'Render the main content on the server or at build time so it is in the HTML before scripts run.' },
  'ai.crawler-access': { area: 'AI readiness', label: 'AI answer engines allowed', ref: 'RFC 9309 robots.txt', fix: 'Check robots.txt does not block the whole site; block individual AI crawlers only if that is a deliberate choice.' },
  'ai.llms-txt': { area: 'AI readiness', label: 'llms.txt (information only)', ref: 'llmstxt.org', fix: null },

  // Accessibility
  'a11y.lang': { area: 'Accessibility', label: 'Page language set', ref: 'WCAG 3.1.1', fix: 'Add a lang attribute to the html element, for example <html lang="en">.' },
  'a11y.zoom': { area: 'Accessibility', label: 'Zoom allowed on phones', ref: 'WCAG 1.4.4', fix: 'Use <meta name="viewport" content="width=device-width, initial-scale=1"> without maximum-scale or user-scalable=no.' },
  'a11y.alt': { area: 'Accessibility', label: 'Image descriptions (alt text)', ref: 'WCAG 1.1.1', fix: 'Give every meaningful image a short alt text and decorative images alt="".' },
  'a11y.labels': { area: 'Accessibility', label: 'Form fields have labels', ref: 'WCAG 1.3.1, 4.1.2', fix: 'Connect a visible <label for> to every field; a placeholder alone is not a label.' },
  'a11y.link-names': { area: 'Accessibility', label: 'Links have readable names', ref: 'WCAG 2.4.4, 4.1.2', fix: 'Give icon only links visible text or an aria-label that says where they go.' },
  'a11y.main': { area: 'Accessibility', label: 'Main content landmark', ref: 'WCAG 1.3.1, 2.4.1', fix: 'Wrap the page content in a single <main> element.' },
  'a11y.skip-link': { area: 'Accessibility', label: 'Skip to content link', ref: 'WCAG 2.4.1', fix: 'Add a "Skip to content" link as the first focusable element, pointing at <main id="main">.' },

  // Speed
  'speed.ttfb': { area: 'Speed', label: 'Server response time', ref: 'Time to First Byte', fix: 'Cache full pages at the edge or on the server, and check slow plugins or database queries.' },
  'speed.html-size': { area: 'Speed', label: 'Page HTML size', ref: 'Transfer size', fix: 'Remove inline data and unused builder markup, and paginate long lists.' },
  'speed.script-count': { area: 'Speed', label: 'Number of script files', ref: 'Total Blocking Time', fix: 'Remove unused apps, tags and widgets, and bundle what is left.' },
  'speed.render-blocking': { area: 'Speed', label: 'Render blocking scripts', ref: 'First Contentful Paint', fix: 'Add defer to scripts in the head, or move them to the end of the body.' },
  'speed.lazy-images': { area: 'Speed', label: 'Images load lazily', ref: 'Largest Contentful Paint', fix: 'Add loading="lazy" to images below the first screen, never to the main hero image.' },
  'speed.image-dimensions': { area: 'Speed', label: 'Image sizes set (no layout jumps)', ref: 'Cumulative Layout Shift', fix: 'Add width and height attributes to every image so the browser reserves the space.' },
  'speed.compression': { area: 'Speed', label: 'HTML compressed', ref: 'Transfer size', fix: 'Turn on Brotli or gzip compression on the server or CDN.' },

  // Security
  'sec.https': { area: 'Security', label: 'Secure connection (HTTPS)', ref: 'TLS', fix: 'Install a certificate and serve every page over HTTPS.' },
  'sec.http-redirect': { area: 'Security', label: 'http redirects to https', ref: 'TLS', fix: 'Redirect every http request to the https address with a 301.' },
  'sec.hsts': { area: 'Security', label: 'Always opens the secure address (HSTS)', ref: 'RFC 6797', fix: 'Send Strict-Transport-Security: max-age=31536000 once every subdomain serves HTTPS.' },
  'sec.csp': { area: 'Security', label: 'Protection against injected code (CSP)', ref: 'Content-Security-Policy', fix: 'Start with a report only policy that lists your script sources, then enforce it.' },
  'sec.nosniff': { area: 'Security', label: 'File type protection', ref: 'X-Content-Type-Options', fix: 'Send X-Content-Type-Options: nosniff.' },
  'sec.framing': { area: 'Security', label: 'Protection against fake overlays', ref: 'X-Frame-Options, frame-ancestors', fix: "Send X-Frame-Options: SAMEORIGIN or a CSP frame-ancestors 'self' rule." },
  'sec.referrer': { area: 'Security', label: 'Referrer policy set', ref: 'Referrer-Policy', fix: 'Send Referrer-Policy: strict-origin-when-cross-origin.' },
  'sec.version-leak': { area: 'Security', label: 'Software versions hidden', ref: 'Server, X-Powered-By', fix: 'Hide version numbers in the Server and X-Powered-By headers.' },
  'sec.mixed-content': { area: 'Security', label: 'No insecure files on a secure page', ref: 'Mixed content', fix: 'Load every script, image and stylesheet over https.' },

  // Search
  'seo.title': { area: 'Search', label: 'Page title', ref: 'title element', fix: 'Write a unique title of 30 to 65 characters that says what the page offers.' },
  'seo.description': { area: 'Search', label: 'Meta description', ref: 'meta description', fix: 'Write a 120 to 160 character description that earns the click.' },
  'seo.h1': { area: 'Search', label: 'One main heading (H1)', ref: 'Heading structure', fix: 'Use exactly one H1 that matches the page topic.' },
  'seo.canonical': { area: 'Search', label: 'Main address set (canonical)', ref: 'rel=canonical', fix: 'Add <link rel="canonical" href="..."> with the preferred address.' },
  'seo.indexable': { area: 'Search', label: 'Allowed in search results', ref: 'robots meta, X-Robots-Tag', fix: 'Remove noindex from pages that should appear in search (often left over from staging).' },
  'seo.social-preview': { area: 'Search', label: 'Social sharing preview', ref: 'Open Graph', fix: 'Add og:title, og:description and og:image tags.' },
  'seo.robots-txt': { area: 'Search', label: 'robots.txt present', ref: 'RFC 9309', fix: 'Publish a robots.txt at the site root, with a Sitemap line.' },
  'seo.sitemap': { area: 'Search', label: 'Sitemap found', ref: 'sitemaps.org', fix: 'Publish sitemap.xml and list it in robots.txt.' },
};

// What no automated check can decide. Printed with every report, because a clean
// automated report is not the same thing as an accessible, fast or secure site.
export const MANUAL = [
  { label: 'Every task works with a keyboard alone, with focus always visible', ref: 'WCAG 2.1.1, 2.4.7' },
  { label: 'No keyboard trap in menus, dialogs and cart drawers', ref: 'WCAG 2.1.2' },
  { label: 'Content reflows at 320 CSS pixels without sideways scrolling', ref: 'WCAG 1.4.10' },
  { label: 'Alt text actually describes the image, not just exists', ref: 'WCAG 1.1.1' },
  { label: 'Screen reader announces errors, cart updates and status messages', ref: 'WCAG 4.1.3' },
  { label: 'Colour contrast of text over images and gradients', ref: 'WCAG 1.4.3' },
  { label: 'Real visitor speed on phones (field Core Web Vitals)', ref: 'CrUX' },
  { label: 'Plugins, themes and server software are up to date', ref: 'Patch level' },
];
