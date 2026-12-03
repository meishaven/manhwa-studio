# AiAN Studio Lettering Font Pack

AiAN Studio offers an optional webtoon/manhwa lettering pack. The files are downloaded
only after the user explicitly selects **Install Webtoon / Manhwa Font Pack** in the
Typesetter panel. They are stored under the app's `userData/fonts` directory and remain
available offline after installation. No font files are installed system-wide.

## Included families

The optional pack now contains 23 families spanning clean balloon dialogue, rounded/soft
webtoon lettering, handwritten thoughts, Korean-capable letterforms, action lettering,
impact SFX and horror lettering.

| Font | Intended lettering use |
| --- | --- |
| Comic Neue | Clean, compact dialogue |
| Patrick Hand | Casual handwritten dialogue |
| Balsamiq Sans | Soft, rounded everyday dialogue |
| Short Stack | Soft, rounded dialogue |
| Boogaloo | Energetic, informal dialogue |
| Pangolin | Friendly, comic-style lettering |
| Itim | Rounded, hand-lettered dialogue |
| Mali | Soft handwritten dialogue |
| Grandstander | Playful display text and emphasis |
| Delius | Neat handwritten notes and thoughts |
| Handlee | Informal notes and whispers |
| Nanum Pen Script | Korean/Latin pen-style lettering |
| Gaegu | Casual handwritten Hangul/Latin |
| Gamja Flower | Rounded handwritten Hangul/Latin |
| Hi Melody | Soft handwritten Hangul/Latin |
| Gowun Dodum | Clean Korean/Latin text |
| Kalam | Pen-like emphasis |
| Caveat | Notes, whispers, and internal thoughts |
| DynaPuff | Rounded, expressive display text |
| Bangers | Loud action lettering and sound effects |
| Rowdies | Heavy emphasis and action captions |
| Dela Gothic One | Large impact words and sound effects |
| Creepster | Horror and suspense lettering |

The pack installs regular Latin subsets for English overlays. The renderer can synthesize
bold and italic styling. The pack does not replace the original Korean lettering in the
artwork; it supplies Latin characters for translated overlays. Users can also import other
TTF, OTF, WOFF, or WOFF2 families where their license permits app-local use.

## Source-style matching

The **Match Page Styles** action uses the optional YuzuMarker font-style model to inspect
the lettering inside the source page. On first use, AiAN downloads the pinned model and
label file (approximately 145 MB) into its managed model directory. It does not download
or load the classifier on app startup. The action suggests the closest matching font from
the fonts already installed on the PC, and transfers detected bold/italic cues, text color,
outline color/width, direction, size, angle, and line spacing to editable translated bubbles.
An unavailable source font is not silently substituted with a different family: the current
font stays selected while the other detected traits can still be applied. The Hugging Face
mirror serving the converted checkpoint currently has no explicit license metadata. The
original YuzuMarker source project is marked MIT, but that does not establish a license for
the separately hosted weights. This matcher is experimental, downloads only after an
explicit user action, and is not included in the installer; confirm checkpoint rights before
redistributing or relying on it in a commercial release.

**Auto Contrast** samples the selected bubble's background and chooses a contrasting text
fill and outline. The font family, bold/italic state, text color, outline color, and outline
width remain editable per bubble.

## Licensing

The bundled download families are distributed under the SIL Open Font License 1.1. The
installer writes the full OFL text and the individual copyright/reserved-name notices to
`SIL-OFL-1.1-fonts-license.txt` in the app-local fonts folder. The fonts are fetched from
Google Fonts over HTTPS; the main process accepts only allowlisted families and the
`fonts.gstatic.com` file host, caps each file at 12 MiB, and validates the WOFF2 signature.
Failures are reported per family so one failed download does not block the rest.

**Bobby Jones Soft is not included in the free pack.** It is a commercial font with separate
desktop and app/web licensing options. Purchase a licence that covers the intended desktop
use, install it as a Windows system font, then use **Refresh Installed Fonts (Bobby Jones Soft)**
in the Typesetter panel. Do not copy the proprietary font into AiAN's installer or redistribute
it. MyFonts describes its App Annual option as mobile-app embedding; do not treat it as
permission to ship Bobby Jones Soft with the Windows build.

- [Bobby Jones Soft — MyFonts licensing](https://www.myfonts.com/products/soft-regular-bobby-jones-618905/licenses)
