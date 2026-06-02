import {
  Board,
  BoardContactPhase,
  BoardContactType,
  type BoardContact,
} from "@harrishill/board-sdk";

type PlayerId = "p1" | "p2";
type Screen = "intro" | "playing" | "results";
type Decision = "approve" | "reject";
type ResultBand = "hit" | "flop" | "meh";

type SurfaceContact = Pick<
  BoardContact,
  "contactId" | "x" | "y" | "orientation" | "type" | "phase" | "glyphId" | "isTouched"
>;

interface TrendSet {
  id: string;
  label: string;
  hots: string[];
  nots: string[];
}

interface Pitch {
  id: string;
  title: string;
  logline: string;
  tags: string[];
  lines: Record<ResultBand, string>;
}

interface FilmResult {
  pitchTitle: string;
  money: number;
  stars: number;
  band: ResultBand;
  hotMatches: string[];
  notMatches: string[];
  line: string;
  trendLabel: string;
}

interface PhoneNote {
  id: number;
  result: FilmResult;
}

interface StampMark {
  decision: Decision;
  xPct: number;
  yPct: number;
}

interface PlayerState {
  id: PlayerId;
  name: string;
  ready: boolean;
  deck: Pitch[];
  deckIndex: number;
  currentPitch: Pitch;
  currentTrendIndex: number;
  pendingTrendQueue: number[];
  selectedInk: Decision | null;
  locked: boolean;
  stampMark: StampMark | null;
  reviewed: number;
  approved: number;
  rejected: number;
  score: number;
  results: FilmResult[];
  notifications: PhoneNote[];
}

interface GameState {
  screen: Screen;
  players: [PlayerState, PlayerState];
  durationMs: number;
  startedAt: number;
  endsAt: number;
  queuedTrendEvents: Set<number>;
  noteSeq: number;
}

const app = document.getElementById("app")!;
const contactLayer = document.getElementById("contact-layer")!;

const gameDurationMs = 60_000;
const trendSchedule = [
  { atElapsedMs: 18_000, trendIndex: 1 },
  { atElapsedMs: 36_000, trendIndex: 2 },
  { atElapsedMs: 49_000, trendIndex: 3 },
] as const;

const trendSets: TrendSet[] = [
  {
    id: "summer-fever",
    label: "Summer fever",
    hots: ["sharks", "time travel", "heists"],
    nots: ["musicals", "courtroom drama", "holiday romance"],
  },
  {
    id: "spooky-season",
    label: "Spooky season",
    hots: ["haunted house", "ancient curses", "found footage"],
    nots: ["superhero capes", "cooking", "space race"],
  },
  {
    id: "family-matinee",
    label: "Family matinee",
    hots: ["talking dogs", "cooking", "pirates"],
    nots: ["volcanoes", "found footage", "courtroom drama"],
  },
  {
    id: "prestige-week",
    label: "Prestige week",
    hots: ["courtroom drama", "teen detectives", "holiday romance"],
    nots: ["sharks", "dinosaurs", "heists"],
  },
];

