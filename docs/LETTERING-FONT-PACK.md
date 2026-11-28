# AiAN Studio Lettering Font Pack

AiAN Studio can download an optional set of six English lettering fonts from Google Fonts.
The download starts only when the user clicks **Lettering Font Pack** in the AIO Render font
controls. The WOFF2 files and their family names are stored in the app's existing
`userData/fonts` directory and remain available offline after installation.

| Font | Suggested use |
| --- | --- |
| Comic Neue | Clear, rounded dialogue |
| Patrick Hand | Casual handwritten dialogue |
| Kalam | Pen-like handwritten emphasis |
| Caveat | Notes, whispers, and internal thoughts |
| Bangers | Loud action lettering and sound effects |
| Short Stack | Friendly, rounded dialogue |

The pack installs regular weight only. Users can still import their own TTF, OTF, WOFF,
or WOFF2 files through the existing **Import Font** control. The pack is app-local; it does
not install fonts into Windows or change system-wide fonts.

Fonts are fetched from the Google Fonts CSS and static asset hosts over HTTPS. The main
process allowlists the six family names and the `fonts.gstatic.com` download host, caps each
file at 12 MiB, checks the WOFF2 signature, and stores the family mapping in the existing
font manifest. A failed download is reported per font, so one unavailable family does not
block the others.

These font families are distributed under their respective open-source font licenses as
published by Google Fonts. See the individual family pages for license details:

- [Comic Neue](https://fonts.google.com/specimen/Comic+Neue)
- [Patrick Hand](https://fonts.google.com/specimen/Patrick+Hand)
- [Kalam](https://fonts.google.com/specimen/Kalam)
- [Caveat](https://fonts.google.com/specimen/Caveat)
- [Bangers](https://fonts.google.com/specimen/Bangers)
- [Short Stack](https://fonts.google.com/specimen/Short+Stack)
