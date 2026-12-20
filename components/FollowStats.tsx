"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Person = { id: string; full_name: string | null; username: string };

export default function FollowStats({ userId }: { userId: string }) {
  const [followers, setFollowers] = useState<Person[]>([]);
  const [following, setFollowing] = useState<Person[]>([]);
  const [show, setShow] = useState<"followers" | "following" | "">("");

  useEffect(() => {
    const supabase = createClient();
    const people = (rows: unknown) =>
      ((rows ?? []) as { person: Person }[]).map((row) => row.person);

    supabase
      .from("follows")
      .select("person:profiles!follows_follower_id_fkey(id, full_name, username)")
      .eq("followee_id", userId)
      .then(({ data }) => setFollowers(people(data)));
    supabase
      .from("follows")
      .select("person:profiles!follows_followee_id_fkey(id, full_name, username)")
      .eq("follower_id", userId)
      .then(({ data }) => setFollowing(people(data)));
  }, [userId]);

  const list = show === "followers" ? followers : following;

  return (
    <div className="mb-4">
      <div className="flex gap-6 text-sm">
        <button onClick={() => setShow(show === "followers" ? "" : "followers")} aria-expanded={show === "followers"}>
          <b>{followers.length}</b> Followers
        </button>
        <button onClick={() => setShow(show === "following" ? "" : "following")} aria-expanded={show === "following"}>
          <b>{following.length}</b> Following
        </button>
      </div>
      {show && (
        <ul className="mt-3 divide-y rounded-lg border">
          {list.map((p) => (
            <li key={p.id}>
              <Link href={`/u/${p.username}`} className="block p-3 text-sm hover:bg-slate-50">
                <b>{p.full_name || "New member"}</b> <span className="text-slate-500">@{p.username}</span>
              </Link>
            </li>
          ))}
          {list.length === 0 && <li className="p-3 text-sm text-slate-500">Nobody yet.</li>}
        </ul>
      )}
    </div>
  );
}