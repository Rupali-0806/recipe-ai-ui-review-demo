import { useEffect, useState } from "react";
import { myContent, type ContentKey } from "@/api/portal";

/** Stands in when the list could not be fetched: every course counts as open, so weak
 *  Wi-Fi never makes courses look locked or leaves a lesson page loading forever. The
 *  server still enforces what a school may open. */
const UNKNOWN_ALL_OPEN = { has: () => true } as unknown as Set<ContentKey>;

/** The content the signed-in user's school has been given. `null` while loading. */
export function useMyContent(): Set<ContentKey> | null {
  const [content, setContent] = useState<Set<ContentKey> | null>(null);
  useEffect(() => {
    myContent().then((r) => setContent(new Set(r.content))).catch(() => setContent(UNKNOWN_ALL_OPEN));
  }, []);
  return content;
}
