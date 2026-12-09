import type { PaperclipPluginManifestV1 } from "@paperclipai/plugin-sdk";

const manifest: PaperclipPluginManifestV1 = {
  id: "minters.demo-home",
  apiVersion: 1,
  version: "0.1.0",
  displayName: "Demo Home",
  description: "Shows the paperclip-demo home page tiles as a dashboard widget.",
  author: "Himel Nath",
  categories: ["ui"],
  capabilities: ["ui.dashboardWidget.register"],
  entrypoints: {
    worker: "./dist/worker.js",
    ui: "./dist/ui"
  },
  ui: {
    slots: [
      {
        type: "dashboardWidget",
        id: "demo-home-widget",
        displayName: "Demo Home",
        exportName: "DemoHomeWidget"
      }
    ]
  }
};

export default manifest;
