"use client";

import { useState } from "react";
import LiveFeed from "@/components/LiveFeed";

const tabs = [
  ["All Saved", ""],
  ["Experiments", "Experiment"],
  ["Discoveries", "Discovery"],
  ["Questions", "Question"],
];

export default function SavedPage() {
  const [type, setType] = useState("");

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h1 className="text-2xl font-bold">Saved</h1>
      <div className="flex flex-wrap gap-2">
        {tabs.map(([label, value]) => (
          <button key={label} onClick={() => setType(value)}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold ${type === value ? "bg-blue-600 text-white" : "border bg-white"}`}>
            {label}
          </button>
        ))}
      </div>
      <LiveFeed savedOnly type={type} />
    </div>
  );
}