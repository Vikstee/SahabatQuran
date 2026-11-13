export default function QuranNumber({
  value,
  className = '',
}: {
  value: number;
  className?: string;
}) {
  return (
    <span className={`quran-number ${className}`}>
      <svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">
        <path d="M24 2 31 8 40 8 40 17 46 24 40 31 40 40 31 40 24 46 17 40 8 40 8 31 2 24 8 17 8 8 17 8Z" />
        <circle cx="24" cy="24" r="14" />
      </svg>
      <span>{value}</span>
    </span>
  );
}
