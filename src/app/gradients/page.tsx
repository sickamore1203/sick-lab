import type { Metadata } from "next";
import { GradientStudio } from "@/components/tools/GradientStudio";

export const metadata: Metadata = { title: "Gradient Studio" };

export default function Page() {
  return <GradientStudio />;
}
