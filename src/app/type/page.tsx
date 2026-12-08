import type { Metadata } from "next";
import { TypeStudio } from "@/components/tools/TypeStudio";

export const metadata: Metadata = { title: "MacBook Pro Type" };

export default function Page() {
  return <TypeStudio />;
}
