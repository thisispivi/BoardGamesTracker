import { Hanken_Grotesk } from "next/font/google";

/** The interface typeface, downloaded at build time and served by the application. */
export const appFont = Hanken_Grotesk({
  subsets: ["latin", "latin-ext"],
  variable: "--font-hanken",
});
