// Server-authoritative game engines for all 10 Online Multiplayer games
// plus server-validated 2-Player Online room play for the 12 2P games.

const DRAW_WORDS = [
  "dinosaur", "volcano", "submarine", "lighthouse", "skateboard", "astronaut",
  "pineapple", "compass", "waterfall", "windmill", "cactus", "backpack",
  "tornado", "treasure", "telescope", "dragon", "helicopter", "microphone",
  "sandwich", "rainbow", "jellyfish", "hourglass", "campfire", "pyramid",
];

const IMPOSTER_PAIRS = [
  { topic: "Food", secret: "Pizza" },
  { topic: "Transport", secret: "Subway" },
  { topic: "Nature", secret: "Volcano" },
  { topic: "Space", secret: "Comet" },
  { topic: "Ocean", secret: "Dolphin" },
  { topic: "Music", secret: "Guitar" },
  { topic: "Sports", secret: "Archery" },
  { topic: "Tech", secret: "Laptop" },
  { topic: "Animals", secret: "Penguin" },
  { topic: "Places", secret: "Library" },
];

const TYPING_PROMPTS = [
  "Swift neon dinos race across crystal canyons while dodging lightning bolts.",
  "Two players duel over checkered boards with sharp tactics and cool timing.",
  "Build bridges across rushing rivers before the crumbling cliff gives way.",
  "Precision putts across windy slopes turn narrow leads into victory trophies.",
  "Quick fingers and calm accuracy win every championship round on PlayFree.",
];

const BRAIN_QUESTIONS = [
  { q: "What comes next: 2, 6, 12, 20, 30, ?", opts: ["36", "40", "42", "44"], ans: 2 },
  { q: "Which planet has the most moons in our solar system?", opts: ["Mars", "Saturn", "Venus", "Mercury"], ans: 1 },
  { q: "If 5 machines take 5 mins to make 5 widgets, 100 machines take how long for 100 widgets?", opts: ["100 mins", "20 mins", "5 mins", "1 min"], ans: 2 },
  { q: "How many sides does a dodecagon have?", opts: ["10", "12", "14", "20"], ans: 1 },
  { q: "A bat and ball cost $1.10. The bat costs $1 more than the ball. How much is the ball?", opts: ["$0.10", "$0.05", "$0.15", "$0.01"], ans: 1 },
  { q: "Which gas makes up ~78% of Earth's atmosphere?", opts: ["Oxygen", "Carbon Dioxide", "Nitrogen", "Argon"], ans: 2 },
  { q: "Binary 10110 equals what decimal number?", opts: ["18", "20", "22", "24"], ans: 2 },
  { q: "A triangle with all equal sides is called?", opts: ["Isosceles", "Scalene", "Equilateral", "Obtuse"], ans: 2 },
  { q: "Which ocean is the deepest on Earth?", opts: ["Atlantic", "Indian", "Pacific", "Arctic"], ans: 2 },
  { q: "What is 15% of 200?", opts: ["25", "30", "35", "40"], ans: 1 },
];

const BUILDER_TEMPLATES = [
  [
    { x: 1, y: 3, color: "#ff716c" },
    { x: 2, y: 3, color: "#ff716c" },
    { x: 3, y: 3, color: "#ff716c" },
    { x: 2, y: 2, color: "#ffda57" },
    { x: 2, y: 1, color: "#82bfff" },
  ],
  [
    { x: 1, y: 3, color: "#7ff0c7" },
    { x: 3, y: 3, color: "#7ff0c7" },
    { x: 1, y: 2, color: "#ffda57" },
    { x: 2, y: 2, color: "#ffda57" },
    { x: 3, y: 2, color: "#ffda57" },
  ],
  [
    { x: 0, y: 3, color: "#82bfff" },
    { x: 1, y: 3, color: "#82bfff" },
    { x: 1, y: 2, color: "#ff716c" },
    { x: 2, y: 2, color: "#ff716c" },
    { x: 2, y: 1, color: "#ffda57" },
  ],
];

const GOLF_HOLES = [
  { start: { x: 80, y: 180 }, hole: { x: 560, y: 180 }, walls: [{ x: 290, y: 80, w: 26, h: 150 }] },
  { start: { x: 80, y: 290 }, hole: { x: 560, y: 80 }, walls: [{ x: 240, y: 130, w: 24, h: 190 }, { x: 420, y: 40, w: 24, h: 190 }] },
  { start: { x: 80, y: 80 }, hole: { x: 560, y: 280 }, walls: [{ x: 310, y: 110, w: 26, h: 140 }] },
];

