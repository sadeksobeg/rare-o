import { AudioThumbTile } from "@/components/storefront/audio-player-stage";
import { MaterialPlate } from "@/components/storefront/material-plate";
import { RoImage } from "@/components/ui/ro-image";
import { cn } from "@/lib/utils";

export type MediaItem = {
  path: string;
  alt: string;
  /** image | video | audio — admin-uploaded media kind */
  kind?: "image" | "video" | "audio" | string;
};

export function ProductMedia({
  images,
  plateCaption,
  priority = false,
  className,
}: {
  images: MediaItem[];
  plateCaption: string;
  priority?: boolean;
  className?: string;
}) {
  if (images.length === 0) {
    return <MaterialPlate caption={plateCaption} className={className} />;
  }

  const primary = images[0];

  return (
    <div className={cn("space-y-3", className)}>
      <div className="relative aspect-[4/5] overflow-hidden rounded-[var(--ro-r-xs)] bg-ro-sunken">
        {primary.kind === "audio" ? (
          <AudioThumbTile className="size-full" />
        ) : (
          <RoImage
            src={primary.path}
            alt={primary.alt}
            fill
            sizes="(max-width: 768px) 100vw, 50vw"
            className="object-cover"
            priority={priority}
          />
        )}
      </div>
      {images.length > 1 ? (
        <ul className="flex gap-2 overflow-x-auto">
          {images.map((img) => (
            <li
              key={img.path}
              className="relative size-[72px] shrink-0 overflow-hidden rounded-[var(--ro-r-xs)] bg-ro-sunken"
            >
              <RoImage
                src={img.path}
                alt={img.alt}
                fill
                sizes="72px"
                className="object-cover"
              />
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export function ProductThumb({
  path,
  alt,
  plateCaption,
  className,
  kind,
}: {
  path?: string | null;
  alt: string;
  plateCaption: string;
  className?: string;
  kind?: string;
}) {
  if (!path) {
    return (
      <MaterialPlate
        compact
        caption={plateCaption}
        className={cn("aspect-[4/5] w-full", className)}
      />
    );
  }

  if (kind === "video") {
    return (
      <div
        className={cn(
          "relative aspect-[4/5] overflow-hidden rounded-[var(--ro-r-xs)] bg-ro-sunken",
          className
        )}
      >
        <video
          src={path}
          className="size-full object-cover"
          muted
          playsInline
          preload="metadata"
          aria-label={alt}
        />
      </div>
    );
  }

  if (kind === "audio") {
    return (
      <AudioThumbTile
        className={cn("aspect-[4/5] w-full rounded-[var(--ro-r-xs)]", className)}
      />
    );
  }

  return (
    <div
      className={cn(
        "relative aspect-[4/5] overflow-hidden rounded-[var(--ro-r-xs)] bg-ro-sunken",
        className
      )}
    >
      <RoImage
        src={path}
        alt={alt}
        fill
        sizes="(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 240px"
        quality={72}
        className="ro-media-zoom object-cover transition-[transform,opacity] duration-500 ease-out group-hover:scale-[1.03]"
      />
    </div>
  );
}
