import { Bookmark, Heart, MessageCircle, Share2 } from "lucide-react";
import { posts } from "@/lib/sample-data";
import Link from "next/link";
export default function PostCard({ post }: { post: (typeof posts)[number] }) {
  return (
    <article className="rounded-xl border bg-white p-4">
      <div className="flex justify-between">
        <div>
          <p className="font-bold">{post.author}</p>
          <p className="text-xs text-slate-500">{post.handle} · {post.time}</p>
        </div>
        <span className="h-fit rounded-full bg-violet-100 px-3 py-1 text-xs font-semibold text-violet-700">
          {post.type}
        </span>
      </div>
    <h2 className="mt-3 font-bold">
  <Link href={`/post/${post.id}`} className="hover:text-blue-600">{post.title}</Link>
    </h2>
      <p className="mt-1 text-sm">{post.body}</p>
      <div className="mt-3 h-64 rounded-lg bg-slate-100 bg-cover bg-center" style={{ backgroundImage: `url('${post.image}')` }} />
      <div className="mt-3 flex gap-6 text-sm">
        <span className="flex items-center gap-1"><Heart size={18} /> {post.likes}</span>
        <span className="flex items-center gap-1"><MessageCircle size={18} /> {post.comments}</span>
        <Share2 size={18} />
        <span className="ml-auto flex items-center gap-1"><Bookmark size={18} /> Save</span>
      </div>
    </article>
  );
}