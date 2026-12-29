// The engine's verify-preview.py produces this record after archive verification.
export function activePreview(record, version) {
  if (record === null || version !== 'v0.29.0') return null;
  const { tag, stable, commit, published, sha256 } = record;
  const validHash = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
  if (stable !== version || !['v1.0.0-beta', 'v1.0.0-rc'].includes(tag)
    || typeof commit !== 'string' || !/^[a-f0-9]{40}$/.test(commit)
    || typeof published !== 'string' || !(Date.parse(published) <= Date.now())
    || Object.keys(sha256 ?? {}).length !== 15 || !validHash(sha256['kardyn-release.pub'])) {
    throw new Error('Invalid preview record');
  }
  for (const target of ['x86_64-unknown-linux-gnu', 'x86_64-pc-windows-msvc',
    'aarch64-apple-darwin', 'x86_64-apple-darwin', 'wasm32']) {
    const base = `kardyn-${tag}-${target}`;
    const archive = base + (target.includes('windows') ? '.zip' : '.tar.gz');
    if (!validHash(sha256[archive]) || !validHash(sha256[archive + '.sha256'])
      || (target !== 'wasm32' && !validHash(sha256[base + '.sig']))) {
      throw new Error('Invalid preview assets');
    }
  }
  return { tag, commit };
}
