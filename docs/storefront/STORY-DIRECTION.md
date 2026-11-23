# Storefront home — «من الخشب إلى الصوت» (From wood to sound)

Owner request 2026-11-22: turn the public home page into a storytelling page that competes
with Awwwards-level work. Internal system (admin / trader) untouched.

## References studied (awwwards.com → Websites → Storytelling, 2026-11-22)
| Site | What we take | What we leave |
|------|--------------|---------------|
| Vietnamese Conical Hat (vnconicalhat.site) | One object is the spine of the story; its geometry (radial ribs) becomes a zoom portal; numbered chapters, pinned photo + scattered smaller photos | Pastel palette |
| Atlas by Vaonis | A single sentence held still while a photo strip slides in; a small media card that grows to full-bleed | Product-spec density |
| Thebe Magugu | Editorial full-bleed imagery, product list as quiet line items under the image | Fashion grid |
| Stone Groove Spirits | Music as the brand's core sense (age-gated; not explored further) | — |

## The spine
The oud is built in front of the visitor, chapter by chapter, and in the end it **plays**.

| # | Chapter | Visual idea | Interaction / motion |
|---|---------|-------------|----------------------|
| 00 | Overture | Black stage, one string across the full width, the house name rising letter by letter | Pointer crossing the string plucks it (visual vibration always; sound once the visitor turns it on) |
| 01 | Wood — الخشب | Wood-grain plate grows from a slit to full-bleed; concentric growth rings draw | Pinned; words of the sentence light up with scroll |
| 02 | Bowl — القصعة | The ribs of the bowl (code-drawn) fan in one by one, then the bowl photo appears behind them | Pinned scrub; rib counter |
| 03 | Rose — الشمسية | A geometric rosette draws itself line by line, then scales up and its centre opens into the next chapter | Pinned scrub; portal mask |
| 04 | Strings — الأوتار | Six courses tuned like an oud (C F A D G C); a playable instrument | Hover / drag / tap / keys 1–6 pluck; synthesized (Karplus–Strong) sound, off by default |
| 05 | Collection | Real catalog pieces on a horizontal pinned track, oversized index numbers | Horizontal scroll on desktop, swipe-snap on phones |
| 06 | Curated offers | Offers stack like cards in a case | Sticky stacking |
| 07 | The way to you | Three steps on a drawn path ending at WhatsApp (no online payment) | Path draws with scroll |
| 08 | Traders | Marquee of the three tracks: retail · deals · wholesale | Marquee speed follows scroll velocity |
| 09 | Finale | The house mark and one closing line, CTAs | Rosette closes |

## Rules kept
- Arabic first (RTL, logical properties), correct EN.
- D4 fonts, ink / sand / plum palette from `styles/tokens.css` (no new hex).
- `prefers-reduced-motion` / Save-Data → "lite": no pinning, no scrub, everything readable as a normal page; strings still playable on click.
- Sound never autoplays; it starts only after the visitor turns it on.
- No new dependencies: GSAP + ScrollTrigger + Lenis (already installed), Web Audio, SVG, Canvas.
- Round 1 used in-house imagery; superseded in round 2 by licensed internet media (see below). Production product photos are never replaced by stock.
- No factual claims (years, counts, origins) that the owner has not confirmed.

## Deviation to note
The identity rule "animate transform/opacity only" is relaxed for this page: SVG stroke drawing
and `clip-path` reveals are the core of the chapters. Both are GPU-cheap and are disabled in lite mode.

## Round 2 — owner feedback 2026-11-22
Owner: replace every in-house image with professional images from the internet; animated logo
in the opening; a grander wood chapter; bowl ribs were assembling upside-down relative to the
photo; the rose was visually weak; string names were not Arabic-oud names; the sound must be
a real oud; great product photos; every detail magical.

| Chapter | What changed |
|---------|--------------|
| 00 Overture | The house mark (`/brand/logo-mark.svg`) is rebuilt from thousands of "sawdust" particles: assembles from a vortex, parts around the cursor, ripples on every pluck, scatters into dust as you scroll. Plum smoke photograph behind. |
| 01 Wood | Real-time WebGL: 4K CC0 wood + normal map, lacquer light that follows the cursor, touch ripple, macro dive on scroll, tour of rosewood → walnut → mahogany → ebony with a grain-following dissolve; species can be picked. |
| 02 Bowl | 3D (three.js): 19 bent ribs of maple / rosewood under clear-coat, flying in and seating centre-out; neck at the top, rounded tail. Hands over to a real photograph of an oud's back in the same orientation. |
| 03 Rose | Carved soundboard: maple disc, engraved rings, inlaid border; filigree is cut ring by ring with a glowing ember; bevel lighting on every cut; warm light from inside the bowl; fly-through portal. |
| 04 Strings | Correct names: قرار راست (دو) · جهاركاه (فا) · عشيران (لا) · دوكاه (ري) · نوى (صول) · كردان (دو). Real oud recordings, double-course voicing, room reverb. |
| 05–09 | All photographs replaced (Pexels). Local demo products use licensed photos (local DB only). |

Credits and licences: `docs/storefront/STORY-CREDITS.md`.
Technical colours: WebGL shaders and three.js materials need numeric colours; they are matched
to `--ink-950`, `--sand-*` and `--plum-*` in tokens.css.

## Round 3 — smoothness + chapters 05–09 (2026-11-22)
Owner: the site stutters a little; needs a distinguished experience on desktop and phones; the
remaining home sections at the same level.

