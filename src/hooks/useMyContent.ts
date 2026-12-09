import { useEffect, useState } from "react";
import { myContent, type ContentKey } from "@/api/portal";

/** The content the signed-in user's school has been given. `null` while loading. */
export function useMyContent(): Set<ContentKey> | null {
  const [content, setContent] = useState<Set<ContentKey> | null>(null);
  useEffect(() => {
    myContent().then((r) => setContent(new Set(r.content))).catch(() => setContent(new Set()));
  }, []);
  return content;
}
