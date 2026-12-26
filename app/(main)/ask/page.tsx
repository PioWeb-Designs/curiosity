"use client";

import { useState } from "react";
import { Sparkles } from "lucide-react";

const examples = [
  "Why is the sky blue?",
  "How do vaccines train the immune system?",
  "How does a solar panel make electricity?",
];

export default function AskPage() {
  const [question, setQuestion] = useState("");
  const [asked, setAsked] = useState("");
  const [answer, setAnswer] = useState("");
  const [remaining, setRemaining] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function ask(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setAnswer("");
    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Something went wrong.");
      } else {
        setAnswer(data.answer);
        setAsked(question);
        setRemaining(data.remaining);
      }
    } catch {
      setError("Could not reach the AI. Check your connection.");
    }
    setLoading(false);
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div>
        <h1 className="flex items-center gap-2 text-3xl font-extrabold">
          <Sparkles className="text-blue-600" /> Ask Curiosity AI
        </h1>
        <p className="text-slate-500">Ask anything you are curious about. You get 10 questions a day.</p>
      </div>

      <form onSubmit={ask} className="space-y-3 rounded-xl border bg-white p-4">
        <textarea value={question} onChange={(e) => setQuestion(e.target.value)} maxLength={500} required minLength={3}
          aria-label="Your question" placeholder="What are you curious about?"
          className="h-28 w-full resize-none rounded-lg border bg-white p-3" />
        <div className="flex flex-wrap gap-2">
          {examples.map((example) => (
            <button key={example} type="button" onClick={() => setQuestion(example)}
              className="rounded-full bg-blue-50 px-3 py-1 text-xs hover:bg-blue-100">{example}</button>
          ))}
        </div>
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        <button disabled={loading || question.trim().length < 3}
          className="rounded-lg bg-blue-600 px-6 py-2 font-semibold text-white disabled:opacity-50">
          {loading ? "Thinking..." : "Ask"}
        </button>
      </form>

      {answer && (
        <section className="rounded-xl border bg-white p-4">
          <p className="text-sm font-semibold text-slate-500">{asked}</p>
          <p className="mt-2 whitespace-pre-wrap break-words text-sm">{answer}</p>
          <p className="mt-3 text-xs text-slate-500">
            AI can make mistakes, so double-check anything important.
            {remaining !== null && ` You have ${remaining} questions left today.`}
          </p>
        </section>
      )}
    </div>
  );
}