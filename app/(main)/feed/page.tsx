"use client";

import { useState } from "react";
import Link from "next/link";
import FollowingBar from "@/components/FollowingBar";
import LiveFeed from "@/components/LiveFeed";
import NewsList from "@/components/NewsList";

const tabs = [
  ["For You", "for-you"],
  ["Following", "following"],
  ["Trending", "trending"],
  ["Latest", "latest"],
] as const;
const interests = ["Science", "Technology", "Nature", "Engineering", "Creativity", "Health"];
const box = "rounded-xl border bg-white p-4";

export default function FeedPage() {
  const [feed, setFeed] = useState<(typeof tabs)[number][1]>("for-you");

  return (
    <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[1fr_280px]">
      <section className="space-y-4">
        <div className="flex gap-6 text-sm font-semibold">
          {tabs.map(([label, value]) => (
            <button key={value} onClick={() => setFeed(value)} aria-pressed={feed === value}
              className={feed === value ? "border-b-2 border-blue-600 pb-1 text-blue-600" : "pb-1"}>
              {label}
            </button>
          ))}
        </div>
        {feed === "following" && <FollowingBar />}
        {feed === "trending" || feed === "latest" ? <NewsList feed={feed} /> : <LiveFeed feed={feed} />}
      </section>

      <aside className="space-y-4">
        <div className={box}>
          <h3 className="mb-3 font-bold">Your Interests</h3>
          <div className="flex flex-wrap gap-2">
            {interests.map((item) => (
              <Link key={item} href={`/topic/${item.toLowerCase()}`}
                className="rounded-full bg-blue-50 px-3 py-1 text-xs hover:bg-blue-100">{item}</Link>
            ))}
          </div>
        </div>
        <div className={box}>
          <h3 className="font-bold">Curiosity Challenge</h3>
          <p className="text-sm">Grow something without soil.</p>
        </div>
      </aside>
    </div>
  );
}