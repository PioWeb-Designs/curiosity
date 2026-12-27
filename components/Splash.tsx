"use client";

import { useEffect, useState } from "react";

function AtomMark() {
  return (
    <svg viewBox="0 0 100 100" className="h-28 w-28 drop-shadow-[0_0_24px_rgba(51,160,255,0.7)]" aria-hidden>
      <defs>
        <linearGradient id="splash-gradient" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3b82ff" />
          <stop offset="1" stopColor="#33d0ff" />
        </linearGradient>
      </defs>
      <g fill="none" stroke="url(#splash-gradient)" strokeWidth="6" transform="translate(50 50)">
        <ellipse rx="40" ry="16" transform="rotate(45)" />
        <ellipse rx="40" ry="16" transform="rotate(-45)" />
      </g>
      <circle cx="50" cy="50" r="7" fill="#7fd0ff" />
    </svg>
  );
}

export default function Splash() {
  const [phase, setPhase] = useState<"show" | "fade" | "gone">("show");
  const [forced, setForced] = useState(false);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).has("splash")) setForced(true);
    const fade = setTimeout(() => setPhase("fade"), 1400);
    const gone = setTimeout(() => setPhase("gone"), 1800);
    return () => {
      clearTimeout(fade);
      clearTimeout(gone);
    };
  }, []);

  if (phase === "gone") return null;

  return (
    <div
      role="status"
      aria-label="Loading Curiosity"
      className={`splash fixed inset-0 z-[100] flex-col items-center justify-center gap-3 text-white ${forced ? "splash-forced" : ""} ${phase === "fade" ? "splash-fade" : ""}`}
      style={{
        background:
          "radial-gradient(circle at 0% 0%, rgba(30,100,255,0.5), transparent 42%), radial-gradient(circle at 100% 100%, rgba(30,100,255,0.5), transparent 46%), #050c30",
      }}
    >
      <AtomMark />
      <p className="text-5xl font-extrabold tracking-tight">Curiosity</p>
      <p className="text-base text-blue-100/80">A community for curious minds.</p>
      <div className="mt-10 h-10 w-10 animate-spin rounded-full border-4 border-white/15 border-t-blue-400" />
    </div>
  );
}