import record from './preview.json' with { type: 'json' };
import { activePreview } from './preview.mjs';
import { version, repository, source, docs, docsHome, roadmapGuide, makeSignalDriftGuide, signalDriftGuide, thirdPerson3dGuide, relayArenaGuide, inputProfilesGuide, audioStreamingGuide, browserGuide, upgradeGuide, relayGuide, validationGuide, networkScriptingGuide, signalDriftDemo, release, demoRoot, platforms, archive, install, demos } from './release.mjs';
const escape = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const icon = (type = 'external') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">${type === 'play' ? '<path d="m9 5 11 7-11 7z" fill="currentColor" stroke="none"/>' : type === 'download' ? '<path d="M12 3v12m-5-5 5 5 5-5M4 15v6h16v-6"/>' : '<path d="M5 19 19 5M5 5h14v14"/>'}</svg>`;
const logo = '<img src="./brand/kardyn-on-dark.svg" width="474" height="115" alt="Kardyn home logo">';
const tech = [
  ['Rust core', 'M12 2 3 7v10l9 5 9-5V7L12 2ZM3 7l9 5 9-5M12 12v10M7.5 4.5l9 5'],
  ['TypeScript', 'm8 6-6 6 6 6m8-12 6 6-6 6M14 3l-4 18'],
  ['CLI & MCP', 'M3 4h18v16H3zM6 9l3 3-3 3m6 0h5'],
  ['Replay testing', 'M3 10a9 9 0 1 1 1.2 7M3 4v6h6m1 0 5 3-5 3z'],
  ['Desktop & web', 'M2 4h20v13H2zM8 21h8m-4-4v4'],
];
const image = (name, alt, extra = '') => `<img src="./images/${name}-1280.webp" srcset="./images/${name}-640.webp 640w, ./images/${name}-1280.webp 1280w" sizes="(max-width: 700px) 100vw, ${name === 'fps-3d' ? '1200px' : name === 'signal-drift' ? '800px' : '600px'}" width="1280" height="720" alt="${alt}" ${extra}>`;
const compatibilityPreview = version === 'v0.22.0' || version === 'v0.23.0';
const validationRelease = version === 'v0.29.0';
const diagnosticRelease = version === 'v0.28.0';
const platformRelease = version === 'v0.27.0';
const performanceRelease = version === 'v0.26.0';
const stability = version === 'v0.25.0';
const releaseDetail = validationRelease ? 'Game replays and extended simulation checks.' : diagnosticRelease ? 'Project diagnostics and SDK checks.' : platformRelease ? 'Standalone desktop and web package checks.' : performanceRelease ? 'Faster simulation and GPU instancing.' : stability ? 'Native save recovery and scene asset cleanup.' : compatibilityPreview ? 'Third-person 3D starter and compact MCP playtesting.' : 'Project upgrade previews and desktop or web validation.';
const releaseFeatures = validationRelease ? 'game replays and extended simulation checks' : diagnosticRelease ? 'project diagnostics and SDK checks' : platformRelease ? 'relocated desktop game tests and web package checks' : performanceRelease ? 'GPU instancing, leaner scripts and large-scene benchmarks' : stability ? 'interrupted save recovery, scene asset cleanup and headless memory tests' : compatibilityPreview ? 'the third-person 3D starter template, compact MCP playtesting, and native desktop export' : 'project upgrade previews and target validation for desktop and web';
const playtestLabel = version === 'v0.23.0' ? 'NEW IN v0.23.0' : 'FROM v0.23.0';
const compatibilityLabel = version === 'v0.24.0' ? 'NEW IN v0.24.0' : 'FROM v0.24.0';

