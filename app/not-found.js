import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Compass, Home, MapPin } from "lucide-react";

export const metadata = {
  title: "Page Not Found",
  description: "This page wandered off the learning trail.",
};

export default function NotFound() {
  return (
    <main className="not-found-page">
      <div className="not-found-blob blob-left" aria-hidden="true" />
      <div className="not-found-blob blob-right" aria-hidden="true" />
      <div className="not-found-card eq-card">
        <div className="not-found-art">
          <Image
            src="/images/eduquest-lost-404.webp"
            alt="A friendly owl explorer reading a map at a fork in the forest path"
            width={1080}
            height={810}
            priority
            sizes="(max-width: 860px) 90vw, 440px"
            className="not-found-image"
          />
          <span className="not-found-number" aria-hidden="true">
            4<span>0</span>4
          </span>
          <span className="not-found-pin" aria-hidden="true">
            <MapPin size={22} />
          </span>
        </div>

        <div className="not-found-copy">
          <span className="eyebrow">
            <Compass size={14} /> Off the trail
          </span>
          <h1>Lost in the Whispering Woods?</h1>
          <p>
            This page wandered off the learning trail. Don&apos;t worry — even the
            best explorers take a wrong turn now and then. Let&apos;s get you back
            to the adventure.
          </p>
          <div className="not-found-actions">
            <Link href="/dashboard" className="btn btn-primary btn-lg">
              <Home size={19} /> Back to Dashboard
            </Link>
            <Link href="/games" className="btn btn-white btn-lg">
              <Compass size={19} /> Explore Adventures
            </Link>
          </div>
          <p className="not-found-hint">
            <ArrowLeft size={15} /> Or tap the back button to return the way you came.
          </p>
        </div>
      </div>
    </main>
  );
}
