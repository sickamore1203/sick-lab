import type { Metadata } from "next";
import { LinerailsStudio } from "@/components/tools/LinerailsStudio";

export const metadata: Metadata = { title: "Linerails" };

export default function Page() {
  return <LinerailsStudio />;
}