function roadmap() {
  const roadmapLink = `<a class="text-link" href="${roadmapGuide}">Read the developer roadmap ${icon()}</a>`;
  if (validationRelease) return `<div class="preview-heading"><div><p class="eyebrow">NEW IN v0.29.0 / VALIDATION</p><h2 id="roadmap-title">Will your game survive a long session?</h2></div>
<p>Test exported games away from their project folders and measure memory as scenes change.</p></div>
<div class="preview-grid">
<article><h3>Replay the same run.</h3><p>Finish Signal Drift and clear two rounds in Beacon 03. Compare checkpoints across ten launches of each game.</p></article>
<article><h3>Simulate a full day.</h3><p>Run 5,184,000 ticks in each mode. Track memory, collisions and object reuse across 10,368 scene changes.</p></article>
</div>
<div class="preview-footer"><a class="text-link" href="${upgradeGuide}">Run the validation checks ${icon()}</a><a class="text-link" href="${repository}/issues/85">Share your test results ${icon()}</a>${roadmapLink}</div>`;
  if (diagnosticRelease) return `<div class="preview-heading"><div><p class="eyebrow">NEW IN v0.28.0 / DIAGNOSTICS</p><h2 id="roadmap-title">Find the problem before export.</h2></div>
<p>Run <code>kardyn doctor</code> in your game folder. Check the same project for the browser with <code>--target web</code>.</p></div>
<div class="preview-grid">
<article><h3>Find the first change.</h3><p>Run <code>kardyn inspect</code> with <code>--ticks 420 --every 60</code>. Compare checkpoints across builds to see when the replay starts to differ.</p></article>
<article><h3>Review an upgrade.</h3><p>Check project metadata with <code>kardyn upgrade --check</code>. Compare the declarations from <code>kardyn sdk</code> with your own before replacing them.</p></article>
</div>
<div class="preview-footer"><a class="text-link" href="${upgradeGuide}">Debug a project ${icon()}</a>${roadmapLink}</div>`;
  if (platformRelease) return `<div class="preview-heading"><div><p class="eyebrow">NEW IN v0.27.0 / PACKAGING</p><h2 id="roadmap-title">Will it run outside your project folder?</h2></div>
<p>Check a standalone game on its target desktop. Run the same test with Signal Drift in 2D and Beacon 03 in 3D.</p></div>
<div class="preview-grid">
<article><h3>Move the build.</h3><p>The packaging check moves each export, hides the original source folder and launches the game twice. It verifies that neither the source nor the installed files changed.</p></article>
<article><h3>Verify the web export.</h3><p>Check Signal Drift and Animated 3D for missing files, changed checksums and incorrect scene modes. Then run the game in your target browsers to test graphics, controls, saves and sound.</p></article>
</div>
<div class="preview-footer"><a class="text-link" href="${upgradeGuide}">Test a game package ${icon()}</a>${roadmapLink}</div>`;
  if (performanceRelease) return `<div class="preview-heading"><div><p class="eyebrow">NEW IN v0.26.0 / PERFORMANCE</p><h2 id="roadmap-title">Put 4,096 entities in a scene.</h2></div>
<p>Run the same replay on two builds. Compare simulation time, GPU work and the final game state on your own hardware.</p></div>
<div class="preview-grid">
<article><h3>Draw repeated shapes together.</h3><p>Solid boxes and spheres share meshes on the GPU. Rigid animated models can reuse their geometry while their parts move.</p></article>
<article><h3>Check for slowdowns.</h3><p>Test large 2D and 3D scenes with the benchmark tools. See which changes affect simulation or rendering and whether the replay still ends in the same state.</p></article>
</div>
<div class="preview-footer"><a class="text-link" href="${upgradeGuide}">See the measurements ${icon()}</a>${roadmapLink}</div>`;
  if (stability) return `<div class="preview-heading"><div><p class="eyebrow">NEW IN v0.25.0 / STABILITY</p><h2 id="roadmap-title">Keep progress across restarts.</h2></div>
<p>Native games now recover interrupted saves made during scene initialization. Back up the whole save directory before upgrading, including hidden files and preferences.</p></div>
<div class="preview-grid">
<article><h3>Recover on launch.</h3><p>If initialization stops before commit, the old saves stay in place. After commit, the next launch finishes pending writes. Conflicting edits stop recovery so you can inspect them.</p></article>
<article><h3>Track scene changes.</h3><p>The desktop player clears old textures, meshes and queued loads after a successful scene change. Run the headless memory test on repeated 2D and 3D transitions from the source checkout.</p></article>
</div>
<div class="preview-footer"><a class="text-link" href="${upgradeGuide}">Read the recovery guide ${icon()}</a>${roadmapLink}</div>`;
  if (compatibilityPreview) return `<div class="preview-heading"><div><p class="eyebrow">In development for v0.24.0</p><h2 id="roadmap-title">The path to Kardyn 1.0.</h2></div>
<p>Preview a project upgrade before applying it, then check your project for desktop or web export. Native 2D and 3D are the core 1.0 candidates. Browser exports cover a subset and multiplayer is experimental. Mobile and editors are deferred.</p></div>
<div class="preview-footer"><p>Stable downloads and installers stay on ${version}.</p>${roadmapLink}</div>`;
  return `<div class="preview-heading"><div><p class="eyebrow">${compatibilityLabel} / COMPATIBILITY</p><h2 id="roadmap-title">The path to Kardyn 1.0.</h2></div>
<p>Open existing v0.23.0 projects and preview an optional metadata upgrade. Desktop single-player 2D and 3D are the 1.0 candidates. Browser exports cover a documented subset, multiplayer is experimental, and mobile and editors are deferred.</p></div>
<div class="preview-grid">
<article><h3>Preview the upgrade.</h3><p>Run <code>kardyn upgrade my-game --json</code> to see the proposed change. Use <code>--apply</code> to update <code>kardyn.project</code>, keep its UUID, and write the original to <code>kardyn.project.bak</code>. Back up player data separately.</p></article>
<article><h3>Check the export target.</h3><p>Run <code>kardyn validate my-game --target desktop</code> for a desktop project. Use <code>--target web</code> for browser preflight, then run the export in a browser to check gameplay, rendering, and physics.</p></article>
</div>
<div class="preview-footer"><a class="text-link" href="${upgradeGuide}">Project upgrade and validation guide ${icon()}</a>${roadmapLink}</div>`;
}

