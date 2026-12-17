import { Suspense } from "react";
import { notFound } from "next/navigation";
import PostCard from "@/components/PostCard";
import Discussion from "@/components/Discussion";
import { posts } from "@/lib/sample-data";

type Props = { params: Promise<{ id: string }> };

async function Post({ params }: Props) {
  const { id } = await params;
  const post = posts.find((p) => p.id === id);
  if (!post) notFound();

  return (
    <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[1fr_320px]">
      <div>
        <PostCard post={post} />
      </div>
      <Discussion />
    </div>
  );
}

export default function PostPage({ params }: Props) {
  return (
    <Suspense fallback={<p>Loading...</p>}>
      <Post params={params} />
    </Suspense>
  );
}