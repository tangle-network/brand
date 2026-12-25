import acpArt from "./acp.png";
import ai21Art from "./ai21.svg";
import airtableArt from "./airtable.svg";
import alibabaArt from "./alibaba.svg";
import amazonArt from "./amazon.svg";
import ampArt from "./amp.svg";
import anthropicArt from "./anthropic.svg";
import asanaArt from "./asana.svg";
import azureArt from "./azure.svg";
import basetenArt from "./baseten.svg";
import bedrockArt from "./bedrock.svg";
import blackForestLabsArt from "./black-forest-labs.svg";
import bytedanceArt from "./bytedance.svg";
import calendlyArt from "./calendly.svg";
import cerebrasArt from "./cerebras.svg";
import claudeCodeArt from "./claude-code.svg";
import clickupArt from "./clickup.svg";
import cloudflareArt from "./cloudflare.svg";
import cohereArt from "./cohere.svg";
import cursorArt from "./cursor.svg";
import datadogArt from "./datadog.svg";
import deepinfraArt from "./deepinfra.svg";
import deepseekArt from "./deepseek.svg";
import dropboxArt from "./dropbox.svg";
import elevenlabsArt from "./elevenlabs.svg";
import exoArt from "./exo.svg";
import factoryDroidsArt from "./factory-droids.svg";
import falArt from "./fal.svg";
import featherlessArt from "./featherless.svg";
import figmaArt from "./figma.svg";
import fireworksArt from "./fireworks.svg";
import geminiArt from "./gemini.svg";
import githubArt from "./github.svg";
import copilotArt from "./github-copilot.svg";
import gitlabArt from "./gitlab.svg";
import gmailArt from "./gmail.svg";
import googleArt from "./google.svg";
import googleCalendarArt from "./google-calendar.svg";
import googleDriveArt from "./google-drive.svg";
import googleSheetsArt from "./google-sheets.svg";
import gooseArt from "./goose.svg";
import grokArt from "./grok.svg";
import groqArt from "./groq.svg";
import hermesArt from "./hermes.png";
import hubspotArt from "./hubspot.svg";
import huggingfaceArt from "./huggingface.svg";
import intercomArt from "./intercom.svg";
import jiraArt from "./jira.svg";
import kimiCodeArt from "./kimi-code.png";
import klingArt from "./kling.svg";
import lambdaArt from "./lambda.svg";
import lightricksArt from "./lightricks.svg";
import linearArt from "./linear.svg";
import lumaArt from "./luma.svg";
import mailchimpArt from "./mailchimp.svg";
import metaArt from "./meta.svg";
import microsoftArt from "./microsoft.svg";
import minimaxArt from "./minimax.svg";
import mistralArt from "./mistral.svg";
import moonshotArt from "./moonshot.svg";
import nanoclawArt from "./nanoclaw.png";
import nanocodeArt from "./nanocode.svg";
import nebiusArt from "./nebius.svg";
import notionArt from "./notion.svg";
import nvidiaArt from "./nvidia.svg";
import openaiArt from "./openai.svg";
import openclawArt from "./openclaw.png";
import opencodeArt from "./opencode.svg";
import openrouterArt from "./openrouter.svg";
import parasailArt from "./parasail.svg";
import perplexityArt from "./perplexity.svg";
import phonyArt from "./phony.svg";
import piArt from "./pi.svg";
import pikaArt from "./pika.svg";
import primeAgentArt from "./prime-agent.png";
import qwenArt from "./qwen.svg";
import replicateArt from "./replicate.svg";
import runwayArt from "./runway.svg";
import sambanovaArt from "./sambanova.svg";
import sentryArt from "./sentry.svg";
import slackArt from "./slack.svg";
import stabilityArt from "./stability.svg";
import stripeArt from "./stripe.svg";
import supabaseArt from "./supabase.svg";
import telegramArt from "./telegram.svg";
import togetherArt from "./together.svg";
import trelloArt from "./trello.svg";
import twilioArt from "./twilio.svg";
import typeformArt from "./typeform.svg";
import veniceArt from "./venice.svg";
import vercelArt from "./vercel.svg";
import vertexArt from "./vertex.svg";
import whatsappArt from "./whatsapp.svg";
import xArt from "./x.svg";
import xaiArt from "./xai.svg";
import youtubeArt from "./youtube.svg";
import zaiArt from "./zai.svg";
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

