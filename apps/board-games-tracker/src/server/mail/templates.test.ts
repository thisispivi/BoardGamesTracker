import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import english from "@messages/en.json";

vi.mock("next-intl/server", () => ({
  /**
   * Resolves catalog keys against the bundled English messages.
   *
   * @param options - Locale and namespace requested by the renderer.
   * @param options.namespace - Catalog branch the translator reads from.
   * @returns A translator over the requested namespace.
   */
  getTranslations: async ({ namespace }: { namespace: "mail" }) => {
    const catalog: Record<string, unknown> = english[namespace];
    return (key: string, values?: Record<string, string>) => {
      const message = key
        .split(".")
        .reduce<unknown>(
          (branch, segment) =>
            typeof branch === "object" && branch !== null
              ? Reflect.get(branch, segment)
              : undefined,
          catalog,
        );
      return typeof message === "string"
        ? message.replaceAll(
            /\{(\w+)\}/g,
            (_match, name: string) => values?.[name] ?? "",
          )
        : key;
    };
  },
}));

const { buildTransactionalMail, getMailLocale } =
  await import("@/server/mail/templates");

describe("getMailLocale", () => {
  it("prefers the locale preference cookie over the browser languages", () => {
    expect(
      getMailLocale(
        new Request("https://games.example", {
          headers: {
            cookie: "theme=dark; locale=it",
            "accept-language": "en-US,en;q=0.9",
          },
        }),
      ),
    ).toBe("it");
  });

  it("uses Italian only when it is the primary requested language", () => {
    expect(
      getMailLocale(
        new Request("https://games.example", {
          headers: { "accept-language": "it-IT,it;q=0.9,en;q=0.8" },
        }),
      ),
    ).toBe("it");
    expect(
      getMailLocale(
        new Request("https://games.example", {
          headers: { "accept-language": "en-US,en;q=0.9,it;q=0.8" },
        }),
      ),
    ).toBe("en");
  });

  it("falls back to the default locale for an unsupported preference", () => {
    expect(
      getMailLocale(
        new Request("https://games.example", {
          headers: { cookie: "locale=fr" },
        }),
      ),
    ).toBe("en");
  });
});

describe("buildTransactionalMail", () => {
  it("renders matching plain-text and HTML action links", async () => {
    const mail = await buildTransactionalMail({
      actionUrl: "https://games.example/reset-password?token=opaque",
      appUrl: "https://games.example",
      kind: "passwordReset",
      locale: "en",
      name: "Alex",
      theme: "system",
    });

    expect(mail.subject).toBe(english.mail.passwordReset.subject);
    expect(mail.text).toContain(
      "https://games.example/reset-password?token=opaque",
    );
    expect(mail.html).toContain(
      'href="https://games.example/reset-password?token=opaque"',
    );
    expect(mail.html).toContain('src="https://games.example/icon-192.png"');
  });

  it("escapes user-controlled values in HTML email content", async () => {
    const mail = await buildTransactionalMail({
      actionUrl: "https://games.example/change?token=opaque&amp=value",
      appUrl: "https://games.example",
      kind: "emailChange",
      locale: "en",
      name: "<script>alert(1)</script>",
      theme: "system",
      newEmail: "new<script>@example.com",
    });

    expect(mail.html).not.toContain("<script>alert");
    expect(mail.html).toContain("&lt;script&gt;");
    expect(mail.html).toContain("&amp;amp=value");
  });

  it("greets a recipient without a name when none is given", async () => {
    const mail = await buildTransactionalMail({
      actionUrl: "https://games.example/verify",
      appUrl: "https://games.example",
      kind: "verification",
      locale: "en",
      theme: "system",
    });

    expect(mail.text).toMatch(/^Hello,/);
  });

  it("follows the device only when no appearance was chosen", async () => {
    const build = (theme: "dark" | "light" | "system") =>
      buildTransactionalMail({
        actionUrl: "https://games.example/verify",
        appUrl: "https://games.example",
        kind: "verification",
        locale: "en",
        name: "Ada",
        theme,
      });
    const [dark, light, system] = await Promise.all([
      build("dark"),
      build("light"),
      build("system"),
    ]);

    expect(system.html).toContain("prefers-color-scheme: dark");
    expect(dark.html).not.toContain("prefers-color-scheme");
    expect(light.html).not.toContain("prefers-color-scheme");
    expect(dark.html).toContain('content="dark"');
    expect(dark.html).toContain("background:#111511");
    expect(light.html).toContain("background:#f6f4ed");
  });
});
