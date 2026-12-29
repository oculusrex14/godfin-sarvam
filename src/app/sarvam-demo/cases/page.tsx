import CaseDesk from "./CaseDesk";
import { getSarvamDemoSettings } from "@/lib/sarvam-demo-server";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Four money checks · GODFIN × Sarvam",
  robots: { index: false, follow: false },
};
export default function CasesPage() {
  return (
    <main>
      <CaseDesk local ready={getSarvamDemoSettings().ready && !process.env.VERCEL} />
    </main>
  );
}
