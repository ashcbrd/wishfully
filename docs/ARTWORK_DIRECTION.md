# Wishfully artwork direction

## Social previews, 10 December 2026

The approved updated **Unwrapped** composition is the homepage preview; **Tied with a bow** is the personal wishlist preview. These supersede the earlier social-preview composition below. Both use matte ivory paper, colored thickness, softened corners and stippled shadows drawn in SVG, together with the existing W mark and wordmark. Personal paper/background colors come from the six existing wishlist palettes. The ribbon retains its pink and burgundy brand colors, as in the approved drafts.

`public/brand/og-v3/ribbon.png` is the approved transparent artwork generated with the built-in image tool from the second-section gift, envelope and ribbon references. The master, exact prompt and selected prototypes are preserved in [artwork v3](../../wishfully-og-artwork-v3/). The final renderer is `src/server/social-preview.tsx`: Nunito lettering is rendered separately with Next ImageResponse, measured to fit and composited with the artwork using Sharp. User text never becomes SVG markup. The fixed illustration cache is bounded by the seven possible design/palette combinations; personal titles are not cached there.

The homepage uses fixed copy. Shared previews show only the saved public title, a fixed subtitle and saved palette. Neither image includes a scannable QR, product images, private messages or receiving details. The image URL versions change for this artwork release and for subsequent saved title/palette changes.

Original family created 6 December 2026. Original generation mode: **built-in image_gen**, six separate style-transfer calls with transparent backgrounds. The user’s desktop `main.mp4` is the style reference; the frame at 3.5 seconds guided geometry and surface treatment. Wishfully’s subjects and burgundy/blush/yellow identity remain original.

## Edge refinement, 8 December 2026

The six existing illustrations were edited with **built-in image_gen**, one precise-object edit per asset. This is a subtle corner-rounding pass: envelope/card corners, bow bends and ribbon tips, heart joins, link corners, calendar details and badge/ribbon edges. The existing subjects, framing, perspective, palette, matte grain and broad flat faces remain the visual reference. This supersedes the sharper corner treatment below, while retaining its design language.

The original inputs were inspected first and compared against the edits on white and burgundy. Transparent PNG masters, optimized WebPs, exact prompts, provenance and the interactive before/after preview are in [soft-edges-v2](../../wishfully-artwork/soft-edges-v2/preview.html). See [prompts.json](../../wishfully-artwork/soft-edges-v2/prompts.json) and [assets.json](../../wishfully-artwork/soft-edges-v2/assets.json) for the exact edit instructions, source paths, dimensions and hashes. The generated alpha is preserved; no background-removal substitute was used.

All consumers use `brandArtwork` from `src/components/brand-artwork.ts`, including `BrandSymbol` and Story canvas loading. A versioned directory updates the optimized-image/browser cache without query strings. There is one deployed copy of each illustration. The small decorative star now has minimally rounded joins shared by SVG and canvas; paper props have modestly softened corners. Shadows, colors, positions, dimensions, camera angles and animation timings in the code are unchanged. The logo, interface glyphs, photographic assets, Nunito font and QR pixels retain their existing treatment.

## Visual rules

- Broad geometric front faces with contrasting side planes, gently rounded corner joins, modest bevels and matte stippled shading. Grain belongs to the illustration, not text or controls.
- Colours: wine `#702d44`, blush `#ed95b5`, butter yellow `#f8df74`, ivory `#fff9ee`, with restrained coral and berry shaded faces.
- Use one shared envelope and gift asset in both the landing page and app symbols. Keep a flat wine backdrop, fine orbital lines and the CSS extruded disc.
- Real gift photographs and the four celebration photographs retain their photographic treatment. This illustration direction applies to decorative artwork.
- Small controls retain the original hand-authored filled SVG glyphs. No icon library, extra font, 3D runtime or animation dependency was added.
- Keep all lettering as live HTML. The envelope’s “For you.” note uses the page’s rounded Nunito font.

## Delivered assets

All files have transparent alpha. The three hero assets are 1200 × 1200; the other symbols are 512 × 512. Sharp resized and encoded the generated originals to WebP with quality 90 and alpha quality 100. Next Image selects display sizes. The current six assets total 580,494 bytes, compared with 620,704 bytes before the edge edit. Superseded hero/icon raster files were removed from the active source; Git retains their history.

| Asset                                        | Uses                                                                 |
| -------------------------------------------- | -------------------------------------------------------------------- |
| `public/artwork/soft-edges-v2/envelope.webp` | Hero, invitation features, closing panel and invitation page symbols |
| `public/artwork/soft-edges-v2/gift.webp`     | Hero, wishlist features, closing panel and wishlist page symbols     |
| `public/artwork/soft-edges-v2/heart.webp`    | Hero, editorial headings and closing panel                           |
| `public/artwork/soft-edges-v2/link.webp`     | Sharing features and app symbols                                     |
| `public/artwork/soft-edges-v2/calendar.webp` | Event dates and page-duration feature                                |
| `public/artwork/soft-edges-v2/seal.webp`     | Privacy and account page symbols                                     |

## Original 6 December prompt set

Each call used the shared prompt followed by its subject. Image 1 was the previous corresponding project asset; image 2 was the reference frame. Link, calendar and seal also used the approved new envelope as image 3 and appended the family-matching instruction below.

