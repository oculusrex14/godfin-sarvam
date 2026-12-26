import "./style.css";
import "./day-3.css";
import "./day-4.css";
import "./day-5.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "GODFIN × Sarvam · Integration app",
  description: "Test GODFIN's money examples through Sarvam with your own key on localhost.",
  robots: { index: false, follow: false },
};
export default function Layout({children}: {children: React.ReactNode}) {
  return <html lang="en"><body>{children}</body></html>;
}