### Performance (measured on production builds, scripted scroll, phone = 390 px with CPU ×4)
| Cause found | Fix |
|-------------|-----|
| Header read layout on every scroll frame (`elementsFromPoint`, ~20% CPU on phones) | IntersectionObserver on a 1 px line under the header; no scroll handler on home |
| Header started dark on every page, flipped after hydration (contrast flash; the d1-axe flake on /privacy, /product) | Initial mode chosen per route on the server (`opensOnDarkBand`) |
| Music-note wallpaper painted under the 17 000 px story | Hidden on the story home |
| Particle logo: CSS glow filter re-rendered each frame | Filter removed; batched draws; 30 fps when idle |
| WebGL textures decoded on the main thread | `ImageBitmapLoader` (off-thread); 1K textures on phones |
| 3D bowl on phones (PBR + env map + MSAA at high DPR, every frame) | Lambert material, no env map, DPR 1, renders only at 2% steps of progress |
| Rosette SVG lighting filter recomputed per frame | Filterless bevel (offset masked copies) |
| Section-wide CSS variables written per frame (`--progress`, `--ritual`) | Removed; transforms written on the element itself |
| Large CSS background photos | `next/image` (async decode, right-sized) |

Phone result (best repeat runs): long frames (>50 ms) 119 → 11–15, frames >100 ms 16 → 0,
p99 85 → 42–49 ms. Measurements on this shared machine vary between runs (the same build
produced 15 and 189 long frames back to back); real-device testing is still recommended.

### Chapters 05–09
| # | What it is now |
|---|----------------|
| 05 Gallery | Dark, spotlit; the piece at the centre is in focus (lift + scale), others recede; counter + progress line; pointer tilt and sheen on desktop; native swipe with the same focus on phones |
| 06 Editions | Full-bleed photo with slow Ken Burns, outlined N° numeral, rotating seal text, inner hairline frame, clip reveal, stacking |
| 07 Ritual | Steps light up while an illustrative phone conversation plays: piece card → request summary → reply → typing (pinned on desktop; plays in place on phones) |
| 08 Traders | Velocity marquee + four expanding track panels (retail / deals / wholesale / brokerage) |
| 09 Finale | Circle-reveal photo, magnetic buttons, a last string that plays a Rast cadence |
| Shared | Desktop cursor ring naming each interaction (play / touch / discover); magnetic CTAs |

## Round 4 — the footer pages (2026-11-22)
Owner: build the "استكشف" pages with unmatched visual impact; the strings felt slower; the "play"
cursor circle is unnecessary; the rosette's ending must be more professional.

| Item | Change |
|------|--------|
| Strings | Plucks start on the sample's attack (decoder padding skipped), low-latency audio, no delayed second voice, faster repeat, notes preloaded as the strings approach |
| Cursor | The "play" circle removed (the "discover" / "touch" hints stay) |
| Rose ending | No more 16× zoom (it pixelated). The rose approaches only to 1.7×, warm light with turning rays pours out of its centre, then an iris of night closes into the strings |
| Page opening (`PageStage`) | Full-bleed licensed photo with slow drift + parallax, rising title, chapter eyebrow, and a playable string (maqam Rast) — on catalog, offers, offer detail, shipping, contact, cart, request, privacy, terms, cookies |
| Catalog | Dark interlude of expanding category panels; choosing one filters the list (`?type=…#catalog-list`) |
| Offers | The home "editions" stack with each offer's own photo |
| Shipping | "The journey to you": workshop → case → road → door; the path draws with scroll and a glowing point lights each station (vertical on phones) |
| Contact | A sealed envelope (house mark in plum wax) that opens on hover / focus / arrival and slides up the WhatsApp letter; hours and place in large type |
| Privacy / terms / cookies | Opening + numbered sections, reading progress, contents that follow the section in view |

Known, not part of this work: the catalog's quick-add button (motion library) logs a hydration
mismatch under reduced motion; privacy/terms/cookies text is still `[PLACEHOLDER]` content.

## Round 5 — toward launch (2026-11-22)
| Item | Change |
|------|--------|
| Opening line | «حيث يصير الخشب صوتاً» / "Where wood becomes sound"; new sub-line |
| Arabic marks | Word reveal no longer uses an overflow mask (it clipped tashkeel); rise + un-blur instead; Arabic display 1.32 and statements 1.85 line height |
| Bowl ending | No photo crossfade: the finished bowl takes centre stage, turns once, and «تسعة عشر ضلعاً… وصدرٌ واحد يحمل الصوت» rises beneath |
| Rose ending | Floating photos removed; the rose truly rolls into the text's place (rotation = distance / circumference), «من هذه النافذة الصغيرة… يخرج الصوت إلى العالم» appears where it stood, then light and night from its new centre |
| Ritual phone | The piece is «عود من خشب الجوز — من صناعتنا» with a walnut oud photo (illustrative, no price) |
| Catalog | Designed "collection wall" opening (the catalog's own photos drifting on a tilted plane); new title «قطعٌ تُقتنى بالأذن قبل العين»; dark salon with token re-map, redesigned filters (plum active bar, switches), new cards (tilt, sheen, second photo, quick add) |
| Offers | Contained, staggered gallery of arched "collectible" cards with rotating seal; a single offer sits beside its own text |
| Wording | Offers: "house selection" (no unverified "limited" claims). Shipping: «العود يسافر كاملاً». Contact: «نُصغي قبل أن نقترح» |
| Shipping | Calculator section: large heading, three numbered notes (sticky), estimator on a refined card |
| Privacy | Full AR/EN policy written from how the platform actually works (data, use, basis, sharing, WhatsApp, cookies/storage, no payment data, retention, security measures present in the code, rights, children, transfers, changes, contact). Needs review by a lawyer for the owner's jurisdiction. |
