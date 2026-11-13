import Link from 'next/link';
import { BadgeCheck, Play } from 'lucide-react';
import type { Study } from './studies';

export function ChannelAvatar() {
  return (
    <img
      className="study-channel-avatar"
      src="/assets/lajnah-kemenag.jpg"
      width={34}
      height={34}
      alt=""
    />
  );
}

export default function VideoCard({
  study,
  compact = false,
  duplicate = false,
}: {
  study: Study;
  compact?: boolean;
  duplicate?: boolean;
}) {
  return (
    <Link
      prefetch={false}
      href={`/kajian/${study.id}`}
      className={`study-video-card ${compact ? 'is-compact' : ''}`}
      tabIndex={duplicate ? -1 : undefined}
    >
      <div className="study-video-thumbnail">
        <img src={study.poster} width={480} height={360} alt="" loading="lazy" />
        <span className="study-video-play" aria-hidden="true">
          <Play size={22} fill="currentColor" />
        </span>
      </div>
      <div className="study-video-info">
        <ChannelAvatar />
        <div>
          <h2>{study.title}</h2>
          <p>
            {study.channel} <BadgeCheck size={13} aria-hidden="true" />
          </p>
          <small>{study.category}</small>
        </div>
      </div>
    </Link>
  );
}
