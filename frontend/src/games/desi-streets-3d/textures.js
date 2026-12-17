import * as THREE from "three";

const cache = new Map();

function makeCanvasTexture(key, width, height, drawFn, repeatX = 1, repeatY = 1) {
  if (cache.has(key)) return cache.get(key);
  const cv = document.createElement("canvas");
  cv.width = width;
  cv.height = height;
  const ctx = cv.getContext("2d");
  drawFn(ctx, width, height);
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  cache.set(key, tex);
  return tex;
}

export function getAsphaltTexture() {
  return makeCanvasTexture("asphalt", 128, 128, (ctx, w, h) => {
    ctx.fillStyle = "#334155";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 160; i++) {
      ctx.fillStyle = i % 2 === 0 ? "#47556933" : "#1e293b33";
      ctx.fillRect((i * 37) % w, (i * 53) % h, 4, 4);
    }
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(w / 2 - 3, 8, 6, 42);
    ctx.fillRect(w / 2 - 3, 76, 6, 42);
  });
}

export function getAwningTexture(c1 = "#ef4444", c2 = "#fffdf6") {
  return makeCanvasTexture(`awning-${c1}-${c2}`, 128, 64, (ctx, w, h) => {
    const stripe = 16;
    for (let x = 0; x < w; x += stripe * 2) {
      ctx.fillStyle = c1;
      ctx.fillRect(x, 0, stripe, h);
      ctx.fillStyle = c2;
      ctx.fillRect(x + stripe, 0, stripe, h);
    }
  });
}

export function getWindowWallTexture(wallColor = "#fde68a") {
  return makeCanvasTexture(`wall-${wallColor}`, 128, 128, (ctx, w, h) => {
    ctx.fillStyle = wallColor;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#00000012";
    ctx.fillRect(0, h - 8, w, 8);
    // Stylish framed windows
    for (const wx of [18, 74]) {
      for (const wy of [20, 74]) {
        ctx.fillStyle = "#7c2d12";
        ctx.fillRect(wx - 3, wy - 3, 38, 36);
        ctx.fillStyle = "#bae6fd";
        ctx.fillRect(wx, wy, 32, 30);
        ctx.fillStyle = "#ffffffaa";
        ctx.fillRect(wx + 3, wy + 3, 9, 10);
        ctx.fillStyle = "#7c2d12";
        ctx.fillRect(wx + 15, wy, 2, 30);
        ctx.fillRect(wx, wy + 14, 32, 2);
      }
    }
  });
}

export function getCropFieldTexture() {
  return makeCanvasTexture("crop", 128, 128, (ctx, w, h) => {
    ctx.fillStyle = "#65a30d";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#4d7c0f";
    for (let y = 0; y < h; y += 16) {
      ctx.fillRect(0, y, w, 7);
    }
  }, 4, 4);
}

export function disposeCachedTextures() {
  for (const tex of cache.values()) {
    tex.dispose();
  }
  cache.clear();
}
