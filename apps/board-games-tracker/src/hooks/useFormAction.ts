"use client";

import { unstable_rethrow } from "next/navigation";
import { useTranslations } from "next-intl";
import { startTransition, type SubmitEvent, useActionState } from "react";

import type { CollectionActionState } from "@/core";

const initialState: CollectionActionState = { success: false, message: "" };

/**
 * Submits a form to a server action and reports a request that never finished.
 *
 * An uncaught failure would replace the page with its error screen. Submitting
 * by hand rather than through the form's `action` also keeps the typed values,
 * which React otherwise clears after every attempt.
 *
 * @param action - Server action that reads the form.
 * @returns The latest outcome, the form's submit handler, and whether it runs.
 */
export function useFormAction(
  action: (
    state: CollectionActionState,
    formData: FormData,
  ) => Promise<CollectionActionState>,
): [
  state: CollectionActionState,
  submit: (event: SubmitEvent<HTMLFormElement>) => void,
  pending: boolean,
] {
  const t = useTranslations("common");
  const [state, dispatch, pending] = useActionState(
    async (
      previous: CollectionActionState,
      formData: FormData,
    ): Promise<CollectionActionState> => {
      try {
        return await action(previous, formData);
      } catch (error) {
        unstable_rethrow(error);
        return { success: false, message: t("requestFailed") };
      }
    },
    initialState,
  );

  /**
   * Sends the form's current values and leaves them in place.
   *
   * @param event - Form submission whose navigation is suppressed.
   */
  function submit(event: SubmitEvent<HTMLFormElement>): void {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => dispatch(formData));
  }

  return [state, submit, pending];
}
