import Link from "next/link";
import DemoLanding from "@/components/sarvam-demo/DemoLanding";
import "../sarvam-demo/sarvam-demo.css";
import "../sarvam-demo/checkpoints.css";

export const metadata = {
  title: "Day 1 · Receivables in your language | GODFIN × Sarvam",
  description: "Read an invoice, record a payment and hear the balance in your language.",
};

export default function DayOne() {
  return <>
    <nav className="shell checkpoint-nav" aria-label="Checkpoints">
      <Link href="/sarvam-demo">← Five-day roadmap</Link>
      <Link href="/sarvam-demo/day-2">Day 2 · Meet Diallo →</Link>
    </nav>
    <DemoLanding />
  </>;
}
