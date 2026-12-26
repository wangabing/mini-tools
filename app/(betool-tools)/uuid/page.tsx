import type { Metadata } from "next";
import { BeToolWorkbench } from "@/components/betool/BeToolWorkbench";
import { toolMetadata } from "@/components/betool/ToolGuide";

export const metadata: Metadata = toolMetadata("uuid");

export default function UuidPage() {
  return <BeToolWorkbench tool="uuid" />;
}
