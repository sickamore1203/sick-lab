import type { Metadata } from "next";
import { Studio } from "@/components/studio/Studio";

export const metadata: Metadata = {
  title: "Lightrails Studio",
};

export default function Page() {
  return <Studio />;
}
