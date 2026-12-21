"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Person = { id: string; full_name: string | null; username: string };
type Community = { id: string; name: string };

export default function FollowingBar() {
  const [people, setPeople] = useState<Person[]>([]);
  const [communities, setCommunities] = useState<Community[]>([]);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) return;
      supabase
        .from("follows")
        .select("person:profiles!follows_followee_id_fkey(id, full_name, username)")
        .eq("follower_id", data.user.id)
        .then(({ data: rows }) =>
          setPeople(((rows ?? []) as unknown as { person: Person }[]).map((r) => r.person))
        );
      supabase
        .from("community_members")
        .select("community:communities(id, name)")
        .eq("user_id", data.user.id)
        .then(({ data: rows }) =>
          setCommunities(((rows ?? []) as unknown as { community: Community }[]).map((r) => r.community))
        );
    });
  }, []);

  const chip = "rounded-full bg-blue-50 px-3 py-1 text-xs hover:bg-blue-100";

  return (
    <div className="space-y-3 rounded-xl border bg-white p-4 text-sm">
      <div>
        <h3 className="mb-2 font-bold">People you follow</h3>
        <div className="flex flex-wrap gap-2">
          {people.map((p) => (
            <Link key={p.id} href={`/u/${p.username}`} className={chip}>{p.full_name || p.username}</Link>
          ))}
          {people.length === 0 && <span className="text-slate-500">Nobody yet. Find people in Explore.</span>}
        </div>
      </div>
      <div>
        <h3 className="mb-2 font-bold">Your communities</h3>
        <div className="flex flex-wrap gap-2">
          {communities.map((c) => (
            <Link key={c.id} href={`/communities/${c.id}`} className={chip}>{c.name}</Link>
          ))}
          {communities.length === 0 && <span className="text-slate-500">None yet. Join one in Communities.</span>}
        </div>
      </div>
    </div>
  );
}