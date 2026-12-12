# Wishfully icon system

Original assets created for the celebration-reference branch on 5 December 2026 and restyled on 6 December to follow the video’s geometric illustration direction. No icon library or stock pack is used.

## Two sizes, one visual language

- **Illustrated symbols, 40px and above:** geometric extrusions with gently rounded corner joins, matte grain, broad burgundy/blush front faces and contrasting butter-yellow/coral side faces. Used in page introductions, empty states, invitation previews and large feature panels. Envelope and gift use the same assets as the hero.
- **Interface glyphs, 18–24px:** hand-authored SVG silhouettes with gently rounded joins and tips that simplify those same folds. Play/next use a folded triangle, pause uses two ribbon tails, and check uses a folded ribbon. The directional arrow uses a broad filled shaft and folded tip for preview and creation links. Close, add and disclosure keep familiar meanings with the same filled geometry.
- Do not enlarge a UI glyph into feature artwork, shrink a detailed symbol into a tiny button, substitute emoji, or import a second icon pack. New symbols must match the palette, optical weight and construction of this family.
- Symbols are decorative beside visible labels. SVGs are hidden from assistive technology; icon-only controls retain their explicit accessible labels, keyboard behavior and 44px hit areas. Forced-colour glyph palettes follow system colours.
- Use `BrandSymbol` for illustrations and `Icon` for interface glyphs. Page-level styles set the displayed size. The source image remains square and transparent.

## Files

| Symbol          | Meaning                              | Final local asset                            |
| --------------- | ------------------------------------ | -------------------------------------------- |
| Envelope        | Invitation                           | `public/artwork/soft-edges-v2/envelope.webp` |
| Gift            | Wishlist or an empty gift collection | `public/artwork/soft-edges-v2/gift.webp`     |
| Geometric links | Share a link                         | `public/artwork/soft-edges-v2/link.webp`     |
| Heart calendar  | Event date or hosting duration       | `public/artwork/soft-edges-v2/calendar.webp` |
| Heart badge     | Privacy and account pages            | `public/artwork/soft-edges-v2/seal.webp`     |

The current illustrations share the artwork directory and versioned `brandArtwork` URL map with the landing page and Story exports. On 8 December 2026, their sharp corner joins were gently rounded while preserving the existing design. Small interface glyphs retain their established shapes with the same subtle corner-rounding treatment. [ARTWORK_DIRECTION.md](ARTWORK_DIRECTION.md) records dimensions, encoding and the current exact prompts. Next Image supplies the appropriate displayed size. Editable vector source for small controls is `src/components/icons/glyphs.json`; rendering and colour rules live beside it. `public/icons/chevron-rounded.svg` is the matching disclosure indicator. Superseded raster symbols were removed from the active source.

## Historical generation provenance, 5 December 2026

These prompts describe the superseded paper-and-ribbon illustrations, preserved here as provenance. The current six-asset geometric family and exact final prompts are in [ARTWORK_DIRECTION.md](ARTWORK_DIRECTION.md). The earlier generation used **built-in image_gen**, one call per symbol, with the then-current project envelope as a material and palette reference.

Shared prompt, followed by the relevant subject:

```text
Use case: stylized-concept.
Asset type: one compact original Wishfully brand icon, a cut-paper miniature with shallow sculptural depth, for an event invitations and gift wishlist web app.
Input image 1 is a STYLE REFERENCE ONLY for the existing brand's blush paper, burgundy, cream and wax materials. Create a new compact icon, do not reproduce that large detailed hero composition.
Design language: deliberately folded paper, asymmetrical ribbon details, warm tactile edges; sophisticated editorial, not toy plastic or stock app icon. Palette strictly deep burgundy #702d44, blush #ed95b5, ivory #fff9ee and a small butter-yellow #f8df74 accent. Soft upper-left studio illumination with very restrained self-shadow. Mostly front-facing with only slight perspective, bold clean silhouette and simple large surfaces that read at 48 pixels. No tiny grain, tiny markings or microdetails.
Composition: square image, single centered object filling approximately 84% of the canvas, entire silhouette visible. Genuine transparent background, no surface beneath it, no background tile, no floating extra decorations, no text, letters, numbers, gradients in background, watermark or logos.
```

### envelope

```text
Subject: an open blush folded-paper invitation envelope, cream card peeking out, deep burgundy inner flap. A single small butter-yellow heart-shaped wax seal joins the front folds. Broad simple geometry, distinctive diagonal side folds, less detail than the reference. This is a small icon rather than a hero illustration.
```

