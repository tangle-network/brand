import type { CSSProperties } from "react";
import { appArtwork, type ProductArtwork } from "./apps";

/**
 * Every integration's logo, by provider id. An app whose artwork ships here is
 * drawn from the package. The rest name a picture served by a connector catalog,
 * an icon library or the owner's own site.
 */
const catalog = (file: string) => `https://cdn.activepieces.com/pieces/${file}`;
const simpleIcon = (slug: string) => `https://cdn.simpleicons.org/${slug}`;
const vector = (name: string) => `https://svgl.app/library/${name}.svg`;
const siteIcon = (site: string) => `https://www.google.com/s2/favicons?sz=64&domain_url=https://${site}`;
const words = (list: string) => list.trim().split(/\s+/);

/** Other ids for an app whose artwork ships here. */
const aliases: Readonly<Record<string, string>> = {
  "apple-messages": "imessage", "github-app": "github", "google-gmail": "gmail", "google-mail": "gmail",
  googlecalendar: "google-calendar", googledrive: "google-drive", googlemail: "gmail", googlesheets: "google-sheets",
  "jira-cloud": "jira", "jira-data-center": "jira", "jira-software": "jira", "linq-whatsapp": "whatsapp", messages: "imessage",
  "notion-database": "notion", "pager-duty": "pagerduty", "slack-inbound": "slack", "stripe-pack": "stripe",
  "telegram-bot": "telegram", "twilio-sms": "twilio", twitter: "x", "whatsapp-business": "whatsapp", "x-twitter": "x",
};

/** Integrations whose picture is not at the catalog's default `<id>.png`. */
const pictures: Readonly<Record<string, string>> = {
  // The catalog's own logo under another file name.
  "active-campaign": catalog("activecampaign.png"),
  "amazon-sqs": catalog("aws-sqs.png"),
  anthropic: catalog("claude.png"),
  "aws-s3": catalog("amazon-s3.png"),
  bigquery: catalog("google-bigquery.png"),
  "cal-com": catalog("cal.com.png"),
  "chainalysis-api": catalog("chainalysis-api.jpg"),
  cloutly: catalog("cloutly.svg"),
  "customer-io": catalog("customerio.png"),
  emailit: catalog("emailit.svg"),
  "facebook-leads": catalog("facebook.png"),
  "facebook-pages": catalog("facebook.png"),
  figjam: catalog("figma.png"),
  frame: catalog("frameio.png"),
  gemini: catalog("google-gemini.png"),
  gistly: catalog("gistly.svg"),
  "google-chat": catalog("googlechat.png"),
  helpscout: catalog("help-scout.png"),
  heygen: catalog("heygen.jpg"),
  "hugging-face": catalog("huggingface.svg"),
  huggingface: catalog("huggingface.svg"),
  instasent: catalog("instasent.jpg"),
  jotform: catalog("jotform.svg"),
  localai: catalog("localai.jpeg"),
  "microsoft-calendar": catalog("microsoft-outlook.png"),
  "microsoft-onedrive": catalog("oneDrive.png"),
  "microsoft-outlook-calendar": catalog("microsoft-outlook.png"),
  "monday-com": catalog("monday.png"),
  onedrive: catalog("oneDrive.png"),
  "outlook-mail": catalog("microsoft-outlook.png"),
  postgresql: catalog("postgres.png"),
  s3: catalog("amazon-s3.png"),
  scrapegraphai: catalog("scrapegraphai.jpg"),
  scrapegrapghai: catalog("scrapegraphai.jpg"),
  sharepoint: catalog("microsoft-sharepoint.png"),
  supadata: catalog("supadata.svg"),
  webhook: catalog("new-core/webhooks.svg"),
  webhooks: catalog("new-core/webhooks.svg"),
  // Absent from the catalog.
  ...Object.fromEntries(words(
    "adp auth0 basecamp bitbucket brex clerk ebay etsy gusto make miro n8n neon opsgenie paychex redis sanity similarweb squarespace surrealdb tiktok wix zoho",
  ).map((id) => [id, simpleIcon(id)])),
  "google-analytics": simpleIcon("googleanalytics"),
  "google-meet": simpleIcon("googlemeet"),
  "instagram-business": simpleIcon("instagram"),
  kafka: simpleIcon("apachekafka"),
  excel: vector("microsoft-excel"),
  "microsoft-excel": vector("microsoft-excel"),
  // Microsoft's names written as one word.
  microsoftexcel: vector("microsoft-excel"),
  microsoftonedrive: catalog("oneDrive.png"),
  microsoftoutlook: catalog("microsoft-outlook.png"),
  microsoftsharepoint: catalog("microsoft-sharepoint.png"),
  microsoftteams: catalog("microsoft-teams.png"),
  // The owner's site icon.
  "adobe-creative-cloud": siteIcon("adobe.com"),
  adobesign: siteIcon("www.adobe.com/sign.html"),
  "amazon-ads": siteIcon("advertising.amazon.com"),
  braze: siteIcon("braze.com"),
  clio: siteIcon("clio.com"),
  docuseal: siteIcon("docuseal.com"),
  google: siteIcon("google.com"),
  "google-my-business": siteIcon("google.com"),
  "google-search": siteIcon("google.com"),
  "linkedin-ads": siteIcon("linkedin.com"),
  marketo: siteIcon("marketo.com"),
  "meta-ads": siteIcon("meta.com"),
  "microsoft-ads": siteIcon("ads.microsoft.com"),
  "microsoft-graph": siteIcon("graph.microsoft.com"),
  ph0ny: siteIcon("ph0ny.com"),
  phony: siteIcon("ph0ny.com"),
  "pinterest-ads": siteIcon("pinterest.com"),
  pipedream: siteIcon("pipedream.com"),
  "reddit-ads": siteIcon("reddit.com"),
  rippling: siteIcon("rippling.com"),
  "snapchat-ads": siteIcon("snapchat.com"),
  "tiktok-ads": siteIcon("tiktok.com"),
  weaviate: siteIcon("weaviate.io"),
  "x-ads": siteIcon("x.com"),
};

