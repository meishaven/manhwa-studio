import type { Metadata } from "next";
import LegalPageTemplate from "@/components/LegalPageTemplate";
import { PRIVACY } from "@/content/legal";
import { SITE_URL } from "@/lib/project";

export const metadata: Metadata = {
  title: { absolute: PRIVACY.metaTitle },
  description: PRIVACY.metaDescription,
  ...(SITE_URL ? {
    alternates: { canonical: `${SITE_URL}/privacy-policy/` },
    openGraph: { title: PRIVACY.metaTitle, description: PRIVACY.metaDescription, url: `${SITE_URL}/privacy-policy/`, type: "website" },
  } : {}),
};

export default function PrivacyPolicyPage() {
  return <LegalPageTemplate doc={PRIVACY} />;
}
