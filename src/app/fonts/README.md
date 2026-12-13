# Bundled font assets

## Nunito

Nunito by Vernon Adams, Cyreal and Jacques Le Bailly. Distributed under the SIL Open Font License 1.1 in `OFL.txt`. Copyright 2014 The Nunito Project Authors.

Source: [Google Fonts Nunito](https://github.com/google/fonts/tree/main/ofl/nunito), retrieved 7 December 2026. Upstream source commit recorded in its metadata: `8c6a9bb9732545b9ed53f29ec5e1ab0ff53c4e6f` in `googlefonts/nunito`.

- Source `Nunito[wght].ttf`: SHA-256 `bb55a5ca5c2042335b3991af27c4d0705d0ef41cac6164ac737fd8f2a1e85207`.
- `nunito-variable.woff2`: the complete upright variable font, weights 200–1000, converted losslessly to WOFF2 with FontTools. Served locally by Next Font. Includes the Philippine peso sign and accented names. No browser request to a font provider is needed.
- `nunito-og-regular.ttf` and `nunito-og-extrabold.ttf`: static weight 400 and 800 instances for the server-side Open Graph renderer. These retain Unicode U+0000–024F and U+2000–20FF, using `fontTools.varLib.instancer` and `fontTools.subset`. Name/license metadata is retained. The browser does not download these files.

The root layout owns the font loading and exposes `--font-wishfully`. Shared heading weights live in the root CSS. Canvas Stories wait for the document font and use its resolved family. The generated logo image is separate artwork, not typeset Nunito.

## Google Sans

Google Sans Medium is scoped to the Google sign-in button. The Latin WOFF2 is hosted locally, retrieved 8 December 2026 from the official Google Fonts CSS endpoint for `family=Google+Sans:wght@500`. The shared `OFL.txt` preserves both font projects’ copyright notices and the identical complete SIL Open Font License 1.1 text.

Source: [Google Sans on Google Fonts](https://fonts.google.com/specimen/Google+Sans). Copyright 2025 The Google Sans Project Authors.

- `google-sans-medium.woff2`: SHA-256 `aa67606be3dafd79607ee181ff8bd43c1ee6de2f07d436e3859cca104028b0d7`.

## Libre Baskerville

Libre Baskerville is bundled for illustrated Story headings. Source: Google Fonts, `ofl/librebaskerville/LibreBaskerville[wght].ttf`, retrieved December 13, 2026. SIL Open Font License is preserved in `LIBRE_BASKERVILLE_OFL.txt`.
