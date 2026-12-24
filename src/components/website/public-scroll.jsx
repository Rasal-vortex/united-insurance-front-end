"use client";
import { useEffect, useRef } from "react";
import Amber from "amber-scroll";
import parallax from "amber-scroll/parallax";

export default function PublicScroll({ children }) {
  const root = useRef(null);
  const amberRef = useRef(null);
  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const handleHashClick = (event) => {
      const link = event.target.closest?.('a[href^="#"]');
      const hash = link?.getAttribute("href");
      if (!hash || hash === "#") return;
      const id = decodeURIComponent(hash.slice(1));
      const target = Array.from(element.querySelectorAll("[id]")).find((node) => node.id === id);
      if (!target) return;
      event.preventDefault();
      if (window.location.hash !== hash) window.history.pushState(null, "", hash);
      if (amberRef.current) {
        const headerHeight = element.querySelector(".site-header")?.getBoundingClientRect().height ?? 0;
        amberRef.current.scrollTo(target, { offset: -headerHeight });
      } else {
        target.scrollIntoView({
          behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
          block: "start",
        });
      }
    };
    element.addEventListener("click", handleHashClick);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mobile = window.matchMedia("(max-width: 720px)").matches;
    if (reduced) return () => element.removeEventListener("click", handleHashClick);
    const amber = new Amber({
      wrapper: window,
      content: element,
      orientation: "vertical",
      renderer: "native",
      damping: mobile ? 0.12 : 0.085,
      wheelMultiplier: 0.9,
      smoothTouch: true,
      infinite: false,
      snap: false,
      hideScrollbar: false,
      plugins: [parallax],
    });
    amberRef.current = amber;
    const resize = () => amber.resize();
    window.addEventListener("resize", resize, { passive: true });
    return () => {
      element.removeEventListener("click", handleHashClick);
      window.removeEventListener("resize", resize);
      amber.destroy();
      amberRef.current = null;
    };
  }, []);
  return <div id="top" className="public-site" ref={root}>{children}</div>;
}