export const productArtwork: readonly ProductArtwork[] = [
  { id: "acp", label: "ACP", category: "agent", src: acpArt, mono: true },
  { id: "ai21", label: "AI21", category: "maker", src: ai21Art, mono: true },
  { id: "airtable", label: "Airtable", category: "app", src: airtableArt },
  { id: "alibaba", label: "Alibaba", category: "maker", src: alibabaArt },
  { id: "amazon", label: "Amazon", category: "maker", src: amazonArt },
  { id: "amp", label: "Amp", category: "agent", src: ampArt },
  { id: "anthropic", label: "Anthropic", category: "maker", src: anthropicArt, mono: true },
  { id: "asana", label: "Asana", category: "app", src: asanaArt },
  { id: "azure", label: "Azure", category: "maker", src: azureArt },
  { id: "baseten", label: "Baseten", category: "maker", src: basetenArt, mono: true },
  { id: "bedrock", label: "Bedrock", category: "maker", src: bedrockArt },
  { id: "black-forest-labs", label: "Black Forest Labs", category: "maker", src: blackForestLabsArt, mono: true },
  { id: "bytedance", label: "ByteDance", category: "maker", src: bytedanceArt },
  { id: "calendly", label: "Calendly", category: "app", src: calendlyArt },
  { id: "cerebras", label: "Cerebras", category: "maker", src: cerebrasArt },
  { id: "claude-code", label: "Claude Code", category: "agent", src: claudeCodeArt, plate: "24%" },
  { id: "clickup", label: "ClickUp", category: "app", src: clickupArt },
  { id: "cloudflare", label: "Cloudflare", category: "app", src: cloudflareArt },
  { id: "codex", label: "Codex", category: "agent", src: openaiArt, mono: true },
  { id: "cohere", label: "Cohere", category: "maker", src: cohereArt },
  { id: "cursor", label: "Cursor", category: "agent", src: cursorArt, mono: true },
  { id: "datadog", label: "Datadog", category: "app", src: datadogArt },
  { id: "deepinfra", label: "DeepInfra", category: "maker", src: deepinfraArt },
  { id: "deepseek", label: "DeepSeek", category: "maker", src: deepseekArt },
  { id: "deepseek-harness", label: "DeepSeek Harness", category: "agent", src: deepseekArt },
  { id: "dropbox", label: "Dropbox", category: "app", src: dropboxArt },
  { id: "elevenlabs", label: "ElevenLabs", category: "maker", src: elevenlabsArt, mono: true },
  { id: "exo", label: "Exo", category: "agent", src: exoArt },
  { id: "factory-droids", label: "Factory Droid", category: "agent", src: factoryDroidsArt, plate: "24%" },
  { id: "fal", label: "fal", category: "maker", src: falArt },
  { id: "featherless", label: "Featherless", category: "maker", src: featherlessArt },
  { id: "figma", label: "Figma", category: "app", src: figmaArt },
  { id: "fireworks", label: "Fireworks", category: "maker", src: fireworksArt },
  { id: "gemini", label: "Gemini CLI", category: "agent", src: geminiArt },
  { id: "github", label: "GitHub", category: "app", src: githubArt, mono: true },
  { id: "github-copilot", label: "GitHub Copilot", category: "agent", src: copilotArt, mono: true },
  { id: "gitlab", label: "GitLab", category: "app", src: gitlabArt },
  { id: "gmail", label: "Gmail", category: "app", src: gmailArt },
  { id: "google", label: "Google", category: "maker", src: googleArt },
  { id: "google-calendar", label: "Google Calendar", category: "app", src: googleCalendarArt },
  { id: "google-drive", label: "Google Drive", category: "app", src: googleDriveArt },
  { id: "google-sheets", label: "Google Sheets", category: "app", src: googleSheetsArt },
  { id: "goose", label: "Goose", category: "agent", src: gooseArt, mono: true },
  { id: "grok", label: "Grok", category: "agent", src: grokArt, mono: true },
  { id: "groq", label: "Groq", category: "maker", src: groqArt, mono: true },
  { id: "hermes", label: "Hermes", category: "agent", src: hermesArt, plate: "24%" },
  { id: "hubspot", label: "HubSpot", category: "app", src: hubspotArt },
  { id: "huggingface", label: "Hugging Face", category: "maker", src: huggingfaceArt },
  { id: "intercom", label: "Intercom", category: "app", src: intercomArt, mono: true },
  { id: "jira", label: "Jira", category: "app", src: jiraArt },
  { id: "kimi-code", label: "Kimi Code", category: "agent", src: kimiCodeArt, plate: "33%" },
  { id: "kling", label: "Kling", category: "maker", src: klingArt },
  { id: "lambda", label: "Lambda", category: "maker", src: lambdaArt, mono: true },
  { id: "lightricks", label: "Lightricks", category: "maker", src: lightricksArt, mono: true },
  { id: "linear", label: "Linear", category: "app", src: linearArt },
  { id: "luma", label: "Luma", category: "maker", src: lumaArt },
  { id: "mailchimp", label: "MailChimp", category: "app", src: mailchimpArt, mono: true },
  { id: "meta", label: "Meta", category: "maker", src: metaArt },
  { id: "microsoft", label: "Microsoft", category: "maker", src: microsoftArt },
  { id: "minimax", label: "Minimax", category: "maker", src: minimaxArt },
  { id: "mistral", label: "Mistral", category: "maker", src: mistralArt },
  { id: "moonshot", label: "Moonshot", category: "maker", src: moonshotArt, mono: true },
  { id: "nanoclaw", label: "NanoClaw", category: "agent", src: nanoclawArt, plate: "24%" },
  { id: "nanocode", label: "NanoCode", category: "agent", src: nanocodeArt, plate: "24%" },
  { id: "nebius", label: "Nebius", category: "maker", src: nebiusArt, mono: true },
  { id: "notion", label: "Notion", category: "app", src: notionArt, mono: true },
  { id: "nvidia", label: "NVIDIA", category: "maker", src: nvidiaArt },
  { id: "openai", label: "OpenAI", category: "maker", src: openaiArt, mono: true },
  { id: "openclaw", label: "OpenClaw", category: "agent", src: openclawArt, plate: "24%" },
  { id: "opencode", label: "OpenCode", category: "agent", src: opencodeArt, plate: "24%" },
  { id: "openrouter", label: "OpenRouter", category: "maker", src: openrouterArt },
  { id: "parasail", label: "Parasail", category: "maker", src: parasailArt, mono: true },
  { id: "perplexity", label: "Perplexity", category: "maker", src: perplexityArt },
  { id: "phony", label: "Phony", category: "maker", src: phonyArt },
  { id: "pi", label: "Pi", category: "agent", src: piArt },
  { id: "pika", label: "Pika", category: "maker", src: pikaArt, mono: true },
  { id: "prime-agent", label: "Prime Agent", category: "agent", src: primeAgentArt, plate: "24%" },
  { id: "qwen", label: "Qwen", category: "maker", src: qwenArt },
  { id: "qwen-code", label: "Qwen Code", category: "agent", src: qwenArt },
  { id: "replicate", label: "Replicate", category: "maker", src: replicateArt, mono: true },
  { id: "runway", label: "Runway", category: "maker", src: runwayArt, mono: true },
  { id: "sambanova", label: "SambaNova", category: "maker", src: sambanovaArt },
  { id: "sentry", label: "Sentry", category: "app", src: sentryArt, mono: true },
  { id: "slack", label: "Slack", category: "app", src: slackArt },
  { id: "stability", label: "Stability AI", category: "maker", src: stabilityArt },
  { id: "stripe", label: "Stripe", category: "app", src: stripeArt },
  { id: "supabase", label: "Supabase", category: "app", src: supabaseArt },
  { id: "telegram", label: "Telegram", category: "app", src: telegramArt },
  { id: "together", label: "Together AI", category: "maker", src: togetherArt },
  { id: "trello", label: "Trello", category: "app", src: trelloArt },
  { id: "twilio", label: "Twilio", category: "app", src: twilioArt },
  { id: "typeform", label: "Typeform", category: "app", src: typeformArt, mono: true },
  { id: "venice", label: "Venice", category: "maker", src: veniceArt },
  { id: "vercel", label: "Vercel", category: "app", src: vercelArt, mono: true },
  { id: "vertex", label: "Vertex AI", category: "maker", src: vertexArt },
  { id: "whatsapp", label: "WhatsApp", category: "app", src: whatsappArt },
  { id: "x", label: "X", category: "app", src: xArt, mono: true },
  { id: "xai", label: "xAI", category: "maker", src: xaiArt, mono: true },
  { id: "youtube", label: "YouTube", category: "app", src: youtubeArt },
  { id: "zai", label: "Z.ai", category: "maker", src: zaiArt, mono: true },
  { id: "zapier", label: "Zapier", category: "app", src: zapierArt },
  { id: "zendesk", label: "Zendesk", category: "app", src: zendeskArt, mono: true },
  { id: "zoom", label: "Zoom", category: "app", src: zoomArt },
];
