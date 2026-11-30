export interface LegalSection {
  readonly id: string;
  readonly title: string;
  readonly paragraphs: readonly string[];
  readonly bullets?: readonly string[];
}

export interface LegalDocument {
  readonly slug: "terms-of-service" | "privacy-policy";
  readonly title: string;
  readonly metaTitle: string;
  readonly metaDescription: string;
  readonly lead: string;
  readonly scopeNote: string;
  readonly version: string;
  readonly effectiveDate: string;
  readonly sections: readonly LegalSection[];
}

const SCOPE_NOTE =
  "These pages describe the AiAN Studio project and its public materials. They do not replace the licenses that apply to the software, models, fonts or other third-party components.";

const PROJECT_REPOSITORY = "https://github.com/meishaven/manhwa-studio";

export const TERMS: LegalDocument = {
  slug: "terms-of-service",
  title: "Terms of use",
  metaTitle: "Terms of use | AiAN Studio",
  metaDescription:
    "Terms for the AiAN Studio project website and distributed desktop application.",
  lead:
    "AiAN Studio is a manhwa production workspace. These terms explain the practical boundaries around using the project, its website and the software.",
  scopeNote: SCOPE_NOTE,
  version: "Version 1.0",
  effectiveDate: "2026-11-30",
  sections: [
    {
      id: "software-license",
      title: "The software license",
      paragraphs: [
        "The repository includes an MIT license. That license, including every copyright and permission notice it requires, governs the portions of the software to which it applies. It is included with the source distribution and must stay with copies or substantial portions of the covered software.",
        "The application also uses third-party libraries, code, fonts and models with their own license terms. Review the relevant license and model card before redistributing software or content that includes them. The third-party inventory is available in the repository.",
        "These terms do not replace, narrow or expand any software license. Where a license grants permission, that permission remains governed by the license itself.",
      ],
    },
    {
      id: "your-content",
      title: "Your pages and translations",
      paragraphs: [
        "You are responsible for making sure that you have the rights or permissions required to import, process, translate, modify and distribute the pages you use with AiAN Studio. The application does not grant rights to the underlying manhwa or webtoon.",
        "OCR, translation, cleanup and typesetting tools can make mistakes. Review text, image repairs, layout and exports before publishing or sharing the result.",
      ],
    },
    {
      id: "local-and-cloud",
      title: "Local models and connected providers",
      paragraphs: [
        "AiAN Studio supports local processing and optional connected providers. You choose which models, endpoints and services to configure. The terms of a third-party provider apply when you send requests to that provider.",
        "You are responsible for protecting API keys and other credentials you enter into the application. Do not share secrets in bug reports, screenshots or public discussions.",
      ],
    },
    {
      id: "availability",
      title: "Availability and changes",
      paragraphs: [
        "The project is actively developed. Features, supported model versions, download locations and documentation may change between releases. No uptime, compatibility or support response-time guarantee is made by this website.",
        "Back up important work before changing application versions, models or settings. Keep original source pages where you may need to recover from an unsuccessful automated edit.",
      ],
    },
    {
      id: "no-warranty",
      title: "Warranty and liability",
      paragraphs: [
        "The software is provided under the terms of its applicable license and without additional warranty from this website. The MIT license contains the controlling warranty and liability language for the portions covered by it.",
        "Nothing on this page is legal advice, and nothing here removes rights or protections that cannot lawfully be excluded in your jurisdiction.",
      ],
    },
    {
      id: "contact",
      title: "Contact and project support",
      paragraphs: [
        `For project questions or reproducible bug reports, use the public issue tracker: ${PROJECT_REPOSITORY}/issues. Source code, releases and project documentation are linked from the repository.`,
        "No custom domain, Discord invite or separate support portal has been configured for AiAN Studio yet. The project will publish those destinations only after they are created and approved.",
      ],
    },
  ],
};

export const PRIVACY: LegalDocument = {
  slug: "privacy-policy",
  title: "Privacy and data",
  metaTitle: "Privacy and data | AiAN Studio",
  metaDescription:
    "An overview of where AiAN Studio project files, provider requests and optional connected services are handled.",
  lead:
    "AiAN Studio is designed around local chapter work, with optional external connections that you choose to configure.",
  scopeNote: SCOPE_NOTE,
  version: "Version 1.0",
  effectiveDate: "2026-11-30",
  sections: [
    {
      id: "local-files",
      title: "Files and workspace data",
      paragraphs: [
        "When you import pages or work with local models, the application processes those files on your computer. Project files, settings, model caches and exports are stored according to the application's local storage configuration.",
        "The repository may retain compatibility names for older storage locations during the rebrand so existing installations do not unexpectedly lose projects or downloaded models. Those internal names do not change the product identity.",
      ],
    },
    {
      id: "connected-ai-providers",
      title: "Connected AI providers",
      paragraphs: [
        "When you choose a cloud OCR, translation, cleanup or other hosted model, the application sends the input required for that operation to the endpoint you configured. The provider receives the request and handles it under its own privacy policy and terms.",
        "Local processing and cloud processing are different choices. Check the selected stage and provider before starting a task that contains private or unpublished material.",
      ],
    },
    {
      id: "supabase-library",
      title: "Supabase library connection",
      paragraphs: [
        "The optional Supabase library connector makes requests to the Supabase project URL and publishable key that you configure. It reads the configured series, chapter and page records and retrieves the page files selected for import.",
        "The connector is intended to import pages into the local workspace. It does not need to modify or delete your Supabase records to perform that import. Your Supabase project operator and access policies control the data stored in that project.",
      ],
    },
    {
      id: "other-connections",
      title: "Updates and optional integrations",
      paragraphs: [
        "The application can connect to GitHub to check project releases and open repository pages. Optional features such as Discord Rich Presence or user-configured webhooks contact the corresponding service when enabled.",
        "Each external service receives the network request needed for the action you start or enable. Review the service's own privacy terms for how it handles connection metadata and content.",
      ],
    },
    {
      id: "website",
      title: "This project website",
      paragraphs: [
        "The AiAN Studio landing page currently links to the project's GitHub repository and releases. A custom public domain and separate community destinations have not been configured yet.",
        "The site does not provide a login form, upload form or AI processing endpoint. Contact and issue reporting currently take place through GitHub.",
      ],
    },
    {
      id: "credentials",
      title: "Credentials and security",
      paragraphs: [
        "Treat provider API keys, access tokens and Supabase keys as confidential. Use publishable keys only where a client-side key is intended, and configure database access policies to prevent public access to data you do not intend to expose.",
        "Do not include credentials, private chapter pages or personal information in public bug reports. Share only the minimum diagnostic information needed to reproduce an issue.",
      ],
    },
    {
      id: "contact",
      title: "Questions and updates",
      paragraphs: [
        `For a privacy question or a report about data handling, open an issue in the project repository: ${PROJECT_REPOSITORY}/issues. Do not post passwords, API keys or private user data in a public issue.`,
        "This page may be updated when the application adds or changes connected services. Check the effective date above and the release notes for changes that affect network behavior.",
      ],
    },
  ],
};

export const LEGAL_PATHS: readonly string[] = ["/terms-of-service", "/privacy-policy"];
