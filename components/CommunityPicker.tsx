"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Option = { id: string; name: string };

export default function CommunityPicker({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  const [options, setOptions] = useState<Option[]>([]);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) return;
      supabase
        .from("community_members")
        .select("community:communities(id, name)")
        .eq("user_id", data.user.id)
        .then(({ data: rows }) =>
          setOptions(((rows ?? []) as unknown as { community: Option }[]).map((r) => r.community))
        );
    });
  }, []);

  return (
    <select aria-label="Post in" className="rounded-lg border bg-white p-2 text-sm" value={value}
      onChange={(e) => onChange(e.target.value)}>
      <option value="">My profile</option>
      {options.map((o) => (
        <option key={o.id} value={o.id}>{o.name}</option>
      ))}
    </select>
  );
}