"use client";
import { useEffect, useRef } from "react";
import Amber from "amber-scroll";
import parallax from "amber-scroll/parallax";

export default function PublicScroll({ children }) {
  const root = useRef(null);
  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mobile = window.matchMedia("(max-width: 720px)").matches;
    if (reduced || mobile) return;
    const amber = new Amber({
      wrapper: window,
      content: element,
      orientation: "vertical",
      renderer: "native",
      damping: 0.085,
      wheelMultiplier: 0.9,
      infinite: false,
      snap: false,
      hideScrollbar: false,
      plugins: [parallax],
    });
    const resize = () => amber.resize();
    window.addEventListener("resize", resize, { passive: true });
    return () => {
      window.removeEventListener("resize", resize);
      amber.destroy();
    };
  }, []);
  return <div id="top" className="public-site" ref={root}>{children}</div>;
}
