# Wishfully artwork direction

Updated 6 December 2026. Generation mode: **built-in image_gen**, six separate style-transfer calls with transparent backgrounds. The user’s desktop `main.mp4` is the style reference; the frame at 3.5 seconds guided geometry and surface treatment. Wishfully’s subjects and burgundy/blush/yellow identity remain original.

## Visual rules

- Broad geometric front faces with contrasting side planes, modest bevels and matte stippled shading. Grain belongs to the illustration, not text or controls.
- Colours: wine `#702d44`, blush `#ed95b5`, butter yellow `#f8df74`, ivory `#fff9ee`, with restrained coral and berry shaded faces.
- Use one shared envelope and gift asset in both the landing page and app symbols. Keep a flat wine backdrop, fine orbital lines and the CSS extruded disc.
- Real gift photographs and the four celebration photographs retain their photographic treatment. This illustration direction applies to decorative artwork.
- Small controls retain the original hand-authored filled SVG glyphs. No icon library, extra font, 3D runtime or animation dependency was added.
- Keep all lettering as live HTML. The envelope’s “For you.” note uses the page’s system font.

## Delivered assets

All files have transparent alpha. The three hero assets are 1200 × 1200; the other symbols are 512 × 512. Sharp resized and encoded the generated originals to WebP with quality 90 and alpha quality 100. Next Image selects display sizes. The six assets total 620,704 bytes. Superseded hero/icon raster files were removed from the active source; Git retains their history.

| Asset                          | Uses                                                                 |
| ------------------------------ | -------------------------------------------------------------------- |
| `public/artwork/envelope.webp` | Hero, invitation features, closing panel and invitation page symbols |
| `public/artwork/gift.webp`     | Hero, wishlist features, closing panel and wishlist page symbols     |
| `public/artwork/heart.webp`    | Hero, editorial headings and closing panel                           |
| `public/artwork/link.webp`     | Sharing features and app symbols                                     |
| `public/artwork/calendar.webp` | Event dates and page-duration feature                                |
| `public/artwork/seal.webp`     | Privacy and account page symbols                                     |

## Exact prompt set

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
