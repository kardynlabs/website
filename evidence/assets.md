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
