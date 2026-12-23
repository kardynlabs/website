# Release and image verification

Verified on 2026-12-22 against the official v0.12.0 release.

- Release API response: `release-v0.12.0.json`.
- Release tag commit: `277379bdccfcbfcac0548a62c82783cb3451e7c7`.
- Official archive: `kardyn-v0.12.0-x86_64-unknown-linux-gnu.tar.gz`.
- Published archive SHA-256: `1a9da09fb7833796c03adab3baeed1c88321eac6d3250a8fd8096310fa019130`.
- The locally cached official archive was hashed and matched its published checksum.
- The capture executable and all 145 bundled example files were byte-hash compared with the official archive and matched.
- Captures were made with `KARDYN_TELEMETRY=0` and the native `capture` command, without opening a window.

| Scene | Tick | Capture dimensions | Website usage |
| --- | --- | --- | --- |
| fps-3d | 120 | 1280 x 720 | Hero, East Dock 07 demo |
| third-person-3d | 120 | 1280 x 720 | v0.12.0 inventory and abilities feature |
| sanctuary-3d | 180 | 1600 x 900 | Native rendering feature |
| flappy-bird-3d | 120 | 1280 x 720 | Flappy 3D demo |
| flappy-bird | 120 | 1280 x 720 | Flappy 2D demo |
| platformer-2d | 120 | 1280 x 720 | Inspected but not selected |

All six captures were visually inspected. East Dock supplied the strongest detailed environment, Sanctuary showed the rendering features, Beacon showed native v0.12.0 gameplay systems, and both Flappy images correspond to live playable demos. Platformer was simpler and omitted from the final page. Conversion uses Sharp WebP quality 84 at 640px and 1280px, retaining the full frames and their original in-engine HUD. CSS crops some display frames to suit the layout.

Demo paths were derived from `.github/workflows/pages.yml` at v0.12.0 and corroborated by the live landing page. `link-check.txt` records successful HTTP responses for every unique external page and download link in the website.

Official native rendering and platform notes, gameplay guides, license, commercial-use terms, SDK types, and development skills were read at the v0.12.0 tag before writing the page copy. Page content is pinned to the published release.

## Caldera release highlight

The hero, demos and native rendering feature retain the v0.12.0 captures and provenance above. The release highlight uses Caldera from v0.15.0, tag commit `74955d7e3b03b7bf4285ad32e592794a3ee7fd5b`.

The signed native Linux executable was verified against the tag's pinned release key. `KARDYN_TELEMETRY=0 kardyn capture examples/sanctuary-3d/caldera.toml --ticks 60 --width 1280 --height 720` produced the inspected full frame. Sharp WebP quality 84 at widths 640 and 1280 follows the existing pipeline.

Capture executable SHA-256: `b0d522ae1a6ec012e86c739556c3406f8d1a2d0016e663f11fc9dd7f19d9324b`. Original PNG SHA-256: `254712a6e8569e5321dde7294b13f5f2b8d56f4438521e503513084577253510`. The executable and all packaged Caldera scene dependencies were byte-compared with the verified published Linux archive before rollout.

The v0.15.0 release data records publication time and all 15 asset names, byte sizes, URLs and SHA-256 digests. Every asset was downloaded and matched before applying the update. All five archive checksums and four native signatures were checked with the tag's release verifier and pinned key. Source paths were checked in the tag; the refreshed link report covers the resulting public URLs.

## Soundcheck release highlight

The signed v0.16.0 Linux player rendered `examples/soundcheck-2d/scene.toml` at tick 35 of the bundled `replay.json`. The 1280 by 720 frame shows the native settings panel with Bass selected. Both full-frame WebP images use quality 84. The other game captures retain their earlier provenance. Sparkshift uses the updated browser export with a shield-break effect.

The original PNG has SHA-256 `fea2c1d3e332766c7ed1c9f06f805a55d752534493a866a2279af9a0e9fef6fe`. The release evidence includes verified sizes and digests for all 15 assets. The new source manifest records hashes from the release tag.
