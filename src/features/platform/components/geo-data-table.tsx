"use client";

import { useMemo, useState, type ChangeEvent } from "react";
import { Loader2, MapPin, RotateCcw, Search, X } from "lucide-react";

import { ColumnConfigDropdown } from "@/components/molecules/column-config-dropdown";
import { StatusBadge } from "@/components/molecules/status-badge";
import { TablePagination } from "@/components/molecules/table-pagination";
import { DataTable } from "@/components/organisms/data-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { VirtualizedSelect, type SelectOption } from "@/components/ui/virtualized-select";
import { getErrorMessage } from "@/lib/api/errors";
import {
  useDebouncedCallback,
  useSearchQueryParams,
  useTableColumns,
  type UseTableColumnsReturn,
} from "@/lib/hooks";

import {
  usePlatformGeoChildren,
  usePlatformGeoCountries,
  usePlatformGeoEntities,
  usePlatformGeoPin,
  usePlatformGeoSources,
  usePlatformGeoStates,
} from "../queries";
import { GEO_LEVEL_LABELS, type PlatformGeoEntity } from "../schemas";
import {
  GEO_DATA_COLUMN_LABELS,
  GEO_DATA_COLUMNS,
  type GeoDataColumnId,
} from "./geo-data-table.columns";

const LEVEL_OPTIONS = Object.entries(GEO_LEVEL_LABELS).map(([id, label]) => ({
  id: Number(id),
  label,
}));

