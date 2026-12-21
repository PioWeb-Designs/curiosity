"use client";

import { useEffect, useState } from "react";

type Item = {
  title: string;
  description: string;
  url: string;
  image: string;
  published: string;
  source: string;
};

export default function NewsList({ feed }: { feed: "trending" | "latest" }) {
  const [items, setItems] = useState<Item[]>([]);
  const [message, setMessage] = useState("Loading the news...");

  useEffect(() => {
    let current = true;
    setItems([]);
    setMessage("Loading the news...");
    fetch(`/api/news?feed=${feed}`)
      .then((r) => r.json())
      .then((data) => {
        if (!current) return;
        if (data.error) return setMessage(data.error);
        setItems(data.items);
        setMessage(data.items.length ? "" : "No stories right now.");
      })
      .catch(() => current && setMessage("Could not load the news right now."));
    return () => {
      current = false;
    };
  }, [feed]);

  return (
    <>
      {message && <p className="text-slate-500">{message}</p>}
      {items.map((item) => (
        <article key={item.url} className="overflow-hidden rounded-xl border bg-white">
          {item.image && (
            <img src={item.image} alt="" loading="lazy" referrerPolicy="no-referrer"
              className="h-48 w-full object-cover" />
          )}
          <div className="p-4">
            <p className="text-xs text-slate-500">
              {item.source}
              {item.published && ` - ${new Date(item.published).toLocaleDateString("en-GB")}`}
            </p>
            <h2 className="mt-1 break-words text-lg font-bold">{item.title}</h2>
            {item.description && <p className="mt-1 break-words text-sm">{item.description}</p>}
            <a href={item.url} target="_blank" rel="noopener noreferrer"
              className="mt-3 inline-block text-sm font-semibold text-blue-600 underline">
              Read at {item.source}
            </a>
          </div>
        </article>
      ))}
      {items.length > 0 && <p className="text-xs text-slate-500">News provided by Currents API.</p>}
    </>
  );
}