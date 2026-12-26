import * as Sentry from "@sentry/nextjs";

import { env } from "@/env";
import { createSentryOptions } from "@/utils/sentryOptions";
import { toSourceFrame } from "@/utils/sourceFrame";

const dsn = env.SENTRY_DSN ?? env.NEXT_PUBLIC_SENTRY_DSN;

if (dsn) {
  Sentry.init({
    ...createSentryOptions(
      dsn,
      env.NEXT_PUBLIC_SENTRY_ENVIRONMENT,
      env.NEXT_PUBLIC_SENTRY_RELEASE,
      "server",
    ),
    stackParser: (stack, skipFirstLines, framesToPop) =>
      Sentry.defaultStackParser(stack, skipFirstLines, framesToPop).map(
        toSourceFrame,
      ),
    integrations: [
      Sentry.httpIntegration({
        disableIncomingRequestSpans: true,
        maxRequestBodySize: "none",
        sessions: false,
      }),
    ],
  });
}
