Mapperoni.com
==============

Mapperoni is a tool for creating user-friendly survey forms, public-engagement questionnaires, and collaborative maps. Collect feedback and geospatial data by inviting people to mark and describe locations directly on an interactive map. Learn more at [www.mapperoni.com](https://www.mapperoni.com).

This repository contains the source for the Mapperoni website and documentation site. The Mapperoni application is available at [app.mapperoni.com](https://app.mapperoni.com).

The site uses Next.js 16 (App Router) and Tailwind CSS 4. Markdoc renders the Markdown files under `src/content` with custom components, syntax highlighting and FlexSearch for the docs. The standalone GIS and survey tools live under `src/app/tools`.

## License

This repository, including the Mapperoni website and its documentation, is licensed under the [MIT License](LICENSE). This license does not apply to the Mapperoni application or service at [app.mapperoni.com](https://app.mapperoni.com). Use of that application is subject to separately agreed commercial terms or other written arrangements with Canvis Software LLC.

## Quick start

- Install dependencies with `npm ci`.
- Run `npm run dev` and open http://localhost:3000.
- Check changes with `npm run lint` and `npm test`.
- Build with `npm run build` and serve locally with `npm start`.

## Project layout

- `src/app` — App Router pages, route layouts, metadata and feeds.
- `src/content` — Markdown pages and blog posts. Frontmatter supplies titles and metadata.
- `src/markdoc` — Markdoc schema (`nodes.js`, `tags.js`) and client search indexer.
- `src/components` — UI building blocks for the docs shell, navigation, and content rendering.
- `scripts/generate-search-data.mjs` — Build-time script that parses Markdown and emits `.generated/search-data.json` for client-side search.
- `public` — Static assets such as the favicon and social images.

## Markdoc authoring tips

- Add new docs in `src/content/docs/<slug>.md` with YAML frontmatter. Use `title` and `description` for the page and `metaTitle` for an optional custom browser title.
- Custom tags (e.g., callouts, quick links) are defined in `src/markdoc/tags.js`; nodes like code blocks/links are configured in `src/markdoc/nodes.js`.
- Navigation is controlled in `src/lib/navigation.ts`.

## Search indexing

`npm run dev` and `npm run build` run `scripts/generate-search-data.mjs` before Next starts to create `.generated/search-data.json`. If you add or rename pages while the dev server is running, run `npm run generate:search` so search stays in sync.

## Free tools

The directory at [/tools](http://localhost:3000/tools) and each tool page are generated from `src/app/tools/_lib/catalog.ts`. It also supplies the sitemap, related links and social cards. File operations run in a worker through `_lib/engine.ts`. The interactive calculators live in `_calculators` and `_surveys`. Add examples and test edge cases in `tests/tools` when changing a conversion or calculation.

Keep file contents and coordinates out of requests, URLs and analytics. Use a regular anchor to cross between the main site and the tools so each loads its own scripts and security policy. Inside the tools, Next.js navigation lets a visitor pass a single result to another tool in memory. Previews load MapLibre GL JS on demand and use bundled Natural Earth outlines from `world-atlas`.

History holds up to 20 outputs or 48 MiB in the current tab. File results, saved map images and calculator results that people explicitly save, copy or download are eligible. Only “Remember on this device” enables saving these outputs in IndexedDB. The localStorage change token lets other tabs refresh their lists without storing filenames or coordinates there. History can include output attributes and exact coordinates. Leave raw inputs, source overlays and form state out of history.

Development and production builds generate `public/tools/notices.txt` from installed dependencies. Update `scripts/generate-tool-notices.mjs` when adding a library and leave the generated file out of Git.

### Raster tools

The raster worker loads on file selection or example use. It uses geotiff.js for directory parsing and typed samples, Proj4js for coordinate transforms and fflate for bounded Deflate decoding and export. This avoids shipping the GDAL WebAssembly runtime and data files for a limited set of browser operations. The bundled Natural Earth populated places archive supports local city search. Its source is documented in `places-worker.ts`.

The file picker accepts up to 128 MiB total. Only the metadata and footprint tools skip decoding. Other tools allow up to 20 million input pixels and 128 MiB of sample data. The codec reads uncompressed, Deflate, LZW and PackBits imagery. Unsupported compression and ambiguous masks stop processing. British and Irish transformations are approximate. Use a desktop GIS for grid corrections or rasters crossing the date line.

To check the upload preset after changing the encoder, download example outputs from the optimizer and image georeferencer. From this directory with the app checked out alongside, run the importer directly, substituting the paths to the downloads.

```sh
elixir -r ../app/lib/canvis/reference_layers/geo_tiff.ex -e '
  for path <- System.argv() do
    {:ok, corners, <<137, 80, 78, 71, _::binary-size(12), w::32, h::32, _::binary>>} =
      Canvis.ReferenceLayers.GeoTIFF.convert(File.read!(path))
    true = max(w,h) <= 1024
    IO.inspect({path, corners, w, h})
  end
' -- geotiff-optimizer.tif image-georeferencer.tif
```

## Requirements

- Use a recent Node.js release with built-in TypeScript support for `npm test`. The workspace uses Node.js 26.7.

## Deployment

The app uses standard Next.js output. Run `npm run build` so the search index and license notices are generated before serving.

### Optional Mapbox basemaps

Set `NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN` to a URL-restricted public Mapbox token (`pk.`) at build time and redeploy to enable Streets and Satellite. Without it, previews remain local. Scope the token to the production and preview domains that need it. Never use a secret token. Mapbox GL JS loads on explicit selection and reuses its map when switching hosted styles. Returning to Default or leaving the preview removes that instance. Reopening a hosted view starts another billable map load. Default mode supports PNG export.
