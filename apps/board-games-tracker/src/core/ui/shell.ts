/** Signed-in account as the application shell shows it. */
export type ShellAccount = {
  caption: string;
  href: string;
  image?: string | null | undefined;
  isAdmin: boolean;
  name: string;
};
