"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Atom } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const input = "w-full rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm";

export default function SignUpPage() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [agreed, setAgreed] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    const { data, error } = await createClient().auth.signUp({
      email: form.email,
      password: form.password,
      options: { data: { full_name: form.name.trim() } },
    });

    setLoading(false);
    if (error) return setMessage(error.message);
    if (!data.session) return setMessage("Check your email to confirm your account.");
    router.push("/feed");
  }

  return (
    <main className="grid min-h-screen bg-white text-slate-900 lg:grid-cols-[3fr_2fr]">
      <section className="flex items-center justify-center px-6 py-10">
        <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-3 text-center">
          <Link href="/" className="flex items-center justify-center gap-2 text-3xl font-extrabold">
            <Atom className="text-blue-600" size={36} /> Curiosity
          </Link>
          <h1 className="pt-3 text-2xl font-bold">Create your account</h1>
          <p className="pb-3 text-sm text-slate-500">
            Join a global community of explorers, creators and problem solvers.
          </p>

          <input required aria-label="Full name" placeholder="Full name" className={input}
            value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input required type="email" aria-label="Email" placeholder="Email" className={input}
            value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <input required type="password" minLength={8} aria-label="Password" placeholder="Password (8+ characters)" className={input}
            value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />

          <label className="flex items-start gap-2 text-left text-xs">
            <input required type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
            <span>
              I confirm that I am 18 years or older, and I agree to the{" "}
              <Link href="/auth/terms" className="underline">Terms of Service</Link> and{" "}
              <Link href="/auth/privacy" className="underline">Privacy Policy</Link>.
            </span>
          </label>

          {message && <p role="alert" className="text-sm text-red-600">{message}</p>}

          <button disabled={loading} className="w-full rounded-lg bg-blue-600 py-3 font-semibold text-white disabled:opacity-50">
            {loading ? "Creating..." : "Create Account"}
          </button>

          <p className="text-sm">
            Already have an account?{" "}
            <Link href="/auth/login" className="font-semibold text-blue-600">Log In</Link>
          </p>
        </form>
      </section>
      <div className="hidden bg-blue-950 bg-cover bg-center lg:block" style={{ backgroundImage: "url('/scientist.jpg')" }} />
    </main>
  );
}
