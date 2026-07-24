import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      // Forward /n8n-webhook/* → http://localhost:5678/webhook/*
      // This avoids CORS — the browser sees a same-origin request.
      "/n8n-webhook-test": {
        target: "http://localhost:5678",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/n8n-webhook-test/, "/webhook-test"),
      },
      "/n8n-webhook": {
        target: "http://localhost:5678",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/n8n-webhook/, "/webhook"),
      },
      // Forward /n8n-api/* → http://localhost:5678/api/v1/*
      // Used to poll workflow execution status
      "/n8n-api": {
        target: "http://localhost:5678",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/n8n-api/, "/api/v1"),
      },
      // Forward /n8n-rest/* → http://localhost:5678/rest/*
      // Used to update n8n credentials (Gemini API key, etc.)
      "/n8n-rest": {
        target: "http://localhost:5678",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/n8n-rest/, "/rest"),
      },
    },
  },
});
