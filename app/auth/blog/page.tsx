import Link from "next/link";

export default function BlogPage() {
  return (
    <main className="mx-auto max-w-2xl space-y-4 px-6 py-12">
      <Link href="/" className="text-sm font-semibold text-blue-600">Back to Curiosity</Link>
      <h1 className="text-3xl font-extrabold">Blog</h1>
      <p>Our first stories are on the way. Check back soon.</p>
    </main>
  );
}