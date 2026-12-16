"use client";

import { useMemo } from "react";
import { useFormContext } from "react-hook-form";

import { Label } from "@/components/ui/label";
import { Typography } from "@/components/ui/typography";
import { VirtualizedSelect, type SelectOption } from "@/components/ui/virtualized-select";

import { useGeoChildren, useGeoCountries, useGeoStates } from "../queries";
import type { GeoItem } from "../types";

export interface GeoHierarchyFieldNames {
  countryGeoId?: string;
  stateGeoId?: string;
  districtGeoId?: string;
  localityGeoId?: string;
}

export interface GeoHierarchyFieldsProps {
  disabled?: boolean;
  fieldNames?: GeoHierarchyFieldNames;
  showCountry?: boolean;
  showLocality?: boolean;
}

const DEFAULT_FIELDS: Required<GeoHierarchyFieldNames> = {
  countryGeoId: "countryGeoId",
  stateGeoId: "stateGeoId",
  districtGeoId: "districtGeoId",
  localityGeoId: "localityGeoId",
};

function toOptions(items?: GeoItem[]): SelectOption<number>[] {
  return items?.map((item) => ({ label: item.name, value: item.id })) ?? [];
}

/**
 * Reusable cascading Geo selector (Country -> State -> District -> City/Locality)
 * wired to `react-hook-form` fields via `useFormContext()`.
 */
export function GeoHierarchyFields({
  disabled,
  fieldNames,
  showCountry = true,
  showLocality = true,
}: GeoHierarchyFieldsProps) {
  const fields = { ...DEFAULT_FIELDS, ...fieldNames };
  const {
    watch,
    setValue,
    formState: { errors },
  } = useFormContext<Record<string, unknown>>();

  const countryGeoId = watch(fields.countryGeoId) as number | null | undefined;
  const stateGeoId = watch(fields.stateGeoId) as number | null | undefined;
  const districtGeoId = watch(fields.districtGeoId) as number | null | undefined;
  const localityGeoId = watch(fields.localityGeoId) as number | null | undefined;

  const { data: countries, isLoading: isLoadingCountries } = useGeoCountries();
  const { data: allStates, isLoading: isLoadingAllStates } = useGeoStates();
  const { data: countryStates, isLoading: isLoadingCountryStates } = useGeoChildren(
    countryGeoId,
    2,
    undefined,
    { enabled: Boolean(countryGeoId) },
  );
  const { data: districts, isLoading: isLoadingDistricts } = useGeoChildren(
    stateGeoId,
    3,
    undefined,
    { enabled: Boolean(stateGeoId) },
  );
  const { data: cities, isLoading: isLoadingCities } = useGeoChildren(districtGeoId, 5, undefined, {
    enabled: Boolean(districtGeoId && showLocality),
  });

  const states = countryGeoId ? countryStates : allStates;
  const isLoadingStates = countryGeoId ? isLoadingCountryStates : isLoadingAllStates;

  const countryOptions = useMemo(() => toOptions(countries), [countries]);
  const stateOptions = useMemo(() => toOptions(states), [states]);
  const districtOptions = useMemo(() => toOptions(districts), [districts]);
  const localityOptions = useMemo(() => toOptions(cities), [cities]);

  const setGeoValue = (name: string, val: number | null) => {
    setValue(name, val, { shouldDirty: true, shouldValidate: true });
  };

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {showCountry && (
        <div className="flex flex-col gap-1.5">
          <Label>Country</Label>
          <VirtualizedSelect<number>
            options={countryOptions}
            value={countryGeoId ?? undefined}
            loading={isLoadingCountries}
            placeholder="Select Country"
            searchPlaceholder="Search countries..."
            disabled={disabled}
            onValueChange={(opt) => {
              const selected = Array.isArray(opt) ? opt[0] : opt;
              setGeoValue(fields.countryGeoId, selected?.value ?? null);
              setGeoValue(fields.stateGeoId, null);
              setGeoValue(fields.districtGeoId, null);
              if (showLocality) setGeoValue(fields.localityGeoId, null);
            }}
          />
        </div>
      )}

      <div className="flex flex-col gap-1.5">
        <Label>State</Label>
        <VirtualizedSelect<number>
          options={stateOptions}
          value={stateGeoId ?? undefined}
          loading={isLoadingStates}
          placeholder="Select State"
          searchPlaceholder="Search states..."
          disabled={disabled}
          onValueChange={(opt) => {
            const selected = Array.isArray(opt) ? opt[0] : opt;
            setGeoValue(fields.stateGeoId, selected?.value ?? null);
            setGeoValue(fields.districtGeoId, null);
            if (showLocality) setGeoValue(fields.localityGeoId, null);
          }}
        />
        {errors?.[fields.stateGeoId]?.message && (
          <Typography variant="help" color="destructive">
            {String(errors[fields.stateGeoId]?.message)}
          </Typography>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <Label>District</Label>
        <VirtualizedSelect<number>
          options={districtOptions}
          value={districtGeoId ?? undefined}
          loading={isLoadingDistricts}
          placeholder={stateGeoId ? "Select District" : "Select State first"}
          searchPlaceholder="Search districts..."
          disabled={disabled || !stateGeoId}
          onValueChange={(opt) => {
            const selected = Array.isArray(opt) ? opt[0] : opt;
            setGeoValue(fields.districtGeoId, selected?.value ?? null);
            if (showLocality) setGeoValue(fields.localityGeoId, null);
          }}
        />
      </div>

      {showLocality && (
        <div className="flex flex-col gap-1.5">
          <Label>City / Locality</Label>
          <VirtualizedSelect<number>
            options={localityOptions}
            value={localityGeoId ?? undefined}
            loading={isLoadingCities}
            placeholder={districtGeoId ? "Select City / Locality" : "Select District first"}
            searchPlaceholder="Search cities..."
            disabled={disabled || !districtGeoId}
            onValueChange={(opt) => {
              const selected = Array.isArray(opt) ? opt[0] : opt;
              setGeoValue(fields.localityGeoId, selected?.value ?? null);
            }}
          />
        </div>
      )}
    </div>
  );
}
