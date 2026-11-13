import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, ChevronRight, type LucideIcon } from 'lucide-react';
import { BrandLoading } from './brand-loading';
import type { ReactNode } from 'react';

export function Art({ name, className = '' }: { name: string; className?: string }) {
  if (
    [
      'dua',
      'headphones',
      'history',
      'calendar',
      'route',
      'lightbulb',
      'target',
      'settings',
      'account',
    ].includes(name)
  )
    return (
      <Image
        src={`/assets/features/${name}-25d.png`}
        alt=""
        aria-hidden="true"
        width={1254}
        height={1254}
        sizes="96px"
        className={`icon-25d icon-object ${className}`}
      />
    );
  if (['treasure-map', 'ai-chat', 'quiz', 'learning-video'].includes(name))
    return (
      <Image
        src={`/assets/${name}-25d.png`}
        alt=""
        aria-hidden="true"
        width={1536}
        height={1024}
        sizes="160px"
        className={`icon-25d icon-object ${className}`}
        decoding="async"
      />
    );
  const bounds: Record<string, string> = {
    book: '25 65 545 460',
    clock: '563 55 460 460',
    compass: '1060 60 460 460',
    bookmark: '72 520 430 450',
    journal: '535 520 495 455',
    community: '1030 540 500 445',
  };
  return (
    <svg
      className={`icon-25d icon-object ${className}`}
      viewBox={bounds[name] ?? bounds.book}
      aria-hidden="true"
    >
      <image href="/assets/icons-25d-cutout.png" width="1536" height="1024" />
    </svg>
  );
}
export function Photo({
  name,
  className = '',
  alt = '',
  eager = false,
}: {
  name: string;
  className?: string;
  alt?: string;
  eager?: boolean;
}) {
  return (
    <img
      src={`/assets/${name}.${['reflection-art', 'editorial-book'].includes(name) ? 'webp' : 'jpg'}`}
      className={className}
      alt={alt}
      width="600"
      height="400"
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
    />
  );
}
export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`card ${className}`}>{children}</section>;
}
export function ButtonLink({
  href,
  children,
  secondary = false,
  className = '',
}: {
  href: string;
  children: ReactNode;
  secondary?: boolean;
  className?: string;
}) {
  return (
    <Link
      prefetch={false}
      href={href}
      className={`button ${secondary ? 'secondary' : ''} ${className}`}
    >
      {children}
    </Link>
  );
}
export function SectionHeading({
  title,
  href,
  label = 'Lihat semua',
}: {
  title: string;
  href?: string;
  label?: string;
}) {
  return (
    <div className="section-heading">
      <h2>{title}</h2>
      {href && (
        <Link prefetch={false} className="text-link" href={href}>
          {label} <ArrowRight size={14} aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}
export function Empty({
  art = 'journal',
  title,
  children,
}: {
  art?: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="app-empty">
      <Art name={art} />
      <h2>{title}</h2>
      {children}
    </div>
  );
}
export function Loading() {
  return (
    <div className="module-loading" role="status">
      <BrandLoading />
      <span className="sr-only">Memuat…</span>
    </div>
  );
}
export function ErrorMessage({ children }: { children: ReactNode }) {
  return (
    <p className="web-error" role="alert">
      {children}
    </p>
  );
}
export function SettingsLink({
  href,
  icon: Icon,
  children,
}: {
  href: string;
  icon: LucideIcon;
  children: ReactNode;
}) {
  return (
    <Link prefetch={false} className="settings-row fresh-settings-row" href={href}>
      <Icon size={21} aria-hidden="true" />
      <span>{children}</span>
      <ChevronRight size={17} aria-hidden="true" />
    </Link>
  );
}
