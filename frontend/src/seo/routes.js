import { AVAILABLE_GAMES, AVAILABLE_GAME_SLUGS, CATEGORIES } from "../../../shared/gameCatalog.js";
import {
  SITE_URL,
  SITE_NAME,
  DEFAULT_OG_IMAGE,
  HOME_SEO,
  MODE_PAGES,
  CATEGORY_DEFINITIONS,
  INFO_PAGES,
  GUIDES,
  getEnrichedGame,
  getGamesForCategory,
  getGamesForMode,
} from "../../../shared/gameSeoData.js";

export function normalizePath(pathname = "/") {
  if (!pathname) return "/";
  let p = pathname.split("?")[0].split("#")[0];
  if (!p.startsWith("/")) p = "/" + p;
  if (p.length > 1 && p.endsWith("/")) p = p.slice(0, -1);
  return p.toLowerCase();
}

function buildOrgAndWebsiteSchemas() {
  return [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: SITE_NAME,
      url: SITE_URL,
      logo: `${SITE_URL}/icon-512.png`,
      email: "computerscienceconnect@gmail.com",
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: SITE_NAME,
      url: SITE_URL,
      inLanguage: "en",
      potentialAction: {
        "@type": "SearchAction",
        target: `${SITE_URL}/games?q={search_term_string}`,
        "query-input": "required name=search_term_string",
      },
    },
  ];
}

function buildBreadcrumbSchema(items) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: `${SITE_URL}${item.path}`,
    })),
  };
}

function buildItemListSchema(games, listName, listPath) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: listName,
    url: `${SITE_URL}${listPath}`,
    numberOfItems: games.length,
    itemListElement: games.slice(0, 60).map((g, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: g.name,
      url: `${SITE_URL}/games/${g.slug}`,
    })),
  };
}

function buildFaqSchema(faqs) {
  if (!faqs || !faqs.length) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: f.a,
      },
    })),
  };
}

function buildGameSchemas(game, breadcrumbs) {
  const playModes =
    game.playMode === "single"
      ? ["SinglePlayer"]
      : game.playMode === "local2p"
        ? ["MultiPlayer", "CoOp"]
        : ["MultiPlayer", "CoOp"];

  const videoGame = {
    "@context": "https://schema.org",
    "@type": "VideoGame",
    name: game.name,
    description: game.description,
    url: game.canonicalUrl,
    image: `${SITE_URL}${game.ogImage}`,
    genre: game.categoryName,
    gamePlatform: ["Web Browser", "Desktop", "Mobile"],
    operatingSystem: "Any (Web Browser)",
    applicationCategory: "Game",
    playMode: playModes,
    numberOfPlayers: {
      "@type": "QuantitativeValue",
      minValue: game.minPlayers,
      maxValue: game.maxPlayers,
    },
    publisher: {
      "@type": "Organization",
      name: SITE_NAME,
      url: SITE_URL,
    },
    inLanguage: "en",
    isAccessibleForFree: true,
    datePublished: game.publishedAt,
    dateModified: game.updatedAt,
  };

  const webApp = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: game.name,
    operatingSystem: "Web Browser",
    applicationCategory: "GameApplication",
    url: game.canonicalUrl,
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
  };

  const webPage = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: game.seoTitle,
    description: game.metaDescription,
    url: game.canonicalUrl,
    inLanguage: "en",
    isPartOf: { "@type": "WebSite", name: SITE_NAME, url: SITE_URL },
  };

  const schemas = [webPage, videoGame, webApp, buildBreadcrumbSchema(breadcrumbs)];
  const faq = buildFaqSchema(game.faqs);
  if (faq) schemas.push(faq);
  return schemas;
}

