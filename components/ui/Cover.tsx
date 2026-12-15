import Image from "next/image";

type Props = {
  src: string | null;
  alt: string;
  // Shown when there is no photo yet.
  tint: string;
  label?: string;
  sizes: string;
  priority?: boolean;
  className?: string;
};

// A photo that fills its box, or a coloured panel until an admin uploads one.
export default function Cover({ src, alt, tint, label, sizes, priority, className = "" }: Props) {
  return (
    <div className={`relative overflow-hidden ${className}`} style={{ background: tint }}>
      {src ? (
        <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className="object-cover" />
      ) : (
        label && <span className="absolute bottom-3 left-4 text-sm font-semibold opacity-70">{label}</span>
      )}
    </div>
  );
}
