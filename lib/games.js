export const XP_PER_LEVEL = 500;
export const XP_PER_CORRECT = 10;
export const COINS_PER_CORRECT = 5;
export const PERFECT_BONUS_XP = 20;
export const QUESTIONS_PER_RUN = 4;
export const QUESTION_TIME_SECONDS = 30;
export const PASS_THRESHOLD = 0.5;

export const GAME_CATALOG = [
  {
    slug: "science-forest",
    title: "Science Forest",
    tagline: "Explore the world of science!",
    description:
      "Hike through an enchanted forest where every question helps the woods grow brighter.",
    image: "/images/eduquest-science-forest.webp",
    emoji: "🔬",
    theme: "forest",
    accent: "#16a36a",
    accentDark: "#0b7a4d",
    soft: "#e4f8ee",
    gradient: "linear-gradient(135deg, #0e9f6e 0%, #34c98a 100%)",
    stages: [
      {
        id: 1,
        title: "Plant Power",
        topic: "Plants",
        blurb: "Discover how green plants grow, drink, and make their own food.",
        emoji: "🌱",
      },
      {
        id: 2,
        title: "Habitat Hop",
        topic: "Habitats",
        blurb: "Meet amazing animals and find out where they call home.",
        emoji: "🦊",
      },
      {
        id: 3,
        title: "Matter Lab",
        topic: "Matter",
        blurb: "Mix, freeze, and melt your way through solids, liquids, and gases.",
        emoji: "🧪",
      },
      {
        id: 4,
        title: "Weather Watch",
        topic: "Weather",
        blurb: "Chase clouds, rain, and sunshine around the water cycle.",
        emoji: "🌦️",
      },
      {
        id: 5,
        title: "Body Quest",
        topic: "Human Body",
        blurb: "Explore the incredible systems that keep you moving and thinking.",
        emoji: "🫀",
      },
    ],
  },
  {
    slug: "math-kingdom",
    title: "Math Kingdom",
    tagline: "Solve math puzzles and unlock the kingdom!",
    description:
      "Cross rainbow bridges and crack number puzzles to reach the castle in the clouds.",
    image: "/images/eduquest-math-kingdom.webp",
    emoji: "🏰",
    theme: "kingdom",
    accent: "#5b5bf0",
    accentDark: "#3a37b8",
    soft: "#ecebff",
    gradient: "linear-gradient(135deg, #5457ee 0%, #9a6bff 100%)",
    stages: [
      {
        id: 1,
        title: "Number Bridge",
        topic: "Number Sense",
        blurb: "Cross the bridge with place value, rounding, and quick thinking.",
        emoji: "🔢",
      },
      {
        id: 2,
        title: "Fraction Falls",
        topic: "Fractions & Percent",
        blurb: "Slide down waterfalls of fractions, decimals, and percentages.",
        emoji: "🍰",
      },
      {
        id: 3,
        title: "Geometry Gate",
        topic: "Geometry",
        blurb: "Unlock shapes, angles, area, and perimeter puzzles.",
        emoji: "📐",
      },
      {
        id: 4,
        title: "Pattern Peaks",
        topic: "Patterns & Algebra",
        blurb: "Spot the pattern and climb to the next great adventure.",
        emoji: "🧩",
      },
      {
        id: 5,
        title: "Data Dungeon",
        topic: "Data & Probability",
        blurb: "Read charts, find averages, and outsmart probability puzzles.",
        emoji: "📊",
      },
    ],
  },
];

export const AVATARS = [
  { id: "fox", emoji: "🦊", label: "Fox", color: "#ffe8d2" },
  { id: "panda", emoji: "🐼", label: "Panda", color: "#e8f0f7" },
  { id: "lion", emoji: "🦁", label: "Lion", color: "#fff0c9" },
  { id: "tiger", emoji: "🐯", label: "Tiger", color: "#ffe7c7" },
  { id: "frog", emoji: "🐸", label: "Frog", color: "#dff6e3" },
  { id: "owl", emoji: "🦉", label: "Owl", color: "#efe8dc" },
  { id: "koala", emoji: "🐨", label: "Koala", color: "#e8eef5" },
  { id: "bunny", emoji: "🐰", label: "Bunny", color: "#fde8f0" },
  { id: "unicorn", emoji: "🦄", label: "Unicorn", color: "#f3e7ff" },
  { id: "octopus", emoji: "🐙", label: "Octopus", color: "#ffe4ee" },
  { id: "penguin", emoji: "🐧", label: "Penguin", color: "#e3f2fb" },
  { id: "bee", emoji: "🐝", label: "Bee", color: "#fff4c8" },
];

