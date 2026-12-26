import CallPanel from "./CallPanel";
import { getSarvamDemoSettings } from "@/lib/sarvam-demo-server";

export const dynamic = "force-dynamic";
export default function Home() {
  const { ready } = getSarvamDemoSettings();
  return <CallPanel ready={ready && !process.env.VERCEL} />;
}