/** None of the sources above has a logo for these, so nothing asks for one. */
const withoutPicture = new Set(words(`
  adobe-sign ai amazon-eventbridge amplemarket amplitude autobound avalara aws-cloudwatch aws-lambda azure-event-grid
  azure-service-bus bettercontact bill-com brightdata builtwith cloudbeds cognism common-room contactout crustdata
  csv-files dialpad excel-files factors-ai findymail flow-helper fullenrich gong gravityforms gtm-agent heyreach
  hightouch http-oauth2 inkbox justcall krisp-call lagrowthmachine leadfeeder leadmagic linq mailjet mcp
  modjo mycase nooks ocean-io onespan-sign parquet-files ping-identity plaid polytomic pricelabs queue ramp redshift
  respaid saleshandy scim seamless-ai sendblue serper seven signwell snov-io talkable tavily taxjar theirstack treg
  usergems warmly wedof wiza zenrows zoo zoominfo
`));

const apps = new Map(appArtwork.map((art) => [art.id, art]));

export interface IntegrationArtwork {
  /** Artwork that ships with the package. */
  mark?: ProductArtwork;
  /** Remote pictures to try in order when there is no bundled mark. */
  urls: readonly string[];
}

/** Find an integration's logo by its provider id, such as "google-drive". */
export function integrationArtwork(id: string): IntegrationArtwork {
  const key = id.trim().toLowerCase().replace(/[_\s]+/g, "-");
  const mark = apps.get(aliases[key] ?? key);
  if (mark) return { mark, urls: [] };
  if (!key || withoutPicture.has(key)) return { urls: [] };
  const picture = Object.hasOwn(pictures, key) ? pictures[key] : undefined;
  return { urls: picture ? [picture]
    : [catalog(`${encodeURIComponent(key)}.png`), simpleIcon(encodeURIComponent(key.replace(/-/g, "")))] };
}

/** White where it reaches 4.5:1 on the colour, else black, which then always does. */
function textOn(color: string) {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16) / 255)
    .map((v) => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b <= 1.05 / 4.5 - 0.05 ? "#ffffff" : "#000000";
}

/** Red, as Asana and YouTube are, on a frame around a question would look like a failure. */
function isRed(color: string) {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16));
  const spread = r - Math.min(g, b);
  const lean = (g - b) / spread;
  return spread > 60 && r > Math.max(g, b) && lean > -0.4 && lean < 0.2;
}

/** The colouring for a frame that waits for a person: the app's, or nothing when it has no colour or a red one. */
export function appFrameColor(id: string) {
  const { color } = integrationArtwork(id).mark ?? {};
  return color && (color === "ink" || !isRed(color)) ? appColor(id) : undefined;
}

/**
 * Props that colour an element for an integration's app. Inside it, use `--app-fill` with `--app-on-fill` text,
 * `--app-frame` for an item at rest and `--app-row` for a pale row. A black-and-white brand, or an app with no
 * official colour, gets the neutral frame and row. A logo in its own colours needs `--app-plate` behind it on the fill.
 */
export function appColor(id: string): { "data-app-color": "own" | "ink" | "none"; style?: CSSProperties } {
  const { mark } = integrationArtwork(id);
  if (!mark?.color || mark.color === "ink") return { "data-app-color": mark?.color ? "ink" : "none" };
  return {
    "data-app-color": "own",
    style: {
      "--app-color": mark.color, "--app-on-color": textOn(mark.color), ...(!mark.mono && { "--app-plate": "#ffffff" }),
    } as CSSProperties,
  };
}
