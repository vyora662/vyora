"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Download, Smartphone, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

function getIsStandalone(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    ("standalone" in window.navigator &&
      Boolean((window.navigator as { standalone?: boolean }).standalone))
  );
}

function subscribeStandalone(cb: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const mq = window.matchMedia("(display-mode: standalone)");
  mq.addEventListener("change", cb);
  window.addEventListener("appinstalled", cb);
  return () => {
    mq.removeEventListener("change", cb);
    window.removeEventListener("appinstalled", cb);
  };
}

export function PwaInstall() {
  const isStandalone = useSyncExternalStore(subscribeStandalone, getIsStandalone, () => false);
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [showGuide, setShowGuide] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setDeferred(null);
      setShowGuide(false);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (isStandalone || dismissed) return null;

  const handleInstall = async () => {
    if (deferred) {
      await deferred.prompt();
      const choice = await deferred.userChoice;
      if (choice.outcome === "accepted") {
        setDeferred(null);
      }
      return;
    }
    setShowGuide((prev) => !prev);
  };

  return (
    <div className="fixed bottom-20 right-4 z-30 flex flex-col items-end gap-2 md:bottom-5">
      {showGuide && (
        <div className="w-72 rounded-2xl border border-white/15 bg-surface/95 p-4 text-xs shadow-2xl backdrop-blur-md">
          <div className="flex items-center justify-between gap-2 font-semibold text-white">
            <span className="inline-flex items-center gap-1.5">
              <Smartphone size={14} className="text-accent" />
              Cara Pasang Aplikasi VYORA
            </span>
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              aria-label="Tutup panduan"
              className="text-muted hover:text-white"
            >
              <X size={14} />
            </button>
          </div>
          <ul className="mt-2.5 space-y-1.5 text-muted">
            <li>
              <strong className="text-white">Chrome / Edge PC:</strong> Klik ikon{" "}
              <span className="text-white">Install</span> di ujung kanan address bar, atau menu{" "}
              <span className="text-white">⋮ → Save and share → Install VYORA</span>.
            </li>
            <li>
              <strong className="text-white">Android (Chrome):</strong> Menu{" "}
              <span className="text-white">⋮ → Tambahkan ke layar utama / Install app</span>.
            </li>
            <li>
              <strong className="text-white">iPhone (Safari):</strong> Tombol{" "}
              <span className="text-white">Share → Add to Home Screen</span>.
            </li>
          </ul>
        </div>
      )}

      <div className="flex items-center gap-2 rounded-2xl border border-white/15 bg-surface/95 px-3 py-2.5 shadow-xl backdrop-blur-md">
        <button
          type="button"
          onClick={handleInstall}
          className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-primary to-accent px-4 py-2 text-xs font-semibold text-white transition hover:opacity-90"
        >
          <Download size={14} />
          Unduh App
        </button>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Tutup tombol unduh app"
          className="rounded-full p-1 text-muted hover:text-white"
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
}
