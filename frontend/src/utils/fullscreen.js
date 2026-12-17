import { useCallback, useEffect, useState } from "react";

export function isFullscreenActive() {
  if (typeof document === "undefined") return false;
  return Boolean(document.fullscreenElement || document.webkitFullscreenElement);
}

export async function enterFullscreen(targetEl) {
  if (typeof document === "undefined") return false;
  const el = targetEl || document.documentElement;
  try {
    if (el.requestFullscreen) {
      await el.requestFullscreen();
      return true;
    }
    if (el.webkitRequestFullscreen) {
      el.webkitRequestFullscreen();
      return true;
    }
  } catch {
    if (el !== document.documentElement && document.documentElement.requestFullscreen) {
      try {
        await document.documentElement.requestFullscreen();
        return true;
      } catch {}
    }
  }
  return false;
}

export async function exitFullscreen() {
  if (typeof document === "undefined") return;
  try {
    if (document.fullscreenElement && document.exitFullscreen) {
      await document.exitFullscreen();
    } else if (document.webkitFullscreenElement && document.webkitExitFullscreen) {
      document.webkitExitFullscreen();
    }
  } catch {}
}

export function useFullscreen(wrapRef) {
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const sync = () => setIsFullscreen(isFullscreenActive());
    sync();
    document.addEventListener("fullscreenchange", sync);
    document.addEventListener("webkitfullscreenchange", sync);
    return () => {
      document.removeEventListener("fullscreenchange", sync);
      document.removeEventListener("webkitfullscreenchange", sync);
    };
  }, []);

  const toggleFullscreen = useCallback(async () => {
    if (isFullscreenActive()) {
      await exitFullscreen();
      setIsFullscreen(false);
    } else {
      const ok = await enterFullscreen(wrapRef?.current || document.documentElement);
      if (ok) setIsFullscreen(true);
    }
  }, [wrapRef]);

  return { isFullscreen, toggleFullscreen };
}
