import { ACHIEVEMENTS } from "./constants";

const STORAGE_KEY = "playfree_dino_rush_v1";

export function getTodayKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

export function getDailyChallenge(dateKey = getTodayKey()) {
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
  }
  const templates = [
    { id: "daily_coins", title: "Daily Coin Run", desc: "Collect 25 coins in one run", target: 25, metric: "runCoins", rewardCoins: 35 },
    { id: "daily_dist", title: "Daily Expedition", desc: "Travel 750m in one run", target: 750, metric: "runDist", rewardCoins: 40 },
    { id: "daily_eggs", title: "Egg Hunt", desc: "Collect 3 dino eggs in one run", target: 3, metric: "runEggs", rewardCoins: 45 },
    { id: "daily_power", title: "Gadget Dash", desc: "Trigger 4 power-ups in one run", target: 4, metric: "runPowerups", rewardCoins: 35 },
  ];
  return { date: dateKey, ...templates[hash % templates.length] };
}

export function loadDinoSave() {
  const defaults = {
    bestScore: 0,
    bestDist: 0,
    coins: 0,
    totalCoins: 0,
    totalEggs: 0,
    powerupsUsed: 0,
    runs: 0,
    skin: "classic",
    accessory: "none",
    unlockedSkins: ["classic"],
    unlockedAccessories: ["none"],
    unlockedAchievements: [],
    completedDailyDate: "",
  };
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (!parsed || typeof parsed !== "object") return defaults;
    return { ...defaults, ...parsed };
  } catch {
    return defaults;
  }
}

export function saveDinoSave(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {}
}

export function evaluateAchievements(save) {
  const newlyUnlocked = [];
  for (const ach of ACHIEVEMENTS) {
    if (!save.unlockedAchievements.includes(ach.id) && ach.check(save)) {
      save.unlockedAchievements.push(ach.id);
      newlyUnlocked.push(ach);
    }
  }
  return newlyUnlocked;
}
