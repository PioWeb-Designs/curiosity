"use client";

import { useEffect, useState } from "react";
import Avatar, { publicImage } from "@/components/Avatar";
import EditProfile from "@/components/EditProfile";
import FollowStats from "@/components/FollowStats";
import LiveFeed from "@/components/LiveFeed";
import { LogoutButton } from "@/components/logout-button";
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

export default function ProfilePage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [message, setMessage] = useState("Loading...");

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return setMessage("Please log in to see your profile.");

      const { data, error } = await supabase
        .from("profiles")
        .select("id, full_name, username, bio, created_at, avatar_path, cover_path")
        .eq("id", user.id)
        .maybeSingle();

      if (error) return setMessage(error.message);
      if (!data) return setMessage("No profile found for this account.");
      setProfile(data);
    }
    load();
  }, []);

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
          <FollowStats userId={profile.id} />
          <EditProfile initial={{
            full_name: profile.full_name ?? "",
            username: profile.username,
            bio: profile.bio ?? "",
            avatar_path: profile.avatar_path,
            cover_path: profile.cover_path,
          }} />
          <LogoutButton />
        </div>
      </section>
      <h2 className="text-lg font-bold">My Posts</h2>
      <LiveFeed mine />
    </div>
  );
}