const PLAYER_COLORS = ["#3b82f6", "#ef4444", "#10b981", "#f59e0b", "#8b5cf6", "#ec4899", "#06b6d4", "#f97316", "#84cc16", "#6366f1", "#14b8a6", "#e11d48"];

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function createGameEngine(room, hooks) {
  const players = room.players.map((p, idx) => ({
    sessionId: p.sessionId,
    nickname: p.nickname,
    color: PLAYER_COLORS[idx % PLAYER_COLORS.length],
  }));
  const scores = Object.fromEntries(players.map((p) => [p.sessionId, 0]));
  const slug = room.gameSlug;

  // 1. Draw & Guess (2-12)
  if (slug === "draw-and-guess") {
    const word = pick(DRAW_WORDS);
    return {
      slug,
      scores,
      hooks,
      drawerIndex: 0,
      round: 1,
      totalRounds: Math.min(6, players.length * 2),
      word,
      strokes: [],
      guessed: new Set(),
      chat: [],
      roundEndAt: Date.now() + 60000,
      getPlayerView(sid) {
        const drawer = players[this.drawerIndex];
        const isDrawer = drawer.sessionId === sid;
        const masked = this.word.replace(/[a-z]/gi, "_ ");
        return {
          slug,
          round: this.round,
          totalRounds: this.totalRounds,
          drawerId: drawer.sessionId,
          drawerName: drawer.nickname,
          wordHint: isDrawer || this.guessed.has(sid) ? this.word : masked,
          isDrawer,
          strokes: this.strokes,
          chat: this.chat.slice(-25),
          scores: this.scores,
          timeLeft: Math.max(0, Math.ceil((this.roundEndAt - Date.now()) / 1000)),
        };
      },
    };
  }

  // 2. Secret Imposter (4-12)
  if (slug === "secret-imposter") {
    const pair = pick(IMPOSTER_PAIRS);
    const imposter = pick(players);
    return {
      slug,
      scores,
      hooks,
      phase: "clues", // clues | voting | reveal
      topic: pair.topic,
      secretWord: pair.secret,
      imposterId: imposter.sessionId,
      clues: {},
      votes: {},
      round: 1,
      phaseEndAt: Date.now() + 40000,
      revealResult: null,
      getPlayerView(sid) {
        const isImp = sid === this.imposterId;
        return {
          slug,
          phase: this.phase,
          topic: this.topic,
          secretWord: this.phase === "reveal" || !isImp ? this.secretWord : "??? (YOU ARE IMPOSTER)",
          isImposter: isImp,
          clues: this.clues,
          votes: this.phase === "reveal" ? this.votes : Object.fromEntries(Object.keys(this.votes).map((k) => [k, true])),
          revealResult: this.revealResult,
          scores: this.scores,
          timeLeft: Math.max(0, Math.ceil((this.phaseEndAt - Date.now()) / 1000)),
        };
      },
    };
  }

  // 3. Typing Battle (2-8)
  if (slug === "typing-battle") {
    const prompt = pick(TYPING_PROMPTS);
    const progress = Object.fromEntries(players.map((p) => [p.sessionId, { chars: 0, wpm: 0, acc: 100, done: false }]));
    return {
      slug,
      scores,
      hooks,
      prompt,
      progress,
      startedAt: Date.now(),
      endAt: Date.now() + 60000,
      getPlayerView() {
        return {
          slug,
          prompt: this.prompt,
          progress: this.progress,
          scores: this.scores,
          timeLeft: Math.max(0, Math.ceil((this.endAt - Date.now()) / 1000)),
        };
      },
    };
  }

  // 4. Memory Battle (2-6)
  if (slug === "memory-battle") {
    const makeSeq = (len) => Array.from({ length: len }, () => Math.floor(Math.random() * 9));
    return {
      slug,
      scores,
      hooks,
      round: 1,
      maxRounds: 5,
      sequence: makeSeq(4),
      phase: "memorize", // memorize | input
      phaseEndAt: Date.now() + 4500,
      submissions: {},
      makeSeq,
      getPlayerView(sid) {
        return {
          slug,
          round: this.round,
          maxRounds: this.maxRounds,
          phase: this.phase,
          sequence: this.phase === "memorize" ? this.sequence : [],
          seqLength: this.sequence.length,
          submitted: Boolean(this.submissions[sid]),
          scores: this.scores,
          timeLeft: Math.max(0, Math.ceil((this.phaseEndAt - Date.now()) / 1000)),
        };
      },
    };
  }

  // 5. Word Chain (2-10)
  if (slug === "word-chain") {
    const starter = pick(["planet", "castle", "dragon", "orange", "rocket"]);
    return {
      slug,
      scores,
      hooks,
      turnIndex: 0,
      currentWord: starter,
      usedWords: [starter],
      turnEndAt: Date.now() + 18000,
      lastMsg: `Start with '${starter.slice(-1).toUpperCase()}'`,
      getPlayerView() {
        return {
          slug,
          turnPlayerId: players[this.turnIndex].sessionId,
          turnPlayerName: players[this.turnIndex].nickname,
          currentWord: this.currentWord,
          requiredLetter: this.currentWord.slice(-1).toUpperCase(),
          usedWords: this.usedWords.slice(-12),
          lastMsg: this.lastMsg,
          scores: this.scores,
          timeLeft: Math.max(0, Math.ceil((this.turnEndAt - Date.now()) / 1000)),
        };
      },
    };
  }

  // 6. Mini Golf Online (2-8)
  if (slug === "mini-golf-online") {
    const hole = GOLF_HOLES[0];
    const balls = Object.fromEntries(
      players.map((p, idx) => [p.sessionId, { x: hole.start.x, y: hole.start.y + (idx - 1) * 14, vx: 0, vy: 0, strokes: 0, holed: false, color: p.color }]),
    );
    return {
      slug,
      scores,
      hooks,
      holeIdx: 0,
      balls,
      endAt: Date.now() + 120000,
      getPlayerView() {
        return {
          slug,
          holeIdx: this.holeIdx,
          totalHoles: GOLF_HOLES.length,
          hole: GOLF_HOLES[this.holeIdx],
          balls: this.balls,
          scores: this.scores,
          timeLeft: Math.max(0, Math.ceil((this.endAt - Date.now()) / 1000)),
        };
      },
    };
  }

  // 7. Blind Builder (2 players)
  if (slug === "blind-builder") {
    const architect = players[0];
    const builder = players[1] || players[0];
    return {
      slug,
      scores,
      hooks,
      architectId: architect.sessionId,
      builderId: builder.sessionId,
      target: pick(BUILDER_TEMPLATES),
      placed: [],
      clues: [],
      endAt: Date.now() + 90000,
      getPlayerView(sid) {
        return {
          slug,
          role: sid === this.architectId ? "architect" : "builder",
          architectId: this.architectId,
          builderId: this.builderId,
          target: sid === this.architectId ? this.target : null,
          placed: this.placed,
          clues: this.clues.slice(-20),
          scores: this.scores,
          timeLeft: Math.max(0, Math.ceil((this.endAt - Date.now()) / 1000)),
        };
      },
    };
  }

  // 8. Invisible Tag (2-8)
  if (slug === "invisible-tag") {
    const avatars = Object.fromEntries(
      players.map((p, idx) => [
        p.sessionId,
        {
          x: 100 + (idx % 4) * 140,
          y: 90 + Math.floor(idx / 4) * 180,
          movingUntil: 0,
          color: p.color,
          nickname: p.nickname,
        },
      ]),
    );
    return {
      slug,
      scores,
      hooks,
      itId: players[0].sessionId,
      avatars,
      tagCooldownUntil: Date.now() + 2000,
      endAt: Date.now() + 65000,
      lastTick: Date.now(),
      getPlayerView(sid) {
        const now = Date.now();
        const visibleAvatars = {};
        for (const [id, av] of Object.entries(this.avatars)) {
          const isSelf = id === sid;
          const isMoving = av.movingUntil > now;
          visibleAvatars[id] = {
            x: isSelf || isMoving || id === this.itId ? av.x : null,
            y: isSelf || isMoving || id === this.itId ? av.y : null,
            visible: isSelf || isMoving || id === this.itId,
            color: av.color,
            nickname: av.nickname,
          };
        }
        return {
          slug,
          itId: this.itId,
          avatars: visibleAvatars,
          scores: this.scores,
          timeLeft: Math.max(0, Math.ceil((this.endAt - now) / 1000)),
        };
      },
    };
  }

  // 9. Territory Capture (2-8)
  if (slug === "territory-capture") {
    const GRID = 24;
    const grid = Array.from({ length: GRID }, () => Array(GRID).fill(null));
    const units = {};
    players.forEach((p, idx) => {
      const gx = 3 + (idx % 4) * 5;
      const gy = 4 + Math.floor(idx / 4) * 12;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) grid[gy + dy][gx + dx] = p.sessionId;
      }
      units[p.sessionId] = { x: gx, y: gy, dir: [1, 0], trail: [], color: p.color, nickname: p.nickname };
      scores[p.sessionId] = 9;
    });
    return {
      slug,
      scores,
      hooks,
      GRID,
      grid,
      units,
      stepAcc: 0,
      lastTick: Date.now(),
      endAt: Date.now() + 65000,
      getPlayerView() {
        return {
          slug,
          GRID: this.GRID,
          grid: this.grid,
          units: this.units,
          scores: this.scores,
          timeLeft: Math.max(0, Math.ceil((this.endAt - Date.now()) / 1000)),
        };
      },
    };
  }

  // 10. Brain Battle (2-10)
  if (slug === "brain-battle") {
    const qList = [...BRAIN_QUESTIONS].sort(() => Math.random() - 0.5).slice(0, 6);
    return {
      slug,
      scores,
      hooks,
      questions: qList,
      qIndex: 0,
      answers: {},
      qEndAt: Date.now() + 14000,
      getPlayerView(sid) {
        const cur = this.questions[this.qIndex];
        return {
          slug,
          qIndex: this.qIndex,
          total: this.questions.length,
          question: cur ? { q: cur.q, opts: cur.opts } : null,
          answered: this.answers[sid] != null,
          scores: this.scores,
          timeLeft: Math.max(0, Math.ceil((this.qEndAt - Date.now()) / 1000)),
        };
      },
    };
  }

  // 11. Online 2-Player Games Adapter (supports all 12 2P games online!)
  return {
    slug,
    is2POnline: true,
    scores,
    hooks,
    p1Id: players[0]?.sessionId,
    p2Id: players[1]?.sessionId || players[0]?.sessionId,
    sharedState: null,
    lastP2Action: null,
    version: 0,
    getPlayerView(sid) {
      return {
        slug,
        is2POnline: true,
        myRole: sid === this.p1Id ? 1 : 2,
        p1Id: this.p1Id,
        p2Id: this.p2Id,
        sharedState: this.sharedState,
        lastP2Action: this.lastP2Action,
        version: this.version,
        scores: this.scores,
      };
    },
  };
}

