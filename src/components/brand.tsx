import Image from 'next/image';

export function BrandLogo({
  wordmark = false,
  className = '',
}: {
  wordmark?: boolean;
  className?: string;
}) {
  return (
    <Image
      src={`/assets/brand-${wordmark ? 'wordmark' : 'mark'}.png`}
      width={wordmark ? 2172 : 1302}
      height={wordmark ? 724 : 1202}
      sizes={wordmark ? '240px' : '160px'}
      alt={wordmark ? 'Sahabat Qur’an' : ''}
      aria-hidden={wordmark ? undefined : true}
      className={`brand-art ${wordmark ? 'brand-wordmark' : 'brand-symbol'} ${className}`}
    />
  );
}
