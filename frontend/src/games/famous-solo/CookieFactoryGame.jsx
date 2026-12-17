import React, { useEffect, useState } from "react";
import { soloAudio } from "./soloAudio";

const SHOP_ITEMS = [
  { id: "cursor", name: "Auto Cursor", icon: "🖱️", baseCost: 15, cps: 1 },
  { id: "grandma", name: "Cookie Chef", icon: "👵", baseCost: 80, cps: 5 },
  { id: "farm", name: "Sugar Farm", icon: "🌾", baseCost: 350, cps: 22 },
  { id: "bakery", name: "City Bakery", icon: "🥐", baseCost: 1400, cps: 90 },
  { id: "factory", name: "Cookie Factory", icon: "🏭", baseCost: 6000, cps: 380 },
  { id: "portal", name: "Cookie Portal", icon: "🌀", baseCost: 25000, cps: 1800 },
];

export default function CookieFactoryGame({ onScoreUpdate }) {
  const [cookies, setCookies] = useState(0);
  const [totalBaked, setTotalBaked] = useState(0);
  const [counts, setCounts] = useState({ cursor: 0, grandma: 0, farm: 0, bakery: 0, factory: 0, portal: 0 });
  const [frenzy, setFrenzy] = useState(0);
  const [goldenPos, setGoldenPos] = useState(null);
  const [popups, setPopups] = useState([]);

  const cpsBase = SHOP_ITEMS.reduce((sum, it) => sum + counts[it.id] * it.cps, 0);
  const cps = frenzy > 0 ? cpsBase * 5 : cpsBase;
  const clickPower = (1 + Math.floor(counts.cursor * 0.5) + counts.bakery * 3) * (frenzy > 0 ? 5 : 1);

  useEffect(() => {
    const id = setInterval(() => {
      if (cps > 0) {
        const add = cps / 10;
        setCookies((c) => c + add);
        setTotalBaked((t) => {
          const next = t + add;
          onScoreUpdate?.(Math.floor(next), `${cps}/sec`);
          return next;
        });
      }
      setFrenzy((f) => Math.max(0, f - 0.1));
      if (!goldenPos && Math.random() < 0.012) {
        setGoldenPos({ top: 18 + Math.random() * 60, left: 10 + Math.random() * 75 });
      }
    }, 100);
    return () => clearInterval(id);
  }, [cps, goldenPos, onScoreUpdate]);

  const bakeClick = () => {
    soloAudio.coin();
    const nextTotal = totalBaked + clickPower;
    setCookies((c) => c + clickPower);
    setTotalBaked(nextTotal);
    onScoreUpdate?.(Math.floor(nextTotal), `${cps}/sec`);
    const pid = Date.now() + Math.random();
    setPopups((p) => [...p.slice(-5), { id: pid, val: clickPower, x: 40 + (Math.random() - 0.5) * 35 }]);
  };

  const buy = (item) => {
    const owned = counts[item.id];
    const cost = Math.floor(item.baseCost * Math.pow(1.15, owned));
    if (cookies < cost) return;
    setCookies((c) => c - cost);
    setCounts((prev) => ({ ...prev, [item.id]: prev[item.id] + 1 }));
    soloAudio.win();
  };

  const claimGolden = () => {
    setGoldenPos(null);
    setFrenzy(8);
    const bonus = Math.max(50, cpsBase * 10);
    setCookies((c) => c + bonus);
    setTotalBaked((t) => t + bonus);
    soloAudio.win();
  };

  return (
    <div className="fs-app-card fs-cookie-layout">
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", position: "relative", background: "#fef3c7", borderRadius: 12, border: "2px solid #25221f", padding: 14 }}>
        <div style={{ fontSize: 28, fontWeight: 900 }}>{Math.floor(cookies).toLocaleString()} Cookies</div>
        <div style={{ fontSize: 13, fontWeight: 700, color: "#92400e", marginBottom: 14 }}>
          {cps.toLocaleString()} per second {frenzy > 0 ? `· 🔥 5× FRENZY (${frenzy.toFixed(1)}s)` : ""}
        </div>

        <button
          type="button"
          onClick={bakeClick}
          style={{
            width: 170,
            height: 170,
            borderRadius: "50%",
            border: "4px solid #25221f",
            background: "radial-gradient(circle at 35% 35%, #f59e0b, #b45309)",
            boxShadow: "0 8px 0 #78350f",
            fontSize: 82,
            cursor: "pointer",
            transition: "transform 0.06s",
          }}
        >
          🍪
        </button>

        {popups.map((p) => (
          <div key={p.id} style={{ marginTop: 6, fontWeight: 900, color: "#b45309" }}>
            +{p.val}
          </div>
        ))}

        {goldenPos && (
          <button
            type="button"
            onClick={claimGolden}
            className="fs-btn is-yellow"
            style={{ position: "absolute", top: `${goldenPos.top}%`, left: `${goldenPos.left}%`, borderRadius: 999 }}
          >
            🌟 Golden Cookie!
          </button>
        )}
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 8, overflowY: "auto" }}>
        <strong style={{ fontSize: 15 }}>Bakery Upgrades</strong>
        {SHOP_ITEMS.map((item) => {
          const owned = counts[item.id];
          const cost = Math.floor(item.baseCost * Math.pow(1.15, owned));
          const afford = cookies >= cost;
          return (
            <button
              key={item.id}
              type="button"
              className="fs-btn"
              disabled={!afford}
              onClick={() => buy(item)}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "9px 12px",
                background: afford ? "#a1edcf" : "#e2e8f0",
                opacity: afford ? 1 : 0.72,
              }}
            >
              <span>
                {item.icon} <strong>{item.name}</strong> ({owned}) · +{item.cps}/s
              </span>
              <strong>🍪 {cost.toLocaleString()}</strong>
            </button>
          );
        })}
      </div>
    </div>
  );
}