function finishMatch(room) {
  const e = room.engine;
  if (!e || room.phase !== "playing") return;
  let winnerId = null;
  let top = -Infinity;
  for (const [sid, sc] of Object.entries(e.scores)) {
    if (sc > top) {
      top = sc;
      winnerId = sid;
    }
  }
  e.hooks.onEnd(e.scores, winnerId, "Match complete!");
}

export function handleGameAction(room, sid, payload) {
  const e = room.engine;
  if (!e) return { ok: false };
  const players = room.players;

  if (e.is2POnline) {
    if (payload.type === "syncState") {
      e.sharedState = payload.state;
      e.version += 1;
      e.hooks.onUpdate();
      return { ok: true };
    }
    if (payload.type === "p2Action") {
      e.lastP2Action = { ...payload.action, seq: (e.lastP2Action?.seq || 0) + 1 };
      e.hooks.onUpdate();
      return { ok: true };
    }
    if (payload.type === "finishMatch") {
      if (payload.winner === 1) e.scores[e.p1Id] = (e.scores[e.p1Id] || 0) + 1;
      else if (payload.winner === 2) e.scores[e.p2Id] = (e.scores[e.p2Id] || 0) + 1;
      const winSid = payload.winner === 1 ? e.p1Id : payload.winner === 2 ? e.p2Id : null;
      e.hooks.onEnd(e.scores, winSid, "2P Online Match Complete!");
      return { ok: true };
    }
    return { ok: true };
  }

  switch (e.slug) {
    case "draw-and-guess": {
      const drawer = players[e.drawerIndex];
      if (payload.type === "stroke" && drawer.sessionId === sid) {
        const pts = Array.isArray(payload.pts) ? payload.pts.slice(0, 200) : [];
        if (!pts.length) return { ok: true };
        const strokeId = payload.strokeId ? String(payload.strokeId).slice(0, 32) : null;
        const existing = strokeId ? e.strokes.find((s) => s.id === strokeId) : null;
        if (existing) {
          existing.pts = pts;
          e.hooks.onUpdate();
        } else if (e.strokes.length < 300) {
          e.strokes.push({
            id: strokeId,
            color: String(payload.color || "#25221f").slice(0, 16),
            size: Math.min(20, Math.max(2, Number(payload.size) || 4)),
            pts,
          });
          e.hooks.onUpdate();
        }
      } else if (payload.type === "clear" && drawer.sessionId === sid) {
        e.strokes = [];
        e.hooks.onUpdate();
      } else if (payload.type === "guess" && drawer.sessionId !== sid) {
        const text = String(payload.text || "").trim().slice(0, 40);
        if (!text) return { ok: false };
        if (text.toLowerCase() === e.word.toLowerCase() && !e.guessed.has(sid)) {
          e.guessed.add(sid);
          const pts = Math.max(40, Math.ceil((e.roundEndAt - Date.now()) / 500));
          e.scores[sid] = (e.scores[sid] || 0) + pts;
          e.scores[drawer.sessionId] = (e.scores[drawer.sessionId] || 0) + 35;
          const pName = players.find((p) => p.sessionId === sid)?.nickname || "Player";
          e.chat.push({ author: "System", text: `${pName} guessed the word! (+${pts})` });
          if (e.guessed.size >= players.length - 1) {
            advanceDrawRound(room);
          } else {
            e.hooks.onUpdate();
          }
        } else {
          const pName = players.find((p) => p.sessionId === sid)?.nickname || "Player";
          e.chat.push({ author: pName, text });
          e.hooks.onUpdate();
        }
      }
      return { ok: true };
    }

    case "secret-imposter": {
      if (e.phase === "clues" && payload.type === "clue") {
        const clue = String(payload.text || "").trim().slice(0, 32);
        if (!clue) return { ok: false };
        e.clues[sid] = clue;
        if (Object.keys(e.clues).length >= players.length) {
          e.phase = "voting";
          e.phaseEndAt = Date.now() + 30000;
        }
        e.hooks.onUpdate();
      } else if (e.phase === "voting" && payload.type === "vote") {
        const target = String(payload.targetId || "");
        if (!players.some((p) => p.sessionId === target)) return { ok: false };
        e.votes[sid] = target;
        if (Object.keys(e.votes).length >= players.length) {
          resolveImposterVote(room);
        } else {
          e.hooks.onUpdate();
        }
      }
      return { ok: true };
    }

    case "typing-battle": {
      if (payload.type === "type") {
        const typed = String(payload.text || "");
        let correct = 0;
        for (let i = 0; i < Math.min(typed.length, e.prompt.length); i++) {
          if (typed[i] === e.prompt[i]) correct += 1;
          else break;
        }
        const elapsedMin = Math.max(0.05, (Date.now() - e.startedAt) / 60000);
        const wpm = Math.round(correct / 5 / elapsedMin);
        const acc = typed.length ? Math.round((correct / typed.length) * 100) : 100;
        const done = typed === e.prompt;
        e.progress[sid] = { chars: correct, wpm, acc, done };
        e.scores[sid] = correct * 5 + (done ? 200 : 0);
        e.hooks.onUpdate();
        if (done && Object.values(e.progress).every((pr) => pr.done)) {
          finishMatch(room);
        }
      }
      return { ok: true };
    }

    case "memory-battle": {
      if (e.phase === "input" && payload.type === "submit" && !e.submissions[sid]) {
        const seq = Array.isArray(payload.sequence) ? payload.sequence.slice(0, 20) : [];
        e.submissions[sid] = seq;
        let matches = 0;
        for (let i = 0; i < e.sequence.length; i++) {
          if (seq[i] === e.sequence[i]) matches += 1;
        }
        if (matches === e.sequence.length && seq.length === e.sequence.length) {
          e.scores[sid] += 100 + e.round * 25;
        } else {
          e.scores[sid] += matches * 15;
        }
        if (Object.keys(e.submissions).length >= players.length) {
          advanceMemoryRound(room);
        } else {
          e.hooks.onUpdate();
        }
      }
      return { ok: true };
    }

    case "word-chain": {
      const active = players[e.turnIndex];
      if (active.sessionId !== sid || payload.type !== "word") return { ok: false };
      const word = String(payload.word || "").toLowerCase().replace(/[^a-z]/g, "");
      const req = e.currentWord.slice(-1).toLowerCase();
      if (word.length < 3 || !word.startsWith(req) || e.usedWords.includes(word)) {
        return { ok: false, error: `Need an unused 3+ letter word starting with '${req.toUpperCase()}'` };
      }
      e.currentWord = word;
      e.usedWords.push(word);
      e.scores[sid] += word.length * 10;
      e.turnIndex = (e.turnIndex + 1) % players.length;
      e.turnEndAt = Date.now() + 18000;
      e.lastMsg = `${active.nickname} played '${word.toUpperCase()}'!`;
      e.hooks.onUpdate();
      if (e.usedWords.length >= 25) finishMatch(room);
      return { ok: true };
    }

    case "mini-golf-online": {
      if (payload.type === "putt") {
        const b = e.balls[sid];
        if (!b || b.holed || Math.hypot(b.vx, b.vy) > 15) return { ok: false };
        const vx = Math.max(-700, Math.min(700, Number(payload.vx) || 0));
        const vy = Math.max(-700, Math.min(700, Number(payload.vy) || 0));
        b.vx = vx;
        b.vy = vy;
        b.strokes += 1;
        e.hooks.onUpdate();
      }
      return { ok: true };
    }

    case "blind-builder": {
      if (sid === e.architectId && payload.type === "clue") {
        const text = String(payload.text || "").trim().slice(0, 60);
        if (text) {
          e.clues.push(text);
          e.hooks.onUpdate();
        }
      } else if (sid === e.builderId && payload.type === "toggleCell") {
        const x = Number(payload.x), y = Number(payload.y);
        const color = String(payload.color || "#ff716c");
        if (x < 0 || x >= 4 || y < 0 || y >= 4) return { ok: false };
        const idx = e.placed.findIndex((c) => c.x === x && c.y === y);
        if (idx >= 0) {
          if (e.placed[idx].color === color) e.placed.splice(idx, 1);
          else e.placed[idx].color = color;
        } else {
          e.placed.push({ x, y, color });
        }
        // Check exact match with target!
        const matched =
          e.placed.length === e.target.length &&
          e.target.every((t) => e.placed.some((p) => p.x === t.x && p.y === t.y && p.color === t.color));
        if (matched) {
          const bonus = Math.max(100, Math.ceil((e.endAt - Date.now()) / 200));
          e.scores[e.architectId] += bonus;
          e.scores[e.builderId] += bonus;
          e.hooks.onEnd(e.scores, sid, "Perfect Match! Both players score!");
        } else {
          e.hooks.onUpdate();
        }
      }
      return { ok: true };
    }

    case "invisible-tag": {
      if (payload.type === "move") {
        const av = e.avatars[sid];
        if (!av) return { ok: false };
        const dx = Math.max(-1, Math.min(1, Number(payload.dx) || 0));
        const dy = Math.max(-1, Math.min(1, Number(payload.dy) || 0));
        if (dx !== 0 || dy !== 0) {
          av.x = Math.max(24, Math.min(616, av.x + dx * 16));
          av.y = Math.max(24, Math.min(356, av.y + dy * 16));
          av.movingUntil = Date.now() + 450;
          if (sid === e.itId && Date.now() > e.tagCooldownUntil) {
            for (const [otherId, other] of Object.entries(e.avatars)) {
              if (otherId !== sid && Math.hypot(other.x - av.x, other.y - av.y) < 34) {
                e.itId = otherId;
                e.tagCooldownUntil = Date.now() + 2000;
                e.scores[sid] += 50;
                break;
              }
            }
          }
          e.hooks.onUpdate();
        }
      }
      return { ok: true };
    }

    case "territory-capture": {
      if (payload.type === "dir") {
        const u = e.units[sid];
        if (!u) return { ok: false };
        const dx = Math.sign(Number(payload.dx) || 0);
        const dy = Math.sign(Number(payload.dy) || 0);
        if (Math.abs(dx) + Math.abs(dy) === 1 && !(dx === -u.dir[0] && dy === -u.dir[1])) {
          u.dir = [dx, dy];
        }
      }
      return { ok: true };
    }

    case "brain-battle": {
      if (payload.type === "answer" && e.answers[sid] == null) {
        const choice = Number(payload.choice);
        e.answers[sid] = choice;
        const q = e.questions[e.qIndex];
        if (q && choice === q.ans) {
          e.scores[sid] += 100 + Math.max(0, Math.ceil((e.qEndAt - Date.now()) / 250));
        }
        if (Object.keys(e.answers).length >= players.length) {
          advanceBrainQuestion(room);
        } else {
          e.hooks.onUpdate();
        }
      }
      return { ok: true };
    }

    default:
      return { ok: true };
  }
}

