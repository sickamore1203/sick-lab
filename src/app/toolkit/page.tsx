import type { Metadata } from "next";
import { ToolkitStudio } from "@/components/toolkit/ToolkitStudio";

export const metadata: Metadata = { title: "Stealth Support Toolkit" };

export default function Page() {
  return <ToolkitStudio />;
}