const pitches: Pitch[] = [
  {
    id: "timeshark",
    title: "Timeshark",
    logline: "A marine biologist goes back in time to teach a shark how to stop a meteor.",
    tags: ["sharks", "time travel", "ocean disasters"],
    lines: {
      hit: "Timeshark takes a bite out of the box office.",
      flop: "Timeshark sinks with audiences and critics.",
      meh: "Timeshark stays afloat but fails to soar.",
    },
  },
  {
    id: "capernauts",
    title: "Capernauts",
    logline: "Retired astronauts reunite for a zero-gravity museum heist on opening night.",
    tags: ["space race", "heists"],
    lines: {
      hit: "Capernauts launches past projections.",
      flop: "Capernauts loses orbit before the weekend.",
      meh: "Capernauts floats along without much thrust.",
    },
  },
  {
    id: "the-haunted-sous-chef",
    title: "The Haunted Sous Chef",
    logline: "A ghost moves into a test kitchen and helps a nervous cook win a live finale.",
    tags: ["haunted house", "cooking"],
    lines: {
      hit: "The Haunted Sous Chef serves a surprise feast.",
      flop: "The Haunted Sous Chef leaves money on the table.",
      meh: "The Haunted Sous Chef plates a decent but forgettable dish.",
    },
  },
  {
    id: "jurassic-jury",
    title: "Jurassic Jury",
    logline: "A small-town lawyer must convince twelve dinosaurs that her client is innocent.",
    tags: ["dinosaurs", "courtroom drama"],
    lines: {
      hit: "Jurassic Jury roars in every market.",
      flop: "Jurassic Jury gets overruled by moviegoers.",
      meh: "Jurassic Jury deliberates its way to a modest total.",
    },
  },
  {
    id: "spy-poodle",
    title: "Spy Poodle",
    logline: "A talking dog with a tuxedo collar becomes the agency's least subtle secret weapon.",
    tags: ["talking dogs", "spy gadgets"],
    lines: {
      hit: "Spy Poodle fetches a franchise-sized opening.",
      flop: "Spy Poodle rolls over at the box office.",
      meh: "Spy Poodle performs a few tricks, then sits.",
    },
  },
  {
    id: "volcano-prom",
    title: "Volcano Prom",
    logline: "Teen detectives investigate a rigged prom vote inside an active volcano resort.",
    tags: ["volcanoes", "teen detectives"],
    lines: {
      hit: "Volcano Prom erupts with teen audiences.",
      flop: "Volcano Prom cools into ash by Sunday.",
      meh: "Volcano Prom bubbles without fully erupting.",
    },
  },
  {
    id: "cape-and-gown",
    title: "Cape and Gown",
    logline: "A retired superhero teaches detention while hiding a city-saving cape in the lockers.",
    tags: ["superhero capes", "teen detectives"],
    lines: {
      hit: "Cape and Gown graduates with honors.",
      flop: "Cape and Gown fails the final.",
      meh: "Cape and Gown passes, but nobody frames the report card.",
    },
  },
  {
    id: "pirate-planet",
    title: "Pirate Planet",
    logline: "Space pirates discover an ocean world where the treasure keeps changing hands.",
    tags: ["pirates", "space race", "ocean disasters"],
    lines: {
      hit: "Pirate Planet boards the weekend charts.",
      flop: "Pirate Planet walks the plank.",
      meh: "Pirate Planet finds some loot but misses the motherlode.",
    },
  },
  {
    id: "found-footage-bakery",
    title: "Found Footage Bakery",
    logline: "A cursed bakery livestream turns every cupcake into evidence.",
    tags: ["found footage", "cooking", "ancient curses"],
    lines: {
      hit: "Found Footage Bakery rises overnight.",
      flop: "Found Footage Bakery comes out underbaked.",
      meh: "Found Footage Bakery sells a few dozen tickets.",
    },
  },
  {
    id: "holiday-heist",
    title: "Holiday Heist",
    logline: "Exes fake a holiday engagement to steal back a town's missing snow machine.",
    tags: ["holiday romance", "heists"],
    lines: {
      hit: "Holiday Heist steals the season.",
      flop: "Holiday Heist gets caught in the act.",
      meh: "Holiday Heist pockets a small win.",
    },
  },
  {
    id: "curse-of-the-cape",
    title: "Curse of the Cape",
    logline: "A superhero cape is haunted by every sidekick who ever wore it.",
    tags: ["superhero capes", "ancient curses", "haunted house"],
    lines: {
      hit: "Curse of the Cape scares up strong grosses.",
      flop: "Curse of the Cape trips on its own origin story.",
      meh: "Curse of the Cape flutters through a quiet weekend.",
    },
  },
  {
    id: "dog-vs-dino",
    title: "Dog vs. Dino",
    logline: "A talking dog becomes mayor of a theme park moments before dinosaurs escape.",
    tags: ["talking dogs", "dinosaurs"],
    lines: {
      hit: "Dog vs. Dino chews through the competition.",
      flop: "Dog vs. Dino gets buried in the backyard.",
      meh: "Dog vs. Dino digs up a few laughs.",
    },
  },
  {
    id: "lava-law",
    title: "Lava Law",
    logline: "A courtroom drama pauses every ten minutes for another volcano objection.",
    tags: ["courtroom drama", "volcanoes"],
    lines: {
      hit: "Lava Law lays down a hot verdict.",
      flop: "Lava Law is held in contempt.",
      meh: "Lava Law settles out of court.",
    },
  },
  {
    id: "moonlight-musical",
    title: "Moonlight Musical",
    logline: "Teen detectives solve a lunar mystery by singing clues into spy gadgets.",
    tags: ["musicals", "teen detectives", "spy gadgets", "space race"],
    lines: {
      hit: "Moonlight Musical hits the high note.",
      flop: "Moonlight Musical goes flat.",
      meh: "Moonlight Musical hums one catchy chorus.",
    },
  },
  {
    id: "shark-court",
    title: "Shark Court",
    logline: "A brilliant shark lawyer defends a beach town from a suspicious insurance claim.",
    tags: ["sharks", "courtroom drama", "ocean disasters"],
    lines: {
      hit: "Shark Court wins the weekend on appeal.",
      flop: "Shark Court cannot sway the jury.",
      meh: "Shark Court takes a small settlement.",
    },
  },
  {
    id: "the-last-gingerbread",
    title: "The Last Gingerbread",
    logline: "A holiday baker and a time traveler protect the recipe that saves the future.",
    tags: ["holiday romance", "cooking", "time travel"],
    lines: {
      hit: "The Last Gingerbread tastes like a hit.",
      flop: "The Last Gingerbread crumbles fast.",
      meh: "The Last Gingerbread makes a pleasant snack.",
    },
  },
  {
    id: "reef-raiders",
    title: "Reef Raiders",
    logline: "Pirates, spy drones, and a suspicious dolphin chase a treasure map through a reef.",
    tags: ["pirates", "spy gadgets", "ocean disasters"],
    lines: {
      hit: "Reef Raiders dives into a rich opening.",
      flop: "Reef Raiders runs aground.",
      meh: "Reef Raiders finds shallow treasure.",
    },
  },
  {
    id: "mansion-404",
    title: "Mansion 404",
    logline: "Found footage from a smart haunted house exposes a teen detective club.",
    tags: ["found footage", "haunted house", "teen detectives"],
    lines: {
      hit: "Mansion 404 connects with audiences.",
      flop: "Mansion 404 cannot be found by ticket buyers.",
      meh: "Mansion 404 loads slowly but finishes.",
    },
  },
];

