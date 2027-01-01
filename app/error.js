"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Home, RotateCcw } from "lucide-react";

export default function ErrorPage({ error, retry }) {
  useEffect(() => {
    console.error("[EduQuest] Page error:", error);
  }, [error]);

  return (
    <main className="not-found-page">
      <div className="not-found-blob blob-left" aria-hidden="true" />
      <div className="not-found-blob blob-right" aria-hidden="true" />
      <div className="eq-card not-found-copy error-copy">
        <div className="empty-emoji" aria-hidden="true">🧗</div>
        <span className="eyebrow">Oops!</span>
        <h1>The page tripped on a vine.</h1>
        <p>
          Something unexpected happened while loading this page. Take a breath,
          then try again — your progress is safe.
        </p>
        <div className="not-found-actions">
          <button type="button" className="btn btn-primary btn-lg" onClick={() => retry()}>
            <RotateCcw size={19} /> Try again
          </button>
          <Link href="/dashboard" className="btn btn-white btn-lg">
            <Home size={19} /> Back to Dashboard
          </Link>
        </div>
      </div>
    </main>
  );
}
