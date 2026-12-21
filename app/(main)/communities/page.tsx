"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Search, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Community = {
  id: string;
  name: string;
  members: { count: number }[];
  mine: { user_id: string }[];
};

export default function CommunitiesPage() {
  const [list, setList] = useState<Community[]>([]);
  const [userId, setUserId] = useState("");
  const [query, setQuery] = useState("");
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    setUserId(user?.id ?? "");

    let request = supabase
      .from("communities")
      .select("id, name, members:community_members(count), mine:community_members(user_id)")
      .order("name");
    if (user) request = request.eq("mine.user_id", user.id);

    const { data, error } = await request;
    if (error) return setMessage(error.message);
    setList(data as unknown as Community[]);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const joined = (c: Community) => Boolean(userId) && c.mine.length > 0;

  async function toggle(c: Community) {
    if (!userId) return setMessage("Please log in to join.");
    const table = createClient().from("community_members");
    const { error } = joined(c)
      ? await table.delete().eq("community_id", c.id).eq("user_id", userId)
      : await table.insert({ community_id: c.id });
    setMessage(error ? error.message : "");
    load();
  }

  async function create(e: React.FormEvent) {
    e.preventDefault();
    const supabase = createClient();
    const { data, error } = await supabase
      .from("communities")
      .insert({ name: name.trim() })
      .select("id")
      .single();
    if (error) {
      return setMessage(error.code === "23505" ? "That community already exists." : error.message);
    }
    const joinResult = await supabase.from("community_members").insert({ community_id: data.id });
    setMessage(joinResult.error?.message ?? "");
    setName("");
    load();
  }

  const results = list.filter((c) => c.name.toLowerCase().includes(query.toLowerCase()));
  const groups = [
    { title: "My Communities", items: results.filter(joined) },
    { title: "Discover More Communities", items: results.filter((c) => !joined(c)) },
  ];

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <h1 className="text-2xl font-bold">Communities</h1>

      <label className="flex items-center gap-2 rounded-full border bg-white px-4 py-3">
        <Search size={18} className="text-slate-400" />
        <input value={query} onChange={(e) => setQuery(e.target.value)}
          placeholder="Search communities..." className="w-full bg-transparent outline-none" />
      </label>

      <form onSubmit={create} className="flex gap-2">
        <input required minLength={3} maxLength={60} value={name} onChange={(e) => setName(e.target.value)}
          aria-label="New community name" placeholder="Name a new community"
          className="min-w-0 flex-1 rounded-lg border bg-white px-3 py-2 text-sm" />
        <button className="rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white">Create</button>
      </form>
      {message && <p role="alert" className="text-sm text-red-600">{message}</p>}

      {groups.map((group) => (
        <section key={group.title} className="rounded-xl border bg-white p-4">
          <h2 className="font-bold">{group.title}</h2>
          {group.items.map((c) => (
            <div key={c.id} className="mt-4 flex items-center gap-3">
              <span className="rounded-full bg-blue-100 p-2 text-blue-700"><Users size={20} /></span>
              <div className="min-w-0 flex-1">
                <Link href={`/communities/${c.id}`} className="block break-words text-sm font-bold hover:text-blue-600">{c.name}</Link>
                <p className="text-xs text-slate-500">
                  {c.members[0]?.count ?? 0} {c.members[0]?.count === 1 ? "member" : "members"}
                </p>
              </div>
              <button onClick={() => toggle(c)}
                className={`rounded-full px-4 py-1.5 text-sm font-semibold ${joined(c) ? "border" : "bg-blue-600 text-white"}`}>
                {joined(c) ? "Leave" : "Join"}
              </button>
            </div>
          ))}
          {group.items.length === 0 && <p className="mt-3 text-sm text-slate-500">Nothing to show.</p>}
        </section>
      ))}
    </div>
  );
}