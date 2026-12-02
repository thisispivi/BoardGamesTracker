/** Browser color scheme and toolbar colors for light and dark themes. */
type AppViewport = {
  colorScheme: "light dark";
  themeColor: { color: string; media: string }[];
};

/** Theme-aware browser viewport shared by the product and the static demo. */
export const appViewport: AppViewport = {
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f4ed" },
    { media: "(prefers-color-scheme: dark)", color: "#111511" },
  ],
};
