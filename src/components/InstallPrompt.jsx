"use client";

import { useEffect, useState } from "react";

export default function InstallPrompt() {
  const [promptEvent, setPromptEvent] = useState(null);
  const [visible, setVisible] = useState(false);
  const [help, setHelp] = useState(false);
  const [ios, setIos] = useState(false);

  useEffect(() => {
    const installed = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
    const dismissed = localStorage.getItem("partner-install-dismissed") === "true";
    const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
    setIos(isIOS);
    if (!installed && !dismissed && isIOS) setVisible(true);

    const onInstallPrompt = (event) => {
      event.preventDefault();
      setPromptEvent(event);
      if (!installed && !dismissed) setVisible(true);
    };
    const onInstalled = () => { setVisible(false); setPromptEvent(null); };
    window.addEventListener("beforeinstallprompt", onInstallPrompt);
    window.addEventListener("appinstalled", onInstalled);
    let registerWorker;
    if ("serviceWorker" in navigator) {
      registerWorker = () => navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {});
      if (document.readyState === "complete") registerWorker();
      else window.addEventListener("load", registerWorker, { once: true });
    }
    return () => {
      window.removeEventListener("beforeinstallprompt", onInstallPrompt);
      window.removeEventListener("appinstalled", onInstalled);
      if (registerWorker) window.removeEventListener("load", registerWorker);
    };
  }, []);

  if (!visible) return null;
  const dismiss = () => { localStorage.setItem("partner-install-dismissed", "true"); setVisible(false); };
  const install = async () => {
    if (help) { dismiss(); return; }
    if (!promptEvent) { setHelp(true); return; }
    await promptEvent.prompt();
    const choice = await promptEvent.userChoice;
    setPromptEvent(null);
    if (choice.outcome === "accepted") setVisible(false);
    else { localStorage.setItem("partner-install-dismissed", "true"); setHelp(true); }
  };

  return (
    <aside className="fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+5.5rem)] z-[80] mx-auto max-w-md rounded-2xl border border-green-100 bg-white p-4 text-gray-900 shadow-xl sm:bottom-[calc(env(safe-area-inset-bottom)+1.25rem)]">
      <div className="flex items-start gap-3">
        <img src="/icons/partner-192.png" alt="" className="h-11 w-11 rounded-xl" />
        <div className="min-w-0 flex-1">
          <p className="font-semibold">Install BhajiWala Partner</p>
          <p className="mt-0.5 text-sm text-gray-600">Keep the partner dashboard one tap away.</p>
          {help && <p className="mt-2 text-sm text-gray-600">{ios ? "In Safari, tap Share, then Add to Home Screen." : "Open your browser menu and choose Install app or Add to Home screen."}</p>}
        </div>
        <button type="button" onClick={dismiss} aria-label="Dismiss install suggestion" className="rounded-lg px-2 text-gray-400">×</button>
      </div>
      <div className="mt-3 flex justify-end gap-2">
        <button type="button" onClick={dismiss} className="rounded-xl px-3 py-2 text-sm font-medium text-gray-600">Not now</button>
        <button type="button" onClick={install} className="rounded-xl bg-green-700 px-4 py-2 text-sm font-semibold text-white">{help ? "Got it" : "Install"}</button>
      </div>
    </aside>
  );
}