function makePlayer(id: PlayerId, name: string): PlayerState {
  const deck = shuffle(pitches);
  return {
    id,
    name,
    ready: false,
    deck,
    deckIndex: 1,
    currentPitch: deck[0],
    currentTrendIndex: 0,
    pendingTrendQueue: [],
    selectedInk: null,
    locked: false,
    stampMark: null,
    reviewed: 0,
    approved: 0,
    rejected: 0,
    score: 0,
    results: [],
    notifications: [],
  };
}

function createState(): GameState {
  return {
    screen: "intro",
    players: [makePlayer("p1", "Exec 1"), makePlayer("p2", "Exec 2")],
    durationMs: gameDurationMs,
    startedAt: 0,
    endsAt: 0,
    queuedTrendEvents: new Set(),
    noteSeq: 0,
  };
}

let state = createState();
let pendingTimers: number[] = [];
const liveContacts = new Map<number, SurfaceContact>();
const consumedContacts = new Set<number>();
let lastRenderedClockSecond = -1;

render();
wireActions();
wireInput();
wirePause();
requestAnimationFrame(tick);

function tick(now: number): void {
  if (state.screen === "playing") {
    const trendsChanged = queueTrendChanges(now);
    if (now >= state.endsAt) {
      endGame();
    } else {
      const clockSecond = Math.ceil((state.endsAt - now) / 1000);
      if (trendsChanged || clockSecond !== lastRenderedClockSecond) {
        lastRenderedClockSecond = clockSecond;
        render();
      }
    }
  }
  renderContactLayer();
  requestAnimationFrame(tick);
}

