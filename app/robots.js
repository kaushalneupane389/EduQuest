export default function robots() {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/dashboard", "/games", "/play", "/leaderboard", "/progress", "/settings", "/teacher"],
    },
  };
}
