# Kardyn website

A standalone static public website for Kardyn v0.16.0. Graphite surfaces, mint accents, locally hosted Space Grotesk, and real engine captures form the visual system. The lead scene is East Dock 07, followed by playable 2D and 3D demos, native capabilities, platform downloads, and pinned developer guides.

## GitHub Pages

[Open the website](https://kardynlabs.github.io/website/). Pushes to `main` run `npm test`, which builds and checks the production site, then publish `dist/`. To redeploy, run **Deploy to GitHub Pages** on `main` in Actions.

## Local workflow

Requires Node.js 22.12 or newer and npm.

```sh
npm ci
npm run dev
npm run build
npm test
npm run check:links
```

`dev` starts Vite on localhost when explicitly run. `build` writes the static site to `dist/`. `test` rebuilds and runs offline Node tests. `check:links` makes read-only HTTP HEAD requests to the website's external links. No deployment configuration or credentials are required.

Serve the contents of `dist/` from any static host at `/` or an arbitrary subpath such as `/kardyn/`. Vite's relative base keeps scripts, styles, fonts, and images within that path. There is no client-side router, backend, CDN, runtime framework, analytics, cookie storage, or embedded game load. Sparkshift is a self-contained browser export in `public/demo/sparkshift/`. The other demos link to the engine Pages site. The Sparkshift browser demo includes the shield impact effect and simplified audio controls. Downloads remain pinned to the latest verified release.

The generated `index.html` is intentionally committed so the content is inspectable. Edit `src/page.mjs`, then run `npm run build` to regenerate it. All substantive content and download links are present in HTML. JavaScript only enhances the install platform selector and clipboard copy. Without JavaScript, both commands remain available and inactive controls are hidden. Clipboard copy is shown only when the API is available and failures announce manual-copy guidance.

## Release maintenance

`src/release.mjs` is the single source for the version, release assets, platform labels, commands, docs root, and demo links.

1. Verify the official release, asset names, platform support, and file sizes.
2. Update `src/release.mjs`. Keep source and documentation links pinned to the same release.
3. Save the verified tag, publication date, and asset names, sizes, URLs and digests from the GitHub release API response in `evidence/release-<version>.json` and update the offline release fixture path in `tests/site.test.mjs`.
4. Revisit the feature and limitation copy in `src/page.mjs`, comparing it with that release's docs and bundled examples. Do not describe unreleased main-branch features as released.
5. Run `npm test` and `npm run check:links`. Capture a new link report if needed.

The install commands reference the tagged installer scripts and explicitly select v0.16.0. Native archives contain examples, SDK, and offline docs; the installer installs the CLI only. All native downloads expose the corresponding published SHA-256 file. Linux ARM64 is not advertised because this release has no corresponding asset. macOS Apple silicon and Intel are separate choices instead of unreliable automatic architecture detection.

## Scene assets and provenance

See [evidence/assets.md](evidence/assets.md). Every website scene is an actual offscreen native engine capture, with HUD preserved, converted to 640px and 1280px WebP variants. No synthetic scene imagery is used. The original PNG working captures are excluded from Git. The responsive images retain the original scene captures and add Soundcheck for v0.16.0. A visitor loads only the appropriate variant per scene.

To regenerate the source captures, extract the official Linux archive into `.captures/release/`, then from this repository run:

```sh
mkdir -p .captures
KARDYN_TELEMETRY=0 .captures/release/kardyn capture .captures/release/examples/fps-3d/scene.toml --ticks 120 --width 1280 --height 720 --out .captures/fps-3d.png
```

Repeat for `third-person-3d`, `flappy-bird-3d`, and `flappy-bird`, using matching PNG filenames. Capture `sanctuary-3d` at tick 180 with 1600x900 resolution to `.captures/sanctuary.png`. Capture `examples/sanctuary-3d/caldera.toml` from the verified v0.15.0 archive at tick 60 and 1280x720 to `.captures/caldera.png`. Retain the earlier v0.12.0 source captures for the other scenes. Capture `examples/soundcheck-2d/scene.toml` from the v0.16.0 release at tick 35 with `--replay examples/soundcheck-2d/replay.json` at 1280x720 to `.captures/soundcheck.png`. Then run `npm run assets`. The website build itself does not require an engine checkout or PNG originals.

Space Grotesk is bundled locally from the locked Fontsource dependency. Its copyright and full SIL Open Font License are preserved in `public/space-grotesk-OFL.txt` and copied to `dist/`. Scene credits and the accompanying engine license are in `public/asset-notices.txt` and `public/kardyn-license.txt`; all three files are included in the production build.

## Validation and limits

Automated checks cover release asset existence against the saved official response, native archive checksum links, direct demo links, semantic HTML and image alternatives, in-page target integrity, valid responsive image dimensions, subpath-safe production assets, no CDN stylesheet dependency, reduced-motion styles, a JS size budget, platform selection, and clipboard success/failure/unavailability.

The refreshed external link report records successful responses for the current public page and asset links, plus both version-pinned installer scripts. HTTP checks confirm availability, not gameplay behavior. The live demos are maintained by the engine's Pages workflow and are not frozen to the native release.

This implementation was not opened in a browser and no server was started. Responsive behavior is implemented at 760px and 1100px breakpoints; browser-based visual, keyboard, screen-reader, and narrow-screen review remains for the integrating reviewer. The site uses direct links, avoiding iframe pointer-lock and autoplay complications.

Native wgpu captures represent the native renderer. Browser exports use a separate Canvas/WebGL player; native Box2D/Jolt and QuickJS-ng are not part of the WASM core. Platform notes link to the release documentation rather than promising full parity. The page also explains the Kardyn Community License commercial-modification requirements and links to the authoritative terms.

The v0.16.0 release highlight links to the hosted Soundcheck, audio mixing, menu and input guides. Native menus and disk audio streaming require the desktop runtime.