function wireActions(): void {
  app.addEventListener("click", (event) => {
    const target = event.target as HTMLElement;
    const actionEl = target.closest<HTMLElement>("[data-action]");
    if (!actionEl) {
      return;
    }

    const action = actionEl.dataset.action;
    if (action === "force-start") {
      startGame();
    } else if (action === "play-again") {
      resetToIntro();
    } else if (action === "end-game" && state.screen === "playing") {
      endGame();
    }
  });
}

function wireInput(): void {
  if (Board.isOnDevice) {
    Board.input.subscribe(handleBoardContacts);
    return;
  }

  document.body.classList.add("off-device");
  app.addEventListener("pointerdown", (event) => {
    const target = event.target as HTMLElement;
    if (target.closest("[data-action]")) {
      return;
    }
    processStampAt(event.clientX, event.clientY, 1);
  });
}

function handleBoardContacts(contacts: ReadonlyArray<SurfaceContact>): void {
  for (const contact of contacts) {
    if (contact.type !== BoardContactType.Glyph) {
      continue;
    }

    if (contact.phase === BoardContactPhase.Ended || contact.phase === BoardContactPhase.Canceled) {
      liveContacts.delete(contact.contactId);
      consumedContacts.delete(contact.contactId);
      continue;
    }

    liveContacts.set(contact.contactId, contact);
    if (!consumedContacts.has(contact.contactId)) {
      const consumed = processStampAt(contact.x, contact.y, contact.contactId);
      if (consumed) {
        consumedContacts.add(contact.contactId);
      }
    }
  }
}

function wirePause(): void {
  if (!Board.isOnDevice) {
    return;
  }

  configurePauseContext();
  window.setInterval(() => {
    const result = Board.pause.pollResult();
    if (result?.action !== "custom_button") {
      return;
    }
    if (result.customButtonId === "restart") {
      resetToIntro();
    } else if (result.customButtonId === "end" && state.screen === "playing") {
      endGame();
    }
  }, 500);
}

function configurePauseContext(): void {
  if (!Board.isOnDevice) {
    return;
  }

  Board.pause.setContext({
    gameId: "pitchr",
    gameName: "Pitchr",
    offerSaveOption: false,
    customButtons: [
      { id: "restart", title: "Restart", icon: "circulararrow" },
      { id: "end", title: "End Game", icon: "square" },
    ],
    audioTracks: [{ id: "sfx", name: "Sound", value: 80 }],
  });
}

function processStampAt(x: number, y: number, contactId: number): boolean {
  if (state.screen === "intro") {
    const player = playerForZone(x, y, "start");
    if (player) {
      player.ready = true;
      render();
      if (state.players.every((p) => p.ready)) {
        setTrackedTimeout(startGame, 180);
      }
      return true;
    }
    return false;
  }

  if (state.screen === "results") {
    const playAgain = isPointInElement(x, y, "play-again-pad");
    if (playAgain) {
      resetToIntro();
      return true;
    }
    return false;
  }

  const approvePlayer = playerForZone(x, y, "approve");
  if (approvePlayer) {
    approvePlayer.selectedInk = "approve";
    render();
    return false;
  }

  const rejectPlayer = playerForZone(x, y, "reject");
  if (rejectPlayer) {
    rejectPlayer.selectedInk = "reject";
    render();
    return false;
  }

  const pitchPlayer = playerForZone(x, y, "pitch");
  if (!pitchPlayer || pitchPlayer.locked || !pitchPlayer.selectedInk) {
    return false;
  }

  submitDecision(pitchPlayer, pitchPlayer.selectedInk, x, y);
  return true;
}

function startGame(): void {
  clearPendingTimers();
  const now = performance.now();
  state = createState();
  state.screen = "playing";
  state.startedAt = now;
  state.endsAt = now + state.durationMs;
  lastRenderedClockSecond = -1;
  configurePauseContext();
  render();
}

