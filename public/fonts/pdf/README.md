# Fonts in the PDF

`lib/create/ruleExportPdfText.ts` picks one file per script and loads only the
ones a Rule needs. The print page uses the Inter and Bricolage files.

| Files | Source | License |
| --- | --- | --- |
| `Inter-*` | Inter, optical size 14. Copyright 2016 The Inter Project Authors (https://github.com/rsms/inter) | `OFL.txt` |
| `Bricolage-700` | Bricolage Grotesque, optical size 24. Copyright 2022 The Bricolage Grotesque Project Authors (https://github.com/ateliertriay/bricolage) | `OFL.txt` |
| `Hangul` | Nanum Gothic. Copyright 2011 NHN Corporation. Font designed by Sandoll Communications Inc. | `OFL.txt` |
| `Emoji` | Noto Emoji. Copyright 2013 Google LLC | `OFL.txt` |
| `CJK` | Droid Sans Fallback Full. Digitized data copyright Google Corporation 2006 | `Apache-2.0.txt` |
| All others | Noto Sans, Noto Serif Tibetan and Noto Sans Symbols 2. Copyright 2022 The Noto Project Authors (https://github.com/notofonts) | `OFL.txt` |

To add or replace one, start from the TTF:

```bash
fonttools varLib.instancer Font.ttf wght=400 -o Font-400.ttf   # variable fonts only
pyftsubset Font-400.ttf --unicodes='*' --layout-features='*' \
  --no-hinting --desubroutinize --flavor=woff --output-file=Script.woff
```

Keep them as `.woff`. pdfkit cannot cut a `.woff2` down to the letters used,
and the PDF then carries the whole font.
