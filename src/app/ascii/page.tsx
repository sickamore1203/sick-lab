import type { Metadata } from "next";
import { AsciiStudio } from "@/components/tools/AsciiStudio";

export const metadata: Metadata = { title: "ASCII" };

export default function Page() {
  return <AsciiStudio />;
}
