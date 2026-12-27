import Link from "next/link";
import { Atom, FlaskConical, GraduationCap, Lightbulb, Users } from "lucide-react";
import InstallButton from "@/components/InstallButton";

const nav = [
  ["Explore", "/explore"],
  ["Communities", "/communities"],
  ["About", "/auth/about"],
  ["Blog", "/auth/blog"],
];
const features = [
  { title: "Discover", Icon: Lightbulb },
  { title: "Experiment", Icon: FlaskConical },
  { title: "Collaborate", Icon: Users },
  { title: "Learn", Icon: GraduationCap },
];

export default function LandingPage() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-[#06102b] text-white">
      <div aria-hidden className="absolute inset-0 bg-cover bg-[70%_center] md:bg-right"
        style={{ backgroundImage: "url('/hero.jpg')" }} />
      <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-[#06102b] via-[#06102b]/60 to-[#06102b]/30 md:bg-gradient-to-r md:from-[#06102b] md:via-[#06102b]/55 md:to-transparent" />

      <div className="relative">
        <header className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-4 md:px-6 md:py-5">
          <Link href="/" className="flex items-center gap-2 whitespace-nowrap text-xl font-extrabold md:text-2xl">
            <Atom className="text-[#2f8bff]" size={28} /> Curiosity
          </Link>
          <nav className="hidden gap-8 text-sm md:flex">
            {nav.map(([label, href]) => (
              <Link key={label} href={href} className="hover:text-blue-300">{label}</Link>
            ))}
          </nav>
          <div className="flex gap-2 whitespace-nowrap text-sm font-semibold">
            <Link href="/auth/login" className="rounded-full border border-white/40 px-3 py-1.5 md:px-4 md:py-2">Log In</Link>
            <Link href="/auth/sign-up" className="rounded-full bg-[#0866f2] px-3 py-1.5 md:px-4 md:py-2">Sign Up</Link>
          </div>
        </header>

        <section className="mx-auto max-w-6xl px-4 pb-10 pt-8 md:px-6 md:py-20">
          <h1 className="max-w-2xl text-4xl font-extrabold leading-tight sm:text-5xl md:text-7xl">
            A community for <span className="text-[#a9c8ff]">curious minds</span>
          </h1>
          <p className="mt-4 max-w-md text-base text-blue-100 md:mt-5 md:text-lg">
            Ask questions, run experiments, share discoveries and learn from people around the world.
          </p>

          <ul className="mt-8 flex max-w-xl divide-x divide-white/20 md:mt-10">
            {features.map(({ title, Icon }) => (
              <li key={title} className="flex flex-1 flex-col items-center gap-2 text-xs font-semibold sm:text-sm">
                <Icon size={26} /> {title}
              </li>
            ))}
          </ul>

          <div className="mt-8 flex flex-col gap-3 font-semibold sm:flex-row sm:flex-wrap md:mt-10">
            <Link href="/auth/sign-up" className="rounded-full bg-[#0866f2] px-6 py-3 text-center">
              {"Join Curiosity \u2014 It\u2019s Free"}
            </Link>
            <Link href="/explore" className="rounded-full border border-white/50 px-6 py-3 text-center">
              Explore as a Visitor
            </Link>
            <InstallButton />
          </div>
        </section>
      </div>
    </main>
  );
}