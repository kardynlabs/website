// Update the release and asset names together after checking the published release.
export const version = 'v0.16.0';
export const repository = 'https://github.com/kardynlabs/kardyn-engine';
export const source = `${repository}/tree/${version}`;
export const docsHome = 'https://kardynlabs.github.io/docs/';
export const docs = `${source}/docs`;
export const release = `${repository}/releases/tag/${version}`;
export const demoRoot = 'https://kardynlabs.github.io/kardyn-engine/';
export const platforms = [
  { id: 'linux', name: 'Linux', architecture: 'x86_64', triple: 'x86_64-unknown-linux-gnu', extension: 'tar.gz', size: '38.1 MB' },
  { id: 'mac-arm', name: 'macOS', architecture: 'Apple silicon', triple: 'aarch64-apple-darwin', extension: 'tar.gz', size: '35.0 MB' },
  { id: 'mac-intel', name: 'macOS', architecture: 'Intel', triple: 'x86_64-apple-darwin', extension: 'tar.gz', size: '35.8 MB' },
  { id: 'windows', name: 'Windows', architecture: 'x86_64', triple: 'x86_64-pc-windows-msvc', extension: 'zip', size: '35.3 MB' },
];
export function archive(platform) { return `${repository}/releases/download/${version}/kardyn-${version}-${platform.triple}.${platform.extension}`; }
export const install = {
  unix: `curl -fsSL https://raw.githubusercontent.com/kardynlabs/kardyn-engine/${version}/install.sh | KARDYN_VERSION=${version} sh`,
  windows: `$env:KARDYN_VERSION="${version}"; irm https://raw.githubusercontent.com/kardynlabs/kardyn-engine/${version}/install.ps1 | iex`,
};
export const demos = [
  { id: 'fps-3d', title: 'East Dock 07', kind: '3D / FIRST PERSON', image: 'fps-3d', alt: 'First-person view of an industrial dock with a carbine and five armored targets.', description: 'Aim, reload, and clear an industrial shooting range.', controls: 'Desktop: WASD move, mouse aim, click fire, R reload.' },
  { id: 'sparkshift', href: './demo/sparkshift/', title: 'Sparkshift', kind: '2D / MAZE CHASE', image: 'sparkshift', alt: 'A mint ship and a red drone between glowing crystals in a neon maze.', description: 'Collect 62 crystals. Grab a gold cell to chase the drones.', controls: 'Swipe, use the arrow keys or WASD to steer. P pauses.' },
  { id: 'flappy-3d', title: 'Flappy Kardyn 3D', kind: '3D / ARCADE', image: 'flappy-bird-3d', alt: 'A gold bird flying past green pipes and a tree-lined city in 3D.', description: 'A familiar flight through a fully 3D city.', controls: 'Space, click, or touch to flap. R restarts.' },
  { id: 'flappy-2d', title: 'Flappy Kardyn 2D', kind: '2D / ARCADE', image: 'flappy-bird', alt: 'A pixel-art bird above layered green hills and a blue city skyline.', description: 'One more try, in pixels and parallax.', controls: 'Space, click, or touch to flap. R restarts.' },
];
