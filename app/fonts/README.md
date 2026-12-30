# The site's fonts

Every font is in this folder, so a build asks no other site for one. All are
under the SIL Open Font License 1.1. The license is next to each family. The
PDFs have [their own fonts](../../public/fonts/pdf/README.md).

Each file covers one character range and was served by Google Fonts on
29 December 2026. [sources.json](sources.json) has the address of each. Libre
Caslon Condensed was cut down before that and is not in the list.

| Folder                 | Google Fonts version / font version |
| ---------------------- | ----------------------------------- |
| `archivo`              | v25 / 2.001                         |
| `archivo-narrow`       | v35 / 3.002                         |
| `arimo`                | v36 / 1.341                         |
| `baskervville`         | v20 / 1.100                         |
| `bricolage-grotesque`  | v10 / 1.001                         |
| `courier-prime`        | v11 / 3.018                         |
| `darker-grotesque`     | v10 / 1.000                         |
| `eb-garamond`          | v33 / 1.003                         |
| `golos-text`           | v7 / 2.004                          |
| `hanken-grotesk`       | v12 / 3.013                         |
| `hedvig-letters-sans`  | v5 / 1.001                          |
| `hedvig-letters-serif` | v7 / 1.001                          |
| `host-grotesk`         | v5 / 1.003                          |
| `instrument-sans`      | v4 / 1.000                          |
| `inter`                | v21 / 4.001                         |
| `league-gothic`        | v13 / 2.001                         |
| `old-standard`         | v22 / 3.000                         |
| `sorts-mill-goudy`     | v16 / 003.101                       |
| `stix-two-text`        | v18 / 2.13 b171                     |
| `zine-digits`          | Libre Baskerville, v24 / 2.005      |
| `zine-press`           | IM FELL DW Pica, v16 / 3.00         |
| `zine-press-heading`   | IM FELL Double Pica, v14 / 3.00     |
| `zine-press-title`     | IM FELL French Canon, v21 / 3.00    |
| `zine-terminal`        | Share Tech Mono, v16 / 1.003        |

## How a page gets one

Import the constant and put its `.variable` on the element around the text.

- The `.ts` file holds the Latin letters, which a page loads first.
- The `.css` file next to it holds the other ranges in a second family,
  `<constant> More`. A browser fetches one when a text needs it. `next/font`
  takes one range per call, so these cannot be in the `.ts` file.
- `<constant> Fallback` is the system font shown until then, stretched to take
  the same room. Its numbers are the ones `next/font/google` used, so
  `adjustFontFallback` stays off.
- In the `.ts` file the `.css` import stands above `next/font/local`. The other
  way round, the build can pack a font with another page's, and that page
  fetches a font it does not use.

The build names a family after its constant. Give every new one a name no
other font has.

## The renamed ones

The license reserves the names of the five `zine-*` fonts for unchanged files
(condition 3), and a file cut down to a range is a changed one. `RENAMED.txt`
says what each was. After a download from Google, give the file its name again:

```bash
node scripts/rename-font.mjs zine-digits download.woff2 \
  app/fonts/zine-digits/zine-digits-latin.woff2
```

Never add a `local()` source for them. It would show a visitor's own copy.
