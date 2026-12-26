import { useEffect, useState } from 'react';

// The site typeface, carrying the same per-character fallback as the CSS:
// Nathan has no digits or brackets, so the sans sits behind it for those.
export const WORLD_FONT = "'Nathan', 'Source Sans 3', sans-serif";

// Canvas 2D quietly substitutes a default face when the requested font has not
// finished loading, and a texture drawn that way never redraws itself. Text
// components key their texture memo on this flag, so the first render after the
// font arrives draws the plaque again with the real face.
export function useFontReady() {
  const [ready, setReady] = useState(() => {
    if (typeof document === 'undefined' || !document.fonts) return true;
    try { return document.fonts.check(`16px 'Nathan'`); } catch { return true; }
  });
  useEffect(() => {
    if (ready || typeof document === 'undefined' || !document.fonts) return;
    let active = true;
    const settle = () => { if (active) setReady(true); };
    document.fonts.load(`16px 'Nathan'`).then(settle, settle);
    return () => { active = false; };
  }, [ready]);
  return ready;
}
