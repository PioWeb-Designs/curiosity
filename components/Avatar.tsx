"use client";

import { createClient } from "@/lib/supabase/client";

export function publicImage(path: string | null) {
  return path ? createClient().storage.from("profile-images").getPublicUrl(path).data.publicUrl : "";
}

export default function Avatar({
  name,
  path,
  className = "h-24 w-24 text-3xl",
}: {
  name: string;
  path: string | null;
  className?: string;
}) {
  const url = publicImage(path);
  if (url) {
    return <img src={url} alt="" className={`${className} rounded-full border-4 border-white object-cover`} />;
  }
  return (
    <div className={`${className} flex items-center justify-center rounded-full border-4 border-white bg-blue-100 font-bold text-blue-700`}>
      {name[0].toUpperCase()}
    </div>
  );
}