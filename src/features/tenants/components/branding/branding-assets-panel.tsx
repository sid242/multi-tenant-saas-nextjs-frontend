"use client";

import { useState } from "react";
import { useFormContext } from "react-hook-form";
import { toast } from "sonner";

import { ControlledFileInput } from "@/components/molecules/forms";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getErrorMessage } from "@/lib/api/errors";

import { requestBrandingUploadUrl, uploadBrandingAsset } from "../../api";
import { ImageCropperDialog, type CropAssetType } from "../image-cropper-dialog";
import type { BrandingFormValues } from "./branding-form.schema";

const assets = [
  { type: "logo", field: "logoUrl", label: "Light logo" },
  { type: "logo-dark", field: "logoDarkUrl", label: "Dark logo" },
  { type: "favicon", field: "faviconUrl", label: "Browser icon" },
  { type: "cover", field: "authCoverUrl", label: "Sign-in cover" },
] as const;

export function BrandingAssetsPanel({
  tenantId,
  disabled,
}: {
  tenantId: string;
  disabled: boolean;
}) {
  const form = useFormContext<BrandingFormValues>();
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
        <CardTitle>Assets & cropper</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-muted-foreground text-xs">
          Upload images up to 2 MB. Raster images can be cropped before upload. Changes apply when
          you save the studio.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          {assets.map((asset) => (
            <div key={asset.type} className="space-y-2 rounded-xl border p-3">
              <ControlledFileInput
                id={`branding-${asset.type}`}
                label={asset.label}
                value={null}
                onChange={(file) => select(file, asset.type)}
                accept="image/png,image/jpeg,image/webp,image/svg+xml,image/x-icon"
                disabled={disabled || operation.busy}
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={disabled || operation.busy}
                onClick={() => form.setValue(asset.field, null, { shouldDirty: true })}
              >
                Remove {asset.label.toLowerCase()}
              </Button>
            </div>
          ))}
        </div>
        <p role="status" className="text-muted-foreground text-xs">
          {operation.busy ? "Uploading asset…" : ""}
        </p>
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
