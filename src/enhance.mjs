import { install } from './release.mjs';

export function enhance(document, navigator) {
  const select = document.getElementById('install-platform');
  const command = document.getElementById('install-command');
  document.querySelector('[for="install-platform"]').hidden = false;
  select.addEventListener('change', () => {
    command.textContent = install[select.value] || install.unix;
  });
  document.querySelector('.windows-fallback').hidden = true;
  if (navigator.clipboard?.writeText) {
    for (const button of document.querySelectorAll('[data-copy]')) {
      button.hidden = false;
      button.addEventListener('click', async () => {
        const text = document.getElementById(button.dataset.copy).textContent;
        try {
          await navigator.clipboard.writeText(text);
          document.getElementById('copy-status').textContent = 'Install command copied.';
          button.textContent = 'Copied';
          setTimeout(() => { button.textContent = 'Copy'; }, 2000);
        } catch {
          document.getElementById('copy-status').textContent = 'Copy was blocked. Select the command and copy it manually.';
        }
      });
    }
  }
}

export function enhanceDemos(document) {
  const group = document.querySelector('.game-filter');
  const buttons = group.querySelectorAll('button');
  const cards = document.querySelectorAll('.demo-card');
  group.hidden = false;
  for (const button of buttons) {
    button.addEventListener('click', () => {
      const filter = button.dataset.filter;
      let count = 0;
      for (const card of cards) {
        card.hidden = filter !== 'all' && card.dataset.dimension !== filter;
        if (!card.hidden) count++;
      }
      for (const option of buttons) option.setAttribute('aria-pressed', String(option === button));
      document.getElementById('demo-count').textContent = `Showing ${count} games.`;
    });
  }
}
