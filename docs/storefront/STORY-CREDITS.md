# Storytelling home — media credits and licences (2026-11-22)

All media below were downloaded at the owner's request for the storefront home page.
None requires on-page attribution; sources are kept here for the record.

## Photographs — Pexels (Pexels License: free commercial use, no attribution required; do not resell unaltered)
Files: `public/story/photos/*.webp` (resized to max 2560 px).

| File | Pexels ID | Used in |
|------|-----------|---------|
| smoke-plum.webp | 36645081 | 00 Overture background |
| oud-back-wall.webp | 35232353 | 02 Bowl (real oud back, after the 3D build) |
| oud-pegbox.webp | 35259636 | 03 Rose (floating detail) |
| carving-hands.webp | 6639333 | 03 Rose (floating detail) |
| hands-strings.webp | 14700053 | 04 Strings background |
| ney-oud-still.webp | 18399142 | 06 Offers plate 1 |
| luthier-window.webp | 19585038 | 06 Offers plate 2 |
| craftsman-dark.webp | 39294525 | 06 Offers plate 3 |
| ouds-hanging.webp | 16040395 | 06 Offers plate 4 |
| oud-dark-wall.webp | 11970797 | 09 Finale |
| craftsman-dust.webp | 38075468 | reserve |
| map-light.webp | 9494918 | Shipping page hero |
| seal-envelopes.webp | 17262454 | Contact page hero |
| trunk-lock.webp | 9662368 | Privacy page hero |
| letter-pen.webp | 15876085 | Cart / request page hero |

Page: `https://www.pexels.com/photo/<id>/`.

## Local demo product photos — Pexels (same licence)
Files: `public/story/products/<slug>-<n>.webp`, applied to the LOCAL seed database only by
`scripts/dev-story-product-images.ts` (refuses non-local databases; previous paths backed up
under `backups/`). Production products keep the photos uploaded in the admin.
IDs: 11970797, 35232353, 35259636, 30041249, 30041266, 20597178, 19585038, 16040395,
9105126, 10879958, 36752792, 40708329, 36881006, 29665871, 34215021, 6444820, 5280442, 15807350.
Note: stock photos are not photos of the actual items for sale; use them only for local demos.

## Wood textures — Poly Haven (CC0)
Files: `public/story/wood/*` (diffuse 4K → 2560 px and 1024 px WebP; normal map 1024 px).

| Species label | Poly Haven asset |
|---------------|------------------|
| Rosewood | wood_table_001 |
| Walnut | natural_walnut_veneer |
| Mahogany | dark_wood |
| Ebony | smoke_speckled_veneer |
| Maple (bowl ribs, rose soundboard) | white_maple_veneer |

Species labels are artistic matches of colour and figure; the textures are not certified species samples.

## Oud recordings — Freesound (marked CC0)
Files: `public/audio/oud/{d2,fs2,a2,d3,fs3,a3,d4,fs4,a4}.mp3` (leading silence trimmed,
loudness-normalised, faded at 1.4–2.6 s, mono 112 kbps).

Source: Freesound pack "Arabic Oud" by **tarane468** (pack 30959), sounds 550873–550882,
licence shown as **CC0**. The file names in the pack are one octave low; the pitches below are
measured from the audio (the instrument is tuned ~20–30 cents sharp).

| File | Freesound sound | Measured pitch |
|------|-----------------|----------------|
| d2.mp3 | 550876 "#1 Oud Motif D1" | 73.9 Hz |
| fs2.mp3 | 550874 "#2 Oud Motif F#1" | 92.6 Hz |
| a2.mp3 | 550873 "#3 Oud Motif A1" | 111.6 Hz |
| d3.mp3 | 550880 "#4 Oud Motif D2" | 151.0 Hz |
| fs3.mp3 | 550879 "#5 Oud Motif F#2" | 188.5 Hz |
| a3.mp3 | 550878 "#6 Oud Motif A2" | 222.7 Hz |
| d4.mp3 | 550877 "#7 Oud Motif D3" | 299.4 Hz |
| fs4.mp3 | 550882 "#8 Oud Motif F#3" | 376.9 Hz |
| a4.mp3 | 550881 "#9 Oud Motif A3" | 454.6 Hz |

**Provenance caution:** the uploader's description says the sounds were "found somewhere in the
net as a free sound". The CC0 mark is the uploader's; the original recording's licence is not
documented. Before launch, replace with recordings the house owns (a short studio session of
single notes per course is ideal) or confirm the source.

Replaced on 2026-11-22: the earlier hammondman notes (172682–172684), which sounded closer to a guitar.
