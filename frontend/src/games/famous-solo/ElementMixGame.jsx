import React, { useState } from "react";
import { soloAudio } from "./soloAudio";

const ELEMENTS = {
  Water: "💧",
  Fire: "🔥",
  Earth: "🌍",
  Air: "💨",
  Steam: "♨️",
  Lava: "🌋",
  Mud: "🟤",
  Dust: "🌫️",
  Rain: "🌧️",
  Plant: "🌱",
  Energy: "⚡",
  Stone: "🪨",
  Sand: "🏜️",
  Glass: "🪟",
  Ocean: "🌊",
  Cloud: "☁️",
  Storm: "⛈️",
  Tree: "🌳",
  Forest: "🌲",
  Wood: "🪵",
  Coal: "🪨",
  Diamond: "💎",
  Metal: "⚙️",
  Blade: "🗡️",
  Sun: "☀️",
  Moon: "🌙",
  Night: "🌌",
  Star: "⭐",
  Volcano: "🌋",
  Island: "🏝️",
  Snow: "❄️",
  Ice: "🧊",
  Glacier: "🏔️",
  Life: "🧬",
  Bird: "🐦",
  Fish: "🐟",
  Lizard: "🦎",
  Dragon: "🐉",
  Phoenix: "🔥",
  Ash: "🌑",
  Brick: "🧱",
  House: "🏠",
  City: "🏙️",
  Robot: "🤖",
  Spark: "✨",
};

const RECIPES = [
  ["Water", "Fire", "Steam"],
  ["Earth", "Fire", "Lava"],
  ["Earth", "Water", "Mud"],
  ["Earth", "Air", "Dust"],
  ["Air", "Water", "Rain"],
  ["Rain", "Earth", "Plant"],
  ["Fire", "Air", "Energy"],
  ["Lava", "Water", "Stone"],
  ["Stone", "Air", "Sand"],
  ["Sand", "Fire", "Glass"],
  ["Water", "Water", "Ocean"],
  ["Steam", "Air", "Cloud"],
  ["Cloud", "Energy", "Storm"],
  ["Plant", "Plant", "Tree"],
  ["Tree", "Tree", "Forest"],
  ["Tree", "Energy", "Wood"],
  ["Wood", "Fire", "Coal"],
  ["Coal", "Coal", "Diamond"],
  ["Stone", "Fire", "Metal"],
  ["Metal", "Stone", "Blade"],
  ["Fire", "Energy", "Sun"],
  ["Stone", "Sun", "Moon"],
  ["Moon", "Air", "Night"],
  ["Night", "Energy", "Star"],
  ["Lava", "Earth", "Volcano"],
  ["Ocean", "Volcano", "Island"],
  ["Cloud", "Rain", "Snow"],
  ["Water", "Snow", "Ice"],
  ["Ice", "Stone", "Glacier"],
  ["Ocean", "Energy", "Life"],
  ["Life", "Air", "Bird"],
  ["Life", "Water", "Fish"],
  ["Life", "Earth", "Lizard"],
  ["Lizard", "Fire", "Dragon"],
  ["Bird", "Fire", "Phoenix"],
  ["Fire", "Wood", "Ash"],
  ["Mud", "Fire", "Brick"],
  ["Brick", "Wood", "House"],
  ["House", "House", "City"],
  ["Metal", "Energy", "Robot"],
  ["Sun", "Star", "Spark"],
];

function lookupRecipe(a, b) {
  for (const [x, y, res] of RECIPES) {
    if ((x === a && y === b) || (x === b && y === a)) return res;
  }
  return null;
}

export default function ElementMixGame({ onScoreUpdate }) {
  const [unlocked, setUnlocked] = useState(["Water", "Fire", "Earth", "Air"]);
  const [slotA, setSlotA] = useState(null);
  const [slotB, setSlotB] = useState(null);
  const [banner, setBanner] = useState("Tap any 2 elements to mix new discoveries!");

  const totalCount = Object.keys(ELEMENTS).length;

  const pick = (name) => {
    if (!slotA) {
      setSlotA(name);
      soloAudio.cut();
      return;
    }
    const second = name;
    setSlotB(second);
    const out = lookupRecipe(slotA, second);
    if (out) {
      const isNew = !unlocked.includes(out);
      const next = isNew ? [...unlocked, out] : unlocked;
      setUnlocked(next);
      setBanner(isNew ? `✨ Discovered ${ELEMENTS[out]} ${out}!` : `Mixed ${ELEMENTS[out]} ${out}`);
      if (isNew) {
        soloAudio.win();
        onScoreUpdate?.(next.length * 50, `${next.length}/${totalCount} Elements`);
      } else {
        soloAudio.coin();
      }
    } else {
      setBanner(`No reaction between ${slotA} + ${second}. Try another pair!`);
      soloAudio.hit();
    }
    setTimeout(() => {
      setSlotA(null);
      setSlotB(null);
    }, 360);
  };

  const showHint = () => {
    const avail = RECIPES.find(([x, y, r]) => unlocked.includes(x) && unlocked.includes(y) && !unlocked.includes(r));
    if (avail) setBanner(`💡 Hint: Try combining ${ELEMENTS[avail[0]]} ${avail[0]} + ?`);
    else setBanner("🎉 You unlocked every element in the encyclopedia!");
  };

  return (
    <div className="fs-app-card" style={{ padding: 14, gap: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
        <strong>Encyclopedia: {unlocked.length} / {totalCount} Elements</strong>
        <div style={{ display: "flex", gap: 8 }}>
          <button type="button" className="fs-btn is-yellow" onClick={showHint}>
            💡 Hint
          </button>
          <button
            type="button"
            className="fs-btn is-coral"
            onClick={() => {
              setUnlocked(["Water", "Fire", "Earth", "Air"]);
              setSlotA(null);
              setSlotB(null);
              setBanner("Reset lab to 4 base elements!");
            }}
          >
            Reset Lab
          </button>
        </div>
      </div>

      <div
        style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          gap: 14,
          padding: 12,
          background: "#e0f2fe",
          border: "2px solid #25221f",
          borderRadius: 12,
        }}
      >
        <div style={{ minWidth: 110, padding: "10px 14px", background: "#fff", border: "2px solid #25221f", borderRadius: 10, textAlign: "center", fontWeight: 800 }}>
          {slotA ? `${ELEMENTS[slotA]} ${slotA}` : "Pick 1st"}
        </div>
        <strong style={{ fontSize: 22 }}>+</strong>
        <div style={{ minWidth: 110, padding: "10px 14px", background: "#fff", border: "2px solid #25221f", borderRadius: 10, textAlign: "center", fontWeight: 800 }}>
          {slotB ? `${ELEMENTS[slotB]} ${slotB}` : "Pick 2nd"}
        </div>
      </div>

      <div style={{ textAlign: "center", fontWeight: 800, minHeight: 24 }}>{banner}</div>

      <div
        style={{
          flex: 1,
          overflowY: "auto",
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(120px, 1fr))",
          gap: 8,
          alignContent: "start",
        }}
      >
        {unlocked.map((name) => (
          <button
            key={name}
            type="button"
            className="fs-btn"
            style={{
              background: slotA === name ? "#ffda57" : "#ffffff",
              padding: "10px 8px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
            }}
            onClick={() => pick(name)}
          >
            <span>{ELEMENTS[name] || "✨"}</span>
            <span>{name}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
