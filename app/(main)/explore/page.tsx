"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FlaskConical, HelpCircle, Lightbulb, Search } from "lucide-react";
import LiveFeed from "@/components/LiveFeed";
import { createClient } from "@/lib/supabase/client";

type Person = { id: string; full_name: string | null; username: string };

const categories = [
  { label: "Discoveries", value: "Discovery", Icon: Lightbulb, color: "text-amber-500" },
  { label: "Experiments", value: "Experiment", Icon: FlaskConical, color: "text-green-600" },
  { label: "Questions", value: "Question", Icon: HelpCircle, color: "text-violet-600" },
];

export default function ExplorePage() {
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [people, setPeople] = useState<Person[]>([]);

  useEffect(() => {
    const term = search.replace(/[,()%*_"\\]/g, " ").trim();
    if (term.length < 2) {
      setPeople([]);
      return;
    }
    let current = true;
    createClient()
      .from("profiles")
      .select("id, full_name, username")
      .or(`username.ilike.%${term}%,full_name.ilike.%${term}%`)
      .limit(8)
      .then(({ data }) => {
        if (current) setPeople(data ?? []);
      });
    return () => {
      current = false;
    };
  }, [search]);

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="text-3xl font-extrabold">Explore Curiosity</h1>
        <p className="text-slate-500">Discover people, experiments, questions and ideas.</p>
      </div>
      <label className="flex items-center gap-2 rounded-full border bg-white px-4 py-3">
        <Search size={18} className="text-slate-400" />
        <input value={search} onChange={(e) => setSearch(e.target.value)}
          placeholder="Search people or posts..." className="w-full bg-transparent outline-none" />
      </label>

      {people.length > 0 && (
        <section className="rounded-xl border bg-white p-4">
          <h2 className="mb-2 font-bold">People</h2>
          <ul className="divide-y">
            {people.map((p) => (
              <li key={p.id}>
                <Link href={`/u/${p.username}`} className="block py-3 text-sm hover:bg-slate-50">
                  <b>{p.full_name || "New member"}</b> <span className="text-slate-500">@{p.username}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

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