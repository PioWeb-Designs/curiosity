"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Bookmark, Flag, Heart, MessageCircle, SmilePlus, Trash2 } from "lucide-react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Author = { full_name: string | null; username: string };
type Post = {
  id: string;
  author_id: string;
  type: string;
  body: string;
  title: string | null;
  sections: { name: string; text: string }[] | null;
  image_path: string | null;
  created_at: string;
  profiles: Author;
  likes: { user_id: string; reaction: string }[];
  saves: { user_id: string }[];
  community: { id: string; name: string } | null;
  comments: { id: string; body: string; created_at: string; profiles: Author }[];
};

const reactions: [string, string][] = [
  ["like", "\u2764\uFE0F"],
  ["laugh", "\u{1F602}"],
  ["wow", "\u{1F62E}"],
  ["sad", "\u{1F622}"],
  ["pray", "\u{1F64F}"],
  ["clap", "\u{1F44F}"],
  ["idea", "\u{1F4A1}"],
];
const emojiOf = (key: string) => reactions.find(([k]) => k === key)?.[1] ?? "\u2764\uFE0F";
function summary(likes: { reaction: string }[]) {
  const counts = new Map<string, number>();
  likes.forEach((l) => counts.set(l.reaction, (counts.get(l.reaction) ?? 0) + 1));
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k]) => emojiOf(k)).join("");
}

type Props = { communityId?: string; topic?: string; postId?: string; authorId?: string; feed?: "for-you" | "following" | "trending" | "latest"; search?: string; type?: string; mine?: boolean; savedOnly?: boolean };

