"use client";

import { useState } from "react";
import Image from "next/image";
import { ImageIcon, Trash2Icon } from "lucide-react";
import { useFormContext, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { ControlledFileInput } from "@/components/molecules/forms";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getErrorMessage } from "@/lib/api/errors";
import { resolveStorageUrl } from "@/lib/storage";
import { cn } from "@/lib/utils";

import { requestBrandingUploadUrl, uploadBrandingAsset } from "../../api";
import { ImageCropperDialog, type CropAssetType } from "../image-cropper-dialog";
import type { BrandingFormValues } from "./branding-form.schema";

const assets = [
  {
    type: "logo",
    field: "logoUrl",
    label: "Light logo",
    hint: "Used on light backgrounds and emails.",
    darkSurface: false,
  },
  {
    type: "logo-dark",
    field: "logoDarkUrl",
    label: "Dark logo",
    hint: "Used on dark sidebars and dark mode.",
    darkSurface: true,
  },
  {
    type: "favicon",
    field: "faviconUrl",
    label: "Browser icon",
    hint: "Square icon (PNG, SVG, or ICO).",
    darkSurface: false,
  },
  {
    type: "cover",
    field: "authCoverUrl",
    label: "Sign-in cover",
    hint: "Shown on split-screen sign-in layout.",
    darkSurface: true,
  },
] as const;

export function BrandingAssetsPanel({
  tenantId,
  disabled,
}: {
  tenantId: string;
  disabled: boolean;
}) {
  const form = useFormContext<BrandingFormValues>();
  const watchedValues = useWatch({ control: form.control });
  const [operation, setOperation] = useState<{
    busy: boolean;
    crop: { src: string; name: string; type: CropAssetType } | null;
  }>({ busy: false, crop: null });
  async function upload(file: File, type: CropAssetType) {
    if (disabled || operation.busy) return;
    setOperation((previous) => ({ ...previous, busy: true }));
    try {
      const ext = file.name.split(".").pop()?.toLowerCase();
      const contentType = ext === "ico" ? "image/x-icon" : file.type;
      const result = await requestBrandingUploadUrl(tenantId, {
        type,
        filename: file.name,
        contentType,
      });
      await uploadBrandingAsset(result.uploadUrl, result.fields, file);
      const asset = assets.find((item) => item.type === type);
      if (asset)
        form.setValue(asset.field, result.publicUrl, { shouldDirty: true, shouldValidate: true });
      toast.success("Asset uploaded. Save branding to apply it.");
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setOperation((previous) => ({ ...previous, busy: false }));
    }
  }
  function select(file: File | null, type: CropAssetType) {
    if (!file || disabled || operation.busy) return;
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Choose an image smaller than 2 MB.");
      return;
    }
    if (!/\.(?:png|jpe?g|webp|svg|ico)$/i.test(file.name)) {
      toast.error("Choose a PNG, JPEG, WebP, SVG or ICO image.");
      return;
    }
    if (/\.(?:svg|ico)$/i.test(file.name)) {
      void upload(file, type);
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => toast.error("Could not read the image.");
    reader.onload = () => {
      if (typeof reader.result === "string")
        setOperation({ busy: false, crop: { src: reader.result, name: file.name, type } });
    };
    reader.readAsDataURL(file);
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle>Brand assets</CardTitle>
        <CardDescription>
          Upload images up to 2 MB (PNG, JPEG, WebP, SVG, or ICO). Raster images can be cropped
          before upload.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          {assets.map((asset) => {
            const currentUrl = watchedValues[asset.field];
            return (
              <div
                key={asset.type}
                className="bg-muted/20 flex flex-col justify-between gap-3 rounded-xl border p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-foreground text-sm font-medium">{asset.label}</p>
                    <p className="text-muted-foreground text-xs">{asset.hint}</p>
                  </div>
                  {currentUrl && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="text-muted-foreground hover:text-destructive h-7 gap-1 px-2 text-xs"
                      disabled={disabled || operation.busy}
                      onClick={() => form.setValue(asset.field, null, { shouldDirty: true })}
                    >
                      <Trash2Icon className="size-3.5" />
                      Remove
                    </Button>
                  )}
                </div>

                <div
                  className={cn(
                    "flex h-20 items-center justify-center overflow-hidden rounded-lg border",
                    asset.darkSurface ? "bg-slate-950 text-slate-400" : "bg-white text-slate-400",
                  )}
                >
                  {currentUrl ? (
                    <Image
                      src={resolveStorageUrl(currentUrl)}
                      alt={asset.label}
                      width={240}
                      height={80}
                      unoptimized
                      className={cn(
                        "max-h-16 w-auto object-contain",
                        asset.type === "cover" && "h-full max-h-none w-full object-cover",
                      )}
                    />
                  ) : (
                    <div className="flex items-center gap-1.5 text-xs">
                      <ImageIcon className="size-4" />
                      <span>No asset uploaded</span>
                    </div>
                  )}
                </div>

                <ControlledFileInput
                  id={`branding-${asset.type}`}
                  label={`Upload ${asset.label.toLowerCase()}`}
                  value={null}
                  onChange={(file) => select(file, asset.type)}
                  accept="image/png,image/jpeg,image/webp,image/svg+xml,image/x-icon"
                  disabled={disabled || operation.busy}
                />
              </div>
            );
          })}
        </div>
        {operation.busy && (
          <p role="status" className="text-muted-foreground text-xs">
            Uploading asset…
          </p>
        )}
        <ImageCropperDialog
          open={operation.crop !== null}
          onOpenChange={(open) => {
            if (!open) setOperation((previous) => ({ ...previous, crop: null }));
          }}
          imageSrc={operation.crop?.src ?? null}
          fileName={operation.crop?.name ?? "image.png"}
          assetType={operation.crop?.type ?? "logo"}
          onCropComplete={(file) => upload(file, operation.crop?.type ?? "logo")}
        />
      </CardContent>
    </Card>
  );
}
