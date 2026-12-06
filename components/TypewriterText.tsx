"use client";

import { useEffect, useState } from "react";

const phrases = ["AI tools.", "websites.", "SaaS products.", "blockchain apps."];

export default function TypewriterText() {
  const [displayed, setDisplayed] = useState(phrases[0]);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timer: ReturnType<typeof setTimeout>;
    let index = 0;
    let length = phrases[0].length;
    let typing = false;

    function step() {
      const phrase = phrases[index];
      if (typing) {
        length += 1;
        setDisplayed(phrase.slice(0, length));
        if (length < phrase.length) {
          timer = setTimeout(step, 75);
          return;
        }
        typing = false;
        timer = setTimeout(step, 2500);
        return;
      }

      length -= 1;
      setDisplayed(phrase.slice(0, length));
      if (length === 0) {
        index = (index + 1) % phrases.length;
        typing = true;
      }
      timer = setTimeout(step, length === 0 ? 230 : 42);
    }

    function syncMotion() {
      clearTimeout(timer);
      if (!motion.matches) timer = setTimeout(step, 2500);
    }

    syncMotion();
    motion.addEventListener("change", syncMotion);
    return () => {
      clearTimeout(timer);
      motion.removeEventListener("change", syncMotion);
    };
  }, []);

  return (
    <>
      <span className="company-type-live">
        <span className="gradient-text-animated">{displayed}</span>
        <span className="company-type-caret" />
      </span>
      <span className="company-type-static gradient-text">AI & software.</span>
    </>
  );
}
