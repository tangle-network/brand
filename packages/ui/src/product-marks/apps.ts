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

export interface ProductArtwork {
  id: string;
  label: string;
  category: "agent" | "maker" | "app";
  src: string;
  mono?: boolean;
  /** The artwork has its own ground out to the edge, so its corners are rounded by this much. */
  plate?: "24%" | "33%";
}

/** Connected apps, in their own module so an integration list does not load every maker's artwork. */
export const appArtwork: readonly ProductArtwork[] = [
  { id: "airtable", label: "Airtable", category: "app", src: airtableArt },
  { id: "asana", label: "Asana", category: "app", src: asanaArt },
  { id: "calendly", label: "Calendly", category: "app", src: calendlyArt },
  { id: "clickup", label: "ClickUp", category: "app", src: clickupArt },
  { id: "cloudflare", label: "Cloudflare", category: "app", src: cloudflareArt },
  { id: "datadog", label: "Datadog", category: "app", src: datadogArt },
  { id: "discord", label: "Discord", category: "app", src: discordArt },
  { id: "dropbox", label: "Dropbox", category: "app", src: dropboxArt },
  { id: "email", label: "Email", category: "app", src: emailArt, mono: true },
  { id: "figma", label: "Figma", category: "app", src: figmaArt },
  { id: "github", label: "GitHub", category: "app", src: githubArt, mono: true },
  { id: "gitlab", label: "GitLab", category: "app", src: gitlabArt },
  { id: "gmail", label: "Gmail", category: "app", src: gmailArt },
  { id: "google-calendar", label: "Google Calendar", category: "app", src: googleCalendarArt },
  { id: "google-drive", label: "Google Drive", category: "app", src: googleDriveArt },
  { id: "google-sheets", label: "Google Sheets", category: "app", src: googleSheetsArt },
  { id: "hubspot", label: "HubSpot", category: "app", src: hubspotArt },
  { id: "imessage", label: "Messages", category: "app", src: imessageArt },
  { id: "intercom", label: "Intercom", category: "app", src: intercomArt, mono: true },
  { id: "jira", label: "Jira", category: "app", src: jiraArt },
  { id: "linear", label: "Linear", category: "app", src: linearArt },
  { id: "mailchimp", label: "MailChimp", category: "app", src: mailchimpArt, mono: true },
  { id: "notion", label: "Notion", category: "app", src: notionArt, mono: true },
  { id: "pagerduty", label: "PagerDuty", category: "app", src: pagerdutyArt },
  { id: "reddit", label: "Reddit", category: "app", src: redditArt },
  { id: "sentry", label: "Sentry", category: "app", src: sentryArt, mono: true },
  { id: "shopify", label: "Shopify", category: "app", src: shopifyArt },
  { id: "slack", label: "Slack", category: "app", src: slackArt },
  { id: "stripe", label: "Stripe", category: "app", src: stripeArt },
  { id: "supabase", label: "Supabase", category: "app", src: supabaseArt },
  { id: "telegram", label: "Telegram", category: "app", src: telegramArt },
  { id: "trello", label: "Trello", category: "app", src: trelloArt },
  { id: "twilio", label: "Twilio", category: "app", src: twilioArt },
  { id: "typeform", label: "Typeform", category: "app", src: typeformArt, mono: true },
  { id: "vercel", label: "Vercel", category: "app", src: vercelArt, mono: true },
  { id: "whatsapp", label: "WhatsApp", category: "app", src: whatsappArt },
  { id: "x", label: "X", category: "app", src: xArt, mono: true },
  { id: "youtube", label: "YouTube", category: "app", src: youtubeArt },
  { id: "zapier", label: "Zapier", category: "app", src: zapierArt },
  { id: "zendesk", label: "Zendesk", category: "app", src: zendeskArt, mono: true },
  { id: "zoom", label: "Zoom", category: "app", src: zoomArt },
];
