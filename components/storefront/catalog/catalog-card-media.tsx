"use client";

import { DepthFieldMedia } from "@/components/storefront/depth-field-media";
import { ProductThumb } from "@/components/storefront/product-media";
import { CatalogCardHoverImage } from "@/components/storefront/catalog/catalog-card-hover-image";
import type { DepthEllipse } from "@/lib/catalog/depth-field";
import { cn } from "@/lib/utils";

export function CatalogCardMedia({
  primaryPath,
  primaryKind,
  primaryAlt,
  primaryFocalX,
  primaryFocalY,
  primaryStageScale,
  primaryBlurPath,
  primaryEllipse,
  secondaryPath,
  secondaryAlt,
  secondaryFocalX,
  secondaryFocalY,
  secondaryStageScale,
  secondaryBlurPath,
  secondaryEllipse,
  plateCaption,
  dimmed,
  depthField,
  brandStage,
}: {
  primaryPath?: string | null;
  primaryKind?: string;
  primaryAlt: string;
  primaryFocalX?: number;
  primaryFocalY?: number;
  primaryStageScale?: number;
  primaryBlurPath?: string | null;
  primaryEllipse?: DepthEllipse;
  secondaryPath?: string | null;
  secondaryAlt?: string;
  secondaryFocalX?: number;
  secondaryFocalY?: number;
  secondaryStageScale?: number;
  secondaryBlurPath?: string | null;
  secondaryEllipse?: DepthEllipse;
  plateCaption: string;
  dimmed?: boolean;
  depthField?: boolean;
  /** Cut-out / transparent PNGs sit on the ink+plum brand plate. */
  brandStage?: boolean;
}) {
  return (
    <div
      className={cn(
        "group/image relative aspect-[4/5] w-full",
        brandStage && "ro-brand-stage"
      )}
    >
      {depthField && primaryPath && primaryEllipse ? (
        <DepthFieldMedia
          path={primaryPath}
          blurPath={primaryBlurPath}
          alt={primaryAlt}
          ellipse={primaryEllipse}
          className={cn("size-full", dimmed && "opacity-80")}
        />
      ) : (
        <ProductThumb
          path={primaryPath}
          alt={primaryAlt}
          kind={primaryKind}
          focalX={primaryFocalX}
          focalY={primaryFocalY}
          stageScale={primaryStageScale}
          plateCaption={plateCaption}
          fit={brandStage ? "contain" : "cover"}
          className={cn(
            dimmed && "opacity-80",
            "h-full w-full",
            brandStage && "!bg-transparent"
          )}
        />
      )}
      {secondaryPath ? (
        depthField && secondaryEllipse ? (
          <div
            className="absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
            aria-hidden
          >
            <DepthFieldMedia
              path={secondaryPath}
              blurPath={secondaryBlurPath}
              alt={secondaryAlt ?? primaryAlt}
              ellipse={secondaryEllipse}
              className="size-full"
            />
          </div>
        ) : (
          <CatalogCardHoverImage
            path={secondaryPath}
            alt={secondaryAlt ?? primaryAlt}
            focalX={secondaryFocalX}
            focalY={secondaryFocalY}
            stageScale={secondaryStageScale}
            fit={brandStage ? "contain" : "cover"}
          />
        )
      ) : null}
    </div>
  );
}
