import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";

// Register and quietly check for new game versions in the background.
if ("serviceWorker" in navigator) {
  window.addEventListener("load", async () => {
    try {
      const registration = await navigator.serviceWorker.register("/sw.js", {
        updateViaCache: "none",
      });

      // Ask the browser to check the server for a newer service worker.
      await registration.update().catch(() => undefined);

      // When a new version takes control, reload once to use the new app files.
      let refreshed = false;
      navigator.serviceWorker.addEventListener("controllerchange", () => {
        if (refreshed) return;
        refreshed = true;
        window.location.reload();
      });

      // Recheck quietly when the player returns to the game.
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") {
          registration.update().catch(() => undefined);
        }
      });
      window.addEventListener("focus", () => {
        registration.update().catch(() => undefined);
      });
    } catch (error) {
      console.error("تعذر تشغيل تحديثات اللعبة:", error);
    }
  });
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
