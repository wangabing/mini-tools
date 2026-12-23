import type { Metadata } from "next";
import { BeToolWorkbench } from "@/components/betool/BeToolWorkbench";
import { getSiteUrlForPath } from "@/src/config/site";

export const metadata: Metadata = { title: "URL编码/解码", alternates: { canonical: getSiteUrlForPath("/urlencode/") } };

export default function UrlEncodePage() {
  return <BeToolWorkbench tool="urlencode" />;
}
