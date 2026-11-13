import { ExternalLink, Image as ImageIcon, Play, BookOpen } from 'lucide-react';
import { locationMedia } from './locations';
export default function LocationMedia({ number }: { number: number }) {
  const media = locationMedia[number];
  if (!media) return null;
  return (
    <details className="khatam-location-media">
      <summary>Referensi kisah dan visual</summary>
      {number === 4 && (
        <figure>
          <img
            src="/assets/khatam/uhud-panorama.jpg"
            width={960}
            height={224}
            loading="lazy"
            alt="Panorama rangkaian batu Gunung Uhud di Madinah"
          />
          <figcaption>
            <a
              href="https://commons.wikimedia.org/wiki/File:Mount_Uhud_Panorama.jpg"
              target="_blank"
              rel="noreferrer"
            >
              Foto: Ahmed Abdulbasit · Wikimedia Commons
            </a>{' '}
            ·{' '}
            <a
              href="https://creativecommons.org/licenses/by-sa/4.0/"
              target="_blank"
              rel="noreferrer"
            >
              CC BY-SA 4.0
            </a>
          </figcaption>
        </figure>
      )}
      <div>
        {media.map((item) => (
          <a key={item.url} href={item.url} target="_blank" rel="noreferrer">
            {item.kind === 'video' ? (
              <Play size={17} />
            ) : item.kind === 'photo' ? (
              <ImageIcon size={17} />
            ) : (
              <BookOpen size={17} />
            )}
            <span>
              <strong>{item.title}</strong>
              <small>
                {item.publisher} ·{' '}
                {item.kind === 'video'
                  ? 'Video'
                  : item.kind === 'photo'
                    ? 'Gambar dan konteks'
                    : 'Bacaan'}
              </small>
            </span>
            <ExternalLink size={14} />
          </a>
        ))}
      </div>
    </details>
  );
}