export const BADGES = [
  {
    id: "first-quest",
    name: "First Steps",
    description: "Finish your very first quest",
    emoji: "🎯",
    color: "#ffe8c2",
  },
  {
    id: "perfect-score",
    name: "Perfect Score",
    description: "Get every answer right in one quest",
    emoji: "💯",
    color: "#ffe1e1",
  },
  {
    id: "science-star",
    name: "Science Star",
    description: "Complete a Science Forest stage",
    emoji: "🔬",
    color: "#dff6e8",
  },
  {
    id: "math-wizard",
    name: "Math Wizard",
    description: "Complete a Math Kingdom stage",
    emoji: "🧙",
    color: "#e9e4ff",
  },
  {
    id: "forest-keeper",
    name: "Forest Keeper",
    description: "Complete every Science Forest stage",
    emoji: "🌳",
    color: "#d8f3e0",
  },
  {
    id: "kingdom-champion",
    name: "Kingdom Champion",
    description: "Complete every Math Kingdom stage",
    emoji: "👑",
    color: "#fff0bf",
  },
  {
    id: "level-5",
    name: "Rising Legend",
    description: "Reach Level 5",
    emoji: "⭐",
    color: "#fff3c4",
  },
  {
    id: "coin-collector",
    name: "Coin Collector",
    description: "Collect 200 coins",
    emoji: "🪙",
    color: "#ffe9b8",
  },
];

export const DIFFICULTIES = [
  { id: "easy", label: "Easy", color: "#16a36a" },
  { id: "medium", label: "Medium", color: "#d98a0b" },
  { id: "hard", label: "Hard", color: "#e04f5f" },
];

export const GRADE_OPTIONS = [
  "Grade 3",
  "Grade 4",
  "Grade 5",
  "Grade 6",
  "Grade 7",
  "Grade 8",
];

export function getGame(slug) {
  return GAME_CATALOG.find((game) => game.slug === slug) || null;
}

export function getStage(slug, stageId) {
  const game = getGame(slug);
  if (!game) return null;
  return game.stages.find((stage) => stage.id === Number(stageId)) || null;
}

export function getLevelInfo(xp = 0) {
  const safeXp = Math.max(0, Number(xp) || 0);
  const level = Math.floor(safeXp / XP_PER_LEVEL) + 1;
  const current = safeXp % XP_PER_LEVEL;
  return {
    level,
    current,
    needed: XP_PER_LEVEL,
    progress: Math.round((current / XP_PER_LEVEL) * 100),
    totalXp: safeXp,
  };
}

export function getAvatar(avatarId) {
  return AVATARS.find((avatar) => avatar.id === avatarId) || AVATARS[0];
}

export function getBadge(badgeId) {
  return BADGES.find((badge) => badge.id === badgeId) || null;
}

export function getDifficulty(difficultyId) {
  return (
    DIFFICULTIES.find((difficulty) => difficulty.id === difficultyId) ||
    DIFFICULTIES[0]
  );
}

export function getStarsForScore(correctCount, totalQuestions) {
  if (!totalQuestions) return 0;
  const ratio = correctCount / totalQuestions;
  if (ratio >= 1) return 3;
  if (ratio >= 0.75) return 2;
  if (ratio >= PASS_THRESHOLD) return 1;
  return 0;
}

export function getPassMark(totalQuestions) {
  return Math.max(1, Math.ceil(totalQuestions * PASS_THRESHOLD));
}

const NAME_HONORIFICS = new Set(["mr.", "mrs.", "ms.", "miss", "dr.", "prof.", "sir", "madam"]);

/** Friendly first name, skipping titles such as "Ms." or "Mr.". */
export function getFirstName(name) {
  const parts = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return "Explorer";
  if (parts.length > 1 && NAME_HONORIFICS.has(parts[0].toLowerCase())) {
    return parts[1];
  }
  return parts[0];
}

export function formatNumber(value) {
  return new Intl.NumberFormat("en-US").format(Number(value) || 0);
}

export function formatDate(date) {
  if (!date) return "";
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(parsed);
}

export function timeAgo(date) {
  if (!date) return "";
  const parsed = new Date(date);
  const seconds = Math.max(1, Math.floor((Date.now() - parsed.getTime()) / 1000));
  if (seconds < 60) return "Just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return formatDate(parsed);
}
