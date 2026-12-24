"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";

export default function PremiumCursor() {
  const rootRef = useRef(null);
  const ringRef = useRef(null);
  const dotRef = useRef(null);

  useEffect(() => {
    const root = rootRef.current?.closest(".public-site");
    const ring = ringRef.current;
    const dot = dotRef.current;
    if (!root || !ring || !dot) return;

    const finePointer = window.matchMedia("(pointer: fine)");
    const coarsePointer = window.matchMedia("(pointer: coarse)");
    const touchEnabled = navigator.maxTouchPoints > 0 || coarsePointer.matches;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if ((!finePointer.matches && !touchEnabled) || reducedMotion.matches) return;

    root.classList.add("has-premium-cursor");
    let activeTarget = null;
    let touchActive = false;
    let hideTimer;
    const moveRingX = gsap.quickTo(ring, "x", { duration: 0.22, ease: "power3.out" });
    const moveRingY = gsap.quickTo(ring, "y", { duration: 0.22, ease: "power3.out" });

    const move = (event) => {
      if (event.pointerType === "touch" && !touchActive) return;
      gsap.set(dot, { x: event.clientX, y: event.clientY });
      moveRingX(event.clientX);
      moveRingY(event.clientY);
      root.classList.add("cursor-visible");
      const target = event.target.closest?.("button, [role='button'], a, img, [data-cursor='expand']");
      const nextTarget = target?.matches("img, [data-cursor='expand']") ? "image" : target?.matches("a") ? "link" : target ? "button" : "";
      if (nextTarget !== activeTarget) {
        activeTarget = nextTarget;
        root.dataset.cursorState = nextTarget;
      }
    };
    const leave = () => {
      if (touchActive) return;
      root.classList.remove("cursor-visible");
      delete root.dataset.cursorState;
      activeTarget = null;
    };
    const enter = () => root.classList.add("cursor-visible");
    const touchStart = (event) => {
      if (event.pointerType !== "touch") return;
      touchActive = true;
      clearTimeout(hideTimer);
      root.classList.add("cursor-visible");
      move(event);
    };
    const touchEnd = (event) => {
      if (event.pointerType !== "touch") return;
      touchActive = false;
      clearTimeout(hideTimer);
      hideTimer = window.setTimeout(leave, 1500);
    };
    root.addEventListener("pointerdown", touchStart, { passive: true });
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerup", touchEnd, { passive: true });
    window.addEventListener("pointercancel", touchEnd, { passive: true });
    root.addEventListener("pointerleave", leave);
    root.addEventListener("pointerenter", enter);

    return () => {
      root.removeEventListener("pointerdown", touchStart);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", touchEnd);
      window.removeEventListener("pointercancel", touchEnd);
      root.removeEventListener("pointerleave", leave);
      root.removeEventListener("pointerenter", enter);
      root.classList.remove("has-premium-cursor", "cursor-visible");
      delete root.dataset.cursorState;
      gsap.killTweensOf([ring, dot]);
      clearTimeout(hideTimer);
    };
  }, []);

  return (
    <div className="premium-cursor" ref={rootRef} aria-hidden="true">
      <span className="premium-cursor__ring" ref={ringRef} />
      <span className="premium-cursor__dot" ref={dotRef} />
    </div>
  );
}
