import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';
await mkdir('public/images', { recursive: true });
for (const scene of ['fps-3d', 'third-person-3d', 'flappy-bird-3d', 'flappy-bird', 'sanctuary', 'caldera', 'soundcheck', 'signal-drift']) {
  for (const width of [640, 1280]) {
    await sharp(`.captures/${scene}.png`).resize({ width }).webp({ quality: 84 }).toFile(`public/images/${scene}-${width}.webp`);
  }
}
