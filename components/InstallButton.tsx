"use client";

import { useEffect, useState } from "react";
import { Download } from "lucide-react";

type InstallEvent = Event & { prompt: () => Promise<void> };

export default function InstallButton() {
  const [event, setEvent] = useState<InstallEvent | null>(null);
  const [ios, setIos] = useState(false);
  const [help, setHelp] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent) && !standalone);

    const save = (e: Event) => {
      e.preventDefault();
      setEvent(e as InstallEvent);
    };
    window.addEventListener("beforeinstallprompt", save);
    return () => window.removeEventListener("beforeinstallprompt", save);
  }, []);

  const style = "flex items-center gap-2 rounded-full border border-white/50 px-6 py-3";

  if (event) {
    return (
      <button onClick={async () => { await event.prompt(); setEvent(null); }} className={style}>
        <Download size={18} /> Install app
      </button>
    );
  }

  if (ios) {
    return (
      <>
        <button onClick={() => setHelp(!help)} aria-expanded={help} className={style}>
          <Download size={18} /> Install on iPhone
        </button>
        {help && (
          <p className="basis-full text-sm text-blue-100">
            In Safari, tap the Share button, then choose Add to Home Screen.
          </p>
        )}
      </>
    );
  }

  return null;
}