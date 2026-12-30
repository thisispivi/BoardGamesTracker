"use client";

import { Eye, EyeOff, KeyRound, MailCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { toast } from "sonner";

import { authClient } from "@/client/authClient";
import { AppSpinner } from "@/components/atoms/AppSpinner/AppSpinner";
import { Button } from "@/components/atoms/Button/Button";
import { LabeledField } from "@/components/molecules/LabeledField/LabeledField";
import {
  accountNameLengthRange,
  maxEmailLength,
  passwordLengthRange,
} from "@/core";
import { authErrorKey } from "@/utils/authErrorKey";

/** Authentication modes available from the public account form. */
type AuthMode = "forgot" | "login" | "signup";

/** Completed email-based actions displayed without exposing account existence. */
type AuthNotice = "passwordReset" | "verification";

/** Authentication modes available for the current installation state. */
type AuthFormProps = {
  initialMode: "login" | "signup";
  allowSignUp: boolean;
  bootstrapRequired: boolean;
  mailEnabled: boolean;
};

/**
 * Email/password login, registration, and recovery form.
 *
 * @param root0 - Props.
 * @param root0.initialMode - Authentication mode shown when the form opens.
 * @param root0.allowSignUp - Whether the sign-up mode is available.
 * @param root0.bootstrapRequired - Whether the first administrator account still needs to be created.
 * @param root0.mailEnabled - Whether SMTP-backed account actions are available.
 * @returns The rendered auth form.
 */
export function AuthForm({
  initialMode,
  allowSignUp,
  bootstrapRequired,
  mailEnabled,
}: AuthFormProps): ReactNode {
  const t = useTranslations("auth");
  const messages = useTranslations();
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [notice, setNotice] = useState<AuthNotice | null>(null);
  const [noticeEmail, setNoticeEmail] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const errorId = useId();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const shownView = useRef<string>(initialMode);
  const view = notice ?? mode;

  useEffect(() => {
    if (shownView.current === view) return;
    shownView.current = view;
    headingRef.current?.focus();
  }, [view]);

  const invalidProps = error
    ? { "aria-describedby": errorId, "aria-invalid": true }
    : {};

  /**
   * Returns the form to sign-in mode and clears completed-action notices.
   */
  function showSignIn(): void {
    setNotice(null);
    changeMode("login");
  }

  /**
   * Switches the form and drops the message about the previous attempt.
   *
   * @param next - Mode to show.
   */
  function changeMode(next: AuthMode): void {
    setError("");
    setMode(next);
  }

  /**
   * Sends another verification message without revealing delivery details.
   *
   * @returns A promise that resolves after Better Auth accepts the request.
   */
  async function resendVerification(): Promise<void> {
    if (!noticeEmail) return;
    setPending(true);
    try {
      const { error: refusal } = await authClient.sendVerificationEmail({
        email: noticeEmail,
        callbackURL: "/login",
      });
      if (refusal) {
        toast.error(messages(authErrorKey(refusal, "auth.emailFailed")));
        return;
      }
      toast.success(t("verificationResent"));
    } catch {
      toast.error(t("unreachable"));
    } finally {
      setPending(false);
    }
  }

  /**
   * Submits credentials through Better Auth without exposing secrets to server logs.
   *
   * @param event - Form submission event whose default navigation is suppressed.
   * @returns A promise that resolves after the authentication request finishes.
   */
  async function handleSubmit(
    event: React.SubmitEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();
    setError("");
    setPending(true);
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    const name = String(form.get("name") ?? "").trim();

    let result;
    try {
      if (mode === "forgot") {
        const { error: refusal } = await authClient.requestPasswordReset({
          email,
          redirectTo: "/reset-password",
        });
        if (refusal) {
          setError(messages(authErrorKey(refusal, "auth.emailFailed")));
          return;
        }
        setNoticeEmail(email);
        setNotice("passwordReset");
        return;
      }
      result =
        mode === "signup"
          ? await authClient.signUp.email({
              email,
              password,
              name,
              callbackURL: "/login",
            })
          : await authClient.signIn.email({
              email,
              password,
              rememberMe: true,
            });
    } catch {
      setError(t("unreachable"));
      return;
    } finally {
      setPending(false);
    }

    if (result.error) {
      if (mailEnabled && result.error.code === "EMAIL_NOT_VERIFIED") {
        setNoticeEmail(email);
        setNotice("verification");
        return;
      }
      setError(
        messages(
          authErrorKey(
            result.error,
            result.error.code === "INVALID_EMAIL_OR_PASSWORD"
              ? "auth.invalidCredentials"
              : "auth.failure",
          ),
        ),
      );
      return;
    }

    if (mode === "signup" && mailEnabled) {
      setNoticeEmail(email);
      setNotice("verification");
      return;
    }

    window.location.replace("/dashboard");
  }

  if (notice) {
    return (
      <div className="grid justify-items-center gap-3 text-center">
        <MailCheck aria-hidden="true" className="text-primary size-12" />
        <h1
          className="text-primary text-[1.625rem] leading-tight font-bold tracking-tight outline-none"
          ref={headingRef}
          tabIndex={-1}
        >
          {notice === "verification"
            ? t("verificationTitle")
            : t("resetSentTitle")}
        </h1>
        <p className="text-muted-foreground">
          {notice === "verification"
            ? t("verificationBody")
            : t("resetSentBody")}
        </p>
        <div className="mt-3 grid w-full gap-2">
          {notice === "verification" ? (
            <Button
              onClick={() => void resendVerification()}
              pending={pending}
              type="button"
            >
              {pending ? (
                <AppSpinner
                  className="size-4.5"
                  label={messages("common.loading")}
                />
              ) : null}
              {t("resendVerification")}
            </Button>
          ) : null}
          <Button onClick={showSignIn} type="button" variant="secondary">
            {t("backToSignIn")}
          </Button>
        </div>
      </div>
    );
  }

  if (mode === "forgot" && !mailEnabled) {
    return (
      <div className="grid justify-items-center gap-3 text-center">
        <KeyRound aria-hidden="true" className="text-primary size-12" />
        <h1
          className="text-primary text-[1.625rem] leading-tight font-bold tracking-tight outline-none"
          ref={headingRef}
          tabIndex={-1}
        >
          {t("forgotTitle")}
        </h1>
        <p className="text-muted-foreground">{t("forgotUnavailable")}</p>
        <Button
          className="mt-3 w-full"
          onClick={showSignIn}
          type="button"
          variant="secondary"
        >
          {t("backToSignIn")}
        </Button>
      </div>
    );
  }

  return (
    <>
      <h1
        className="text-primary text-[1.625rem] leading-tight font-bold tracking-tight outline-none"
        ref={headingRef}
        tabIndex={-1}
      >
        {bootstrapRequired
          ? t("bootstrapTitle")
          : mode === "login"
            ? t("signIn")
            : mode === "forgot"
              ? t("forgotTitle")
              : t("createAccount")}
      </h1>
      {bootstrapRequired || mode === "forgot" ? (
        <p className="text-muted-foreground mt-2">
          {mode === "forgot"
            ? t("forgotDescription")
            : t("bootstrapDescription")}
        </p>
      ) : null}
      <form
        className="mt-6 grid gap-4"
        method="post"
        onSubmit={(event) => void handleSubmit(event)}
      >
        {mode === "signup" ? (
          <LabeledField label={t("name")}>
            <input
              autoComplete="name"
              className="field-input"
              maxLength={accountNameLengthRange.max}
              minLength={accountNameLengthRange.min}
              name="name"
              placeholder={t("namePlaceholder")}
              required
            />
          </LabeledField>
        ) : null}
        <LabeledField label={t("email")}>
          <input
            {...invalidProps}
            autoComplete="email"
            className="field-input"
            maxLength={maxEmailLength}
            name="email"
            placeholder={t("emailPlaceholder")}
            required
            type="email"
          />
        </LabeledField>
        {mode !== "forgot" ? (
          <div className="relative">
            <LabeledField label={t("password")}>
              <input
                {...invalidProps}
                autoComplete={
                  mode === "signup" ? "new-password" : "current-password"
                }
                className="field-input pr-12"
                maxLength={passwordLengthRange.max}
                minLength={passwordLengthRange.min}
                name="password"
                placeholder={t("passwordPlaceholder")}
                required
                type={showPassword ? "text" : "password"}
              />
            </LabeledField>
            <button
              aria-label={showPassword ? t("hidePassword") : t("showPassword")}
              className="text-muted-foreground hover:text-primary absolute right-0 bottom-0 grid size-11 place-items-center rounded-lg transition-colors [&_svg]:size-4.75"
              onClick={() => setShowPassword((value) => !value)}
              type="button"
            >
              {showPassword ? (
                <EyeOff aria-hidden="true" />
              ) : (
                <Eye aria-hidden="true" />
              )}
            </button>
          </div>
        ) : null}
        {mode === "signup" ? (
          <p className="text-muted-foreground">{t("passwordHelp")}</p>
        ) : null}
        {mode === "login" && !bootstrapRequired ? (
          <button
            className="text-primary justify-self-start font-semibold underline-offset-4 hover:underline"
            onClick={() => changeMode("forgot")}
            type="button"
          >
            {t("forgotPassword")}
          </button>
        ) : null}
        {error ? (
          <p className="text-danger font-semibold" id={errorId} role="alert">
            {error}
          </p>
        ) : null}
        <Button
          className="mt-1 w-full"
          pending={pending}
          size="lg"
          type="submit"
        >
          {pending ? (
            <AppSpinner
              className="size-4.5"
              label={messages("common.loading")}
            />
          ) : null}
          {mode === "login"
            ? t("signIn")
            : mode === "forgot"
              ? t("sendResetLink")
              : t("createAccount")}
        </Button>
      </form>
      {mode === "forgot" ? (
        <Button
          className="mt-2 w-full"
          onClick={showSignIn}
          type="button"
          variant="secondary"
        >
          {t("backToSignIn")}
        </Button>
      ) : allowSignUp && !bootstrapRequired ? (
        <p className="text-muted-foreground mt-5 text-center">
          {mode === "login" ? t("needAccount") : t("haveAccount")}{" "}
          <button
            className="text-primary font-semibold underline-offset-4 hover:underline"
            onClick={() => changeMode(mode === "login" ? "signup" : "login")}
            type="button"
          >
            {mode === "login" ? t("createAccount") : t("signIn")}
          </button>
        </p>
      ) : null}
    </>
  );
}
