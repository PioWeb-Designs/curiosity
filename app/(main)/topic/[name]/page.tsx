"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import LiveFeed from "@/components/LiveFeed";

const topics = ["Science", "Technology", "Nature", "Engineering", "Creativity", "Health"];

type Summary = { extract?: string; content_urls?: { desktop?: { page?: string } } };

function TopicContent() {
  const { name } = useParams<{ name: string }>();
  const topic = topics.find((t) => t.toLowerCase() === String(name).toLowerCase());
  const [about, setAbout] = useState<Summary | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!topic) return;
    fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${topic}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setAbout)
      .catch(() => setFailed(true));
  }, [topic]);

  if (!topic) return <p>Topic not found.</p>;

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Link href="/feed" className="text-sm font-semibold text-blue-600">Back to Home</Link>
      <h1 className="text-3xl font-extrabold">{topic}</h1>

      <section className="rounded-xl border bg-white p-4">
        <h2 className="mb-2 font-bold">About {topic}</h2>
        {failed && <p className="text-sm text-slate-500">Could not load this right now. Try again later.</p>}
        {!about && !failed && <p className="text-sm text-slate-500">Loading...</p>}
        {about?.extract && <p className="text-sm">{about.extract}</p>}
        {about?.content_urls?.desktop?.page && (
          <p className="mt-3 text-xs text-slate-500">
            From Wikipedia, available under CC BY-SA.{" "}
            <a href={about.content_urls.desktop.page} target="_blank" rel="noopener noreferrer"
              className="font-semibold text-blue-600 underline">Read more on Wikipedia</a>
          </p>
        )}
      </section>

      <h2 className="text-lg font-bold">Posts about {topic}</h2>
      <LiveFeed topic={topic} />
    </div>
  );
}

export default function TopicPage() {
  return (
    <Suspense fallback={<p>Loading...</p>}>
      <TopicContent />
    </Suspense>
  );
}