# AiAN Studio — Integration Overview

AiAN Studio is distributed as a desktop application. It does not currently publish a central public application API or hosted model endpoint.

## Desktop-side processing
The desktop application coordinates its local interface with a Python processing service running on the user's machine. Local endpoints are implementation details of the installed application and should not be treated as public internet APIs.

## Supabase library
Users may configure their own Supabase project to browse series and chapter records and import original page images. The project URL and publishable key are supplied by the user. The connector is not a shared AiAN-hosted data service.

## Model providers
Local models are supported. Optional cloud or OpenAI-compatible endpoints are configured by the user and remain subject to the selected provider's availability, quotas, pricing and terms.

## Public project resources
- Source repository: https://github.com/meishaven/manhwa-studio
- Releases: https://github.com/meishaven/manhwa-studio/releases
- Issues: https://github.com/meishaven/manhwa-studio/issues
- Product roadmap: https://github.com/meishaven/manhwa-studio/blob/main/docs/AIAN_STUDIO_ROADMAP.md

An official custom domain, OAuth discovery endpoint, MCP server card and public hosted API have not yet been configured. Do not use prior third-party service hostnames as AiAN endpoints.
