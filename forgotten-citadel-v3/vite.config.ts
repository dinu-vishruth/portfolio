import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: { target: 'es2022' },
  plugins: [{
    name: 'preload-game-canvas',
    apply: 'build',
    transformIndexHtml(_html, { bundle }) {
      // Fetch the engine with the UI, but don't block the portfolio on execution.
      const game = Object.values(bundle ?? {}).find(chunk => chunk.type === 'chunk' && chunk.name === 'GameCanvas');
      return game ? [{ tag: 'link', attrs: { rel: 'modulepreload', crossorigin: '', href: './' + game.fileName } }] : [];
    },
  }],
});
