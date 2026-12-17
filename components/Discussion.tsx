"use client";

import { useState } from "react";

export default function Discussion() {
  const [text, setText] = useState("");
  const [comments, setComments] = useState([
    { name: "Sarah K.", text: "This is impressive! Did you test the water quality?" },
    { name: "Michael R.", text: "Can you share the full setup?" },
  ]);

  function send() {
    if (!text.trim()) return;
    setComments([...comments, { name: "You", text: text.trim() }]);
    setText("");
  }

  return (
    <aside className="h-fit rounded-xl border bg-white p-4">
      <h2 className="font-bold">Discussion ({comments.length})</h2>
      {comments.map((c, i) => (
        <div key={i} className="mt-3 border-b pb-3 text-sm">
          <p className="font-bold">{c.name}</p>
          <p>{c.text}</p>
        </div>
      ))}
      <div className="mt-3 flex gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && send()}
          aria-label="Comment"
          placeholder="Write a comment..."
          className="min-w-0 flex-1 rounded-full border bg-white px-3 py-2 text-sm"
        />
        <button onClick={send} className="rounded-full bg-blue-600 px-4 text-sm font-semibold text-white">
          Send
        </button>
      </div>
    </aside>
  );
}