function resetToIntro(): void {
  clearPendingTimers();
  consumedContacts.clear();
  liveContacts.clear();
  state = createState();
  lastRenderedClockSecond = -1;
  configurePauseContext();
  render();
}

function endGame(): void {
  if (state.screen !== "playing") {
    return;
  }
  state.screen = "results";
  state.endsAt = performance.now();
  lastRenderedClockSecond = -1;
  render();
}

function queueTrendChanges(now: number): boolean {
  const elapsed = now - state.startedAt;
  let changed = false;
  for (const item of trendSchedule) {
    if (elapsed < item.atElapsedMs || state.queuedTrendEvents.has(item.trendIndex)) {
      continue;
    }
    state.queuedTrendEvents.add(item.trendIndex);
    for (const player of state.players) {
      player.pendingTrendQueue.push(item.trendIndex);
    }
    changed = true;
  }
  return changed;
}

function submitDecision(player: PlayerState, decision: Decision, x: number, y: number): void {
  const pitchEl = document.getElementById(`${player.id}-pitch`);
  const rect = pitchEl?.getBoundingClientRect();
  player.locked = true;
  player.reviewed += 1;
  player.stampMark = {
    decision,
    xPct: rect ? clamp(((x - rect.left) / rect.width) * 100, 12, 88) : 50,
    yPct: rect ? clamp(((y - rect.top) / rect.height) * 100, 18, 82) : 50,
  };

  if (decision === "approve") {
    player.approved += 1;
    const result = evaluatePitch(player.currentPitch, trendSets[player.currentTrendIndex]);
    player.results.push(result);
    player.score += result.money;
    setTrackedTimeout(() => {
      if (state.screen !== "playing" && state.screen !== "results") {
        return;
      }
      player.notifications.unshift({ id: state.noteSeq++, result });
      player.notifications = player.notifications.slice(0, 4);
      render();
    }, 680);
  } else {
    player.rejected += 1;
  }

  setTrackedTimeout(() => {
    if (state.screen !== "playing") {
      return;
    }
    advancePitch(player);
    render();
  }, 420);
  render();
}

function advancePitch(player: PlayerState): void {
  if (player.pendingTrendQueue.length > 0) {
    player.currentTrendIndex = player.pendingTrendQueue.shift() ?? player.currentTrendIndex;
  }
  if (player.deckIndex >= player.deck.length) {
    player.deck = shuffle(pitches);
    player.deckIndex = 0;
  }
  player.currentPitch = player.deck[player.deckIndex];
  player.deckIndex += 1;
  player.selectedInk = null;
  player.locked = false;
  player.stampMark = null;
}

function evaluatePitch(pitch: Pitch, trends: TrendSet): FilmResult {
  const hotMatches = pitch.tags.filter((tag) => trends.hots.includes(tag));
  const notMatches = pitch.tags.filter((tag) => trends.nots.includes(tag));
  const hotCount = hotMatches.length;
  const notCount = notMatches.length;
  const trendScore = hotCount - notCount;

  let succeeds: boolean;
  if (hotCount > 0 && notCount === 0) {
    succeeds = true;
  } else if (notCount > 0 && hotCount === 0) {
    succeeds = false;
  } else if (hotCount === notCount) {
    succeeds = Math.random() >= 0.5;
  } else {
    succeeds = Math.random() < clamp(0.5 + trendScore * 0.22, 0.12, 0.88);
  }

  const canMeh = Math.abs(trendScore) <= 1 && Math.random() < 0.22;
  let money: number;
  let band: ResultBand;
  if (canMeh) {
    money = roundMoney(randomBetween(-8, 16) + trendScore * randomBetween(3, 8));
    band = "meh";
  } else if (succeeds) {
    money = roundMoney(randomBetween(16, 43) + hotCount * randomBetween(19, 31) - notCount * randomBetween(4, 11));
    band = "hit";
  } else {
    money = -roundMoney(randomBetween(10, 32) + notCount * randomBetween(17, 29) - hotCount * randomBetween(3, 9));
    band = "flop";
  }

  const stars = roundHalf(
    clamp(2.6 + money / 55 + hotCount * 0.24 - notCount * 0.26 + randomBetween(-0.35, 0.35), 0.5, 5),
  );

  return {
    pitchTitle: pitch.title,
    money,
    stars,
    band,
    hotMatches,
    notMatches,
    line: `${pitch.lines[band]} ${trendDetail(hotMatches, notMatches)}`,
    trendLabel: trends.label,
  };
}

