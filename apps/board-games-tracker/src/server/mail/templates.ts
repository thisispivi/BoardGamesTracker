import "server-only";

import { getTranslations } from "next-intl/server";

import type { TransactionalMail, TransactionalMailInput } from "@/core";
import { type AppLocale, localeSchema } from "@/core";
import { defaultLocale, isLocale, readLocaleCookie } from "@/i18n/config";

/** Colors of one appearance, mirroring the application tokens in `globals.css`. */
type MailPalette = {
  action: string;
  actionText: string;
  background: string;
  card: string;
  foreground: string;
  link: string;
  muted: string;
  quiet: string;
  side: string;
  sideText: string;
};

const lightPalette: MailPalette = {
  action: "#18594b",
  actionText: "#f9fff9",
  background: "#f6f4ed",
  card: "#fffdf8",
  foreground: "#20231d",
  link: "#18594b",
  muted: "#e8ede7",
  quiet: "#5c6057",
  side: "#18594b",
  sideText: "#f9fff9",
};

const darkPalette: MailPalette = {
  action: "#62c6a5",
  actionText: "#092119",
  background: "#111511",
  card: "#1b221d",
  foreground: "#edf0e8",
  link: "#62c6a5",
  muted: "#24372f",
  quiet: "#a3aa9d",
  side: "#1c3129",
  sideText: "#edf0e8",
};

const fontStack = "'Avenir Next', 'Inter', 'Segoe UI', Arial, sans-serif";

/**
 * Escapes dynamic text before inserting it into an HTML email.
 *
 * @param value - User or framework text destined for HTML.
 * @returns Text with HTML-significant characters encoded.
 */
function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/**
 * Selects the language of an authentication email for one recipient.
 *
 * The locale preference cookie set by the language switcher wins, so a message
 * matches the language the account owner reads the application in; the browser
 * `Accept-Language` header is only consulted when no preference exists.
 *
 * @param request - Request whose language preference may be available.
 * @returns The supported locale used to render the message.
 */
export function getMailLocale(request?: Request): AppLocale {
  const preference = readLocaleCookie(request?.headers.get("cookie") ?? "");
  if (isLocale(preference)) return preference;

  const primary = request?.headers
    .get("accept-language")
    ?.split(",")[0]
    ?.trim()
    .toLowerCase();
  return (
    localeSchema.options.find(
      (locale) => primary === locale || primary?.startsWith(`${locale}-`),
    ) ?? defaultLocale
  );
}

/**
 * Rules that repaint the message for mail clients reporting a dark color scheme.
 *
 * @returns The style sheet of a message whose reader follows the device.
 */
function darkSchemeRules(): string {
  const dark = darkPalette;
  return `@media (prefers-color-scheme: dark) {
        .mail-canvas { background: ${dark.background} !important; }
        .mail-card { background: ${dark.card} !important; }
        .mail-side { background: ${dark.side} !important; }
        .mail-side-text { color: ${dark.sideText} !important; }
        .mail-strong { color: ${dark.foreground} !important; }
        .mail-quiet { color: ${dark.quiet} !important; }
        .mail-note { background: ${dark.muted} !important; }
        .mail-action {
          background: ${dark.action} !important;
          color: ${dark.actionText} !important;
        }
        .mail-link { color: ${dark.link} !important; }
      }`;
}

/**
 * Renders a responsive authentication email in the application's look, with a
 * visible fallback URL.
 *
 * Copy comes from the message catalog of the recipient's own locale, and every
 * dynamic value is HTML-escaped before it reaches the markup. A light or dark
 * preference fixes the colors; `system` lets the mail client choose.
 *
 * @param input - Trusted action URL and localized recipient details.
 * @returns Plain-text and HTML bodies with a matching subject.
 */