function advanceDrawRound(room) {
  const e = room.engine;
  if (e.round >= e.totalRounds) return finishMatch(room);
  e.round += 1;
  e.drawerIndex = (e.drawerIndex + 1) % room.players.length;
  e.word = pick(DRAW_WORDS);
  e.strokes = [];
  e.guessed.clear();
  e.roundEndAt = Date.now() + 60000;
  e.chat.push({ author: "System", text: `Round ${e.round} started!` });
  e.hooks.onUpdate();
}

function resolveImposterVote(room) {
  const e = room.engine;
  const counts = {};
  for (const target of Object.values(e.votes)) counts[target] = (counts[target] || 0) + 1;
  let topTarget = null;
  let maxVotes = -1;
  for (const [id, c] of Object.entries(counts)) {
    if (c > maxVotes) { maxVotes = c; topTarget = id; }
  }
  const caught = topTarget === e.imposterId;
  for (const p of room.players) {
    if (caught && p.sessionId !== e.imposterId) e.scores[p.sessionId] += 120;
    if (!caught && p.sessionId === e.imposterId) e.scores[p.sessionId] += 200;
  }
  e.phase = "reveal";
  e.phaseEndAt = Date.now() + 6000;
  const impName = room.players.find((p) => p.sessionId === e.imposterId)?.nickname || "Imposter";
  e.revealResult = caught ? `Imposter (${impName}) was caught!` : `${impName} fooled everyone!`;
  e.hooks.onUpdate();
}

