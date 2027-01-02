<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/brand/kardyn-on-dark.svg">
    <img alt="Kardyn website" width="224" src="public/brand/kardyn-on-light.svg">
  </picture>
</p>

# Kardyn website

A standalone static public website for stable Kardyn v0.29.0, with the third-person 3D starter template, compact entity-filtered MCP playtesting, standalone desktop export, the Signal Drift starter template, four-player Relay Arena scripted multiplayer, browser PCM WAV audio streaming, native macOS IOKit HID controller backend and the Relay Garden developer workflow. Graphite surfaces, mint accents, locally hosted Space Grotesk, and real engine captures form the visual system. The lead scene is East Dock 07, followed by playable 2D and 3D demos, native multiplayer, platform downloads, pinned developer guides and the browser player guide.

Start with the [v0.29.0 upgrade guide](https://kardynlabs.github.io/docs/v0.29.0/guides/upgrade) for release-specific checks. The site also links to the [third-person 3D starter guide](https://kardynlabs.github.io/docs/v0.29.0/guides/third-person-3d-starter) (`kardyn init my-game --template third-person-3d`, entity-filtered MCP playtesting, and standalone desktop export), [Signal Drift in a few seconds](https://kardynlabs.github.io/docs/v0.29.0/guides/make-signal-drift), [Signal Drift](https://kardynlabs.github.io/docs/v0.29.0/guides/signal-drift) ([live demo](https://kardynlabs.github.io/kardyn-engine/signal-drift/)), [four-player Relay Arena](https://kardynlabs.github.io/docs/v0.29.0/guides/relay-arena), [browser PCM WAV audio streaming](https://kardynlabs.github.io/docs/v0.29.0/guides/audio-streaming), [input profiles](https://kardynlabs.github.io/docs/v0.29.0/guides/input-profiles) and [hosted script sessions](https://kardynlabs.github.io/docs/v0.29.0/guides/network-scripting).

## GitHub Pages

[Open the website](https://kardynlabs.github.io/website/). Pushes to `main` run `npm test`, which builds and checks the production site, then publish `dist/`. To redeploy, run **Deploy to GitHub Pages** on `main` in Actions.

## Local workflow

Requires Node.js 22.12 or newer and npm.

```sh
npm ci
npm run dev
npm run build
npm test
npm run check:links -- --local
npm run check:links -- --local --docs
npm run check:links
```

`dev` starts Vite on localhost when explicitly run. `build` writes the static site to `dist/`. `test` rebuilds and runs offline Node tests. `check:links -- --local` checks built HTML links, fragments, assets and responsive image paths without network access. `check:links` makes read-only HTTP HEAD requests to the website's external links. For a coordinated build, run `DOCS_BASE=/docs/ npm run build` in the sibling docs repository first. Then use `npm run check:links -- --local --docs` here to verify docs destinations, fragments and the pinned SDK against that build. Deploy the docs before the website and repeat the HTTP checks.

Serve the contents of `dist/` from any static host at `/` or an arbitrary subpath such as `/kardyn/`. Vite's relative base keeps scripts, styles, fonts, and images within that path. There is no client-side router, backend, CDN, runtime framework, analytics, cookie storage, or embedded game load. Sparkshift is a self-contained browser export in `public/demo/sparkshift/`. The other demos link to the engine Pages site. The Sparkshift browser demo includes the shield impact effect and simplified audio controls. Downloads remain pinned to the latest verified release.

The generated `index.html` is intentionally committed so the content is inspectable. Edit `src/page.mjs`, then run `npm run build` to regenerate it. All substantive content and download links are present in HTML. JavaScript only enhances the install platform selector and clipboard copy. Without JavaScript, both commands remain available and inactive controls are hidden. Clipboard copy is shown only when the API is available and failures announce manual-copy guidance.

## Release maintenance

`src/release.mjs` is the single source for the version, release assets, platform labels, commands, docs root, and demo links.

The [Relay Garden workflow](https://kardynlabs.github.io/docs/v0.29.0/guides/top-down-2d) covers project setup, [asset validation](https://kardynlabs.github.io/docs/v0.29.0/guides/project-validation), headless replays, desktop package verification and staged exports.

### Cutover for v0.24.0 and later

After the engine release is public, save the official API response for `GET /repos/kardynlabs/kardyn-engine/releases/tags/<tag>` and the tag ref response for `GET /repos/kardynlabs/kardyn-engine/git/ref/tags/<tag>`. Resolve the tag to its commit independently and use that full SHA for `TAG_COMMIT`. For an annotated tag, also save `GET /repos/kardynlabs/kardyn-engine/git/tags/<object-sha>` and add `--tag-object-json FILE` for each annotated object in the order the ref resolves. Use freshly retrieved responses from the official repository.

Download all 15 public assets into one directory. Verify the archive contents and native signatures against the trusted release key before applying the cutover. The script works offline. It checks the supplied commit against the tag responses, then checks stable release metadata, all asset URLs, sizes and SHA-256 digests, and the checksum files for the four native archives and wasm32 archive. Signature files and the public key are checked against their published digests. Signature authentication and archive inspection are separate release checks.

```sh
node scripts/release.mjs --tag v0.24.0 --release-json /abs/path/to/release.json \
  --tag-ref-json /abs/path/to/tag-ref.json --commit "$TAG_COMMIT" \
  --assets-dir /abs/path/to/downloads --check
```

Once the inputs pass, run the same command without `--check` to save the evidence, pin downloads, installers and source links, and regenerate the HTML and `dist/`. The script builds and checks local links in a staging directory before replacing the files. Review the landing-page copy for the target release. For v0.24.0, the page promotes the compatibility preview, links to the versioned upgrade guide and keeps the v0.23.0 3D showcase.

Run `npm test` and `npm run check:links -- --local --docs` against the coordinated docs build. That check covers the versioned upgrade guide, the other linked docs routes and the matching `sdk/<tag>/kardyn.d.ts`. Deploy the docs first, verify the published links with `npm run check:links`, then publish the website. Use the same command with the next stable tag as long as the release uses the same 15-asset layout.

### v0.23.0 cutover

Once Kardyn v0.23.0 is published on GitHub, use the published GitHub release API response, the independently verified 40-hex tag commit and a directory containing every downloaded release asset. Verify archive contents and signatures against the trusted release key separately before applying the cutover. The website script enforces the exact 15-asset v0.23.0 layout (4 native archives with `.sha256` and `.sig`, plus `kardyn-v0.23.0-wasm32.tar.gz` and `.sha256` with no `.sig` for wasm32, plus `kardyn-release.pub`) and checks release metadata, local file sizes, SHA-256 digests and archive checksum files offline. It does not authenticate signatures or resolve the tag.

```sh
node scripts/release-v023.mjs --release-json /abs/path/to/published-v0.23.0-release.json --commit "$TAG_COMMIT" --assets-dir /abs/path/to/verified-v0.23.0-assets --check
```

Run the same command without `--check` to write the evidence, release settings, landing page, README and generated HTML and rebuild `dist/`. Run `npm test` and both local link checks (`--local` and `--local --docs` against the coordinated docs build) before publishing.

### v0.22.0 cutover

Once Kardyn v0.22.0 is published on GitHub, use the published GitHub release API response, the independently verified 40-hex tag commit and a directory containing every downloaded release asset. Verify archive contents and signatures against the trusted release key separately before applying the cutover. The website script enforces the exact 15-asset v0.22.0 layout (4 native archives with `.sha256` and `.sig`, plus `kardyn-v0.22.0-wasm32.tar.gz` and `.sha256` with no `.sig` for wasm32, plus `kardyn-release.pub`) and checks release metadata, local file sizes, SHA-256 digests and archive checksum files offline. It does not authenticate signatures or resolve the tag.

```sh
node scripts/release-v022.mjs --release-json /abs/path/to/published-v0.22.0-release.json --commit "$TAG_COMMIT" --assets-dir /abs/path/to/verified-v0.22.0-assets --check
```

Run the same command without `--check` to write the evidence, release settings, landing page, README and generated HTML and rebuild `dist/`. Run `npm test` and both local link checks (`--local` and `--local --docs` against the coordinated docs build) before publishing.

### v0.21.0 cutover

Once Kardyn v0.21.0 is published on GitHub, use the published GitHub release API response, the independently verified 40-hex tag commit and a directory containing every downloaded release asset. Verify archive contents and signatures against the trusted release key separately before applying the cutover. The website script enforces the exact 15-asset v0.21.0 layout (4 native archives with `.sha256` and `.sig`, plus `kardyn-v0.21.0-wasm32.tar.gz` and `.sha256` with no `.sig` for wasm32, plus `kardyn-release.pub`) and checks release metadata, local file sizes, SHA-256 digests and archive checksum files offline. It does not authenticate signatures or resolve the tag.

```sh
node scripts/release-v021.mjs --release-json /abs/path/to/published-v0.21.0-release.json --commit "$TAG_COMMIT" --assets-dir /abs/path/to/verified-v0.21.0-assets --check
```

Run the same command without `--check` to write the evidence, release settings, landing page, README and generated HTML and rebuild `dist/`. Run `npm test` and both local link checks (`--local` and `--local --docs` against the coordinated docs build) before publishing.

### v0.20.0 cutover

Once Kardyn v0.20.0 is published on GitHub, use the published GitHub release API response, the independently verified 40-hex tag commit and a directory containing every downloaded release asset. Verify archive contents and signatures against the trusted release key separately before applying the cutover. The website script enforces the exact 15-asset v0.20.0 layout (4 native archives with `.sha256` and `.sig`, plus `kardyn-v0.20.0-wasm32.tar.gz` and `.sha256` with no `.sig` for wasm32, plus `kardyn-release.pub`) and checks release metadata, local file sizes, SHA-256 digests and archive checksum files offline. It does not authenticate signatures or resolve the tag.

```sh
node scripts/release-v020.mjs --release-json /abs/path/to/published-v0.20.0-release.json --commit "$TAG_COMMIT" --assets-dir /abs/path/to/verified-v0.20.0-assets --check
```

Run the same command without `--check` to write the evidence, release settings, landing page, README and generated HTML. Run `npm test` and both local link checks (`--local` and `--local --docs` against the coordinated docs build) before publishing.

### v0.19.0 cutover

Use the published GitHub release API response, the independently verified 40-hex tag commit and a directory containing every downloaded release asset. Verify archive contents and signatures against the trusted release key separately before applying the cutover. The website script checks release metadata, local file sizes, SHA-256 digests and archive checksum files offline. It requires a signature file for each native archive and the wasm32 archive. It does not authenticate signatures or resolve the tag.

```sh
node scripts/release-v019.mjs --release-json /abs/path/to/published-v0.19.0-release.json --commit "$TAG_COMMIT" --assets-dir /abs/path/to/verified-v0.19.0-assets --check
```

Run the same command without `--check` to write the evidence, release settings, landing page, README and generated HTML. Run `npm test` and both local link checks before publishing.

### General release checklist

1. Verify the official release, asset names, platform support, and file sizes.
2. Update `src/release.mjs`. Keep source and documentation links pinned to the same release.
3. Save the verified tag, publication date, and asset names, sizes, URLs and digests from the GitHub release API response in `evidence/release-<version>.json` including draft/prerelease status. Tests select that fixture from the current version automatically.
4. Revisit the feature and limitation copy in `src/page.mjs`, comparing it with that release's docs and bundled examples. Keep hardware verification and browser physics limits explicit.
5. Run `npm test` and `npm run check:links -- --local`. With the sibling docs checkout built using `DOCS_BASE=/docs/ npm run build`, add `--docs` to the local check to verify the landing page against those exact docs pages and SDK.
6. When publishing, deploy the docs first and verify the routes with `npm run check:links` before publishing the website.

The install commands reference the v0.29.0 tagged installer scripts and explicitly select v0.29.0. Native archives contain examples, SDK, and offline docs. The installer installs the CLI only. All native downloads expose the corresponding published SHA-256 file. Linux ARM64 is not advertised because this release has no corresponding asset. macOS Apple silicon and Intel are separate choices instead of unreliable automatic architecture detection.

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

The existing link-check reports are historical records. The local v0.18.0 cutover report is in `evidence/cutover-v0.18.0.txt`. It records offline checks only. Run the HTTP link check after publishing the coordinated docs update and save its output separately. HTTP checks confirm availability, not gameplay behavior. The live demos are maintained by the engine's Pages workflow and are not frozen to the native release.

Local Chromium checks covered the landing page at widths of 320, 360, 375, 768 and 1440 pixels. Physical devices and screen readers still need separate testing. The site uses direct links, avoiding iframe pointer-lock and autoplay complications.

Native wgpu captures represent the native renderer. The browser player uses WebGPU, WebGL and Canvas. The WASM core excludes native Box2D, Jolt and QuickJS-ng. Platform notes link to the release documentation rather than promising full parity. The page also explains the Kardyn Community License commercial-modification requirements and links to the authoritative terms.

The retained v0.16.0 Soundcheck highlight links to the hosted Soundcheck, audio mixing, menu and input guides. Native menus and disk audio streaming require the desktop runtime.

## Stable release and browser player

The v0.29.0 download names, byte sizes, URLs and SHA-256 digests come from the published GitHub release fields in `evidence/release-v0.29.0.json`. `evidence/source-v0.29.0.json` records the supplied tag commit, release response hash and verified local asset digests. Source links use that commit.

The browser player adds renderer fallbacks, skeletal animation, browser physics, inventory and scene transitions. The [browser guide](https://kardynlabs.github.io/docs/v0.29.0/guides/browser) and [upgrade guide](https://kardynlabs.github.io/docs/v0.29.0/guides/upgrade) use versioned clean paths. The coordinated docs build must contain these pages before the website is published.

Sparkshift Crystal Race is a separate two-player example. Native archives include its executable. The wasm32 archive includes `web/sparkshift.html` and its browser modules and assets. Serve the web directory over HTTP and enable the matching native host's WebSocket listener on loopback or a trusted private network. The CLI-only installer does not install either example bundle. The website's hosted Sparkshift maze stays single-player.

Automated checks use simulated Canvas and headless Chromium with SwiftShader. Verified on AMD RDNA 2 (Chrome WebGPU and WebGL) and Apple M3 Pro (Chrome and Safari 26.6.2 WebGPU and WebGL). Firefox Canvas fallback and Safari file-backed WAV decoding passed. Sparkshift crossplay ran from Linux to macOS on separate machines over Tailscale. Audible speaker checks, graphical Firefox with hardware WebGL and mobile verification remain pending. JavaScript physics remains an approximation. Browser physics uses a separate JavaScript solver, bounds for mesh colliders and bounded substeps for continuous collision detection. Contacts and trajectories can differ from native Box2D and Jolt. Those software limits remain even after hardware checks pass.