export function GeoDataTable() {
  const { get, getNumber, setParam, setParams } = useSearchQueryParams();

  const [searchInput, setSearchInput] = useState<string>(() => get("q") ?? "");
  const [pinInput, setPinInput] = useState<string>("");

  const syncSearchParam = useDebouncedCallback((val: string) => {
    setParams({ q: val.trim() || null, page: null }, { mode: "replace", scroll: false });
  }, 300);

  const handleSearchChange = (e: ChangeEvent<HTMLInputElement>) => {
    const val = e?.target?.value ?? "";
    setSearchInput(val);
    syncSearchParam.run(val);
  };

  const q = get("q") ?? undefined;
  const levelFilter = get("levelId") ?? "ALL";
  const levelId = levelFilter !== "ALL" ? Number(levelFilter) : undefined;

  const countryId = getNumber("countryId");
  const stateId = getNumber("stateId");
  const districtId = getNumber("districtId");
  const subdistrictId = getNumber("subdistrictId");

  // Deepest selected ancestor becomes parentId filter for the table
  const parentId = subdistrictId ?? districtId ?? stateId ?? countryId ?? undefined;

  const sourceFilter = get("source") ?? "ALL";
  const source = sourceFilter !== "ALL" ? sourceFilter : undefined;

  const statusFilter = get("isActive") ?? "ALL";
  const isActive = statusFilter === "true" || statusFilter === "false" ? statusFilter : undefined;

  const rawPage = getNumber("page", 1) ?? 1;
  const page = Math.max(1, rawPage);
  const rawLimit = getNumber("limit", 25) ?? 25;
  const pageSize = [10, 25, 50, 100].includes(rawLimit) ? rawLimit : 25;

  // Reference data for cascading filters
  const { data: countries, isLoading: loadingCountries } = usePlatformGeoCountries();
  const { data: allStates, isLoading: loadingAllStates } = usePlatformGeoStates();
  const { data: countryStates, isLoading: loadingCountryStates } = usePlatformGeoChildren(
    countryId,
    2,
    { enabled: Boolean(countryId) },
  );
  const { data: districts, isLoading: loadingDistricts } = usePlatformGeoChildren(stateId, 3, {
    enabled: Boolean(stateId),
  });
  const { data: subdistricts, isLoading: loadingSubdistricts } = usePlatformGeoChildren(
    districtId,
    4,
    { enabled: Boolean(districtId) },
  );
  const { data: sources } = usePlatformGeoSources();

  const statesList = countryId ? countryStates : allStates;
  const loadingStates = countryId ? loadingCountryStates : loadingAllStates;

  const countryOptions = useMemo<SelectOption<number>[]>(
    () => (countries ?? []).map((c) => ({ label: c.name, value: c.id })),
    [countries],
  );
  const stateOptions = useMemo<SelectOption<number>[]>(
    () => (statesList ?? []).map((s) => ({ label: s.name, value: s.id })),
    [statesList],
  );
  const districtOptions = useMemo<SelectOption<number>[]>(
    () => (districts ?? []).map((d) => ({ label: d.name, value: d.id })),
    [districts],
  );
  const subdistrictOptions = useMemo<SelectOption<number>[]>(
    () => (subdistricts ?? []).map((sd) => ({ label: sd.name, value: sd.id })),
    [subdistricts],
  );

  // Main table query
  const { data, isLoading, error } = usePlatformGeoEntities({
    q,
    levelId: Number.isFinite(levelId) ? levelId : undefined,
    parentId: parentId ?? undefined,
    source,
    isActive,
    page,
    limit: pageSize,
  });

  // Quick PIN lookup
  const trimmedPin = pinInput.trim();
  const isValidPin = /^[1-9]\d{5}$/.test(trimmedPin);
  const { data: pinData, isLoading: isPinLoading, error: pinError } = usePlatformGeoPin(trimmedPin);

  const tableColumns = useTableColumns<GeoDataColumnId>({
    columns: GEO_DATA_COLUMNS,
    tableId: "platform_geo_data_table",
  });

  const hasActiveFilters = Boolean(
    q ||
    levelFilter !== "ALL" ||
    countryId ||
    stateId ||
    districtId ||
    subdistrictId ||
    sourceFilter !== "ALL" ||
    statusFilter !== "ALL",
  );

  const handleResetFilters = () => {
    setSearchInput("");
    setParams(
      {
        q: null,
        levelId: null,
        countryId: null,
        stateId: null,
        districtId: null,
        subdistrictId: null,
        source: null,
        isActive: null,
        page: null,
      },
      { mode: "replace", scroll: false },
    );
  };

  function renderCell(colId: GeoDataColumnId, row: PlatformGeoEntity) {
    switch (colId) {
      case "id":
        return (
          <span key="id" className="text-muted-foreground font-mono text-xs">
            {row.id}
          </span>
        );
      case "name":
        return (
          <span key="name" className="text-foreground font-medium">
            {row.name}
          </span>
        );
      case "localName":
        return (
          <span key="localName" className="text-muted-foreground text-xs">
            {row.localName ?? "—"}
          </span>
        );
      case "level":
        return (
          <Badge key="level" variant="secondary" className="text-xs font-normal">
            {GEO_LEVEL_LABELS[row.levelId] ?? `Level ${row.levelId}`}
          </Badge>
        );
      case "parent":
        return (
          <div key="parent" className="text-xs">
            {row.parentName ? (
              <span className="text-foreground">{row.parentName}</span>
            ) : row.parentId ? (
              <span className="text-muted-foreground font-mono">#{row.parentId}</span>
            ) : (
              <span className="text-muted-foreground">—</span>
            )}
          </div>
        );
      case "sourceCode":
        return (
          <span key="sourceCode" className="text-muted-foreground font-mono text-xs">
            {row.sourceCode ?? "—"}
          </span>
        );
      case "source":
        return (
          <Badge key="source" variant="outline" className="font-mono text-xs">
            {row.source}
          </Badge>
        );
      case "status":
        return (
          <StatusBadge
            key="status"
            tone={row.isActive ? "success" : "neutral"}
            label={row.isActive ? "Active" : "Inactive"}
          />
        );
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Geo Reference Data</h1>
          <p className="text-muted-foreground text-xs">
            Read-only browser for countries, states, districts, subdistricts, cities, villages, and
            PIN codes.
          </p>
        </div>
        <ColumnConfigDropdown tableColumns={tableColumns as UseTableColumnsReturn<string>} />
      </div>

      {/* Quick PIN Lookup */}
      <Card className="border-border/80 rounded-2xl shadow-xs">
        <CardHeader className="pb-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <MapPin className="text-primary size-4" />
                Quick PIN Code Lookup
              </CardTitle>
              <CardDescription className="text-xs">
                Enter a 6-digit Indian PIN code to resolve its full administrative hierarchy.
              </CardDescription>
            </div>
            <div className="relative w-full sm:w-64">
              <Input
                placeholder="e.g. 110001"
                maxLength={6}
                inputMode="numeric"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value.replace(/\D/g, "").slice(0, 6))}
                className="h-9 rounded-xl pr-8 font-mono text-xs"
              />
              {pinInput && (
                <button
                  type="button"
                  aria-label="Clear PIN"
                  onClick={() => setPinInput("")}
                  className="text-muted-foreground hover:text-foreground absolute top-1/2 right-2.5 -translate-y-1/2"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>
          </div>
        </CardHeader>

        {trimmedPin.length > 0 && (
          <CardContent className="pt-0">
            {!isValidPin ? (
              <p className="text-muted-foreground text-xs">
                Enter a valid 6-digit PIN code (cannot start with 0).
              </p>
            ) : isPinLoading ? (
              <div className="text-muted-foreground flex items-center gap-2 text-xs">
                <Loader2 className="size-3.5 animate-spin" />
                Looking up PIN {trimmedPin}…
              </div>
            ) : pinError ? (
              <p className="text-destructive text-xs">{getErrorMessage(pinError)}</p>
            ) : pinData ? (
              <div className="bg-muted/40 flex flex-wrap items-center gap-2 rounded-xl border p-3 text-xs">
                <Badge variant="default" className="font-mono">
                  PIN {pinData.pin}
                </Badge>
                {pinData.area?.name && (
                  <span>
                    <strong className="text-foreground">Area:</strong> {pinData.area.name}
                  </span>
                )}
                {pinData.subdistrict?.name && (
                  <span>
                    <strong className="text-foreground">Subdistrict:</strong>{" "}
                    {pinData.subdistrict.name}
                  </span>
                )}
                {pinData.district?.name && (
                  <span>
                    <strong className="text-foreground">District:</strong> {pinData.district.name}
                  </span>
                )}
                {pinData.state?.name && (
                  <span>
                    <strong className="text-foreground">State:</strong> {pinData.state.name}
                  </span>
                )}
              </div>
            ) : null}
          </CardContent>
        )}
      </Card>

      {/* Filters & Data Table */}
      <Card className="border-border/80 rounded-2xl shadow-xs">
        <CardHeader className="space-y-3 pb-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
              <Input
                placeholder="Search by name, local name, or source/PIN code…"
                value={searchInput}
                onChange={handleSearchChange}
                className="h-10 rounded-xl pl-9 text-xs"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Select
                value={levelFilter}
                onValueChange={(val) =>
                  setParams(
                    { levelId: val === "ALL" ? null : val, page: null },
                    { mode: "replace", scroll: false },
                  )
                }
              >
                <SelectTrigger className="h-10 w-40 rounded-xl text-xs">
                  <SelectValue placeholder="All Levels" />
                </SelectTrigger>
                <SelectContent className="rounded-xl">
                  <SelectItem value="ALL" className="rounded-lg">
                    All Levels
                  </SelectItem>
                  {LEVEL_OPTIONS.map((lvl) => (
                    <SelectItem key={lvl.id} value={String(lvl.id)} className="rounded-lg">
                      {lvl.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={sourceFilter}
                onValueChange={(val) =>
                  setParams(
                    { source: val === "ALL" ? null : val, page: null },
                    { mode: "replace", scroll: false },
                  )
                }
              >
                <SelectTrigger className="h-10 w-40 rounded-xl text-xs">
                  <SelectValue placeholder="All Sources" />
                </SelectTrigger>
                <SelectContent className="rounded-xl">
                  <SelectItem value="ALL" className="rounded-lg">
                    All Sources
                  </SelectItem>
                  {(sources ?? []).map((src) => (
                    <SelectItem key={src} value={src} className="rounded-lg">
                      {src}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={statusFilter}
                onValueChange={(val) =>
                  setParams(
                    { isActive: val === "ALL" ? null : val, page: null },
                    { mode: "replace", scroll: false },
                  )
                }
              >
                <SelectTrigger className="h-10 w-36 rounded-xl text-xs">
                  <SelectValue placeholder="All Statuses" />
                </SelectTrigger>
                <SelectContent className="rounded-xl">
                  <SelectItem value="ALL" className="rounded-lg">
                    All Statuses
                  </SelectItem>
                  <SelectItem value="true" className="rounded-lg">
                    Active
                  </SelectItem>
                  <SelectItem value="false" className="rounded-lg">
                    Inactive
                  </SelectItem>
                </SelectContent>
              </Select>

              {hasActiveFilters && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleResetFilters}
                  className="h-10 gap-1.5 rounded-xl text-xs"
                >
                  <RotateCcw className="size-3.5" />
                  Reset
                </Button>
              )}
            </div>
          </div>

          {/* Cascading Hierarchy Filters */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            <VirtualizedSelect<number>
              options={countryOptions}
              value={countryId ?? null}
              onValueChange={(opt) => {
                const selected = Array.isArray(opt) ? opt[0] : opt;
                setParams(
                  {
                    countryId: selected?.value ?? null,
                    stateId: null,
                    districtId: null,
                    subdistrictId: null,
                    page: null,
                  },
                  { mode: "replace", scroll: false },
                );
              }}
              placeholder="Filter by Country"
              searchPlaceholder="Search country…"
              isSearchable
              isClearable
              loading={loadingCountries}
            />

            <VirtualizedSelect<number>
              options={stateOptions}
              value={stateId ?? null}
              onValueChange={(opt) => {
                const selected = Array.isArray(opt) ? opt[0] : opt;
                setParams(
                  {
                    stateId: selected?.value ?? null,
                    districtId: null,
                    subdistrictId: null,
                    page: null,
                  },
                  { mode: "replace", scroll: false },
                );
              }}
              placeholder="Filter by State"
              searchPlaceholder="Search state…"
              isSearchable
              isClearable
              loading={loadingStates}
            />

            <VirtualizedSelect<number>
              options={districtOptions}
              value={districtId ?? null}
              onValueChange={(opt) => {
                const selected = Array.isArray(opt) ? opt[0] : opt;
                setParams(
                  {
                    districtId: selected?.value ?? null,
                    subdistrictId: null,
                    page: null,
                  },
                  { mode: "replace", scroll: false },
                );
              }}
              placeholder={stateId ? "Filter by District" : "Select State first"}
              searchPlaceholder="Search district…"
              isSearchable
              isClearable
              disabled={!stateId}
              loading={loadingDistricts}
            />

            <VirtualizedSelect<number>
              options={subdistrictOptions}
              value={subdistrictId ?? null}
              onValueChange={(opt) => {
                const selected = Array.isArray(opt) ? opt[0] : opt;
                setParams(
                  {
                    subdistrictId: selected?.value ?? null,
                    page: null,
                  },
                  { mode: "replace", scroll: false },
                );
              }}
              placeholder={districtId ? "Filter by Subdistrict" : "Select District first"}
              searchPlaceholder="Search subdistrict…"
              isSearchable
              isClearable
              disabled={!districtId}
              loading={loadingSubdistricts}
            />
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-3 p-6">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : error ? (
            <div className="text-destructive p-8 text-center text-sm">
              Failed to load geo data: {getErrorMessage(error)}
            </div>
          ) : (data?.items?.length ?? 0) === 0 ? (
            <div className="text-muted-foreground p-12 text-center text-sm">
              No geo entities matching your filters.
            </div>
          ) : (
            <div>
              <div className="w-full overflow-x-auto">
                <DataTable<PlatformGeoEntity>
                  label="geo reference data table"
                  tableColumns={tableColumns as UseTableColumnsReturn<string>}
                  rows={data?.items ?? []}
                  getRowId={(row) => String(row.id)}
                  loading={false}
                  emptyState={null}
                  columns={tableColumns.orderedVisibleColumns.map((colId) => ({
                    id: colId,
                    heading: <>{GEO_DATA_COLUMN_LABELS[colId]}</>,
                    cell: (row) => renderCell(colId, row),
                  }))}
                />
              </div>
              <TablePagination
                currentPage={data?.page ?? page}
                totalPages={data?.totalPages ?? 1}
                totalItems={data?.total ?? 0}
                pageSize={pageSize}
                pageSizeOptions={[10, 25, 50, 100]}
                onPageSizeChange={(newSize) =>
                  setParams(
                    { limit: newSize === 25 ? null : newSize, page: null },
                    { mode: "replace", scroll: false },
                  )
                }
                onPageChange={(p) =>
                  setParam("page", p <= 1 ? null : p, { mode: "replace", scroll: false })
                }
              />
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
