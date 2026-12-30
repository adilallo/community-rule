# Fonts in the PDF

`lib/create/ruleExportPdfText.ts` picks one file per script and loads only the
ones a Rule needs. The print page uses the Inter and Bricolage files.

| Files | Source | License |
| --- | --- | --- |
| `Inter-*` | Inter, optical size 14. Copyright 2016 The Inter Project Authors (https://github.com/rsms/inter) | `OFL.txt` |
| `Bricolage-*` | Bricolage Grotesque, optical size 24. Copyright 2022 The Bricolage Grotesque Project Authors (https://github.com/ateliertriay/bricolage) | `OFL.txt` |
| `Hangul` | Nanum Gothic, renamed. Copyright 2010, 2011 NHN Corporation. Font designed by Sandoll Communications Inc. | `OFL.txt` |
| `Emoji` | Noto Emoji. Copyright 2013 Google LLC | `OFL.txt` |
| `CJK` | Droid Sans Fallback Full. Digitized data copyright Google Corporation 2006. Copyright 2005-2008 The Android Open Source Project | `Apache-2.0.txt` |
| All others | Noto Sans, Noto Serif Tibetan and Noto Sans Symbols 2. Copyright 2022, Hebrew 2024, Bengali 2025 The Noto Project Authors (https://github.com/notofonts) | `OFL.txt` |

[sources.json](sources.json) has the address of the TTF each was made from. The
copies `Hangul` and `CJK` were made from are not on record, so they are not in
the list.

To add or replace one, start from the TTF. Put its address in the list and its
copyright line in the license file:

```bash
# variable fonts only, with a value for every axis the font has
fonttools varLib.instancer Font.ttf wght=400 wdth=100 -o Font-400.ttf
pyftsubset Font-400.ttf --unicodes='*' --layout-features='*' \
  --no-hinting --desubroutinize --flavor=woff --output-file=Script.woff
```

Keep them as `.woff`. pdfkit cannot cut a `.woff2` down to the letters used,
and the PDF then carries the whole font.

## The renamed one

The license reserves the name of `Hangul` for unchanged files (condition 3), and
a font cut down like this is a changed one. `RENAMED.txt` says what it was. After
making the file again, give it its name:

```bash
node scripts/rename-font.mjs hangul Script.woff public/fonts/pdf/Hangul.woff
```
