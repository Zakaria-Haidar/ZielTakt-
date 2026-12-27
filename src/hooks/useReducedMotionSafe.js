import { useEffect, useState } from 'react';
import { useReducedMotion } from 'framer-motion';

// The prerendered HTML doesn't know the visitor's motion setting. framer's hook does on
// the very first render, and that mismatch made React throw the page away (#418) on
// phones with "Reduce Motion" on. So: answer only after the first render.
export default function useReducedMotionSafe() {
  const reduce = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted && Boolean(reduce);
}
