"use client";

import { useState } from "react";
import { FlaskConical, HelpCircle, Lightbulb, Search } from "lucide-react";
import LiveFeed from "@/components/LiveFeed";

const categories = [
  { label: "Discoveries", value: "Discovery", Icon: Lightbulb, color: "text-amber-500" },
  { label: "Experiments", value: "Experiment", Icon: FlaskConical, color: "text-green-600" },
  { label: "Questions", value: "Question", Icon: HelpCircle, color: "text-violet-600" },
];

export default function ExplorePage() {
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="text-3xl font-extrabold">Explore Curiosity</h1>
        <p className="text-slate-500">Discover experiments, questions and ideas.</p>
      </div>
      <label className="flex items-center gap-2 rounded-full border bg-white px-4 py-3">
        <Search size={18} className="text-slate-400" />
        <input value={search} onChange={(e) => setSearch(e.target.value)}
          placeholder="What are you curious about?" className="w-full bg-transparent outline-none" />
      </label>
      <div className="grid grid-cols-3 gap-3">
        {categories.map(({ label, value, Icon, color }) => (
          <button key={value} onClick={() => setType(type === value ? "" : value)} aria-pressed={type === value}
            className={`flex flex-col items-center gap-2 rounded-xl border p-4 text-xs font-bold ${type === value ? "border-blue-600 bg-blue-50" : "bg-white"}`}>
            <Icon className={color} size={28} /> {label}
          </button>
        ))}
      </div>
      <LiveFeed search={search} type={type} />
    </div>
  );
}