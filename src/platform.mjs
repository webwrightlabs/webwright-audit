// Which platform built the page, so advice can fit it. Same detection as webwrightlabs.com/check.
export function detectPlatform(html, H) {
  const t = html.slice(0, 400000);
  if (/cdn\.shopify\.com|Shopify\.theme/i.test(t)) return "Shopify";
  if (/(src|href)=["'][^"']*\/wp-(content|includes)\//i.test(t) || /<meta name="generator" content="WordPress/i.test(t)) return /(src|href)=["'][^"']*\/plugins\/woocommerce\/|<body\b[^>]*class="[^"]*\bwoocommerce-(no-)?js\b/i.test(t) ? "WordPress with WooCommerce" : "WordPress";
  if (/static\.wixstatic\.com|wix-warmup-data/i.test(t) || H("x-wix-request-id")) return "Wix";
  if (/static1\.squarespace\.com|Static\.SQUARESPACE_CONTEXT/i.test(t)) return "Squarespace";
  if (/data-wf-site|webflow\.js|assets\.website-files\.com/i.test(t)) return "Webflow";
  if (/kajabi-storefronts|kajabi\.com/i.test(t)) return "Kajabi";
  if (/__NEXT_DATA__|\/_next\/static\//.test(t)) return "Next.js";
  if (/drupal-settings-json|\/sites\/default\/files\//i.test(t)) return "Drupal";
  if (/content="Joomla/i.test(t)) return "Joomla";
  if (/cdn\d*\.bigcommerce\.com/i.test(t)) return "BigCommerce";
  if (/framerusercontent\.com|content="Framer/i.test(t)) return "Framer";
  if (/content="Square Online|editmysite\.com/i.test(t)) return "Square Online";
  if (/irp\.cdn-website\.com|content="Duda/i.test(t)) return "Duda";
  if (/img\d*\.wsimg\.com/i.test(t)) return "GoDaddy Website Builder";
  if (/content="Ghost/i.test(t)) return "Ghost";
  if (/content="Gatsby/i.test(t)) return "Gatsby";
  if (/content="Hugo/i.test(t)) return "Hugo";
  if (/window\.__NUXT__|\/_nuxt\//.test(t)) return "Nuxt";
  if (/Magento|mage\/cookies/i.test(t) && /static\/version\d+/i.test(t)) return "Magento";
  if (/hs-sites\.com|\/hs\/hsstatic\/|content="HubSpot/i.test(t)) return "HubSpot";
  return "Custom or not detected";
}