function trendDetail(hots: string[], nots: string[]): string {
  if (hots.length >= 3 && nots.length === 0) {
    return `Audiences loved ${formatList(hots)}.`;
  }
  if (nots.length >= 3 && hots.length === 0) {
    return `Critics could barely stand ${formatList(nots)}.`;
  }
  if (hots.length >= 2 && nots.length === 0) {
    return `${formatList(hots)} proved to be a winning formula.`;
  }
  if (nots.length >= 2 && hots.length === 0) {
    return `${formatList(nots)} fell flat with theatergoers.`;
  }
  if (hots.length > 0 && nots.length > 0) {
    return `${capitalize(hots[0])} was a hit, but ${nots[0]} dragged it down.`;
  }
  if (hots.length > 0) {
    return `Critics loved the ${hots[0]}.`;
  }
  if (nots.length > 0) {
    return `The ${nots[0]} trend kept buyers away.`;
  }
  return "With no trend advantage, marketing had to earn every ticket.";
}

function playerForZone(x: number, y: number, zone: string): PlayerState | null {
  for (const player of state.players) {
    if (isPointInElement(x, y, `${player.id}-${zone}`)) {
      return player;
    }
  }
  return null;
}

function isPointInElement(x: number, y: number, id: string): boolean {
  const el = document.getElementById(id);
  if (!el) {
    return false;
  }
  const rect = el.getBoundingClientRect();
  return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
}

function render(): void {
  app.innerHTML =
    state.screen === "intro"
      ? renderIntro()
      : state.screen === "playing"
        ? renderGameplay()
        : renderResults();
}

function renderIntro(): string {
  return `
    <section class="intro-screen">
      <div class="intro-title">
        <div class="logo-stamp">PITCHR</div>
        <h1>Pitchr</h1>
        <p>Greenlight the hits. Pass on the bombs.</p>
        <div class="device-pill">${Board.isOnDevice ? "Board device" : "Browser preview"}</div>
      </div>
      <div class="ready-row">
        ${state.players.map((player) => renderReadyPad(player)).join("")}
      </div>
      <button class="primary-action" data-action="force-start">Start Now</button>
    </section>
  `;
}

function renderReadyPad(player: PlayerState): string {
  return `
    <div id="${player.id}-start" class="ready-pad ${player.ready ? "ready" : ""}">
      <span>${escapeHtml(player.name)}</span>
      <strong>${player.ready ? "Ready" : "Stamp Start"}</strong>
    </div>
  `;
}

function renderGameplay(): string {
  const remainingMs = Math.max(0, state.endsAt - performance.now());
  return `
    <section class="game-shell">
      <div class="top-bar">
        <div>
          <p class="eyebrow">Pitchr</p>
          <h1>Greenlight Desk</h1>
        </div>
        <div class="timer-block">
          <span>Time</span>
          <strong>${formatClock(remainingMs)}</strong>
        </div>
        <button class="small-action" data-action="end-game">End</button>
      </div>
      <div class="player-grid">
        ${state.players.map((player) => renderPlayer(player, remainingMs)).join("")}
      </div>
    </section>
  `;
}