export default function LiveFeed({ communityId = "", topic = "", postId = "", authorId = "", feed = "latest", search = "", type = "", mine = false, savedOnly = false }: Props) {
  const latest = useRef(0);
  const [posts, setPosts] = useState<Post[]>([]);
  const [following, setFollowing] = useState<string[]>([]);
  const [userId, setUserId] = useState("");
  const [open, setOpen] = useState(postId);
  const [text, setText] = useState("");
  const [message, setMessage] = useState("Loading...");
  const [confirming, setConfirming] = useState("");
  const [reporting, setReporting] = useState("");
  const [picking, setPicking] = useState("");
  const [reason, setReason] = useState("Spam");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    const request = ++latest.current;
    const supabase = createClient();
    const { data: auth } = await supabase.auth.getUser();
    const me = auth.user?.id ?? "";
    setUserId(me);

    if ((mine || savedOnly || feed === "following") && !me) return setMessage("Please log in to see this.");

    let followed: string[] = [];
    if (me) {
      const { data: rows } = await supabase.from("follows").select("followee_id").eq("follower_id", me);
      followed = (rows ?? []).map((row) => row.followee_id);
      setFollowing(followed);
    }
    let joined: string[] = [];
    if (feed === "following" && me) {
      const { data: rows } = await supabase.from("community_members").select("community_id").eq("user_id", me);
      joined = (rows ?? []).map((row) => row.community_id);
    }
    if (feed === "following" && followed.length === 0 && joined.length === 0) {
      setPosts([]);
      return setMessage("Follow people or join communities to see their posts here.");
    }

    let query = supabase
      .from("posts")
      .select(`id, author_id, type, title, sections, body, image_path, created_at,
        profiles!posts_author_id_fkey(full_name, username),
        community:communities(id, name),
        likes(user_id, reaction),
        saves${savedOnly ? "!inner" : ""}(user_id),
        comments(id, body, created_at, profiles!comments_author_id_fkey(full_name, username))`);

    if (mine) query = query.eq("author_id", me);
    if (authorId) query = query.eq("author_id", authorId);
    if (postId) query = query.eq("id", postId);
    if (topic) query = query.eq("topic", topic);
    if (communityId) query = query.eq("community_id", communityId);
    if (feed === "following") {
      const parts: string[] = [];
      if (followed.length) parts.push(`author_id.in.(${followed.join(",")})`);
      if (joined.length) parts.push(`community_id.in.(${joined.join(",")})`);
      query = query.or(parts.join(","));
    }
    if (feed === "trending") {
      query = query.gte("created_at", new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString());
    }
    if (type) query = query.eq("type", type);
    const term = search.replace(/[,()%*_"\\]/g, " ").trim();
    if (term) query = query.or(`title.ilike.%${term}%,body.ilike.%${term}%`);

    const { data, error } = await query
      .order("created_at", { ascending: false })
      .order("created_at", { referencedTable: "comments", ascending: true })
      .limit(feed === "trending" ? 100 : 20);

    if (request !== latest.current) return;
    if (error) return setMessage(error.message);
    let list = data as unknown as Post[];
    if (feed === "trending") {
      const score = (p: Post) => p.likes.length + p.comments.length * 2;
      list = [...list].sort((a, b) => score(b) - score(a)).slice(0, 20);
    }
    setPosts(list);
    setMessage(list.length ? "" : "Nothing here yet.");
  }, [communityId, topic, postId, authorId, feed, search, type, mine, savedOnly]);

  useEffect(() => {
    load();
  }, [load]);

  async function toggleLike(post: Post) {
    const likes = createClient().from("likes");
    const liked = post.likes.some((l) => l.user_id === userId);
    const { error } = liked
      ? await likes.delete().eq("post_id", post.id).eq("user_id", userId)
      : await likes.insert({ post_id: post.id });
    if (error) return setMessage(error.message);
    load();
  }

  async function toggleSave(post: Post) {
    const saves = createClient().from("saves");
    const { error } = post.saves.length
      ? await saves.delete().eq("post_id", post.id).eq("user_id", userId)
      : await saves.insert({ post_id: post.id });
    if (error) return setMessage(error.message);
    load();
  }

  async function deletePost(post: Post) {
    const supabase = createClient();
    const { error } = await supabase.from("posts").delete().eq("id", post.id);
    if (error) return setMessage(error.message);
    if (post.image_path) await supabase.storage.from("post-images").remove([post.image_path]);
    setConfirming("");
    load();
  }

  async function react(post: Post, reaction: string) {
    const table = createClient().from("likes");
    const mine = post.likes.find((l) => l.user_id === userId);
    const { error } = !mine
      ? await table.insert({ post_id: post.id, reaction })
      : mine.reaction === reaction
        ? await table.delete().eq("post_id", post.id).eq("user_id", userId)
        : await table.update({ reaction }).eq("post_id", post.id).eq("user_id", userId);
    setPicking("");
    if (error) return setMessage(error.message);
    load();
  }

  async function toggleFollow(authorId: string) {
    const table = createClient().from("follows");
    const { error } = following.includes(authorId)
      ? await table.delete().eq("followee_id", authorId).eq("follower_id", userId)
      : await table.insert({ followee_id: authorId });
    if (error) return setMessage(error.message);
    load();
  }

  async function report(post: Post) {
    const { error } = await createClient().from("reports").insert({ post_id: post.id, reason });
    setReporting("");
    if (error) {
      return setNotice(error.code === "23505" ? "You already reported this post." : error.message);
    }
    setNotice("Thanks. We will review this post.");
  }

  async function addComment(e: React.FormEvent, postId: string) {
    e.preventDefault();
    if (!text.trim()) return;
    const { error } = await createClient()
      .from("comments")
      .insert({ post_id: postId, body: text.trim() });
    if (error) return setMessage(error.message);
    setText("");
    load();
  }

  return (
    <>
      {message && <p className="text-slate-500">{message}</p>}
      {notice && <p role="status" className="rounded-lg bg-blue-50 p-3 text-sm">{notice}</p>}
      {posts.map((p) => {
        const liked = p.likes.some((l) => l.user_id === userId);
        const mine = p.likes.find((l) => l.user_id === userId);
        return (
          <article key={p.id} className="rounded-xl border bg-white p-4">
            <span className="float-right rounded-full bg-violet-100 px-3 py-1 text-xs font-semibold text-violet-700">{p.type}</span>
            <p className="flex items-center gap-2 font-bold">
              <Link href={`/u/${p.profiles.username}`} className="hover:text-blue-600">{p.profiles.full_name || "New member"}</Link>
              {userId && p.author_id !== userId && (
                <button onClick={() => toggleFollow(p.author_id)}
                  className="rounded-full border px-2 py-0.5 text-xs font-semibold text-blue-600">
                  {following.includes(p.author_id) ? "Following" : "Follow"}
                </button>
              )}
            </p>
            <p className="text-xs text-slate-500">
              @{p.profiles.username} · {new Date(p.created_at).toLocaleDateString("en-GB")}
            </p>
            {p.community && <Link href={`/communities/${p.community.id}`} className="mt-1 inline-block text-xs font-semibold text-blue-600">in {p.community.name}</Link>}
            {p.title && <h2 className="mt-3 break-words text-lg font-bold">{p.title}</h2>}
            {p.sections ? (
              <details className="mt-2 text-sm">
                <summary className="cursor-pointer font-semibold text-blue-600">Read full report</summary>
                {p.sections.map((section) => (
                  <div key={section.name} className="mt-3">
                    <h3 className="font-bold">{section.name}</h3>
                    <p className="whitespace-pre-wrap break-words">{section.text}</p>
                  </div>
                ))}
              </details>
            ) : (
              <p className="mt-3 whitespace-pre-wrap break-words text-sm">{p.body}</p>
            )}
            {p.image_path && /\.(mp4|webm|quicktime)$/i.test(p.image_path) && (
              <video src={createClient().storage.from("post-images").getPublicUrl(p.image_path).data.publicUrl} controls playsInline preload="metadata" className="mt-3 max-h-96 w-full rounded-lg bg-black" />
            )}
            {p.image_path && !/\.(mp4|webm|quicktime)$/i.test(p.image_path) && (
              <img
                src={createClient().storage.from("post-images").getPublicUrl(p.image_path).data.publicUrl}
                alt="Photo attached to this post"
                className="mt-3 max-h-96 w-full rounded-lg object-contain"
              />
            )}

            {p.likes.length > 0 && (
              <p className="mt-3 flex items-center gap-1 text-sm text-slate-600">
                <span className="text-base leading-none">{summary(p.likes)}</span> {p.likes.length}
              </p>
            )}
            <div className="mt-2 flex gap-6 text-sm">
              <button onClick={() => toggleLike(p)} aria-label="Like" aria-pressed={liked} className="flex items-center gap-1">
                {mine ? <span className="text-base leading-none">{emojiOf(mine.reaction)}</span> : <Heart size={18} />}
              </button>
              <span className="relative">
                <button onClick={() => setPicking(picking === p.id ? "" : p.id)} aria-label="Choose a reaction" aria-expanded={picking === p.id} className="flex items-center text-slate-500">
                  <SmilePlus size={18} />
                </button>
                {picking === p.id && (
                  <span className="absolute bottom-8 left-0 z-10 flex gap-1 rounded-xl border bg-white p-1 shadow">
                    {reactions.map(([key, emoji]) => (
                      <button key={key} onClick={() => react(p, key)} aria-label={`React ${key}`} className="rounded px-1.5 py-1 text-lg hover:bg-slate-100">{emoji}</button>
                    ))}
                  </span>
                )}
              </span>
              <button onClick={() => { setOpen(open === p.id ? "" : p.id); setText(""); }} aria-label="Comments" className="flex items-center gap-1">
                <MessageCircle size={18} /> {p.comments.length}
              </button>
              <button onClick={() => toggleSave(p)} aria-pressed={p.saves.length > 0} className="ml-auto flex items-center gap-1">
                <Bookmark size={18} className={p.saves.length ? "fill-blue-600 text-blue-600" : ""} />
                {p.saves.length ? "Saved" : "Save"}
              </button>
              {p.author_id !== userId && userId && (
                reporting === p.id ? (
                  <span className="flex flex-wrap items-center gap-2">
                    <select value={reason} onChange={(e) => setReason(e.target.value)} aria-label="Reason"
                      className="rounded border bg-white p-1 text-xs">
                      <option>Spam</option>
                      <option>Harassment or hate</option>
                      <option>Nudity or violence</option>
                      <option>Misinformation</option>
                      <option>Other</option>
                    </select>
                    <button onClick={() => report(p)} className="font-semibold text-red-600">Send</button>
                    <button onClick={() => setReporting("")}>Cancel</button>
                  </span>
                ) : (
                  <button onClick={() => { setReporting(p.id); setNotice(""); }} aria-label="Report post" className="flex items-center gap-1 text-slate-500">
                    <Flag size={18} />
                  </button>
                )
              )}
              {p.author_id === userId && (
                confirming === p.id ? (
                  <span className="flex items-center gap-2">
                    <button onClick={() => deletePost(p)} className="font-semibold text-red-600">Yes, delete</button>
                    <button onClick={() => setConfirming("")}>Cancel</button>
                  </span>
                ) : (
                  <button onClick={() => setConfirming(p.id)} aria-label="Delete post" className="flex items-center gap-1 text-slate-500">
                    <Trash2 size={18} />
                  </button>
                )
              )}
            </div>

            {open === p.id && (
              <div className="mt-3 border-t pt-3">
                {p.comments.map((c) => (
                  <p key={c.id} className="mb-2 break-words text-sm">
                    <Link href={`/u/${c.profiles.username}`} className="font-bold hover:text-blue-600">{c.profiles.full_name || "New member"}</Link>{" "}{c.body}
                  </p>
                ))}
                <form onSubmit={(e) => addComment(e, p.id)} className="flex gap-2">
                  <input value={text} onChange={(e) => setText(e.target.value)} maxLength={2000}
                    aria-label="Comment" placeholder="Write a comment..."
                    className="min-w-0 flex-1 rounded-full border bg-white px-3 py-2 text-sm" />
                  <button className="rounded-full bg-blue-600 px-4 text-sm font-semibold text-white">Send</button>
                </form>
              </div>
            )}
          </article>
        );
      })}
    </>
  );
}
