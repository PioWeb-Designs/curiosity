"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Bookmark, Flag, Heart, MessageCircle, Trash2 } from "lucide-react";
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
  likes: { user_id: string }[];
  saves: { user_id: string }[];
  comments: { id: string; body: string; created_at: string; profiles: Author }[];
};

type Props = { search?: string; type?: string; mine?: boolean; savedOnly?: boolean };

export default function LiveFeed({ search = "", type = "", mine = false, savedOnly = false }: Props) {
  const latest = useRef(0);
  const [posts, setPosts] = useState<Post[]>([]);
  const [userId, setUserId] = useState("");
  const [open, setOpen] = useState("");
  const [text, setText] = useState("");
  const [message, setMessage] = useState("Loading...");
  const [confirming, setConfirming] = useState("");
  const [reporting, setReporting] = useState("");
  const [reason, setReason] = useState("Spam");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    const request = ++latest.current;
    const supabase = createClient();
    const { data: auth } = await supabase.auth.getUser();
    const me = auth.user?.id ?? "";
    setUserId(me);

    if ((mine || savedOnly) && !me) return setMessage("Please log in to see this.");

    let query = supabase
      .from("posts")
      .select(`id, author_id, type, title, sections, body, image_path, created_at,
        profiles!posts_author_id_fkey(full_name, username),
        likes(user_id),
        saves${savedOnly ? "!inner" : ""}(user_id),
        comments(id, body, created_at, profiles!comments_author_id_fkey(full_name, username))`);

    if (mine) query = query.eq("author_id", me);
    if (type) query = query.eq("type", type);
    const term = search.replace(/[,()%*_"\\]/g, " ").trim();
    if (term) query = query.or(`title.ilike.%${term}%,body.ilike.%${term}%`);

    const { data, error } = await query
      .order("created_at", { ascending: false })
      .order("created_at", { referencedTable: "comments", ascending: true })
      .limit(20);

    if (request !== latest.current) return;
    if (error) return setMessage(error.message);
    setPosts(data as unknown as Post[]);
    setMessage(data.length ? "" : "Nothing here yet.");
  }, [search, type, mine, savedOnly]);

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
        return (
          <article key={p.id} className="rounded-xl border bg-white p-4">
            <span className="float-right rounded-full bg-violet-100 px-3 py-1 text-xs font-semibold text-violet-700">{p.type}</span>
            <p className="font-bold">{p.profiles.full_name || "New member"}</p>
            <p className="text-xs text-slate-500">
              @{p.profiles.username} · {new Date(p.created_at).toLocaleDateString("en-GB")}
            </p>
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
            {p.image_path && (
              <img
                src={createClient().storage.from("post-images").getPublicUrl(p.image_path).data.publicUrl}
                alt="Photo attached to this post"
                className="mt-3 max-h-96 w-full rounded-lg object-contain"
              />
            )}

            <div className="mt-3 flex gap-6 text-sm">
              <button onClick={() => toggleLike(p)} aria-label="Like" aria-pressed={liked} className="flex items-center gap-1">
                <Heart size={18} className={liked ? "fill-red-500 text-red-500" : ""} /> {p.likes.length}
              </button>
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
                    <b>{c.profiles.full_name || "New member"}</b> {c.body}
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