import airtableArt from "./airtable.svg";
import asanaArt from "./asana.svg";
import calendlyArt from "./calendly.svg";
import clickupArt from "./clickup.svg";
import cloudflareArt from "./cloudflare.svg";
import datadogArt from "./datadog.svg";
import discordArt from "./discord.svg";
import dropboxArt from "./dropbox.svg";
import emailArt from "./email.svg";
import figmaArt from "./figma.svg";
import githubArt from "./github.svg";
import gitlabArt from "./gitlab.svg";
import gmailArt from "./gmail.svg";
import googleCalendarArt from "./google-calendar.svg";
import googleDriveArt from "./google-drive.svg";
import googleSheetsArt from "./google-sheets.svg";
import hubspotArt from "./hubspot.svg";
import imessageArt from "./imessage.svg";
import intercomArt from "./intercom.svg";
import jiraArt from "./jira.svg";
import linearArt from "./linear.svg";
import mailchimpArt from "./mailchimp.svg";
import notionArt from "./notion.svg";
import pagerdutyArt from "./pagerduty.svg";
import redditArt from "./reddit.svg";
import sentryArt from "./sentry.svg";
import shopifyArt from "./shopify.svg";
import slackArt from "./slack.svg";
import stripeArt from "./stripe.svg";
import supabaseArt from "./supabase.svg";
import telegramArt from "./telegram.svg";
import trelloArt from "./trello.svg";
import twilioArt from "./twilio.svg";
import typeformArt from "./typeform.svg";
import vercelArt from "./vercel.svg";
import whatsappArt from "./whatsapp.svg";
import xArt from "./x.svg";
import youtubeArt from "./youtube.svg";
import zapierArt from "./zapier.svg";
import zendeskArt from "./zendesk.svg";
import zoomArt from "./zoom.png";

export interface ProductArtwork {
  id: string;
  label: string;
  category: "agent" | "maker" | "app";
  src: string;
  mono?: boolean;
  /** The logo's own colours are too dark to see on a dark page, below 3:1 for most of it. It takes the text colour there. */
  inkOnDark?: boolean;
  /** The artwork has its own ground out to the edge, so its corners are rounded by this much. */
  plate?: "24%" | "33%";
  /** The only official icon is the whole word, which is too small to read below 40px. ArtworkMark draws the first letter there. */
  wordmark?: boolean;
  /** The official colour the app is best known by, or "ink" for a black-and-white brand. Unset when there is no official one. */
  color?: `#${string}` | "ink";
}

/** Connected apps, in their own module so an integration list does not load every maker's artwork. */
export const appArtwork: readonly ProductArtwork[] = [
  { id: "airtable", label: "Airtable", category: "app", src: airtableArt },
  { id: "asana", label: "Asana", category: "app", src: asanaArt, color: "#ff584a" },
  { id: "calendly", label: "Calendly", category: "app", src: calendlyArt, color: "#006bff" },
  { id: "clickup", label: "ClickUp", category: "app", src: clickupArt, color: "#6647f0" },
  { id: "cloudflare", label: "Cloudflare", category: "app", src: cloudflareArt, color: "#f78100" },
  { id: "datadog", label: "Datadog", category: "app", src: datadogArt, inkOnDark: true, color: "#632ca6" },
  { id: "discord", label: "Discord", category: "app", src: discordArt, color: "#5865f2" },
  { id: "dropbox", label: "Dropbox", category: "app", src: dropboxArt, color: "#0061fe" },
  { id: "email", label: "Email", category: "app", src: emailArt, mono: true },
  { id: "figma", label: "Figma", category: "app", src: figmaArt, color: "#ff3737" },
  { id: "github", label: "GitHub", category: "app", src: githubArt, mono: true, color: "ink" },
  { id: "gitlab", label: "GitLab", category: "app", src: gitlabArt, color: "#fc6d26" },
  { id: "gmail", label: "Gmail", category: "app", src: gmailArt, color: "#1a73e8" },
  { id: "google-calendar", label: "Google Calendar", category: "app", src: googleCalendarArt, color: "#4285f4" },
  { id: "google-drive", label: "Google Drive", category: "app", src: googleDriveArt, color: "#4285f4" },
  { id: "google-sheets", label: "Google Sheets", category: "app", src: googleSheetsArt, color: "#34a853" },
  { id: "hubspot", label: "HubSpot", category: "app", src: hubspotArt, color: "#ff4800" },
  { id: "imessage", label: "Messages", category: "app", src: imessageArt },
  { id: "intercom", label: "Intercom", category: "app", src: intercomArt, mono: true },
  { id: "jira", label: "Jira", category: "app", src: jiraArt, color: "#1868db" },
  { id: "linear", label: "Linear", category: "app", src: linearArt, color: "ink" },
  { id: "mailchimp", label: "MailChimp", category: "app", src: mailchimpArt, mono: true, color: "#ffe01b" },
  { id: "notion", label: "Notion", category: "app", src: notionArt, mono: true, color: "ink" },
  { id: "pagerduty", label: "PagerDuty", category: "app", src: pagerdutyArt, color: "#048a24" },
  { id: "reddit", label: "Reddit", category: "app", src: redditArt, color: "#ff4500" },
  { id: "sentry", label: "Sentry", category: "app", src: sentryArt, mono: true, color: "ink" },
  { id: "shopify", label: "Shopify", category: "app", src: shopifyArt, color: "#95bf47" },
  { id: "slack", label: "Slack", category: "app", src: slackArt, color: "#4a154b" },
  { id: "stripe", label: "Stripe", category: "app", src: stripeArt, color: "#533afd" },
  { id: "supabase", label: "Supabase", category: "app", src: supabaseArt, color: "#3ecf8e" },
  { id: "telegram", label: "Telegram", category: "app", src: telegramArt, color: "#2aabee" },
  { id: "trello", label: "Trello", category: "app", src: trelloArt, inkOnDark: true, color: "#1558bc" },
  { id: "twilio", label: "Twilio", category: "app", src: twilioArt, color: "#f22f46" },
  { id: "typeform", label: "Typeform", category: "app", src: typeformArt, mono: true },
  { id: "vercel", label: "Vercel", category: "app", src: vercelArt, mono: true, color: "ink" },
  { id: "whatsapp", label: "WhatsApp", category: "app", src: whatsappArt, color: "#25d366" },
  { id: "x", label: "X", category: "app", src: xArt, mono: true, color: "ink" },
  { id: "youtube", label: "YouTube", category: "app", src: youtubeArt, color: "#ff0033" },
  { id: "zapier", label: "Zapier", category: "app", src: zapierArt, wordmark: true, color: "#ff4f00" },
  { id: "zendesk", label: "Zendesk", category: "app", src: zendeskArt, mono: true },
  { id: "zoom", label: "Zoom", category: "app", src: zoomArt },
];
