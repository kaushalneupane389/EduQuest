/**
 * Art registry — single source of truth for every illustration in EduQuest.
 *
 * Drop generated files into `public/art/` using the `file` path below, then
 * add the asset `id` to `READY_IDS` at the bottom of this file. Its status
 * flips to "ready" and <Art name="…" /> switches from the labelled
 * placeholder to the real image. Nothing else needs to change.
 *
 * Sizes, descriptions and image-generation prompts live in docs/ART_ASSETS.md.
 * Do not crop illustrations out of docs/design-reference.jpg — they are a
 * different art style and resolution from what the screens need.
 */

const ART_LIST = [
  // ── Scenes (full-screen backgrounds) ─────────────────────────────────────
  {
    key: "loginScene",
    id: "login-scene",
    group: "scene",
    title: "Login scene",
    width: 1920,
    height: 1080,
    alt: "A sunny storybook valley with a winding path leading up to a castle on a hill",
  },
  {
    key: "adventureScene",
    id: "adventure-scene",
    group: "scene",
    title: "Choose Your Adventure scene",
    width: 1920,
    height: 1080,
    alt: "A bright valley where an enchanted forest on the left meets a floating castle kingdom on the right",
  },

  // ── Characters (transparent cut-outs) ────────────────────────────────────
  {
    key: "boyExplorer",
    id: "boy-explorer",
    group: "character",
    title: "Boy explorer",
    width: 900,
    height: 1200,
    alt: "A cheerful boy explorer with a backpack, pointing toward the adventure ahead",
  },
  {
    key: "teacherCharacter",
    id: "teacher-character",
    group: "character",
    title: "Teacher character",
    width: 600,
    height: 800,
    alt: "A friendly teacher with glasses holding a pointer and a book",
  },

  // ── Brand ────────────────────────────────────────────────────────────────
  {
    key: "logoBanner",
    id: "logo-banner",
    group: "brand",
    title: "EduQuest logo banner",
    width: 1200,
    height: 520,
    alt: "EduQuest — Learn by Adventure",
  },

  // ── Maps (full-screen level maps) ────────────────────────────────────────
  {
    key: "mapScienceForest",
    id: "map-science-forest",
    group: "map",
    title: "Science Forest map",
    width: 1920,
    height: 1080,
    alt: "An enchanted forest map with a winding dirt path, five clear stops for level markers and a treehouse",
  },
  {
    key: "mapMathKingdom",
    id: "map-math-kingdom",
    group: "map",
    title: "Math Kingdom sky-island map",
    width: 1920,
    height: 1080,
    alt: "Floating sky islands connected by rainbow bridges, with five clear stops for level markers and a castle",
  },

  // ── Quiz backgrounds ─────────────────────────────────────────────────────
  {
    key: "quizBgScience",
    id: "quiz-bg-science",
    group: "background",
    title: "Science quiz background",
    width: 1920,
    height: 1080,
    alt: "",
  },
  {
    key: "quizBgMath",
    id: "quiz-bg-math",
    group: "background",
    title: "Math quiz background",
    width: 1920,
    height: 1080,
    alt: "",
  },

  // ── Game card art ────────────────────────────────────────────────────────
  {
    key: "cardScienceForest",
    id: "card-science-forest",
    group: "card",
    title: "Science Forest card art",
    width: 1200,
    height: 900,
    alt: "A curious fox explorer in a lush science forest with a giant laboratory flask and butterflies",
  },
  {
    key: "cardMathKingdom",
    id: "card-math-kingdom",
    group: "card",
    title: "Math Kingdom card art",
    width: 1200,
    height: 900,
    alt: "A smiling royal castle in the clouds with floating numbers, shapes and a potion of puzzles",
  },

  // ── Props ────────────────────────────────────────────────────────────────
  {
    key: "trophy",
    id: "trophy",
    group: "prop",
    title: "Gold trophy",
    width: 800,
    height: 800,
    alt: "A shiny golden trophy cup with a star",
  },
  {
    key: "owlGuide",
    id: "owl-guide",
    group: "prop",
    title: "Owl guide (optional)",
    width: 800,
    height: 800,
    alt: "A wise, friendly owl holding a small lantern",
  },

  // ── Avatars ──────────────────────────────────────────────────────────────
  ...["fox", "panda", "lion", "tiger", "frog", "owl", "koala", "bunny", "unicorn", "octopus", "penguin", "bee"].map(
    (name) => ({
      key: `avatar${name.charAt(0).toUpperCase()}${name.slice(1)}`,
      id: `avatar-${name}`,
      group: "avatar",
      title: `${name.charAt(0).toUpperCase()}${name.slice(1)} avatar`,
      width: 256,
      height: 256,
      alt: `A smiling ${name} avatar`,
    }),
  ),
];

/** Default status for every asset until the generated art is dropped in. */
const READY_IDS = new Set([]);

export const ART = Object.fromEntries(
  ART_LIST.map((asset) => [
    asset.key,
    {
      ...asset,
      file: `/art/${asset.id}.webp`,
      placeholder: `/art/placeholders/${asset.id}.svg`,
      status: READY_IDS.has(asset.id) ? "ready" : "placeholder",
    },
  ]),
);

export const ART_ASSETS = Object.values(ART);

export const ART_GROUPS = {
  scene: "Scenes",
  character: "Characters",
  brand: "Brand",
  map: "Maps",
  background: "Quiz backgrounds",
  card: "Game card art",
  prop: "Props",
  avatar: "Avatars",
};

export function getArt(name) {
  return ART[name] || null;
}

/** Number of assets still showing a placeholder (used by the styleguide page). */
export function countPlaceholders() {
  return ART_ASSETS.filter((asset) => asset.status !== "ready").length;
}
