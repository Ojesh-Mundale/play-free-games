import {
  GAME_CATALOG,
  AVAILABLE_GAMES,
  CATEGORIES,
  SIDEBAR_NAVS,
  DINO_RUSH_ID,
  DESI_STREETS_ID,
  getGameById,
  getGameBySlug,
} from "../../shared/gameCatalog.js";

export const games = GAME_CATALOG.map((g) => g.name);
export const cats = CATEGORIES;
export const genres = GAME_CATALOG.map((g) => g.genre);
export const tags = GAME_CATALOG.map((g) => g.tags);
export const navs = SIDEBAR_NAVS;
export const catalog = GAME_CATALOG;
export const availableGames = AVAILABLE_GAMES;
export { DINO_RUSH_ID, DESI_STREETS_ID, getGameById, getGameBySlug };
