# Wishfully icon system

Original assets created for the celebration-reference branch on 5 December 2026 and restyled on 6 December to follow the video’s geometric illustration direction. No icon library or stock pack is used.

## Two sizes, one visual language

- **Illustrated symbols, 40px and above:** crisp geometric extrusions, matte grain, broad burgundy/blush front faces and contrasting butter-yellow/coral side faces. Used in page introductions, empty states, invitation previews and large feature panels. Envelope and gift use the same assets as the hero.
- **Interface glyphs, 18–24px:** hand-authored SVG silhouettes that simplify those same folds. Play/next use a folded triangle, pause uses two ribbon tails, and check uses a folded ribbon. The directional arrow uses a broad filled shaft and folded tip for preview and creation links. Close, add and disclosure keep familiar meanings with the same filled geometry.
- Do not enlarge a UI glyph into feature artwork, shrink a detailed symbol into a tiny button, substitute emoji, or import a second icon pack. New symbols must match the palette, optical weight and construction of this family.
- Symbols are decorative beside visible labels. SVGs are hidden from assistive technology; icon-only controls retain their explicit accessible labels, keyboard behavior and 44px hit areas. Forced-colour glyph palettes follow system colours.
- Use `BrandSymbol` for illustrations and `Icon` for interface glyphs. Page-level styles set the displayed size. The source image remains square and transparent.

## Files

| Symbol          | Meaning                              | Final local asset              |
| --------------- | ------------------------------------ | ------------------------------ |
| Envelope        | Invitation                           | `public/artwork/envelope.webp` |
| Gift            | Wishlist or an empty gift collection | `public/artwork/gift.webp`     |
| Geometric links | Share a link                         | `public/artwork/link.webp`     |
| Heart calendar  | Event date or hosting duration       | `public/artwork/calendar.webp` |
| Heart badge     | Privacy and account pages            | `public/artwork/seal.webp`     |

The current illustrations share the artwork directory with the landing page. [ARTWORK_DIRECTION.md](ARTWORK_DIRECTION.md) records dimensions, encoding and the current exact prompts. Next Image supplies the appropriate displayed size. Editable vector source for small controls is `src/components/icons/glyphs.json`; rendering and colour rules live beside it. `public/icons/chevron.svg` is the matching disclosure indicator. Superseded raster symbols were removed from the active source.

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
