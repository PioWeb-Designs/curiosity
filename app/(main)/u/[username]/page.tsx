"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import Avatar, { publicImage } from "@/components/Avatar";
import FollowStats from "@/components/FollowStats";
import LiveFeed from "@/components/LiveFeed";
import { createClient } from "@/lib/supabase/client";

type Profile = {
  id: string;
  full_name: string | null;
  username: string;
  bio: string | null;
  created_at: string;
  avatar_path: string | null;
  cover_path: string | null;
};

function PersonContent() {
  const { username } = useParams<{ username: string }>();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [me, setMe] = useState("");
  const [isFollowing, setIsFollowing] = useState(false);
  const [message, setMessage] = useState("Loading...");

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      setMe(user?.id ?? "");

      const { data, error } = await supabase
        .from("profiles")
        .select("id, full_name, username, bio, created_at, avatar_path, cover_path")
        .eq("username", username)
        .maybeSingle();
      if (error) return setMessage(error.message);
      if (!data) return setMessage("This person was not found.");
      setProfile(data);
      setMessage("");

      if (user && user.id !== data.id) {
        const { data: row } = await supabase
          .from("follows")
          .select("followee_id")
          .eq("follower_id", user.id)
          .eq("followee_id", data.id)
          .maybeSingle();
        setIsFollowing(Boolean(row));
      }
    }
    load();
  }, [username]);

  async function toggleFollow() {
    if (!profile) return;
    const table = createClient().from("follows");
    const { error } = isFollowing
      ? await table.delete().eq("followee_id", profile.id).eq("follower_id", me)
      : await table.insert({ followee_id: profile.id });
    if (error) return setMessage(error.message);
    setIsFollowing(!isFollowing);
  }

  if (!profile) return <p>{message}</p>;

  const name = profile.full_name || "New member";
  const joined = new Date(profile.created_at).toLocaleDateString("en-GB", { month: "short", year: "numeric" });
  const cover = publicImage(profile.cover_path);

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <section className="overflow-hidden rounded-xl border bg-white">
        <div className="h-40 bg-blue-900 bg-cover bg-center"
          style={cover ? { backgroundImage: `url('${cover}')` } : undefined} />
        <div className="p-4">
          <div className="-mt-16 w-fit">
            <Avatar name={name} path={profile.avatar_path} />
          </div>
          <h1 className="mt-2 text-2xl font-bold">{name}</h1>
          <p className="break-all text-sm text-slate-500">@{profile.username}</p>
          <p className="mt-2 text-sm">{profile.bio || "No bio yet."}</p>
          <p className="mb-3 mt-2 text-sm text-slate-500">Joined {joined}</p>
          {message && <p role="alert" className="mb-2 text-sm text-red-600">{message}</p>}
          <FollowStats key={String(isFollowing)} userId={profile.id} />
          {me && me !== profile.id && (
            <div className="flex gap-2">
              <button onClick={toggleFollow}
                className={`rounded-full px-5 py-2 text-sm font-semibold ${isFollowing ? "border" : "bg-blue-600 text-white"}`}>
                {isFollowing ? "Following" : "Follow"}
              </button>
              <Link href={`/messages?to=${profile.username}`}
                className="rounded-full border px-5 py-2 text-sm font-semibold">
                Message
              </Link>
            </div>
          )}
          {me && me === profile.id && (
            <Link href="/profile" className="text-sm font-semibold text-blue-600 underline">This is you. Edit your profile</Link>
          )}
        </div>
      </section>
      <h2 className="text-lg font-bold">Posts</h2>
      <LiveFeed authorId={profile.id} />
    </div>
  );
}

export default function PersonPage() {
  return (
    <Suspense fallback={<p>Loading...</p>}>
      <PersonContent />
    </Suspense>
  );
}