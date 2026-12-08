import type { Metadata } from "next";
import { AdBannerStudio } from "@/components/tools/AdBannerStudio";

export const metadata: Metadata = { title: "Ad Banner Creator" };

export default function Page() {
  return <AdBannerStudio />;
}
