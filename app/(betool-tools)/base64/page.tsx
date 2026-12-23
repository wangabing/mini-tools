import type { Metadata } from "next";
import { BeToolWorkbench } from "@/components/betool/BeToolWorkbench";
import { getSiteUrlForPath } from "@/src/config/site";

export const metadata: Metadata = { title: "Base64加解密", alternates: { canonical: getSiteUrlForPath("/base64/") } };

export default function Base64Page() {
  return <BeToolWorkbench tool="base64" />;
}
