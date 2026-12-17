import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.minimartpos",
  appName: "minimartpos",
  webDir: "out",
  server: {
    url: "https://mimart-pos.vercel.app/",
    cleartext: true,
  },
};

export default config;