function renderPlayer(player: PlayerState, remainingMs: number): string {
  const trend = trendSets[player.currentTrendIndex];
  const pitch = player.currentPitch;
  const lockedClass = player.locked ? `locked ${player.selectedInk ?? ""}` : "";
  const stamp = player.stampMark
    ? `<div class="stamp-mark ${player.stampMark.decision}" style="left:${player.stampMark.xPct}%;top:${player.stampMark.yPct}%">${player.stampMark.decision === "approve" ? "OK" : "PASS"}</div>`
    : "";

  return `
    <article class="player-lane ${player.id}">
      <header class="lane-header">
        <div>
          <p class="eyebrow">${escapeHtml(player.name)}</p>
          <h2>${formatMoney(player.score)}</h2>
        </div>
        <div class="score-stack">
          <span>${player.approved} approved</span>
          <span>${player.rejected} passed</span>
        </div>
      </header>

      <section class="trend-board ${player.pendingTrendQueue.length ? "pending" : ""}">
        <div class="trend-heading">
          <strong>${escapeHtml(trend.label)}</strong>
          <span>${player.pendingTrendQueue.length ? "Update queued" : "Now tracking"}</span>
        </div>
        <div class="trend-columns">
          <div>
            <h3>Hots</h3>
            <div class="topic-list hot">${trend.hots.map(renderTopic).join("")}</div>
          </div>
          <div>
            <h3>Nots</h3>
            <div class="topic-list not">${trend.nots.map(renderTopic).join("")}</div>
          </div>
        </div>
      </section>

      <section id="${player.id}-pitch" class="pitch-card ${lockedClass}">
        <div class="script-label">Pitch ${player.reviewed + 1}</div>
        <h3>${escapeHtml(pitch.title)}</h3>
        <p>${escapeHtml(pitch.logline)}</p>
        <div class="tag-row">${pitch.tags.map(renderTag).join("")}</div>
        ${stamp}
      </section>

      <section class="stamp-row">
        <div id="${player.id}-approve" class="inkpad approve ${player.selectedInk === "approve" ? "selected" : ""}">
          <span>Green</span>
          <strong>Approve</strong>
        </div>
        <div id="${player.id}-reject" class="inkpad reject ${player.selectedInk === "reject" ? "selected" : ""}">
          <span>Red</span>
          <strong>Pass</strong>
        </div>
      </section>

      <section class="phone">
        <div class="phone-top">
          <span>Phone</span>
          <strong>${formatClock(remainingMs)}</strong>
        </div>
        <div class="notif-list">
          ${player.notifications.length ? player.notifications.map(renderNotification).join("") : `<div class="empty-note">No box office alerts</div>`}
        </div>
      </section>
    </article>
  `;
}

function renderNotification(note: PhoneNote): string {
  const result = note.result;
  return `
    <div class="notification ${result.band}">
      <div class="notif-line">
        <strong>${escapeHtml(result.pitchTitle)}</strong>
        <span>${formatMoney(result.money)}</span>
      </div>
      <p>${escapeHtml(result.line)}</p>
      <small>${result.stars.toFixed(1)} / 5 from ${escapeHtml(result.trendLabel)}</small>
    </div>
  `;
}

function renderResults(): string {
  const [p1, p2] = state.players;
  const winner = p1.score === p2.score ? null : p1.score > p2.score ? p1 : p2;
  return `
    <section class="results-screen">
      <div class="results-title">
        <p class="eyebrow">Final box office</p>
        <h1>${winner ? `${escapeHtml(winner.name)} wins` : "Split decision"}</h1>
        <p>${winner ? `${escapeHtml(winner.name)} made the stronger slate.` : "Both studios landed on the same total."}</p>
      </div>
      <div class="results-grid">
        ${state.players.map(renderPlayerResults).join("")}
      </div>
      <div id="play-again-pad" class="play-again-pad">
        <strong>Stamp Again</strong>
        <span>Replay Pitchr</span>
      </div>
      <button class="primary-action" data-action="play-again">Play Again</button>
    </section>
  `;
}

