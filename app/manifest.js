export default function manifest() {
  return {
    name: "EduQuest — Learn by Adventure",
    short_name: "EduQuest",
    description:
      "Playful science and math quests for curious kids, plus question tools and reports for teachers.",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#fff9f0",
    theme_color: "#1b1a4b",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
