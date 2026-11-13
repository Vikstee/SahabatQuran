'use client';
import { studies } from '@/features/discover/studies';
import VideoCard from '@/features/discover/study-video-card';
import { useLoopRail } from './use-loop-rail';

export default function StudyRail() {
  const { rail, dragged } = useLoopRail();
  return (
    <div
      ref={rail}
      className="home-study-rail"
      role="region"
      aria-label="Video kajian pilihan"
      tabIndex={0}
      onDragStart={(event) => event.preventDefault()}
      onClickCapture={(event) => {
        if (dragged.current) {
          event.preventDefault();
          event.stopPropagation();
          dragged.current = false;
        }
      }}
    >
      {[0, 1, 2].map((copy) => (
        <div
          className="study-cycle loop-cycle"
          key={copy}
          aria-hidden={copy !== 1 ? true : undefined}
        >
          {studies.map((study) => (
            <VideoCard key={study.id} study={study} duplicate={copy !== 1} />
          ))}
        </div>
      ))}
    </div>
  );
}
