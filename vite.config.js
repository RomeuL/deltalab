import { defineConfig } from 'vite';

// Lets the dev and preview servers be shared through ngrok tunnels; the leading dot
// accepts any subdomain, since ngrok assigns a new one on each session.
const TUNNEL_HOSTS = ['.ngrok-free.app'];

export default defineConfig({
  base: './',
  server: {
    allowedHosts: TUNNEL_HOSTS,
  },
  preview: {
    allowedHosts: TUNNEL_HOSTS,
  },
  test: {
    include: ['tests/unit/**/*.test.js'],
  },
});
