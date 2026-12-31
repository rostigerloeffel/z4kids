import { defineConfig } from 'vite';

export default defineConfig({
  // Relative paths so that the build also runs in subdirectories (e.g. itch.io).
  base: './',
  build: {
    // Images stay separate files instead of ending up in the code as data: URLs.
    assetsInlineLimit: 0,
    // Phaser alone exceeds the default limit of 500 kB.
    chunkSizeWarningLimit: 2000,
  },
});
