import type { ReactNode } from "react";

/** Visible label and the form control it names. */
type LabeledFieldProps = {
  children: ReactNode;
  label: string;
};

/**
 * Wraps a form control in a label so the control gets its accessible name.
 *
 * @param root0 - Props.
 * @param root0.children - The input, select or textarea being labelled.
 * @param root0.label - Localized label shown above the control.
 * @returns The labelled field.
 */
export function LabeledField({
  children,
  label,
}: LabeledFieldProps): ReactNode {
  return (
    <label className="block min-w-0 font-semibold">
      <span className="mb-1.5 block">{label}</span>
      {children}
    </label>
  );
}