export function previewFooter(data, stable) {
  const preview = activePreview(data, stable);
  if (!stable.startsWith('v0.')) return '';
  const message = preview
    ? `<strong><a href="${repository}/releases/tag/${preview.tag}">Try ${preview.tag}</a></strong><br>${preview.tag === 'v1.0.0-rc'
        ? 'Check a copy of your stable or beta project. Move the exported game and verify your saves after restarting.'
        : 'The release candidate is in development. Try the beta on a copy of your game and compare replays and saves.'} Stable downloads stay on ${stable}.`
    : '<strong>In development for v1.0.0-beta</strong><br>Spot competing scripts with the new order check. Compare held keys and collision callbacks across desktop and browser runs, then test save recovery and rollback.';
  return `<div class="preview-footer" id="beta-compatibility">
<p>${message}</p>
<a class="text-link" href="${roadmapGuide}#${preview?.tag === 'v1.0.0-rc' ? 'release-candidate-rehearsal' : 'beta-compatibility-checks'}">Compatibility checklist ${icon()}</a>
</div>`;
}

export function render() { return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#111716">
<meta name="description" content="Kardyn is an agent-first Rust and TypeScript engine for 2D and 3D games. Play real browser demos, download stable ${version}, and build with a deterministic, headless-first workflow.">
<meta property="og:title" content="Kardyn | The agent-first game engine"><meta property="og:description" content="Build 2D and 3D games with Rust, TypeScript, and a headless-first workflow. Play the demos. Get stable ${version} with ${releaseFeatures}."><meta property="og:type" content="website">
<meta property="og:image" content="https://kardynlabs.github.io/website/brand/social.png">
<meta property="og:image:alt" content="Kardyn, the agent-first game engine. An explorer faces a glowing portal.">
<meta name="twitter:card" content="summary_large_image">
<link rel="apple-touch-icon" href="./brand/apple-touch-icon.png">
<title>Kardyn | The agent-first game engine</title>
<link rel="icon" href="./favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="./src/style.css">
</head>
<body>
<a class="skip-link" href="#main">Skip to content</a>
<header class="header wrap">
  <a class="brand" href="#" aria-label="Kardyn home">${logo}</a>
  <nav aria-label="Main navigation">
    <a href="#play">Play</a><a href="#engine">Engine</a>
    <a href="${docsHome}">Docs ${icon()}</a><a href="${repository}" class="source-link">GitHub ${icon()}</a>
  </nav>
  <a class="button small header-download" href="#download">${icon('download')} Get ${version}</a>
</header>
<main id="main">
<section class="hero" aria-labelledby="hero-title">
  <img class="hero-art" src="./brand/threshold-1774.webp" srcset="./brand/threshold-960.webp 960w, ./brand/threshold-1774.webp 1774w" sizes="(max-width: 660px) 150vw, 100vw" width="1774" height="887" alt="Illustration of an explorer facing a glowing gateway above floating cliffs" fetchpriority="high">
  <div class="hero-intro wrap">
    <h1 id="hero-title">The agent-first<br>game engine<span aria-hidden="true"></span></h1>
    <p class="lede">Build 2D and 3D games in TypeScript. Your agent can run the game, inspect a scene and replay every input from the command line.</p>
    <div class="actions">
      <a class="button primary" href="${docsHome}${version}/guides/quickstart">Get started ${icon()}</a>
      <a class="button play" href="#play">${icon('play')} Play demos</a>
    </div>
  </div>
</section>
<ul class="engine-strip wrap" aria-label="Engine capabilities">${tech.map(([label,d]) => `<li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${d}"/></svg>${label}</li>`).join('')}</ul>
<section id="play" class="section wrap" aria-labelledby="play-title">
<div class="section-heading">
  <h2 id="play-title">Play in your browser</h2>
  <div class="game-filter" role="group" aria-label="Filter demos" hidden>
    <button type="button" data-filter="all" aria-pressed="true">All games</button>
    <button type="button" data-filter="2D" aria-pressed="false">2D</button>
    <button type="button" data-filter="3D" aria-pressed="false">3D</button>
  </div>
</div>
<p class="sr-only" role="status" id="demo-count"></p>
<div class="demo-grid">${demos.map(d => { const playHref = d.href ?? demoRoot + d.id + '/'; return `<article data-dimension="${d.dimension}" class="demo-card${d.featured ? ' demo-card-featured' : ''}"><a class="demo-image" href="${playHref}" aria-label="Play ${d.title}">${image(d.image,d.alt,'loading="lazy"')}<span class="play-disc">${icon('play')}</span></a><div class="demo-body"><p class="eyebrow">${d.kind}</p><h3><a href="${playHref}">${d.title} ${icon()}</a></h3><p>${d.description}</p><p class="controls">${d.controls}</p>${d.featured ? `<div class="demo-actions"><a class="button primary small" href="${playHref}">${icon('play')} Play ${d.title}</a><a class="button small" href="${makeSignalDriftGuide}">Starter template ${icon()}</a></div>` : ''}</div></article>`; }).join('')}</div>
<p class="section-note">The live engine demos use WebGPU, WebGL or Canvas. Sparkshift is a single-player maze chase. Native physics, scripting, and rendering features do not all carry over. <a href="${docs}/architecture.md#current-scope-and-platform-notes">Read the platform notes ${icon()}</a> <a href="#v023-preview">See a 3D playtest</a></p></section>
<section id="v023-preview" class="guide-preview wrap" aria-labelledby="v023-title">
<div class="preview-heading"><div><p class="eyebrow">${playtestLabel} / THIRD-PERSON 3D STARTER</p><h2 id="v023-title">Build a 3D game.<br>Let your agent playtest it.</h2></div>
<p>${version === 'v0.23.0' ? 'Kardyn v0.23.0 ships' : 'Kardyn v0.23.0 added'} <code>kardyn init my-game --template third-person-3d</code>, built on Beacon 03 with a rigged glTF character, Jolt 3D physics, combat, abilities, and replay fixtures, paired with compact entity-filtered MCP inspection and standalone desktop export.</p></div>
<div class="proof-showcase">
<div class="proof-header"><div><p class="eyebrow">CUSTOMIZATION DEMONSTRATION / 1-SECOND TIMED CHALLENGE</p><p class="proof-metrics">79 entities inspected down to 3. 91.4% smaller snapshot. 44-tick gold medal.</p></div>
<p class="proof-note">The stock third-person 3D starter does not bundle the medal rule; both stock combat replays clear the mission cleanly. This customization demonstration adds a 1-second (60-tick) gold-medal threshold that splits the 44-tick ability combo from the 110-tick melee clear.</p></div>
<div class="proof-media">
<figure class="proof-card"><div class="proof-bar"><span>GOLD MEDAL CLEAR</span><span>44 TICKS / 0.73S @ 60 HZ</span></div><video controls preload="none" playsinline width="1280" height="720" poster="./images/v023-timed-challenge-poster.webp" aria-label="44-tick gold-medal ability combo clear in the third-person 3D timed-challenge customization"><source src="./video/v023-gold-medal.mp4" type="video/mp4"></video><figcaption>Ability combo clear finishes under the 1-second (60-tick) medal threshold at tick 44 (0.73s).</figcaption></figure>
<figure class="proof-card"><div class="proof-bar"><span>NORMAL COMBAT CLEAR</span><span>110 TICKS / 1.83S @ 60 HZ</span></div><video controls preload="none" playsinline width="1280" height="720" aria-label="110-tick normal melee combat clear in the third-person 3D timed-challenge customization"><source src="./video/v023-normal-clear.mp4" type="video/mp4"></video><figcaption>Standard melee clear completes the mission cleanly at tick 110 (1.83s), above the 1-second medal cutoff.</figcaption></figure>
</div>
</div>
<div class="preview-grid">
<article><span class="feature-index">[ 01 / 3D STARTER ]</span><h3>Scaffold a rigged 3D slice.</h3><p>Run <code>kardyn init my-game --template third-person-3d</code> to scaffold a rigged 3D action project with <code>assets/courier.glb</code>, Jolt movement, combat, abilities, 5 replays, <code>.mcp.json</code>, and <code>AGENTS.md</code>.</p></article>
<article><span class="feature-index">[ 02 / AGENT MCP ]</span><h3>Inspect what matters.</h3><p>Entity-filtered <code>inspect</code> and <code>step</code> trim 79-entity snapshots down to focused actors, combat state, HUD, lights, and audio events so coding agents catch broken gameplay regressions.</p></article>
<article><span class="feature-index">[ 03 / NATIVE SHIP ]</span><h3>Verify and export to desktop.</h3><p>Verify both sides of a 1-second medal threshold (44-tick ability combo vs 110-tick melee clear) headlessly at 60 Hz, capture frames, and export a standalone desktop executable.</p></article>
</div>
<div class="preview-footer"><a class="text-link" href="${thirdPerson3dGuide}">Third-person 3D starter guide ${icon()}</a><a class="text-link" href="${upgradeGuide}">Upgrade to ${version}</a></div>
</section>
<section class="engine-section" id="engine" aria-labelledby="engine-title"><div class="wrap section"><div class="section-heading"><div><h2 id="engine-title">Inside Kardyn</h2></div><p>Start with a scene and a script. Run headlessly by default, then open a window when you want to play.</p></div>
<div class="feature-layout"><figure class="feature-image">${image('sanctuary','Twilight sanctuary with reflective metal, translucent glass, colonnades, and a skinned guardian.','loading="lazy"')}<figcaption><span>SANCTUARY 3D</span><span>PBR / SHADOWS / SSAO</span></figcaption></figure><div class="feature-copy"><span class="feature-index">[ 01 ]</span><h3>Give your world<br>some atmosphere.</h3><p>A native wgpu renderer with PBR materials, cascaded shadows, image-based lighting, skeletal animation, bloom, and ambient occlusion.</p><a class="text-link" href="${docs}/architecture.md">Explore the renderer ${icon()}</a></div></div>
<div class="capabilities"><article><span class="feature-index">[ 02 ]</span><h3>Two dimensions.<br>One workflow.</h3><p>Box2D v3 for 2D. Jolt Physics 5.7 for 3D. Rigid bodies, character movement, collisions, and raycasts through a shared scripting API.</p><a href="${docs}/architecture.md">Physics & architecture ${icon()}</a></article><article><span class="feature-index">[ 03 ]</span><h3>Code. Run.<br>See it change.</h3><p>TypeScript gameplay on QuickJS-ng, plain-text TOML scenes, and transactional hot reload in a native window. Keep your workflow in your editor.</p><a href="${docsHome}${version}/api/">TypeScript API ${icon()}</a></article><article><span class="feature-index">[ 04 ]</span><h3>Every tick.<br>Testable.</h3><p>A deterministic fixed-timestep core, input replay, headless assertions, offscreen captures, and seven MCP tools for inspecting and driving scenes.</p><a href="${source}/skills/kardyn-mcp-testing/SKILL.md">Testing & MCP guide ${icon()}</a></article></div>
<article class="multiplayer-feature" aria-labelledby="multiplayer-title"><div><p class="eyebrow">FROM v0.17.0 / NATIVE MULTIPLAYER</p><h3 id="multiplayer-title">Race a friend.<br>Or race the bot.</h3></div><div><p>Sparkshift Crystal Race brings two-player racing, local bots, dedicated servers and reconnect support to the desktop archives. Build native sessions for two to eight players with authoritative snapshots and a TypeScript network bridge.</p><div class="inline-links"><a href="${docsHome}${version}/guides/multiplayer">Native multiplayer guide ${icon()}</a><a href="${docs}/${version}.md">${version} release notes ${icon()}</a></div><p class="micro">Use matching builds on a trusted private LAN. The live Sparkshift maze demo above remains single-player.</p></div></article>
<div class="release-feature"><div class="release-feature-copy"><p class="eyebrow">FROM v0.16.0</p><h3>Hear the mix as you play.</h3><p>Pause a game, turn down the music and test each sound effect. Build native settings menus with sliders, remappable controls and localized text.</p><div class="inline-links"><a href="${docsHome}v0.16.0/guides/soundcheck">Soundcheck ${icon()}</a><a href="${docsHome}v0.16.0/guides/audio-mixing">Audio mixing ${icon()}</a><a href="${docsHome}v0.16.0/guides/menu-controls">Menus ${icon()}</a><a href="${docsHome}v0.16.0/guides/input-profiles">Input profiles ${icon()}</a></div><p class="micro">Try the listener profile in the desktop archive to switch languages, enable captions and adjust contrast.</p></div><figure>${image('soundcheck','Soundcheck mixer with master, music and effects sliders and Bass selected.','loading="lazy"')}<figcaption>SOUNDCHECK / NATIVE DESKTOP EXAMPLE</figcaption></figure></div></div></section>
<section id="download" class="section wrap download-section" aria-labelledby="download-title"><div class="section-heading"><div><a class="release-link" href="${release}">${version} / STABLE <span class="release-detail">${releaseDetail}</span> ${icon()}</a><h2 id="download-title">Download Kardyn</h2></div><p>Get stable Kardyn ${version}.<br>Native archives include the CLI, examples, SDK, and offline guides.</p></div>
<div class="download-grid">${platforms.map(p=>`<article class="download-card"><span class="platform-icon" aria-hidden="true">${p.id==='windows'?'⊞':p.id.startsWith('mac')?'⌘':'$'}</span><h3>${p.name}</h3><p>${p.architecture} <span>/ ${p.extension.toUpperCase()}</span></p><a class="button" href="${archive(p)}" aria-label="Download Kardyn ${version} for ${p.name} ${p.architecture}">Download <span>${p.size}</span>${icon('download')}</a><a class="checksum" href="${archive(p)}.sha256">SHA-256 checksum ${icon()}</a></article>`).join('')}</div>
<div class="install-layout"><div><h3>Prefer the terminal?</h3><p>The installer downloads the CLI only.<br>Use a native archive above for the examples and SDK.</p><a class="text-link" href="${release}">All release files & signatures ${icon()}</a></div><div class="terminal"><div class="terminal-header"><span>INSTALL / ${version}</span><label for="install-platform" hidden>Platform <select id="install-platform"><option value="unix">Linux / macOS</option><option value="windows">Windows PowerShell</option></select></label></div><div class="command-row"><code id="install-command">${escape(install.unix)}</code><button class="copy-button" type="button" data-copy="install-command" hidden>Copy</button></div><details class="windows-fallback"><summary>Windows PowerShell command</summary><code>${escape(install.windows)}</code></details><p class="terminal-label">THEN MAKE SOMETHING</p><pre><code><span>kardyn</span> init my-game --template third-person-3d
<span>kardyn</span> test --headless my-game/scene.toml --replay my-game/abilities.json
<span>kardyn</span> run my-game/scene.toml --window</code></pre></div></div>
<p class="section-note">Native rendering needs Vulkan, Metal, or Direct3D 12. Linux ARM64 has no prebuilt archive in this release. The <a href="${repository}/releases/download/${version}/kardyn-${version}-wasm32.tar.gz">WASM runtime</a> includes the browser player and web assets for Crystal Race. Serve its web directory over HTTP with JavaScript MIME types for .js and .mjs files. The native archive supplies the host executable. <a href="${docs}/fingerprints-and-telemetry.md">Development CLI telemetry & opt-out ${icon()}</a></p><p id="copy-status" class="sr-only" role="status" aria-live="polite"></p></section>
<section class="guides-section wrap" aria-labelledby="guides-title"><div><p class="eyebrow"><span class="section-number">04 /</span> KEEP GOING</p><h2 id="guides-title">A clear path<br>from here.</h2></div><div class="guide-list"><a href="${docsHome}${version}/guides/quickstart"><span><strong>Your first scene</strong><small>Install, scaffold, and run a game.</small></span>${icon()}</a><a href="${relayGuide}"><span><strong>Build Relay Garden</strong><small>Make a top-down game with movement and scoring.</small></span>${icon()}</a><a href="${docs}/game-systems.md"><span><strong>Build the gameplay</strong><small>Input, audio, preferences, and game systems.</small></span>${icon()}</a><a href="${source}/skills/kardyn-game-dev/SKILL.md"><span><strong>Build with coding agents</strong><small>Scene development, visual checks, and packaging.</small></span>${icon()}</a><a href="${docsHome}${version}/"><span><strong>All developer guides</strong><small>Version-pinned documentation for ${version}.</small></span>${icon()}</a></div></section>
<section id="road-to-1-0" class="guide-preview wrap" aria-labelledby="roadmap-title">
${roadmap()}
${previewFooter(record, version)}
</section>
<section id="browser-player" class="browser-preview wrap" aria-labelledby="browser-player-title">
<div class="preview-heading"><div><p class="eyebrow">FROM v0.18.0 / BROWSER PLAYER</p><h2 id="browser-player-title">More of your game.<br>In the browser.</h2></div><p>The ${version} browser player can animate a rig, carry items between scenes and join a desktop match. Download the browser assets and a matching native host to try Crystal Race.</p></div>
<div class="preview-grid"><article><span class="feature-index">[ RENDER ]</span><h3>Meshes in motion.</h3><p>Play skeletal animations with WebGPU, WebGL or Canvas fallbacks. Browser physics uses a separate JavaScript solver. Mesh colliders use bounds and continuous collision detection uses bounded substeps, so contacts and trajectories can differ from native Box2D and Jolt.</p></article><article><span class="feature-index">[ PLAY ]</span><h3>Keep the world going.</h3><p>Carry inventory and player state into the next scene. The browser player stages saves and settings until the new scene finishes loading.</p></article><article><span class="feature-index">[ CONNECT ]</span><h3>A shared race.</h3><p>Sparkshift Crystal Race connects over WebSocket to a native host. Use web/sparkshift.html and the web assets in the wasm32 archive with the matching Crystal Race executable from a native archive. This two-player race is separate from the hosted single-player Sparkshift maze. Keep the opt-in listener on loopback or a trusted private network.</p></article></div>
<div class="preview-footer"><p>Verified on AMD RDNA 2 (Chrome WebGPU and WebGL) and Apple M3 Pro (Chrome and Safari 26.6.2 WebGPU and WebGL). Firefox Canvas fallback and Safari file-backed WAV decoding passed. Sparkshift crossplay ran from Linux to macOS on separate machines over Tailscale. Audible speaker checks, graphical Firefox with hardware WebGL and mobile verification remain pending. JavaScript physics remains an approximation.</p><a class="text-link" href="${browserGuide}">Browser player guide ${icon()}</a><a class="text-link" href="${upgradeGuide}">Upgrade to ${version} ${icon()}</a></div>
</section>
<div class="more-guides wrap">
<details class="more-guide"><summary>Relay Garden and project validation</summary>
<section id="workflow-preview" class="guide-preview" aria-labelledby="workflow-title">
<div class="preview-heading"><div><p class="eyebrow">FROM v0.19.0 / DEVELOPER WORKFLOW</p><h2 id="workflow-title">Relay Garden workflow</h2></div>
<p>Clone Relay Garden or scaffold a new project. Follow the game from its first scene to a desktop package and a browser build.</p></div>
<div class="preview-grid">
<article><span class="feature-index">[ 01 / VALIDATE ]</span><h3>Find the broken reference.</h3><p>Run <code>kardyn validate</code> to trace broken assets back to the scenes, prefabs, meshes and script imports that reference them.</p></article>
<article><span class="feature-index">[ 02 / TEST ]</span><h3>Replay the same run.</h3><p>Run a headless replay after each change. Check that the same inputs still move the player to the right spot and produce the expected score.</p></article>
<article><span class="feature-index">[ 03 / EXPORT ]</span><h3>Keep the last good build.</h3><p>Verify the desktop package and its executable. For browser and native exports, <code>--force</code> stages the replacement separately. If the export fails, the last working build stays intact.</p></article>
</div>
<div class="preview-footer"><a class="text-link" href="${upgradeGuide}">Upgrade to ${version}</a><a class="text-link" href="${relayGuide}">Build Relay Garden</a><a class="text-link" href="${validationGuide}">Validate your project</a></div>
</section>
</details>
<details class="more-guide"><summary>Signal Drift and browser multiplayer</summary>
<section id="v020-preview" class="guide-preview" aria-labelledby="v020-title">
<div class="preview-heading"><div><p class="eyebrow">FROM v0.20.0 / SIGNAL DRIFT</p><h2 id="v020-title">From title screen<br>to rematch.</h2></div>
<p>Signal Drift brings a full arcade round to desktop and web. The ${version} browser player also adds synthesized cues, physics joints and multiplayer for your own game scripts.</p></div>
<div class="preview-grid">
<article><span class="feature-index">[ 01 / PLAY ]</span><h3>Signal Drift.</h3><p>This original multi-scene vertical slice starts at the title screen. Adjust settings, enter the arcade arena, open the pause menu, load a save or start a rematch.</p></article>
<article><span class="feature-index">[ 02 / SIMULATE ]</span><h3>Sound and motion.</h3><p>The browser player uses Web Audio to synthesize <code>frequency_hz</code> cues. Its physics solver supports <code>revolute</code>, <code>fixed</code> and <code>distance</code> joints.</p></article>
<article><span class="feature-index">[ 03 / CONNECT ]</span><h3>Browser multiplayer.</h3><p>In standard web exports, adding <code>?ws=...</code> to the URL connects your game scripts to <code>kardyn host</code> through <code>world.network</code>.</p></article>
</div>
<div class="preview-footer"><a class="text-link" href="${signalDriftDemo}">Play Signal Drift ${icon()}</a><a class="text-link" href="${upgradeGuide}">Upgrade to ${version}</a><a class="text-link" href="${browserGuide}">Browser player guide</a><a class="text-link" href="${networkScriptingGuide}">Hosted script sessions</a></div>
</section>
</details>
<details class="more-guide"><summary>Controller input, audio and Relay Arena</summary>
<section id="v021-preview" class="guide-preview" aria-labelledby="v021-title">
<div class="preview-heading"><div><p class="eyebrow">FROM v0.21.0 / RELAY ARENA</p><h2 id="v021-title">Controllers, streaming<br>and four-player play.</h2></div>
<p>Kardyn v0.21.0 added a native macOS gamepad backend, streamed browser WAV playback and a four-player scripted arena.</p></div>
<div class="preview-grid">
<article><span class="feature-index">[ 01 / INPUT ]</span><h3>macOS IOKit HID.</h3><p>A native macOS IOKit HID controller backend brings desktop controller support to macOS.</p></article>
<article><span class="feature-index">[ 02 / AUDIO ]</span><h3>Browser WAV streaming.</h3><p>The browser player streams PCM WAV audio using <code>stream = true</code> over bounded HTTP Range requests.</p></article>
<article><span class="feature-index">[ 03 / MULTIPLAYER ]</span><h3>Four-player Relay Arena.</h3><p>Relay Arena provides a four-player scripted multiplayer example over <code>kardyn host --players 4</code> and <code>?ws=</code>.</p></article>
</div>
<div class="preview-footer"><a class="text-link" href="${upgradeGuide}">Upgrade to ${version}</a><a class="text-link" href="${relayArenaGuide}">Relay Arena guide</a><a class="text-link" href="${inputProfilesGuide}">Input profiles guide</a><a class="text-link" href="${audioStreamingGuide}">Audio streaming guide</a></div>
</section>
</details>
<details class="more-guide"><summary>Scaffold the Signal Drift starter</summary>
<section id="v022-preview" class="guide-preview" aria-labelledby="v022-title">
<div class="preview-heading"><div><p class="eyebrow">FROM v0.22.0 / SIGNAL DRIFT STARTER</p><h2 id="v022-title">Signal Drift<br>in a few seconds.</h2></div>
<p>Kardyn v0.22.0 added the Signal Drift starter template so you can scaffold, verify, and export a playable three-scene game in a few seconds.</p></div>
<div class="preview-grid">
<article><span class="feature-index">[ 01 / SCAFFOLD ]</span><h3>Start from a playable slice.</h3><p>Run <code>kardyn init my-game --template signal-drift</code> to scaffold a multi-scene arcade project with title, settings, pause and rematch flows.</p></article>
<article><span class="feature-index">[ 02 / CUSTOMIZE ]</span><h3>Edit scenes and scripts.</h3><p>Tune ship speed, dash feel, patrol drones, scoring and arena layout in plain TypeScript and TOML scenes with headless checks.</p></article>
<article><span class="feature-index">[ 03 / EXPORT ]</span><h3>Ship to the browser.</h3><p>Validate assets, verify deterministic replays, and export a playable web build in a few seconds.</p></article>
</div>
<div class="preview-footer"><a class="text-link" href="${makeSignalDriftGuide}">Signal Drift in a few seconds ${icon()}</a><a class="text-link" href="${upgradeGuide}">Upgrade to ${version}</a><a class="text-link" href="${signalDriftGuide}">Signal Drift guide</a></div>
</section>
</details>
</div>
<section id="license" class="license-section wrap"><h2>Build freely. Know the terms.</h2><p>Kardyn is source-available under the Kardyn Community License v1.0. You can build and sell games for free; your game code and assets stay yours. Commercial games using a modified engine require submitting the engine changes and signing the CLA before distribution or monetization. Standalone engine redistribution and rebranding are restricted.</p><div class="inline-links"><a href="${source}/LICENSE">Read the license ${icon()}</a><a href="${source}/COMMERCIAL-USE.md">Commercial use ${icon()}</a></div></section>
</main>
<footer class="wrap footer"><a class="brand" href="#" aria-label="Kardyn home">${logo}</a><p>The agent-first game engine.</p><nav aria-label="Footer navigation"><a href="${repository}">Source ${icon()}</a><a href="${docsHome}">Docs ${icon()}</a><a href="${release}">${version} ${icon()}</a><a href="./asset-notices.txt">Asset notices</a></nav></footer>
<script type="module" src="./src/main.js"></script>
</body></html>`; }