export function resolveRoute(pathname = "/", search = "") {
  const path = normalizePath(pathname);
  const params = new URLSearchParams(search || "");
  const hasRoomInvite = Boolean(params.get("room"));
  const hasSearchParam = Boolean(params.get("q"));
  const isChallengeLink = Boolean(params.get("challenge"));

  // 1. Homepage
  if (path === "/") {
    const schemas = [
      ...buildOrgAndWebsiteSchemas(),
      {
        "@context": "https://schema.org",
        "@type": "WebPage",
        name: HOME_SEO.seoTitle,
        description: HOME_SEO.metaDescription,
        url: `${SITE_URL}/`,
        inLanguage: "en",
      },
      buildItemListSchema(AVAILABLE_GAMES, "All Free Browser Games on PlayFree", "/games"),
    ];
    const faq = buildFaqSchema(HOME_SEO.faqs);
    if (faq) schemas.push(faq);
    return {
      type: "home",
      path: "/",
      canonicalPath: "/",
      canonicalUrl: `${SITE_URL}/`,
      title: HOME_SEO.seoTitle,
      description: HOME_SEO.metaDescription,
      ogImage: `${SITE_URL}${HOME_SEO.ogImage}`,
      ogType: "website",
      noindex: hasRoomInvite || hasSearchParam,
      navActive: "Home",
      headerTitle: "Dashboard",
      breadcrumbs: [{ name: "Home", path: "/" }],
      games: AVAILABLE_GAMES,
      schemas,
    };
  }

  // 2. Mode Hubs (/games, /single-player, /two-player, /multiplayer, /new-games)
  const modePage = MODE_PAGES.find((m) => m.path === path);
  if (modePage) {
    const games = getGamesForMode(modePage.path);
    const breadcrumbs = [
      { name: "Home", path: "/" },
      { name: modePage.navName, path: modePage.path },
    ];
    const schemas = [
      {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: modePage.h1,
        description: modePage.metaDescription,
        url: `${SITE_URL}${modePage.path}`,
        inLanguage: "en",
      },
      buildBreadcrumbSchema(breadcrumbs),
      buildItemListSchema(games, modePage.h1, modePage.path),
    ];
    const faq = buildFaqSchema(modePage.faqs);
    if (faq) schemas.push(faq);

    return {
      type: "mode",
      path: modePage.path,
      canonicalPath: modePage.path,
      canonicalUrl: `${SITE_URL}${modePage.path}`,
      title: modePage.seoTitle,
      description: modePage.metaDescription,
      ogImage: `${SITE_URL}${modePage.ogImage}`,
      ogType: "website",
      noindex: hasRoomInvite || hasSearchParam,
      navActive: modePage.navName,
      headerTitle: modePage.navName,
      modePage,
      breadcrumbs,
      games,
      schemas,
    };
  }

  // 3. Categories Hub (/categories)
  if (path === "/categories") {
    const breadcrumbs = [
      { name: "Home", path: "/" },
      { name: "Categories", path: "/categories" },
    ];
    return {
      type: "categories",
      path: "/categories",
      canonicalPath: "/categories",
      canonicalUrl: `${SITE_URL}/categories`,
      title: "Game Categories – Browse Free Browser Games | PlayFree",
      description:
        "Browse PlayFree game categories including Arcade, Action, Puzzle, Skill, Strategy, Sports, Physics, Brain Games, and Drawing Games.",
      ogImage: `${SITE_URL}/og/categories.png`,
      ogType: "website",
      noindex: false,
      navActive: "Categories",
      headerTitle: "Categories",
      breadcrumbs,
      schemas: [
        {
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "Browse Game Categories",
          url: `${SITE_URL}/categories`,
        },
        buildBreadcrumbSchema(breadcrumbs),
      ],
    };
  }

  // 4. Individual Category Page (/category/:slug)
  if (path.startsWith("/category/")) {
    const slug = path.slice("/category/".length);
    const cat = CATEGORY_DEFINITIONS.find((c) => c.slug === slug);
    if (cat) {
      const games = getGamesForCategory(cat.slug);
      const breadcrumbs = [
        { name: "Home", path: "/" },
        { name: "Categories", path: "/categories" },
        { name: cat.name, path: `/category/${cat.slug}` },
      ];
      const schemas = [
        {
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: cat.h1,
          description: cat.metaDescription,
          url: `${SITE_URL}/category/${cat.slug}`,
          inLanguage: "en",
        },
        buildBreadcrumbSchema(breadcrumbs),
        buildItemListSchema(games, cat.h1, `/category/${cat.slug}`),
      ];
      const faq = buildFaqSchema(cat.faqs);
      if (faq) schemas.push(faq);

      return {
        type: "category",
        path,
        canonicalPath: path,
        canonicalUrl: `${SITE_URL}${path}`,
        title: cat.seoTitle,
        description: cat.metaDescription,
        ogImage: `${SITE_URL}${cat.ogImage}`,
        ogType: "website",
        noindex: hasRoomInvite,
        navActive: cat.name,
        headerTitle: cat.name,
        category: cat,
        breadcrumbs,
        games,
        schemas,
      };
    }
  }

  // 5. Individual Game Page (/games/:slug)
  if (path.startsWith("/games/")) {
    const slug = path.slice("/games/".length);
    const game = getEnrichedGame(slug);
    if (game && AVAILABLE_GAME_SLUGS.has(game.slug)) {
      const breadcrumbs = [
        { name: "Home", path: "/" },
        { name: game.categoryName, path: `/category/${game.categorySlug}` },
        { name: game.name, path: game.canonicalPath },
      ];
      return {
        type: "game",
        path: game.canonicalPath,
        canonicalPath: game.canonicalPath,
        canonicalUrl: game.canonicalUrl,
        title: game.seoTitle,
        description: game.metaDescription,
        ogImage: `${SITE_URL}${game.ogImage}`,
        ogType: "website",
        noindex: hasRoomInvite,
        navActive: game.categoryName,
        headerTitle: game.name,
        game,
        breadcrumbs,
        isChallengeLink,
        schemas: buildGameSchemas(game, breadcrumbs),
      };
    }
  }

  // 6. Guides Hub & Individual Guide (/guides, /guides/:slug)
  if (path === "/guides") {
    const breadcrumbs = [
      { name: "Home", path: "/" },
      { name: "Guides", path: "/guides" },
    ];
    return {
      type: "guides",
      path: "/guides",
      canonicalPath: "/guides",
      canonicalUrl: `${SITE_URL}/guides`,
      title: "Gaming Guides, Rules & High-Score Tips | PlayFree",
      description:
        "Read PlayFree's practical guides on the best no-download browser games, 2-player favorites, Dino Rush strategies, Chess rules, and Carrom scoring.",
      ogImage: `${SITE_URL}/og/guides.png`,
      ogType: "website",
      noindex: false,
      navActive: "Guides",
      headerTitle: "Gaming Guides",
      breadcrumbs,
      schemas: [
        {
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "PlayFree Gaming Guides & Tips",
          url: `${SITE_URL}/guides`,
        },
        buildBreadcrumbSchema(breadcrumbs),
      ],
    };
  }

  if (path.startsWith("/guides/")) {
    const slug = path.slice("/guides/".length);
    const guide = GUIDES.find((g) => g.slug === slug);
    if (guide) {
      const breadcrumbs = [
        { name: "Home", path: "/" },
        { name: "Guides", path: "/guides" },
        { name: guide.title, path: `/guides/${guide.slug}` },
      ];
      const articleSchema = {
        "@context": "https://schema.org",
        "@type": "Article",
        headline: guide.title,
        description: guide.metaDescription,
        image: `${SITE_URL}${guide.ogImage}`,
        datePublished: guide.publishedAt,
        dateModified: guide.updatedAt,
        author: {
          "@type": "Organization",
          name: guide.author,
          url: SITE_URL,
        },
        publisher: {
          "@type": "Organization",
          name: SITE_NAME,
          url: SITE_URL,
          logo: { "@type": "ImageObject", url: `${SITE_URL}/icon-512.png` },
        },
        mainEntityOfPage: `${SITE_URL}/guides/${guide.slug}`,
      };
      const schemas = [articleSchema, buildBreadcrumbSchema(breadcrumbs)];
      const faq = buildFaqSchema(guide.faqs);
      if (faq) schemas.push(faq);

      return {
        type: "guide",
        path: `/guides/${guide.slug}`,
        canonicalPath: `/guides/${guide.slug}`,
        canonicalUrl: `${SITE_URL}/guides/${guide.slug}`,
        title: guide.seoTitle,
        description: guide.metaDescription,
        ogImage: `${SITE_URL}${guide.ogImage}`,
        ogType: "article",
        noindex: false,
        navActive: "Guides",
        headerTitle: "Guide",
        guide,
        breadcrumbs,
        schemas,
      };
    }
  }

  // 7. Informational / Legal Pages
  const info = INFO_PAGES.find((p) => p.path === path);
  if (info) {
    const breadcrumbs = [
      { name: "Home", path: "/" },
      { name: info.name, path: info.path },
    ];
    return {
      type: "info",
      path: info.path,
      canonicalPath: info.path,
      canonicalUrl: `${SITE_URL}${info.path}`,
      title: info.seoTitle,
      description: info.metaDescription,
      ogImage: `${SITE_URL}${DEFAULT_OG_IMAGE}`,
      ogType: "website",
      noindex: false,
      navActive: info.name,
      headerTitle: info.name,
      infoPage: info,
      breadcrumbs,
      schemas: [
        {
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: info.h1,
          description: info.metaDescription,
          url: `${SITE_URL}${info.path}`,
        },
        buildBreadcrumbSchema(breadcrumbs),
      ],
    };
  }

  // 8. Personal Utility Views (Noindex)
  if (path === "/favorites" || path === "/recent") {
    const isFav = path === "/favorites";
    return {
      type: "personal",
      path,
      canonicalPath: path,
      canonicalUrl: `${SITE_URL}${path}`,
      title: `${isFav ? "Favorites" : "Recently Played"} | PlayFree Games`,
      description: "Your locally saved favorite and recently played browser games on PlayFree.",
      ogImage: `${SITE_URL}${DEFAULT_OG_IMAGE}`,
      ogType: "website",
      noindex: true,
      navActive: isFav ? "Favorites" : "Recently Played",
      headerTitle: isFav ? "Favorites" : "Recently Played",
      personalMode: isFav ? "fav" : "rec",
      breadcrumbs: [
        { name: "Home", path: "/" },
        { name: isFav ? "Favorites" : "Recently Played", path },
      ],
      schemas: [],
    };
  }

  // 9. 404 Not Found
  return {
    type: "not-found",
    path,
    canonicalPath: path,
    canonicalUrl: `${SITE_URL}${path}`,
    title: "Page Not Found (404) | PlayFree Games",
    description: "The page you requested could not be found on PlayFree Games. Browse all free browser games instead.",
    ogImage: `${SITE_URL}${DEFAULT_OG_IMAGE}`,
    ogType: "website",
    noindex: true,
    navActive: "",
    headerTitle: "Not Found",
    breadcrumbs: [{ name: "Home", path: "/" }],
    schemas: [],
  };
}
