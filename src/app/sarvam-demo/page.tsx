import type { Metadata } from "next";

import DemoLanding from "@/components/sarvam-demo/DemoLanding";
import { demoMetadata } from "@/lib/demo-metadata";

import "./sarvam-demo.css";

export const metadata: Metadata = demoMetadata;

export default function SarvamDemoPage() {
  return <DemoLanding />;
}