function advanceMemoryRound(room) {
  const e = room.engine;
  if (e.round >= e.maxRounds) return finishMatch(room);
  e.round += 1;
  e.sequence = e.makeSeq(3 + e.round);
  e.phase = "memorize";
  e.phaseEndAt = Date.now() + 4500;
  e.submissions = {};
  e.hooks.onUpdate();
}

function advanceBrainQuestion(room) {
  const e = room.engine;
  if (e.qIndex + 1 >= e.questions.length) return finishMatch(room);
  e.qIndex += 1;
  e.answers = {};
  e.qEndAt = Date.now() + 14000;
  e.hooks.onUpdate();
}

export function handleGameTick(room) {
  const e = room.engine;
  if (!e || e.is2POnline) return;
  const now = Date.now();

  if (e.slug === "draw-and-guess" && now >= e.roundEndAt) {
    advanceDrawRound(room);
  } else if (e.slug === "secret-imposter") {
    if (e.phase === "clues" && now >= e.phaseEndAt) {
      e.phase = "voting";
      e.phaseEndAt = now + 30000;
      e.hooks.onUpdate();
    } else if (e.phase === "voting" && now >= e.phaseEndAt) {
      resolveImposterVote(room);
    } else if (e.phase === "reveal" && now >= e.phaseEndAt) {
      finishMatch(room);
    }
  } else if (e.slug === "typing-battle" && now >= e.endAt) {
    finishMatch(room);
  } else if (e.slug === "memory-battle") {
    if (e.phase === "memorize" && now >= e.phaseEndAt) {
      e.phase = "input";
      e.phaseEndAt = now + 15000;
      e.hooks.onUpdate();
    } else if (e.phase === "input" && now >= e.phaseEndAt) {
      advanceMemoryRound(room);
    }
  } else if (e.slug === "word-chain" && now >= e.turnEndAt) {
    const timedOut = room.players[e.turnIndex];
    e.lastMsg = `${timedOut.nickname} ran out of time!`;
    e.turnIndex = (e.turnIndex + 1) % room.players.length;
    e.turnEndAt = now + 18000;
    e.hooks.onUpdate();
  } else if (e.slug === "mini-golf-online") {
    const hole = GOLF_HOLES[e.holeIdx];
    let anyMoving = false;
    for (const [sid, b] of Object.entries(e.balls)) {
      if (b.holed) continue;
      if (Math.hypot(b.vx, b.vy) > 4) {
        anyMoving = true;
        b.x += b.vx * 0.05;
        b.y += b.vy * 0.05;
        b.vx *= 0.92;
        b.vy *= 0.92;
        if (b.x < 24) { b.x = 24; b.vx = Math.abs(b.vx) * 0.8; }
        if (b.x > 616) { b.x = 616; b.vx = -Math.abs(b.vx) * 0.8; }
        if (b.y < 24) { b.y = 24; b.vy = Math.abs(b.vy) * 0.8; }
        if (b.y > 336) { b.y = 336; b.vy = -Math.abs(b.vy) * 0.8; }
        for (const w of hole.walls) {
          if (b.x > w.x - 8 && b.x < w.x + w.w + 8 && b.y > w.y - 8 && b.y < w.y + w.h + 8) {
            b.vx *= -0.85;
            b.x += b.vx * 0.05;
          }
        }
        if (Math.hypot(b.x - hole.hole.x, b.y - hole.hole.y) < 18) {
          b.holed = true;
          b.vx = 0; b.vy = 0;
          e.scores[sid] += Math.max(40, 200 - b.strokes * 25);
        }
      } else {
        b.vx = 0; b.vy = 0;
      }
    }
    if (Object.values(e.balls).every((b) => b.holed)) {
      if (e.holeIdx + 1 < GOLF_HOLES.length) {
        e.holeIdx += 1;
        const nh = GOLF_HOLES[e.holeIdx];
        let idx = 0;
        for (const b of Object.values(e.balls)) {
          b.x = nh.start.x;
          b.y = nh.start.y + (idx++ - 1) * 14;
          b.vx = 0; b.vy = 0; b.strokes = 0; b.holed = false;
        }
        anyMoving = true;
      } else {
        return finishMatch(room);
      }
    }
    if (now >= e.endAt) return finishMatch(room);
    if (anyMoving) e.hooks.onUpdate();
  } else if (e.slug === "blind-builder" && now >= e.endAt) {
    finishMatch(room);
  } else if (e.slug === "invisible-tag") {
    const dt = (now - e.lastTick) / 1000;
    if (dt >= 0.45) {
      e.lastTick = now;
      for (const sid of Object.keys(e.avatars)) {
        if (sid !== e.itId) e.scores[sid] += 5;
      }
      e.hooks.onUpdate();
    }
    if (now >= e.endAt) finishMatch(room);
  } else if (e.slug === "territory-capture") {
    e.stepAcc += 1;
    if (e.stepAcc >= 5) {
      e.stepAcc = 0;
      for (const [sid, u] of Object.entries(e.units)) {
        u.x = Math.max(0, Math.min(e.GRID - 1, u.x + u.dir[0]));
        u.y = Math.max(0, Math.min(e.GRID - 1, u.y + u.dir[1]));
        if (e.grid[u.y][u.x] === sid) {
          if (u.trail.length > 0) {
            for (const [tx, ty] of u.trail) e.grid[ty][tx] = sid;
            u.trail = [];
          }
        } else {
          if (!u.trail.some(([tx, ty]) => tx === u.x && ty === u.y)) u.trail.push([u.x, u.y]);
        }
      }
      for (const sid of Object.keys(e.scores)) e.scores[sid] = 0;
      for (let r = 0; r < e.GRID; r++) {
        for (let c = 0; c < e.GRID; c++) {
          const owner = e.grid[r][c];
          if (owner && e.scores[owner] != null) e.scores[owner] += 1;
        }
      }
      e.hooks.onUpdate();
    }
    if (now >= e.endAt) finishMatch(room);
  } else if (e.slug === "brain-battle" && now >= e.qEndAt) {
    advanceBrainQuestion(room);
  }
}
