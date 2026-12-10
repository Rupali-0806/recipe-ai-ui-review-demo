// Whether the device is in dark mode, kept up to date — for the pages that follow the
// device (staff portals, sign-in, legal and help) rather than a student's chosen look.
import { useEffect, useState } from "react";

export function usePrefersDark() {
  const q = "(prefers-color-scheme: dark)";
  const [dark, setDark] = useState(() => typeof window !== "undefined" && window.matchMedia(q).matches);
  useEffect(() => {
    const m = window.matchMedia(q);
    const on = () => setDark(m.matches);
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return dark;
}
