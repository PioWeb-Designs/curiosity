"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import LiveFeed from "@/components/LiveFeed";
import { createClient } from "@/lib/supabase/client";

function CommunityContent() {
  const { id } = useParams<{ id: string }>();
  const [name, setName] = useState("");
  const [members, setMembers] = useState(0);
  const [me, setMe] = useState("");
  const [joined, setJoined] = useState(false);
  const [message, setMessage] = useState("Loading...");

  const load = useCallback(async () => {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    setMe(user?.id ?? "");

    const { data, error } = await supabase
      .from("communities")
      .select("name, members:community_members(count)")
      .eq("id", id)
      .maybeSingle();
    if (error) return setMessage(error.message);
    if (!data) return setMessage("Community not found.");
    setName(data.name);
    setMembers((data.members as unknown as { count: number }[])[0]?.count ?? 0);
    setMessage("");

    if (user) {
      const { data: row } = await supabase
        .from("community_members")
        .select("user_id")
        .eq("community_id", id)
        .eq("user_id", user.id)
        .maybeSingle();
      setJoined(Boolean(row));
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function toggle() {
    const table = createClient().from("community_members");
    const { error } = joined
      ? await table.delete().eq("community_id", id).eq("user_id", me)
      : await table.insert({ community_id: id });
    if (error) return setMessage(error.message);
    load();
  }

  if (!name) return <p>{message}</p>;

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Link href="/communities" className="text-sm font-semibold text-blue-600">All communities</Link>
      <section className="rounded-xl border bg-white p-4">
        <h1 className="break-words text-2xl font-extrabold">{name}</h1>
        <p className="text-sm text-slate-500">{members} {members === 1 ? "member" : "members"}</p>
        {message && <p role="alert" className="mt-2 text-sm text-red-600">{message}</p>}
        {me ? (
          <button onClick={toggle}
            className={`mt-3 rounded-full px-5 py-2 text-sm font-semibold ${joined ? "border" : "bg-blue-600 text-white"}`}>
            {joined ? "Leave" : "Join"}
          </button>
        ) : (
          <p className="mt-3 text-sm">
            <Link href="/auth/login" className="font-semibold text-blue-600 underline">Log in</Link> to join.
          </p>
        )}
      </section>
      {joined && (
        <p className="text-sm text-slate-500">
          To post here, go to <Link href="/create" className="font-semibold text-blue-600 underline">Create</Link> and
          choose this community in the Post in box.
        </p>
      )}
      <h2 className="text-lg font-bold">Posts</h2>
      <LiveFeed communityId={id} />
    </div>
  );
}

export default function CommunityPage() {
  return (
    <Suspense fallback={<p>Loading...</p>}>
      <CommunityContent />
    </Suspense>
  );
}