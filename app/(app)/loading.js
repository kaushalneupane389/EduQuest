export default function AppLoading() {
  return (
    <div className="stack-lg" role="status" aria-live="polite" aria-label="Loading page">
      <div className="skeleton skeleton-title" aria-hidden="true" />
      <div className="skeleton skeleton-banner" aria-hidden="true" />
      <div className="grid gap-4 sm:grid-cols-3" aria-hidden="true">
        <div className="skeleton skeleton-stat" />
        <div className="skeleton skeleton-stat" />
        <div className="skeleton skeleton-stat" />
      </div>
      <div className="grid gap-5 md:grid-cols-2" aria-hidden="true">
        <div className="skeleton skeleton-game" />
        <div className="skeleton skeleton-game" />
      </div>
      <span className="sr-only">Loading your page…</span>
    </div>
  );
}
