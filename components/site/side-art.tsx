import Image from "next/image";

interface SideArtProps {
  src: string;
  width: number;
  height: number;
  className?: string;
  imgClassName?: string;
  mask?: "radial" | "linear-y" | "linear-l" | "linear-r";
  priority?: boolean;
  showOnMobile?: boolean;
}

const MASK_STYLES: Record<NonNullable<SideArtProps["mask"]>, string> = {
  radial: "radial-gradient(ellipse 75% 75% at 50% 50%, black 45%, transparent 100%)",
  "linear-y": "linear-gradient(to bottom, transparent 0%, black 18%, black 82%, transparent 100%)",
  "linear-l": "linear-gradient(to right, black 55%, transparent 100%)",
  "linear-r": "linear-gradient(to left, black 55%, transparent 100%)",
};

export function SideArt({
  src,
  width,
  height,
  className = "",
  imgClassName = "",
  mask = "radial",
  priority = false,
  showOnMobile = false,
}: SideArtProps) {
  const maskImage = MASK_STYLES[mask];

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none overflow-hidden rounded-[20px] opacity-90 side-art-float ${
        showOnMobile ? "block" : "hidden lg:block"
      } ${className}`}
      style={{
        maskImage,
        WebkitMaskImage: maskImage,
      }}
    >
      <Image
        src={src}
        alt=""
        width={width}
        height={height}
        priority={priority}
        className={`h-full w-full object-contain ${imgClassName}`}
      />
    </div>
  );
}
