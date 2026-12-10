// Dresses an embedded lesson tool (the CT player, AI Explorer) in the junior,
// middle or senior look: adds public/tools/canvas/junior-skin.css and the junior fonts to the
// frame, and keeps html[data-skin] / html[data-theme] in step with the
// student's look and day/night mode. Same-origin only, so nothing inside the
// tools changes — no lesson script, no lesson content.
import { useEffect, useRef, type RefObject } from "react";
import { useUiTheme } from "@/theme/UiTheme";

const SKIN = "/tools/canvas/junior-skin.css";
const SENIOR_SKIN = "/tools/canvas/senior-skin.css";
const MIDDLE_SKIN = "/tools/canvas/middle-skin.css";
// Every look's fonts (Lexend, Inter, DM Sans, Plus Jakarta Sans…), self-hosted.
const FONTS = "/fonts/fonts.css";

function addLink(doc: Document, id: string, href: string) {
  if (doc.getElementById(id)) return;
  const l = doc.createElement("link");
  l.id = id; l.rel = "stylesheet"; l.href = href;
  doc.head.appendChild(l);
}

export function useFrameSkin(frame: RefObject<HTMLIFrameElement | null>) {
  const { kind, dark } = useUiTheme();
  const look = useRef({ kind, dark });
  look.current = { kind, dark };
  const attached = useRef<HTMLIFrameElement | null>(null);

  const apply = (el: HTMLIFrameElement) => {
    try {
      const doc = el.contentDocument;
      if (!doc?.head) return;
      const root = doc.documentElement;
      if (look.current.kind) {
        // Every look uses the junior skin's structure (full screen, night board);
        // the middle and senior sheets then re-dress it, keyed off data-look.
        addLink(doc, "kj-fonts", FONTS);
        addLink(doc, "kj-skin", SKIN);
        if (look.current.kind === "senior") {
          addLink(doc, "ks-skin", SENIOR_SKIN);
          root.dataset.look = "senior";
        } else if (look.current.kind === "middle") {
          addLink(doc, "km-skin", MIDDLE_SKIN);
          root.dataset.look = "middle";
        } else delete root.dataset.look;
        root.dataset.skin = "junior";
        root.dataset.theme = look.current.dark ? "dark" : "light";
      } else {
        delete root.dataset.skin;
        delete root.dataset.look;
        delete root.dataset.theme;
      }
    } catch { /* not same-origin: leave it as it is */ }
  };

  // The frame may mount after a loading screen, so check on every render and
  // hook its load event once per frame element.
  useEffect(() => {
    const el = frame.current;
    if (!el || attached.current === el) return;
    attached.current = el;
    const onLoad = () => apply(el);
    el.addEventListener("load", onLoad);
    apply(el);
  });

  // Follow the look and day/night switch live.
  useEffect(() => { if (frame.current) apply(frame.current); }, [kind, dark, frame]);
}
