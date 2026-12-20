"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Notification = {
  id: string;
  post_id: string;
  type: "like" | "comment";
  created_at: string;
  read_at: string | null;
  actor: { full_name: string | null; username: string };
  post: { title: string | null; body: string };
};

const tabs = [["All", ""], ["Likes", "like"], ["Replies", "comment"]];

export default function NotificationsPage() {
  const [items, setItems] = useState<Notification[]>([]);
  const [tab, setTab] = useState("");
  const [message, setMessage] = useState("Loading...");

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return setMessage("Please log in to see notifications.");

      const { data, error } = await supabase
        .from("notifications")
        .select(`id, post_id, type, created_at, read_at,
          actor:profiles!notifications_actor_id_fkey(full_name, username),
          post:posts(title, body)`)
        .order("created_at", { ascending: false })
        .limit(50);

      if (error) return setMessage(error.message);
      setItems(data as unknown as Notification[]);
      setMessage("");

      await supabase.from("notifications")
        .update({ read_at: new Date().toISOString() })
        .is("read_at", null);
    }
    load();
  }, []);

  const shown = items.filter((n) => !tab || n.type === tab);

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h1 className="text-2xl font-bold">Notifications</h1>
      <div className="flex gap-2">
        {tabs.map(([label, value]) => (
          <button key={label} onClick={() => setTab(value)}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold ${tab === value ? "bg-blue-600 text-white" : "border bg-white"}`}>
            {label}
          </button>
        ))}
      </div>

      {message ? (
        <p className="text-slate-500">{message}</p>
      ) : shown.length === 0 ? (
        <p className="text-slate-500">No notifications yet.</p>
      ) : (
        <ul className="divide-y rounded-xl border bg-white">
          {shown.map((n) => {
            const who = n.actor.full_name || n.actor.username;
            return (
              <li key={n.id}>
                <Link href={`/post/${n.post_id}`}
                  className={`flex items-center gap-3 p-4 hover:bg-slate-50 ${n.read_at ? "" : "bg-blue-50"}`}>
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-700">
                    {who[0].toUpperCase()}
                  </span>
                  <p className="min-w-0 flex-1 break-words text-sm">
                    <b>{who}</b> {n.type === "like" ? "liked" : "commented on"} your post &quot;
                    {(n.post.title || n.post.body).slice(0, 60)}&quot;
                  </p>
                  <span className="text-xs text-slate-500">{new Date(n.created_at).toLocaleDateString("en-GB")}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}