export async function buildTransactionalMail(
  input: TransactionalMailInput,
): Promise<TransactionalMail> {
  const t = await getTranslations({ locale: input.locale, namespace: "mail" });
  const body = t(`${input.kind}.body`, { email: input.newEmail ?? "" });
  const action = t(`${input.kind}.action`);
  const safety = t(`${input.kind}.safety`);
  const subject = t(`${input.kind}.subject`);
  const greeting = input.name
    ? t("greeting", { name: input.name })
    : t("greetingUnnamed");
  const footer = t("footer");
  const safeUrl = escapeHtml(input.actionUrl);
  const logoUrl = escapeHtml(new URL("/icon-192.png", input.appUrl).toString());
  const colors = input.theme === "dark" ? darkPalette : lightPalette;
  const scheme = input.theme === "system" ? "light dark" : input.theme;

  return {
    subject,
    text: `${greeting}\n\n${body}\n\n${action}: ${input.actionUrl}\n\n${safety}\n\n${footer}`,
    html: `<!doctype html>
<html lang="${input.locale}">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="color-scheme" content="${scheme}">
    <meta name="supported-color-schemes" content="${scheme}">
    <title>${escapeHtml(subject)}</title>
    <style>
      :root { color-scheme: ${scheme}; }
      ${input.theme === "system" ? darkSchemeRules() : ""}
    </style>
  </head>
  <body class="mail-canvas" style="margin:0;background:${colors.background};color:${colors.foreground};font-family:${fontStack}">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0">${escapeHtml(t(`${input.kind}.preview`))}</div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" class="mail-canvas" style="background:${colors.background};padding:28px 14px">
      <tr><td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px">
          <tr><td style="padding:0 6px 16px">
            <table role="presentation" cellspacing="0" cellpadding="0"><tr>
              <td style="padding-right:12px"><img alt="${escapeHtml(t("logoAlt"))}" height="40" src="${logoUrl}" style="display:block;border:0;border-radius:10px" width="40"></td>
              <td class="mail-strong" style="font-size:16px;font-weight:700;color:${colors.foreground}">Board Games Tracker</td>
            </tr></table>
          </td></tr>
          <tr><td class="mail-side" style="background:${colors.side};border-radius:22px 22px 0 0;padding:28px 28px 26px">
            <p class="mail-side-text" style="margin:0 0 6px;font-size:15px;line-height:22px;color:${colors.sideText}">${escapeHtml(greeting)}</p>
            <h1 class="mail-side-text" style="margin:0;font-size:28px;line-height:34px;font-weight:700;letter-spacing:-0.6px;color:${colors.sideText}">${escapeHtml(t(`${input.kind}.heading`))}</h1>
          </td></tr>
          <tr><td class="mail-card" style="background:${colors.card};border-radius:0 0 22px 22px;padding:26px 28px 28px">
            <p class="mail-strong" style="margin:0 0 22px;font-size:16px;line-height:25px;color:${colors.foreground}">${escapeHtml(body)}</p>
            <p style="margin:0 0 26px"><a class="mail-action" href="${safeUrl}" style="display:inline-block;background:${colors.action};color:${colors.actionText};text-decoration:none;font-size:16px;font-weight:700;padding:14px 24px;border-radius:12px">${escapeHtml(action)}</a></p>
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td class="mail-note" style="background:${colors.muted};border-radius:14px;padding:14px 16px">
              <p class="mail-strong" style="margin:0;font-size:13px;line-height:20px;color:${colors.foreground}">${escapeHtml(safety)}</p>
            </td></tr></table>
            <p class="mail-quiet" style="margin:22px 0 4px;color:${colors.quiet};font-size:13px;line-height:20px">${escapeHtml(t("fallback"))}</p>
            <p style="margin:0;word-break:break-all;font-size:13px;line-height:20px"><a class="mail-link" href="${safeUrl}" style="color:${colors.link}">${safeUrl}</a></p>
          </td></tr>
        </table>
        <p class="mail-quiet" style="margin:16px 0 0;color:${colors.quiet};font-size:12px;line-height:18px">${escapeHtml(footer)}</p>
      </td></tr>
    </table>
  </body>
</html>`,
  };
}
