import type { Metadata } from "next";
import { BeToolWorkbench } from "@/components/betool/BeToolWorkbench";
import { ToolGuide, toolMetadata } from "@/components/betool/ToolGuide";

export const metadata: Metadata = toolMetadata("base64");

export default function Base64Page() {
  return <BeToolWorkbench tool="base64"><ToolGuide slug="base64" /></BeToolWorkbench>;
}
