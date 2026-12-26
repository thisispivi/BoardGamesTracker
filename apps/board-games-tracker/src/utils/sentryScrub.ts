import type { ErrorEvent } from "@sentry/nextjs";

/**
 * Removes query parameters and fragments while preserving a useful request path.
 *
 * @param value - The absolute or relative URL to sanitize.
 * @returns The URL without its query string or fragment.
 */
function stripUrlSecrets(value: string): string {
  try {
    const url = new URL(value);
    url.search = "";
    url.hash = "";
    return url.toString();
  } catch {
    return value.split(/[?#]/, 1)[0] ?? value;
  }
}

/** Route segments followed by a secret token, in pages and auth API paths. */
const tokenPath = /\/(reset-password|share)\/[^/\s?#"')]+/g;

/** Input a database or parser quotes when it rejects it, such as `: "value"`. */
const quotedValue = /([:=,(] ?)(?:\.\.\.)?(["'])[\s\S]*\2/g;

/**
 * Removes values that identify a person or grant access from free text.
 *
 * Drizzle puts every bound value after `params:`, database and mail errors
 * quote addresses, and messages can hold a full URL.
 *
 * @param text - The message, path, or URL to clean.
 * @returns The text without bound values, emails, URL queries, or path tokens.
 */
function scrubText(text: string): string {
  return text
    .replace(/(\nparams:)[\s\S]*/, "$1 [removed]")
    .replace(/[^\s@<>"'(),:;]+@[^\s@<>"'(),:;]+\.[a-z]{2,}/gi, "[email]")
    .replace(/(https?:\/\/[^\s?#"')]+)[?#][^\s"')]*/gi, "$1")
    .replace(tokenPath, "/$1/[token]");
}

/**
 * Strips user identity and sensitive request data from an outgoing error event.
 *
 * Fixing an error needs the exception, stack trace, and request path, never who
 * made the request or what they sent. Console breadcrumbs go too, because they
 * repeat the server log and its account identifiers, as do the attributes in
 * click breadcrumbs, which can hold what the visitor sees, and the visitor's
 * locale and time zone. The SDK's defaults already withhold most
 * of this; stripping it again means a change to those defaults cannot leak it.
 *
 * @param event - The captured error event about to be sent to Sentry/Bugsink.
 * @returns The same event with sensitive request and user fields removed.
 */
export function scrubSentryEvent(event: ErrorEvent): ErrorEvent {
  delete event.user;
  delete event.server_name;
  delete event.contexts?.culture;
  if (event.message) {
    event.message = scrubText(event.message);
  }
  if (event.transaction) {
    event.transaction = scrubText(stripUrlSecrets(event.transaction));
  }
  for (const exception of event.exception?.values ?? []) {
    if (exception.value) {
      const text = scrubText(exception.value);
      // A failed query quotes its columns, and its values are already removed.
      exception.value = text.startsWith("Failed query:")
        ? text
        : text.replace(quotedValue, "$1[value]");
    }
  }
  const nextContext = event.contexts?.nextjs;
  if (typeof nextContext?.request_path === "string") {
    nextContext.request_path = scrubText(
      stripUrlSecrets(nextContext.request_path),
    );
  }
  if (event.request) {
    delete event.request.cookies;
    delete event.request.data;
    delete event.request.env;
    delete event.request.headers;
    delete event.request.query_string;
    if (event.request.url) {
      event.request.url = scrubText(stripUrlSecrets(event.request.url));
    }
  }
  if (event.breadcrumbs) {
    event.breadcrumbs = event.breadcrumbs.filter(
      (breadcrumb) => breadcrumb.category !== "console",
    );
  }
  for (const breadcrumb of event.breadcrumbs ?? []) {
    if (breadcrumb.message) {
      breadcrumb.message = scrubText(
        breadcrumb.category?.startsWith("ui.")
          ? breadcrumb.message.replace(/\[[^\]]*\]/g, "")
          : breadcrumb.message,
      );
    }
    if (!breadcrumb.data) {
      continue;
    }
    delete breadcrumb.data["http.query"];
    delete breadcrumb.data["http.fragment"];
    for (const key of ["from", "to", "url"]) {
      const value = breadcrumb.data[key];
      if (typeof value === "string") {
        breadcrumb.data[key] = scrubText(stripUrlSecrets(value));
      }
    }
  }
  return event;
}
