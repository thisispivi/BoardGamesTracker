import { Search } from "lucide-react";
import type { ReactNode, Ref } from "react";

import { cn } from "@/utils/cn";

/** Wording, value, and surface of a search box. */
type SearchFieldProps = {
  autoFocus?: boolean;
  children?: ReactNode;
  className?: string;
  inputRef?: Ref<HTMLInputElement>;
  label: string;
  maxLength?: number;
  onValueChange: (value: string) => void;
  placeholder: string;
  tone?: "card" | "muted";
  value: string;
};

/**
 * Search box with its icon inside; `children` sit at its trailing edge.
 */
export function SearchField({
  autoFocus,
  children,
  className,
  inputRef,
  label,
  maxLength = 200,
  onValueChange,
  placeholder,
  tone = "muted",
  value,
}: SearchFieldProps): ReactNode {
  return (
    <label className={cn("relative block min-w-0", className)}>
      <span className="sr-only">{label}</span>
      <Search
        aria-hidden="true"
        className="text-primary pointer-events-none absolute top-1/2 left-3.5 size-4.75 -translate-y-1/2"
      />
      <input
        autoFocus={autoFocus}
        className={cn(
          "placeholder:text-muted-foreground h-11 w-full rounded-lg pr-3.5 pl-10.5 transition-colors placeholder:opacity-100",
          tone === "card" ? "bg-card" : "bg-muted hover:bg-muted-strong",
        )}
        maxLength={maxLength}
        onChange={(event) => onValueChange(event.target.value)}
        placeholder={placeholder}
        ref={inputRef}
        type="search"
        value={value}
      />
      {children}
    </label>
  );
}