```text
Use case: style-transfer. Asset type: one transparent decorative illustration for the Wishfully invitation and gift-wishlist website.
Image 1 is the EDIT TARGET: retain its subject, recognizable silhouette, front-facing three-quarter camera and overall bounding-box proportions. Image 2 is STYLE REFERENCE ONLY. Completely redraw the target in the reference's graphic dimensional editorial language: simple extruded geometric forms, broad flat colour faces, precise modest bevels, crisp edges, contrasting coloured side planes, playful proportions, matte surface, distinct fine stippled/halftone grain in shadows. This is designed 2.5D/3D illustration, not product photography. Use light from upper left and a clear darker right side. All six objects in this family must feel constructed from the same graphic geometry.
Wishfully colours: wine burgundy #702d44, vivid rose/blush #ed95b5, butter-yellow #f8df74, warm ivory #fff9ee; berry shadows and warm coral side faces may be used sparingly. Do not copy the reference's purple branding, lettering or composition.
Square canvas, single complete centered object, fills about 84% of canvas, generous clean transparent margin, true alpha outside and inside any holes. No backdrop, ground plane, ambient halo, shadow beyond the silhouette, border, words, letters, logo, watermark, extra floating items. No satin, cloth, realistic wax, shiny plastic, inflated pillowy forms, photographic paper fibres, bokeh or metallic reflections.
```

### envelope

```text
Subject: open invitation envelope with a broad blank ivory card emerging halfway, burgundy triangular interior, boldly folded blush front planes and a simple flat extruded yellow heart medallion at the meeting of the folds. Replace the wax seal and realistic paper with crisp graphic geometry. Leave the upper half of the card unobstructed and completely blank for live website text. Keep the card near-front facing, only a small counterclockwise tilt; clear silhouette at large and small sizes.
```

### gift

```text
Subject: a compact square gift box with butter-yellow top, warm ivory front and rose side plane, wrapped in a broad wine-burgundy band. The bow is made of two simple wide angular extruded loops, with contrasting blush inner faces and two short graphic ribbon tails. Redesign the existing silky bow into rigid geometric illustration, no cloth wrinkles. Lid very slightly raised, physically coherent construction. Three-quarter front view, slightly tilted, balanced compact silhouette.
```

### heart

```text
Subject: a single thick extruded open heart outline, flat vivid blush front face, contrasting butter-yellow/coral left side and deep burgundy inner side. The heart shape should look like a precisely extruded graphic, with sharp controlled edges and only tiny bevels, not an inflated tube. Matte fine grain, clean through-hole, three-quarter view. Keep one continuous heart shape.
```

### link

```text
Subject: exactly two interlocked wide rounded-rectangle links, one wine-burgundy front face with ivory and yellow side planes, the other blush front face with coral and yellow side planes. Each link is a rigid extruded geometric frame with a clean through-hole. Coherent interlocking construction, slight diagonal arrangement, sharply controlled edges with tiny bevels. No cloth or paper curls.
```

### calendar

```text
Subject: a compact square event calendar built from one thick ivory slab with a flat wine-burgundy header and two short blush rectangular binding tabs. A single wine-burgundy geometric heart sits on the front. One small butter-yellow angular folded bottom-right corner. Slight three-quarter view with contrasting blush thickness, simple crisp geometric forms. No numbers, words, grid, soft paper curls or cloth.
```

### seal

```text
Subject: an original privacy/trust badge, a broad rigid wine-burgundy geometric medallion with a modest faceted/scalloped outline, blush extruded edge and a simple raised butter-yellow heart-outline emblem on its front. Two broad short angular swallowtail ribbons below, one ivory, one blush with yellow sides. Matte graphic geometry, strong silhouette. No wax, realistic soft folds or glossy plastic.
```

### Family-matching instruction for link, calendar and seal

```text
Image 3 is the approved matching Wishfully envelope illustration; use exactly that family of flat faces, matte grain, clean geometric construction and burgundy/blush/yellow colours. Keep grain strictly within the object silhouette; completely clean transparency around it.
```

## Verification

See the dated artwork increment in [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md) for checks, browser evidence and remaining limits. This is a reference-inspired visual implementation, not a claim of pixel identity or a live 3D renderer.

## Social preview illustration, 9 December 2026

`public/brand/wishfully-og-art-v1.png` is a transparent illustration made with the built-in image generation tool: a softly rounded ivory wishlist with headphones, a sneaker and a heart purse beside a cream, blush and yellow gift. Burgundy lines and ribbon connect it to the existing palette. It follows the current softened artwork and rounded Nunito type, superseding the angular direction above for this new asset only.

`src/app/share-image/route.tsx` composes the illustration, existing logo and live typography into a static 1200 × 630 PNG. Keeping lettering outside the generated artwork ensures sharp, accurate copy. No private wishlist content appears in this asset. [Final PNG](../../wishfully-og-v1.png) and [generation prompt](../../wishfully-og-prompt.txt) are included with the project deliverables.

## Ribbon W logo, 9 December 2026

Generated with the built-in image generation tool using `soft-edges-v2/gift.webp` and `envelope.webp` as style references. Prompt: a dimensional blush-pink capital W, burgundy sides and a small tied burgundy gift ribbon on the upper right arm, with a golden knot. Match the references’ soft bevels, fine grain and warm lighting. Keep the W readable at small sizes; no extra text, box, platform, border or decoration, and a transparent background.

The generated alpha is preserved in the optimized 512px WebP. The existing wordmark is retained through layout cropping, rather than regenerated. The original homepage Open Graph image is unchanged.
