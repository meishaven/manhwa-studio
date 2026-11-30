import type { Metadata } from "next";
import LegalPageTemplate from "@/components/LegalPageTemplate";
import { TERMS } from "@/content/legal";
import { SITE_URL } from "@/lib/project";

export const metadata: Metadata = {
  title: { absolute: TERMS.metaTitle },
  description: TERMS.metaDescription,
  ...(SITE_URL ? {
    alternates: { canonical: `${SITE_URL}/terms-of-service/` },
    openGraph: { title: TERMS.metaTitle, description: TERMS.metaDescription, url: `${SITE_URL}/terms-of-service/`, type: "website" },
  } : {}),
};

export default function TermsOfServicePage() {
  return <LegalPageTemplate doc={TERMS} />;
}
