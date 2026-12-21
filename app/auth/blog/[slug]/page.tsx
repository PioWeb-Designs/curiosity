"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { blogPosts } from "@/lib/blog-posts";

function PostContent() {
  const { slug } = useParams<{ slug: string }>();
  const post = blogPosts.find((p) => p.slug === slug);

  if (!post) {
    return (
      <main className="mx-auto max-w-2xl space-y-4 px-6 py-12">
        <Link href="/auth/blog" className="text-sm font-semibold text-blue-600">Back to Blog</Link>
        <p>That post was not found.</p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-2xl space-y-4 px-6 py-12">
      <Link href="/auth/blog" className="text-sm font-semibold text-blue-600">Back to Blog</Link>
      <p className="text-sm text-slate-500">{post.date}</p>
      <h1 className="text-3xl font-extrabold">{post.title}</h1>
      {post.body.map((paragraph, i) =>
        paragraph.startsWith("## ") ? (
          <h2 key={i} className="pt-2 text-xl font-bold">{paragraph.slice(3)}</h2>
        ) : (
          <p key={i}>{paragraph}</p>
        )
      )}
    </main>
  );
}

export default function BlogPostPage() {
  return (
    <Suspense fallback={<p className="p-6">Loading...</p>}>
      <PostContent />
    </Suspense>
  );
}