import { mkdir } from "node:fs/promises";

import { type FullConfig, request } from "@playwright/test";
import postgres from "postgres";

import { demoDatabaseUrlSchema } from "@/core";

/**
 * Adds a member without games next to the seeded one, then signs both in once,
 * because sign-in attempts are limited.
 *
 * @param config - Playwright configuration with the address of the app.
 */
export default async function globalSetup(config: FullConfig): Promise<void> {
  const client = postgres(
    demoDatabaseUrlSchema.parse(process.env.DEMO_DATABASE_URL),
    { max: 1 },
  );
  await client`
    insert into "user" (id, name, email, email_verified)
    values ('demo-new', 'Sam Newcomer', 'sam@example.invalid', true)
    on conflict do nothing`;
  await client`
    insert into account (id, account_id, provider_id, user_id, password)
    select 'demo-new', 'demo-new', provider_id, 'demo-new', password
    from account where user_id = 'demo-alex'
    on conflict do nothing`;
  await client.end();

  await mkdir("e2e/.auth", { recursive: true });
  const baseURL = config.projects[0]?.use.baseURL ?? "";
  for (const name of ["alex", "sam"]) {
    const context = await request.newContext({
      baseURL,
      extraHTTPHeaders: { origin: baseURL },
    });
    const response = await context.post("/api/auth/sign-in/email", {
      data: {
        email: `${name}@example.invalid`,
        password: process.env.DEMO_PASSWORD,
      },
    });
    if (!response.ok()) throw new Error(`Sign-in failed: ${response.status()}`);
    await context.storageState({ path: `e2e/.auth/${name}.json` });
    await context.dispose();
  }
}
