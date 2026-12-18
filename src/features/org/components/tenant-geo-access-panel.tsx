"use client";

import { useEffect, useRef } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";

import { Can } from "@/components/auth/can";
import { ControlledCheckbox, ControlledSelect, FormWrapper } from "@/components/molecules/forms";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TENANT_PERMISSIONS } from "@/config/permissions";
import { api } from "@/lib/api/http";

import { useTenantGeoAccess, useUpdateTenantGeoAccess } from "../queries";
import type { GeoScopeItem } from "../types";

interface GeoItem {
  id: number;
  name: string;
}

const geoScopeFormSchema = z.object({
  geoLevel: z.string().min(1),
  parentId: z.string(),
  geoEntityId: z.string(),
  includeChildren: z.boolean(),
  items: z.array(
    z.object({
      geoLevel: z.number().int().min(1).max(10),
      geoEntityId: z.number().int().positive(),
      includeChildren: z.boolean(),
    }),
  ),
});
type GeoScopeFormValues = z.infer<typeof geoScopeFormSchema>;

export function TenantGeoAccessPanel() {
  const { data: access, isLoading, isError, error, refetch } = useTenantGeoAccess();
  const updateAccess = useUpdateTenantGeoAccess();
  const form = useForm<GeoScopeFormValues>({
    resolver: zodResolver(geoScopeFormSchema),
    defaultValues: {
      geoLevel: "2",
      parentId: "",
      geoEntityId: "",
      includeChildren: true,
      items: [],
    },
  });
  const level = useWatch({ control: form.control, name: "geoLevel" });
  const parentId = useWatch({ control: form.control, name: "parentId" });
  const items = useWatch({ control: form.control, name: "items" }) ?? [];
  const initialized = useRef(false);
  useEffect(() => {
    if (access && !initialized.current) {
      form.reset({ ...form.getValues(), items: access });
      initialized.current = true;
    }
  }, [access, form]);
  const { data: countries = [] } = useQuery({
    queryKey: ["geo", "countries"],
    queryFn: ({ signal }) => api.get<GeoItem[]>("/geo/countries", { signal }),
  });
  const { data: states = [] } = useQuery({
    queryKey: ["geo", "states"],
    queryFn: ({ signal }) => api.get<GeoItem[]>("/geo/states", { signal }),
  });
  const { data: districts = [] } = useQuery({
    queryKey: ["geo", "districts", parentId],
    queryFn: ({ signal }) =>
      api.get<GeoItem[]>("/geo/children", {
        params: { parentId, level: 3 },
        signal,
      }),
    enabled: level === "3" && Boolean(parentId),
  });
  const regions = level === "1" ? countries : level === "2" ? states : districts;
  const nameById = new Map(
    [...countries, ...states, ...districts].map((item) => [item.id, item.name]),
  );

  const addScope = () => {
    const value = form.getValues();
    if (!value.geoEntityId) {
      form.setError("geoEntityId", { message: "Choose a region" });
      return;
    }
    const next: GeoScopeItem = {
      geoLevel: Number(value.geoLevel),
      geoEntityId: Number(value.geoEntityId),
      includeChildren: value.includeChildren,
    };
    if (
      !items.some(
        (item) => item.geoLevel === next.geoLevel && item.geoEntityId === next.geoEntityId,
      )
    ) {
      form.setValue("items", [...items, next], { shouldDirty: true });
    }
    form.setValue("geoEntityId", "");
  };

  return (
    <Card className="border-border/80 shadow-xs">
      <CardHeader>
        <CardTitle>Workspace geographic access</CardTitle>
        <CardDescription>
          Set the regions this workspace can grant to members. Child regions are included only when
          selected.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <FormWrapper
          methods={form}
          onSubmit={async (values) => {
            await updateAccess.mutateAsync(values.items);
            form.reset({ ...values, items: values.items });
          }}
          className="space-y-5"
        >
          <Can do={TENANT_PERMISSIONS.MEMBER_SCOPES_UPDATE}>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <ControlledSelect
                name="geoLevel"
                label="Region level"
                returnPrimitiveValue
                isClearable={false}
                options={[
                  { value: "1", label: "Country" },
                  { value: "2", label: "State" },
                  { value: "3", label: "District" },
                ]}
                handleChange={() => {
                  form.setValue("parentId", "");
                  form.setValue("geoEntityId", "");
                }}
              />
              {level === "3" && (
                <ControlledSelect
                  name="parentId"
                  label="State"
                  returnPrimitiveValue
                  options={states.map((item) => ({ value: String(item.id), label: item.name }))}
                  handleChange={() => form.setValue("geoEntityId", "")}
                />
              )}
              <ControlledSelect
                name="geoEntityId"
                label="Region"
                returnPrimitiveValue
                options={regions.map((item) => ({ value: String(item.id), label: item.name }))}
                disabled={level === "3" && !parentId}
              />
              <ControlledCheckbox name="includeChildren" label="Include child regions" />
              <Button type="button" className="self-end" onClick={addScope}>
                Add region
              </Button>
            </div>
          </Can>
          {isLoading ? (
            <p className="text-muted-foreground text-sm">Loading regions...</p>
          ) : isError ? (
            <div className="flex items-center justify-between gap-3 rounded-lg border p-3 text-sm">
              <span className="text-destructive">
                {error instanceof Error ? error.message : "Failed to load geographic access."}
              </span>
              <Button type="button" variant="outline" size="sm" onClick={() => void refetch()}>
                Retry
              </Button>
            </div>
          ) : items.length === 0 ? (
            <p className="text-muted-foreground text-sm">No geographic access configured.</p>
          ) : (
            <ul className="space-y-2">
              {items.map((item, index) => (
                <li
                  key={`${item.geoLevel}:${item.geoEntityId}`}
                  className="border-border/80 flex items-center justify-between rounded-xl border p-3 text-sm"
                >
                  <span>
                    {nameById.get(item.geoEntityId) ??
                      `Level ${item.geoLevel} #${item.geoEntityId}`}{" "}
                    · {item.includeChildren ? "Includes child regions" : "This region only"}
                  </span>
                  <Can do={TENANT_PERMISSIONS.MEMBER_SCOPES_UPDATE}>
                    <ControlledCheckbox
                      name={`items.${index}.includeChildren`}
                      label="Include children"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        form.setValue(
                          "items",
                          items.filter((_, itemIndex) => itemIndex !== index),
                          { shouldDirty: true },
                        )
                      }
                    >
                      Remove
                    </Button>
                  </Can>
                </li>
              ))}
            </ul>
          )}
          <Can do={TENANT_PERMISSIONS.MEMBER_SCOPES_UPDATE}>
            <Button type="submit" disabled={!form.formState.isDirty || updateAccess.isPending}>
              Save geographic access
            </Button>
          </Can>
        </FormWrapper>
      </CardContent>
    </Card>
  );
}