### gift

```text
Subject: a compact ivory paper-wrapped present with an asymmetric broad burgundy ribbon. The bow has one broad loop and one shorter folded loop, with a blush reverse side and short notched ribbon end. Squat box, simple front face, restrained depth, large readable shapes, no intricate folds or extra objects.
```

### calendar

```text
Subject: a compact ivory event date card with a broad burgundy folded top band, two short blush paper binding tabs, a large single burgundy heart marking the day, and a butter-yellow turned-up lower-right paper corner. No grid or numbers. Clearly a calendar with a tactile stationery construction.
```

### link

```text
Subject: two interlocked broad paper ribbon loops representing a shared invitation link. One loop deep burgundy, the other blush with a small butter-yellow visible folded end. Loops tilt diagonally in opposite directions and thread through each other convincingly. Flat ribbon faces and obvious paper folds, not cylindrical metal chain, not conventional thin line link icon.
```

### seal

```text
Subject: a deep burgundy heart-embossed wax seal on two short ivory and blush paper ribbon tails, representing keeping gift surprises private. Subtly irregular scalloped seal edge with a simple cream embossed heart at the center; broad tails visible below, one with a butter-yellow folded tip. Compact symmetrical overall silhouette with small handmade asymmetry; not a shield and not a generic padlock.
```

### Seal transparency correction

The first seal had a background haze and was rejected. A built-in image edit preserved the seal and ribbon silhouette and removed the surrounding haze. Final edit prompt:

```text
Use case: background-extraction. Edit target: this single Wishfully wax-seal icon. Remove all of the large pale gray, white and pink background haze/halo surrounding the object, including the backdrop at the top and around the ribbon tails. Make every pixel outside the actual seal and paper ribbon silhouette fully transparent. Keep the original burgundy seal, cream heart, two paper ribbon tails, small butter-yellow fold, shapes, colors and self-shading unchanged. No cast shadow or glow outside the silhouette. Output one clean transparent icon, same square composition and full object visible.
```

## Verification

Verification evidence is recorded with this increment in IMPLEMENTATION_STATUS.md. This presentation change does not alter authorization, reservations, retention, payments or Free/Premium scope.

The cash-gift controls add original `copy` and `download` SVG glyphs using the same filled ink, blush paper and folded-corner construction. The envelope illustration also represents a cash gift. No third-party icon library is used.

## Rounded interface glyphs, 8 December 2026

Rounded the existing 14 glyphs directly in their editable SVG paths. Small quadratic curves soften straight-edge joins and tips without adding outline strokes, filters or a replacement icon family. Existing curves, filled shapes, paper/fold layers, tone assignments, viewBox, nominal sizes and the renderer are retained. Corner trimming is at most 0.55 units in the 24-unit viewBox and is reduced for short segments. The result stays inside the original silhouette bounds.

The shared CSS disclosure arrow uses `public/icons/chevron-rounded.svg` through `--control-chevron`, so summaries and other CSS consumers use the same softened shape. The old deployed chevron file was replaced. `aria-hidden`, `focusable`, enclosing control labels, keyboard behavior and hit areas remain unchanged. There are no new dependencies or runtime path transformations.

[Before/after and actual-size comparison](../../wishfully-icons/rounded-v1/preview.html) shows all icons at enlarged inspection size and 18px, 20px and 24px on white and burgundy. The production source remains `src/components/icons/glyphs.json`.

## Wishlist management actions, 9 December 2026

The shared glyph set includes original rounded pencil, eye and bin paths for Edit, View and Delete. Dashboard controls are 44 × 44 CSS pixels with visible focus treatment, explicit accessible names and custom hover/focus labels. Destructive actions open the existing confirmation dialog. They do not delete on the first icon press.

The 3D ribbon W is separate brand artwork at `public/brand/wishfully-mark-ribbon.webp`. `BrandLogo` places it beside the existing rounded wordmark, retaining transparent backgrounds. It remains in color over dark artwork while only the wordmark switches to white.

### Cash gift category glyphs, 12 December 2026

Hand-authored cake, tree, rings, baby, heart, star, graduation, home, plane, device, medical, paw, people, coins, bank, wallet and QR silhouettes extend the existing interface glyph JSON and palette. Category glyphs stay at interface size in labelled badges and details; the envelope illustration stays at artwork size. The shared category allowlist maps multiple related occasions to the same understandable symbol.
