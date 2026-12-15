import React from "react";

export const AVATARS = [
  { id: "dino", name: "Sprout Dino", bg: "#a1edcf" },
  { id: "cat", name: "Astro Cat", bg: "#ffda57" },
  { id: "bot", name: "Cyber Bot", bg: "#82bfff" },
  { id: "fox", name: "Ninja Fox", bg: "#ff9f68" },
  { id: "crab", name: "Coral Crab", bg: "#ff786b" },
  { id: "owl", name: "Moon Owl", bg: "#d4c0ff" },
  { id: "frog", name: "Sunny Frog", bg: "#bef264" },
  { id: "bear", name: "Knight Bear", bg: "#f3d2a2" },
];

export function AvatarIcon({ id = "dino", size = 36 }) {
  const meta = AVATARS.find((a) => a.id === id) || AVATARS[0];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      aria-hidden="true"
      style={{
        borderRadius: 10,
        border: "2px solid #25221f",
        background: meta.bg,
        flex: "none",
      }}
    >
      {id === "dino" && (
        <g stroke="#25221f" strokeWidth="2.2" strokeLinejoin="round">
          <path d="M12 10l-4-3 1 5-4 1 3 4" fill="#ff7a2f" />
          <circle cx="21" cy="21" r="10" fill="#20c997" />
          <circle cx="24" cy="18" r="2.2" fill="#25221f" />
          <path d="M18 25q4 3 8 0" fill="none" />
        </g>
      )}
      {id === "cat" && (
        <g stroke="#25221f" strokeWidth="2.2" strokeLinejoin="round">
          <path d="M10 17l2-9 7 5h2l7-5 2 9a10 10 0 1 1-20 0z" fill="#fffaf2" />
          <circle cx="16" cy="20" r="1.8" fill="#25221f" />
          <circle cx="24" cy="20" r="1.8" fill="#25221f" />
          <path d="M18 24l2 2 2-2" fill="none" />
        </g>
      )}
      {id === "bot" && (
        <g stroke="#25221f" strokeWidth="2.2" strokeLinejoin="round">
          <path d="M20 6v5" fill="none" />
          <circle cx="20" cy="6" r="2" fill="#ffda57" />
          <rect x="9" y="11" width="22" height="19" rx="5" fill="#e2e8f0" />
          <rect x="13" y="16" width="14" height="6" rx="3" fill="#1e293b" />
          <circle cx="17" cy="19" r="1.5" fill="#38bdf8" stroke="none" />
          <circle cx="23" cy="19" r="1.5" fill="#38bdf8" stroke="none" />
        </g>
      )}
      {id === "fox" && (
        <g stroke="#25221f" strokeWidth="2.2" strokeLinejoin="round">
          <path d="M9 13l4-6 7 5 7-5 4 6-11 18z" fill="#fb923c" />
          <circle cx="16" cy="18" r="1.8" fill="#25221f" />
          <circle cx="24" cy="18" r="1.8" fill="#25221f" />
          <circle cx="20" cy="28" r="2" fill="#25221f" />
        </g>
      )}
      {id === "crab" && (
        <g stroke="#25221f" strokeWidth="2.2" strokeLinejoin="round">
          <ellipse cx="20" cy="23" rx="11" ry="8" fill="#ef4444" />
          <path d="M9 16c-3-4-2-9 2-9M31 16c3-4 2-9-2-9" fill="none" />
          <circle cx="16" cy="21" r="1.8" fill="#25221f" />
          <circle cx="24" cy="21" r="1.8" fill="#25221f" />
        </g>
      )}
      {id === "owl" && (
        <g stroke="#25221f" strokeWidth="2.2" strokeLinejoin="round">
          <circle cx="20" cy="21" r="11" fill="#8b5cf6" />
          <circle cx="15" cy="19" r="4.2" fill="#fffaf2" />
          <circle cx="25" cy="19" r="4.2" fill="#fffaf2" />
          <circle cx="15" cy="19" r="1.6" fill="#25221f" />
          <circle cx="25" cy="19" r="1.6" fill="#25221f" />
          <path d="M18 23l2 3 2-3z" fill="#ffda57" />
        </g>
      )}
      {id === "frog" && (
        <g stroke="#25221f" strokeWidth="2.2" strokeLinejoin="round">
          <circle cx="14" cy="13" r="4.5" fill="#4ade80" />
          <circle cx="26" cy="13" r="4.5" fill="#4ade80" />
          <ellipse cx="20" cy="23" rx="12" ry="9" fill="#4ade80" />
          <circle cx="14" cy="13" r="1.6" fill="#25221f" />
          <circle cx="26" cy="13" r="1.6" fill="#25221f" />
          <path d="M15 24q5 4 10 0" fill="none" />
        </g>
      )}
      {id === "bear" && (
        <g stroke="#25221f" strokeWidth="2.2" strokeLinejoin="round">
          <circle cx="11" cy="12" r="4" fill="#b45309" />
          <circle cx="29" cy="12" r="4" fill="#b45309" />
          <circle cx="20" cy="21" r="11" fill="#d97706" />
          <ellipse cx="20" cy="24" rx="5" ry="4" fill="#fef3c7" />
          <circle cx="16" cy="19" r="1.7" fill="#25221f" />
          <circle cx="24" cy="19" r="1.7" fill="#25221f" />
        </g>
      )}
    </svg>
  );
}
