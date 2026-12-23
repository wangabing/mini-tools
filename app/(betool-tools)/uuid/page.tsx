import type { Metadata } from "next";
import { BeToolWorkbench } from "@/components/betool/BeToolWorkbench";
import { getSiteUrlForPath } from "@/src/config/site";

export const metadata: Metadata = { title: "UUID生成器", alternates: { canonical: getSiteUrlForPath("/uuid/") } };

export default function UuidPage() {
  return <BeToolWorkbench tool="uuid" />;
}
