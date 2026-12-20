"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import LiveFeed from "@/components/LiveFeed";

function PostContent() {
  const { id } = useParams<{ id: string }>();
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Link href="/feed" className="text-sm font-semibold text-blue-600">Back to Home</Link>
      <LiveFeed postId={id} />
    </div>
  );
}

export default function PostPage() {
  return (
    <Suspense fallback={<p>Loading...</p>}>
      <PostContent />
    </Suspense>
  );
}