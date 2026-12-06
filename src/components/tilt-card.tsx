"use client";

import { motion, useMotionValue, useReducedMotion, useSpring } from "motion/react";
import type { MouseEvent, ReactNode } from "react";

export function TiltCard({ children, className = "" }: { children: ReactNode; className?: string }) {
  const reduceMotion = useReducedMotion();
  const rotateX = useSpring(useMotionValue(0), { stiffness: 180, damping: 20, mass: 0.5 });
  const rotateY = useSpring(useMotionValue(0), { stiffness: 180, damping: 20, mass: 0.5 });
  function tilt(event: MouseEvent<HTMLDivElement>) {
    if (reduceMotion) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    rotateX.set(((event.clientY - bounds.top) / bounds.height - 0.5) * -7);
    rotateY.set(((event.clientX - bounds.left) / bounds.width - 0.5) * 8);
  }
  function reset() { rotateX.set(0); rotateY.set(0); }
  return <motion.div className={className} onMouseMove={tilt} onMouseLeave={reset} style={{ rotateX, rotateY, transformPerspective: 900 }}>
    {children}
  </motion.div>;
}
