import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.zakrya.kingdomofgems",
  appName: "مملكة الجواهر",
  webDir: "dist",
  bundledWebRuntime: false,
  // Production APK loads the game from Render so web-game updates arrive
  // automatically without asking players to install a new APK.
  // Keep the HTTPS origin stable; deploy web changes to this service.
  server: {
    url: "https://kingdom-of-gems.onrender.com",
    cleartext: false,
  },
  android: {
    allowMixedContent: false,
  },
};

export default config;
