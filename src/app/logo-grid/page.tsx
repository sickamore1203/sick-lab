import type { Metadata } from "next";
import { LogoGridStudio } from "@/components/tools/LogoGridStudio";

export const metadata: Metadata = { title: "Logo Grid Motion" };

export default function Page() {
  return <LogoGridStudio />;
}
