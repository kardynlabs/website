// Published assets and tag commit verified by the release cutover.
export const version = 'v0.29.0';
export const commit = 'c4b7cb48a042b28f46559139eb3be21e8908de1d';
export const repository = 'https://github.com/kardynlabs/kardyn-engine';
export const source = `${repository}/tree/${commit}`;
export const docsHome = 'https://kardynlabs.github.io/docs/';
export const roadmapGuide = `${docsHome}guide/road-to-1-0`;
export const makeSignalDriftGuide = `${docsHome}${version}/guides/make-signal-drift`;
export const signalDriftGuide = `${docsHome}${version}/guides/signal-drift`;
export const thirdPerson3dGuide = `${docsHome}${version}/guides/third-person-3d-starter`;
export const relayArenaGuide = `${docsHome}${version}/guides/relay-arena`;
export const inputProfilesGuide = `${docsHome}${version}/guides/input-profiles`;
export const audioStreamingGuide = `${docsHome}${version}/guides/audio-streaming`;
export const networkScriptingGuide = `${docsHome}${version}/guides/network-scripting`;
export const browserGuide = `${docsHome}${version}/guides/browser`;
export const upgradeGuide = `${docsHome}${version}/guides/upgrade`;
export const relayGuide = `${docsHome}${version}/guides/top-down-2d`;
export const validationGuide = `${docsHome}${version}/guides/project-validation`;
export const docs = `${source}/docs`;
export const release = `${repository}/releases/tag/${version}`;
export const demoRoot = 'https://kardynlabs.github.io/kardyn-engine/';
export const signalDriftDemo = `${demoRoot}signal-drift/`;
export const platforms = [
  { id: 'linux', name: 'Linux', architecture: 'x86_64', triple: 'x86_64-unknown-linux-gnu', extension: 'tar.gz', size: '51.6 MB' },
  { id: 'mac-arm', name: 'macOS', architecture: 'Apple silicon', triple: 'aarch64-apple-darwin', extension: 'tar.gz', size: '45.8 MB' },
  { id: 'mac-intel', name: 'macOS', architecture: 'Intel', triple: 'x86_64-apple-darwin', extension: 'tar.gz', size: '47.2 MB' },
  { id: 'windows', name: 'Windows', architecture: 'x86_64', triple: 'x86_64-pc-windows-msvc', extension: 'zip', size: '46.7 MB' },
];
export function archive(platform) { return `${repository}/releases/download/${version}/kardyn-${version}-${platform.triple}.${platform.extension}`; }
export const install = {
  unix: `curl -fsSL https://raw.githubusercontent.com/kardynlabs/kardyn-engine/${version}/install.sh | KARDYN_VERSION=${version} sh`,
  windows: `$env:KARDYN_VERSION="${version}"; irm https://raw.githubusercontent.com/kardynlabs/kardyn-engine/${version}/install.ps1 | iex`,
};
export const demos = [
  { id: 'signal-drift', dimension: '2D', featured: true, href: signalDriftDemo, title: 'Signal Drift', kind: 'FROM v0.20.0 / 2D ARCADE', image: 'signal-drift', alt: 'Signal Drift arcade arena showing the cyan player ship, a gold core, red patrol drones, and score and dash HUD.', description: 'Multi-scene arcade slice with title screen, settings, pause menu, saves, and rematch.', controls: 'WASD or arrow keys move, Space dashes, P pauses.' },
  { id: 'fps-3d', dimension: '3D', title: 'East Dock 07', kind: '3D / FIRST PERSON', image: 'fps-3d', alt: 'First-person view of an industrial dock with a carbine and five armored targets.', description: 'Aim, reload, and clear an industrial shooting range.', controls: 'Desktop: WASD move, mouse aim, click fire, R reload.' },
  { id: 'sparkshift', dimension: '2D', href: './demo/sparkshift/', title: 'Sparkshift', kind: '2D / MAZE CHASE', image: 'sparkshift', alt: 'A mint ship and a red drone between glowing crystals in a neon maze.', description: 'Collect 62 crystals. Grab a gold cell to chase the drones.', controls: 'Swipe, use the arrow keys or WASD to steer. P pauses.' },
  { id: 'flappy-3d', dimension: '3D', title: 'Flappy Kardyn 3D', kind: '3D / ARCADE', image: 'flappy-bird-3d', alt: 'A gold bird flying past green pipes and a tree-lined city in 3D.', description: 'A familiar flight through a fully 3D city.', controls: 'Space, click, or touch to flap. R restarts.' },
  { id: 'flappy-2d', dimension: '2D', title: 'Flappy Kardyn 2D', kind: '2D / ARCADE', image: 'flappy-bird', alt: 'A pixel-art bird above layered green hills and a blue city skyline.', description: 'One more try, in pixels and parallax.', controls: 'Space, click, or touch to flap. R restarts.' },
];
