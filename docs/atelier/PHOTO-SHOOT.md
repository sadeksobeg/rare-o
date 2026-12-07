# Atelier dossier — photo shoot protocol

Protocol for assets used on the private **Bespoke Commission Dossier** (`/atelier/[token]`). Follow literally for every new commission.

## Intent

- The hero is a **certificate / dossier** image, not a storefront card.
- Never show a bare grey product shot on the mauve page background: the public UI always places the hero inside an **arched niche** with soft-light falloff and edge fade. Shoot so that works (no need for automatic background removal).
- Face / front is the LCP asset on mobile. Keep one definitive face frame; do **not** repeat the same face crop in the gallery.

## Capture set (minimum)

1. **Face (hero)** — straight-on soundboard, soft warm key from above-front, subtle fill. Keep the instrument centered; leave dark falloff toward frame edges so the niche vignette feels natural.
2. **Side / profile** — optional secondary (side rail / bowl silhouette). Different framing from face — never a near-duplicate of the hero.
3. **Optional detail frames** (gallery only if genuinely different): rose, pegbox, bridge, bowl ribs. If only the face exists, leave gallery empty (UI hides repeats).

## Lighting & colour

- Warm soft-light; avoid cold daylight or hard specular clips on ebony/walnut.
- Neutral seamless or soft dark ground is fine — the dossier niche supplies atmosphere.
- White balance consistent across the set for the same piece.

## Framing

- Leave breathing room for the **workshop seal** overlapping a corner of the niche frame.
- Do not crop through the pegbox tip or bowl heel on the hero.
- No prop clutter, no lifestyle hands unless the owner explicitly asks for a later set.

## Export

| Role | Long edge | Formats | Notes |
|------|-----------|---------|-------|
| Hero face | ≥ 2400px | JPEG master + AVIF + WebP siblings | Same basename under `/uploads/atelier/` so `atelierPictureSources` can attach `srcset` |
| Side / details | ≥ 1800px | JPEG + AVIF/WebP | Distinct compositions only |
| Blur placeholder | ~32px | optional WebP | Only if pipeline already generates blur mates |

Naming example: `ro-ath-01-face.jpg`, `ro-ath-01-face.avif`, `ro-ath-01-face.webp`.

## Face wood honesty

- Until the owner confirms the true face wood, keep **`faceWoodPending = true`** in CMS and show the «قيد التأكيد / Pending confirmation» chip.
- Do not invent a contrasting wood colour in 3D that fights the photograph.

## Handoff checklist

- [ ] Hero sharpness checked at 390px and 1440px viewport
- [ ] No face duplicate in gallery
- [ ] AVIF/WebP siblings beside JPEG when derived files exist
- [ ] Paths recorded in support CMS (`heroImagePath` / `sideImagePath` / `galleryJson`)
- [ ] Owner confirms face wood before clearing `faceWoodPending`

## Out of scope

- Automatic background cutout pipelines
- Stock lifestyle swaps that break the dossier tone
- Sending the secret client link from engineering — the owner sends it
