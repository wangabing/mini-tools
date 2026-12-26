import type { Metadata } from "next";
import { BeToolWorkbench } from "@/components/betool/BeToolWorkbench";
import { ToolGuide, toolMetadata } from "@/components/betool/ToolGuide";

export const metadata: Metadata = toolMetadata("urlencode");

export default function UrlEncodePage() {
  return <BeToolWorkbench tool="urlencode"><ToolGuide slug="urlencode" /></BeToolWorkbench>;
}
