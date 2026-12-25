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
import zoomArt from "./zoom.svg";

/** An official colour that keeps 3:1 against the page and cards, and the text colour that keeps 4.5:1 on it. */
export interface AppColor {
  fill: string;
  onFill: string;
}

export interface ProductArtwork {
  id: string;
  label: string;
  category: "agent" | "maker" | "app";
  src: string;
  mono?: boolean;
  /** The artwork has its own ground out to the edge, so its corners are rounded by this much. */
  plate?: "24%" | "33%";
  /** The app's own colours, for a frame or a filled tab. A theme without one has no official colour that reads there. */
  colors?: { light?: AppColor; dark?: AppColor };
  /** Part of the artwork disappears on its own fill, so it sits on a white plate there. */
  whitePlate?: boolean;
}

/** Connected apps, in their own module so an integration list does not load every maker's artwork. */
export const appArtwork: readonly ProductArtwork[] = [
  { id: "airtable", label: "Airtable", category: "app", src: airtableArt },
  { id: "asana", label: "Asana", category: "app", src: asanaArt, whitePlate: true,
    colors: { light: { fill: "#0b0505", onFill: "#ffffff" }, dark: { fill: "#ff584a", onFill: "#000000" } } },
  { id: "calendly", label: "Calendly", category: "app", src: calendlyArt, whitePlate: true,
    colors: { light: { fill: "#006bff", onFill: "#ffffff" }, dark: { fill: "#006bff", onFill: "#ffffff" } } },
  { id: "clickup", label: "ClickUp", category: "app", src: clickupArt, whitePlate: true,
    colors: { light: { fill: "#6647f0", onFill: "#ffffff" }, dark: { fill: "#ff02f0", onFill: "#000000" } } },
  { id: "cloudflare", label: "Cloudflare", category: "app", src: cloudflareArt, whitePlate: true,
    colors: { light: { fill: "#000000", onFill: "#ffffff" }, dark: { fill: "#f78100", onFill: "#000000" } } },
  { id: "datadog", label: "Datadog", category: "app", src: datadogArt, whitePlate: true,
    colors: { light: { fill: "#632ca6", onFill: "#ffffff" } } },
  { id: "discord", label: "Discord", category: "app", src: discordArt, whitePlate: true,
    colors: { light: { fill: "#5865f2", onFill: "#ffffff" }, dark: { fill: "#5865f2", onFill: "#ffffff" } } },
  { id: "dropbox", label: "Dropbox", category: "app", src: dropboxArt, whitePlate: true,
    colors: { light: { fill: "#0061fe", onFill: "#ffffff" }, dark: { fill: "#0061fe", onFill: "#ffffff" } } },
  { id: "email", label: "Email", category: "app", src: emailArt, mono: true },
  { id: "figma", label: "Figma", category: "app", src: figmaArt, whitePlate: true,
    colors: { light: { fill: "#ff3737", onFill: "#000000" }, dark: { fill: "#00b6ff", onFill: "#000000" } } },
  { id: "github", label: "GitHub", category: "app", src: githubArt, mono: true,
    colors: { light: { fill: "#000000", onFill: "#ffffff" }, dark: { fill: "#ffffff", onFill: "#000000" } } },
  { id: "gitlab", label: "GitLab", category: "app", src: gitlabArt, whitePlate: true,
    colors: { light: { fill: "#e24329", onFill: "#000000" }, dark: { fill: "#fca326", onFill: "#000000" } } },
  { id: "gmail", label: "Gmail", category: "app", src: gmailArt, whitePlate: true,
    colors: { light: { fill: "#c5221f", onFill: "#ffffff" }, dark: { fill: "#c5221f", onFill: "#ffffff" } } },
  { id: "google-calendar", label: "Google Calendar", category: "app", src: googleCalendarArt, whitePlate: true,
    colors: { light: { fill: "#1a73e8", onFill: "#ffffff" }, dark: { fill: "#1a73e8", onFill: "#ffffff" } } },
  { id: "google-drive", label: "Google Drive", category: "app", src: googleDriveArt, whitePlate: true,
    colors: { light: { fill: "#ea4335", onFill: "#000000" }, dark: { fill: "#ea4335", onFill: "#000000" } } },
  { id: "google-sheets", label: "Google Sheets", category: "app", src: googleSheetsArt, whitePlate: true,
    colors: { light: { fill: "#188038", onFill: "#ffffff" }, dark: { fill: "#188038", onFill: "#ffffff" } } },
  { id: "hubspot", label: "HubSpot", category: "app", src: hubspotArt, whitePlate: true,
    colors: { light: { fill: "#c93700", onFill: "#ffffff" }, dark: { fill: "#ff4800", onFill: "#000000" } } },
  { id: "imessage", label: "Messages", category: "app", src: imessageArt },
  { id: "intercom", label: "Intercom", category: "app", src: intercomArt, mono: true },
  { id: "jira", label: "Jira", category: "app", src: jiraArt, whitePlate: true,
    colors: { light: { fill: "#1868db", onFill: "#ffffff" }, dark: { fill: "#1868db", onFill: "#ffffff" } } },
  { id: "linear", label: "Linear", category: "app", src: linearArt,
    colors: { light: { fill: "#232326", onFill: "#ffffff" }, dark: { fill: "#f7f8f8", onFill: "#000000" } } },
  { id: "mailchimp", label: "MailChimp", category: "app", src: mailchimpArt, mono: true,
    colors: { light: { fill: "#241c15", onFill: "#ffffff" }, dark: { fill: "#ffe01b", onFill: "#000000" } } },
  { id: "notion", label: "Notion", category: "app", src: notionArt, mono: true,
    colors: { light: { fill: "#000000", onFill: "#ffffff" }, dark: { fill: "#ffffff", onFill: "#000000" } } },
  { id: "pagerduty", label: "PagerDuty", category: "app", src: pagerdutyArt, whitePlate: true,
    colors: { light: { fill: "#048a24", onFill: "#ffffff" }, dark: { fill: "#048a24", onFill: "#ffffff" } } },
  { id: "reddit", label: "Reddit", category: "app", src: redditArt, whitePlate: true,
    colors: { dark: { fill: "#ff4500", onFill: "#000000" } } },
  { id: "sentry", label: "Sentry", category: "app", src: sentryArt, mono: true,
    colors: { light: { fill: "#181225", onFill: "#ffffff" }, dark: { fill: "#ffffff", onFill: "#000000" } } },
  { id: "shopify", label: "Shopify", category: "app", src: shopifyArt, whitePlate: true,
    colors: { light: { fill: "#5e8e3e", onFill: "#000000" }, dark: { fill: "#95bf47", onFill: "#000000" } } },
  { id: "slack", label: "Slack", category: "app", src: slackArt, whitePlate: true,
    colors: { light: { fill: "#4a154b", onFill: "#ffffff" }, dark: { fill: "#36c5f0", onFill: "#000000" } } },
  { id: "stripe", label: "Stripe", category: "app", src: stripeArt, whitePlate: true,
    colors: { light: { fill: "#533afd", onFill: "#ffffff" }, dark: { fill: "#ffffff", onFill: "#000000" } } },
  { id: "supabase", label: "Supabase", category: "app", src: supabaseArt, whitePlate: true,
    colors: { light: { fill: "#1c1c1c", onFill: "#ffffff" }, dark: { fill: "#3ecf8e", onFill: "#000000" } } },
  { id: "telegram", label: "Telegram", category: "app", src: telegramArt, whitePlate: true,
    colors: { dark: { fill: "#2aabee", onFill: "#000000" } } },
  { id: "trello", label: "Trello", category: "app", src: trelloArt, whitePlate: true,
    colors: { light: { fill: "#1558bc", onFill: "#ffffff" } } },
  { id: "twilio", label: "Twilio", category: "app", src: twilioArt, whitePlate: true,
    colors: { light: { fill: "#f22f46", onFill: "#000000" }, dark: { fill: "#f22f46", onFill: "#000000" } } },
  { id: "typeform", label: "Typeform", category: "app", src: typeformArt, mono: true },
  { id: "vercel", label: "Vercel", category: "app", src: vercelArt, mono: true,
    colors: { light: { fill: "#000000", onFill: "#ffffff" }, dark: { fill: "#ffffff", onFill: "#000000" } } },
  { id: "whatsapp", label: "WhatsApp", category: "app", src: whatsappArt, whitePlate: true,
    colors: { light: { fill: "#111b21", onFill: "#ffffff" }, dark: { fill: "#25d366", onFill: "#000000" } } },
  { id: "x", label: "X", category: "app", src: xArt, mono: true,
    colors: { light: { fill: "#000000", onFill: "#ffffff" }, dark: { fill: "#ffffff", onFill: "#000000" } } },
  { id: "youtube", label: "YouTube", category: "app", src: youtubeArt, whitePlate: true,
    colors: { light: { fill: "#ff0033", onFill: "#000000" }, dark: { fill: "#ff0033", onFill: "#000000" } } },
  { id: "zapier", label: "Zapier", category: "app", src: zapierArt, whitePlate: true,
    colors: { light: { fill: "#36342e", onFill: "#ffffff" }, dark: { fill: "#ff4f00", onFill: "#000000" } } },
  { id: "zendesk", label: "Zendesk", category: "app", src: zendeskArt, mono: true },
  { id: "zoom", label: "Zoom", category: "app", src: zoomArt },
];
