import Link from "next/link";
import { blogPosts } from "@/lib/blog-posts";

export default function BlogPage() {
  return (
    <main className="mx-auto max-w-2xl space-y-6 px-6 py-12">
      <Link href="/" className="text-sm font-semibold text-blue-600">Back to Curiosity</Link>
      <h1 className="text-3xl font-extrabold">Blog</h1>
      <ul className="space-y-4">
        {blogPosts.map((post) => (
          <li key={post.slug} className="rounded-xl border p-4">
            <p className="text-xs text-slate-500">{post.date}</p>
            <h2 className="mt-1 text-xl font-bold">
              <Link href={`/auth/blog/${post.slug}`} className="hover:text-blue-600">{post.title}</Link>
            </h2>
            <p className="mt-1 text-sm">{post.summary}</p>
            <Link href={`/auth/blog/${post.slug}`} className="mt-2 inline-block text-sm font-semibold text-blue-600 underline">
              Read more
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}