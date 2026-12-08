import type { Metadata } from "next";
import { InflateStudio } from "@/components/tools/InflateStudio";

export const metadata: Metadata = { title: "Inflate" };

export default function Page() {
  return <InflateStudio />;
}
