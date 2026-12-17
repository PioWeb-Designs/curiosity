"use client";

import { useEffect, useState } from "react";
import { Download } from "lucide-react";

type InstallEvent = Event & { prompt: () => Promise<void> };

export default function InstallButton() {
  const [event, setEvent] = useState<InstallEvent | null>(null);

  useEffect(() => {
    const save = (e: Event) => {
      e.preventDefault();
      setEvent(e as InstallEvent);
    };
    window.addEventListener("beforeinstallprompt", save);
    return () => window.removeEventListener("beforeinstallprompt", save);
  }, []);

  if (!event) return null;

  return (
    <button
      onClick={async () => { await event.prompt(); setEvent(null); }}
      className="flex items-center gap-2 rounded-full border border-white/50 px-6 py-3"
    >
      <Download size={18} /> Install app
    </button>
  );
}