function renderPlayerResults(player: PlayerState): string {
  const hit = bestResult(
    player.results.filter((result) => result.money > 0),
    "max",
  );
  const flop = bestResult(
    player.results.filter((result) => result.money < 0),
    "min",
  );
  return `
    <article class="result-panel">
      <header>
        <p class="eyebrow">${escapeHtml(player.name)}</p>
        <h2>${formatMoney(player.score)}</h2>
      </header>
      <div class="stat-grid">
        <div><span>Reviewed</span><strong>${player.reviewed}</strong></div>
        <div><span>Approved</span><strong>${player.approved}</strong></div>
        <div><span>Passed</span><strong>${player.rejected}</strong></div>
        <div><span>Avg rating</span><strong>${averageStars(player).toFixed(1)}</strong></div>
      </div>
      <div class="result-callouts">
        <div>
          <span>Biggest hit</span>
          <strong>${hit ? `${escapeHtml(hit.pitchTitle)} ${formatMoney(hit.money)}` : "None"}</strong>
        </div>
        <div>
          <span>Biggest flop</span>
          <strong>${flop ? `${escapeHtml(flop.pitchTitle)} ${formatMoney(flop.money)}` : "None"}</strong>
        </div>
      </div>
      <div class="ledger">
        ${player.results.slice(-5).reverse().map(renderLedgerRow).join("") || `<div class="ledger-row empty">No approved films</div>`}
      </div>
    </article>
  `;
}

function renderLedgerRow(result: FilmResult): string {
  return `
    <div class="ledger-row ${result.band}">
      <span>${escapeHtml(result.pitchTitle)}</span>
      <strong>${formatMoney(result.money)}</strong>
    </div>
  `;
}

function renderTopic(topic: string): string {
  return `<span>${escapeHtml(topic)}</span>`;
}

function renderTag(tag: string): string {
  return `<span>${escapeHtml(tag)}</span>`;
}

function renderContactLayer(): void {
  if (!Board.isOnDevice || liveContacts.size === 0) {
    contactLayer.innerHTML = "";
    return;
  }
  contactLayer.innerHTML = [...liveContacts.values()]
    .map(
      (contact) => `
        <div class="contact-dot" style="left:${contact.x}px;top:${contact.y}px">
          <span>${contact.glyphId}</span>
        </div>
      `,
    )
    .join("");
}

function bestResult(results: FilmResult[], mode: "max" | "min"): FilmResult | null {
  if (!results.length) {
    return null;
  }
  return results.reduce((best, result) =>
    mode === "max"
      ? result.money > best.money
        ? result
        : best
      : result.money < best.money
        ? result
        : best,
  );
}

function averageStars(player: PlayerState): number {
  if (!player.results.length) {
    return 0;
  }
  return player.results.reduce((sum, result) => sum + result.stars, 0) / player.results.length;
}

function setTrackedTimeout(callback: () => void, delay: number): void {
  const timer = window.setTimeout(() => {
    pendingTimers = pendingTimers.filter((item) => item !== timer);
    callback();
  }, delay);
  pendingTimers.push(timer);
}

function clearPendingTimers(): void {
  for (const timer of pendingTimers) {
    window.clearTimeout(timer);
  }
  pendingTimers = [];
}

function formatClock(ms: number): string {
  const totalSeconds = Math.ceil(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

function formatMoney(value: number): string {
  const sign = value < 0 ? "-" : value > 0 ? "+" : "";
  return `${sign}$${Math.abs(value).toFixed(1)}M`;
}

function formatList(items: string[]): string {
  if (items.length <= 1) {
    return items[0] ?? "";
  }
  if (items.length === 2) {
    return `${items[0]} and ${items[1]}`;
  }
  return `${items.slice(0, -1).join(", ")}, and ${items[items.length - 1]}`;
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function shuffle<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[swapIndex]] = [copy[swapIndex], copy[index]];
  }
  return copy;
}

function randomBetween(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function roundMoney(value: number): number {
  return Math.round(value * 10) / 10;
}

function roundHalf(value: number): number {
  return Math.round(value * 2) / 2;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => {
    switch (char) {
      case "&":
        return "&amp;";
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case '"':
        return "&quot;";
      case "'":
        return "&#39;";
      default:
        return char;
    }
  });
}
