import { redirect } from "next/navigation";

/**
 * Sends visitors of the demo root to the dashboard, as signing in does in the product.
 *
 * @returns Never; the static export writes a page that redirects to the dashboard.
 */
export default function DemoHome(): never {
  redirect("/dashboard");
}
