"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { AlertCircleIcon, GlobeIcon, PlusIcon, SaveIcon, Trash2Icon } from "lucide-react";

import { Can } from "@/components/auth/can";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TENANT_PERMISSIONS } from "@/config/permissions";
import { api } from "@/lib/api/http";

import { useDepartments, useMemberScopes, useShifts, useUpdateMemberScopes } from "../queries";
import type { GeoScopeItem } from "../types";

interface OrgMemberSummary {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  displayName: string | null;
}

interface GeoItem {
  id: number;
  name: string;
  levelId?: number;
}

function memberLabel(m: OrgMemberSummary): string {
  if (m.displayName) return m.displayName;
  const full = `${m.firstName ?? ""} ${m.lastName ?? ""}`.trim();
  return full ? `${full} (${m.email})` : m.email;
}

/** Renders the member scopes panel component. */
export function MemberScopesPanel() {
  const { data: members = [] } = useQuery({
    queryKey: ["org", "members-directory"],
    queryFn: async ({ signal }) => {
      const data = await api.get<OrgMemberSummary[]>("/org/hierarchy", { signal });
      return Array.isArray(data) ? data : [];
    },
  });
  const { data: departments = [] } = useDepartments();
  const { data: shifts = [] } = useShifts();
  const { data: countries = [] } = useQuery({
    queryKey: ["geo", "countries"],
    queryFn: async ({ signal }) => {
      const data = await api.get<GeoItem[]>("/geo/countries", { signal });
      return Array.isArray(data) ? data : [];
    },
  });
  const { data: states = [] } = useQuery({
    queryKey: ["geo", "states"],
    queryFn: async ({ signal }) => {
      const data = await api.get<GeoItem[]>("/geo/states", { signal });
      return Array.isArray(data) ? data : [];
    },
  });

  const [selectedMemberId, setSelectedMemberId] = React.useState<string>("");
  const activeMemberId = selectedMemberId || members[0]?.id || "";
  const { data: scopes, isLoading: scopesLoading } = useMemberScopes(activeMemberId || null);
  const updateScopes = useUpdateMemberScopes(activeMemberId);

  const [draftDeptIds, setDraftDeptIds] = React.useState<string[] | null>(null);
  const [draftShiftIds, setDraftShiftIds] = React.useState<string[] | null>(null);
  const [draftGeoScopes, setDraftGeoScopes] = React.useState<GeoScopeItem[] | null>(null);
  const [selectedCountryId, setSelectedCountryId] = React.useState<string>("");
  const [selectedStateId, setSelectedStateId] = React.useState<string>("");
  const [selectedDistrictId, setSelectedDistrictId] = React.useState<string>("");

  const { data: districts = [] } = useQuery({
    queryKey: ["geo", "districts", selectedStateId],
    queryFn: async ({ signal }) => {
      const data = await api.get<GeoItem[]>(
        `/geo/children?parentId=${encodeURIComponent(selectedStateId)}&level=3`,
        { signal },
      );
      return Array.isArray(data) ? data : [];
    },
    enabled: Boolean(selectedStateId),
  });

  const deptIds = draftDeptIds ?? scopes?.departmentIds ?? [];
  const shiftIds = draftShiftIds ?? scopes?.shiftIds ?? [];
  const geoScopes = draftGeoScopes ?? scopes?.geoScopes ?? [];

  const handleSelectMember = (nextId: string) => {
    setSelectedMemberId(nextId);
    setDraftDeptIds(null);
    setDraftShiftIds(null);
    setDraftGeoScopes(null);
    setSelectedStateId("");
  };

  const geoNameById = React.useMemo(() => {
    const map = new Map<number, string>();
    for (const c of countries) map.set(c.id, `Country: ${c.name}`);
    for (const s of states) map.set(s.id, `State: ${s.name}`);
    for (const d of districts) map.set(d.id, `District: ${d.name}`);
    return map;
  }, [countries, states, districts]);

  const toggleItem = (
    list: string[],
    id: string,
    setter: React.Dispatch<React.SetStateAction<string[] | null>>,
  ) => {
    setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  const handleAddGeoScope = (geoLevel: number, rawId: string, reset: () => void) => {
    const geoEntityId = Number(rawId);
    if (!geoEntityId) return;
    if (geoScopes.some((g) => g.geoLevel === geoLevel && g.geoEntityId === geoEntityId)) return;
    setDraftGeoScopes([...geoScopes, { geoLevel, geoEntityId, includeChildren: true }]);
    reset();
  };

  const handleSave = async () => {
    if (!activeMemberId) return;
    await updateScopes.mutateAsync({
      departmentIds: deptIds,
      shiftIds,
      geoScopes,
    });
    setDraftDeptIds(null);
    setDraftShiftIds(null);
    setDraftGeoScopes(null);
  };

  const hasNoScopes = deptIds.length === 0 && shiftIds.length === 0 && geoScopes.length === 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Member Data Scopes</CardTitle>
        <CardDescription>
          Assign department, shift, and geographic scope grants enforced by PBAC policies.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="max-w-sm space-y-1.5">
          <Label>Workspace Member</Label>
          <Select value={activeMemberId} onValueChange={handleSelectMember}>
            <SelectTrigger>
              <SelectValue placeholder="Select member..." />
            </SelectTrigger>
            <SelectContent>
              {members.map((m) => (
                <SelectItem key={m.id} value={m.id}>
                  {memberLabel(m)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {activeMemberId && !scopesLoading && hasNoScopes && (
          <div className="bg-muted/50 flex items-center gap-2 rounded-md border p-3 text-xs">
            <AlertCircleIcon className="text-muted-foreground h-4 w-4 shrink-0" />
            <span>
              No department, shift, or region scope assigned: this member can only access own and
              assigned records.
            </span>
          </div>
        )}

        {activeMemberId && (
          <div className="grid gap-6 md:grid-cols-3">
            <div className="space-y-2">
              <Label className="text-sm font-medium">Departments</Label>
              <div className="space-y-2 rounded-md border p-3">
                {departments.length === 0 ? (
                  <p className="text-muted-foreground text-xs">No departments configured.</p>
                ) : (
                  departments.map((dept) => (
                    <label key={dept.id} className="flex items-center gap-2 text-sm">
                      <Checkbox
                        checked={deptIds.includes(dept.id)}
                        onCheckedChange={() => toggleItem(deptIds, dept.id, setDraftDeptIds)}
                      />
                      <span>{dept.name}</span>
                    </label>
                  ))
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-medium">Shifts</Label>
              <div className="space-y-2 rounded-md border p-3">
                {shifts.length === 0 ? (
                  <p className="text-muted-foreground text-xs">No shifts configured.</p>
                ) : (
                  shifts.map((shift) => (
                    <label key={shift.id} className="flex items-center gap-2 text-sm">
                      <Checkbox
                        checked={shiftIds.includes(shift.id)}
                        onCheckedChange={() => toggleItem(shiftIds, shift.id, setDraftShiftIds)}
                      />
                      <span>{shift.name}</span>
                    </label>
                  ))
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-medium">Geographic Regions</Label>
              <div className="space-y-3 rounded-md border p-3">
                {countries.length > 0 && (
                  <div className="flex items-center gap-2">
                    <Select value={selectedCountryId} onValueChange={setSelectedCountryId}>
                      <SelectTrigger className="h-8 text-xs">
                        <SelectValue placeholder="Country (e.g. All India)..." />
                      </SelectTrigger>
                      <SelectContent>
                        {countries.map((c) => (
                          <SelectItem key={c.id} value={String(c.id)}>
                            {c.name} (All)
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        handleAddGeoScope(1, selectedCountryId, () => setSelectedCountryId(""))
                      }
                      disabled={!selectedCountryId}
                    >
                      <PlusIcon className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <Select
                    value={selectedStateId}
                    onValueChange={(val) => {
                      setSelectedStateId(val);
                      setSelectedDistrictId("");
                    }}
                  >
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue placeholder="State (e.g. Gujarat)..." />
                    </SelectTrigger>
                    <SelectContent>
                      {states.map((s) => (
                        <SelectItem key={s.id} value={String(s.id)}>
                          {s.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      handleAddGeoScope(2, selectedStateId, () => setSelectedStateId(""))
                    }
                    disabled={!selectedStateId}
                  >
                    <PlusIcon className="h-3.5 w-3.5" />
                  </Button>
                </div>

                {selectedStateId && (
                  <div className="flex items-center gap-2">
                    <Select value={selectedDistrictId} onValueChange={setSelectedDistrictId}>
                      <SelectTrigger className="h-8 text-xs">
                        <SelectValue placeholder="District / City (e.g. Ahmedabad)..." />
                      </SelectTrigger>
                      <SelectContent>
                        {districts.map((d) => (
                          <SelectItem key={d.id} value={String(d.id)}>
                            {d.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        handleAddGeoScope(3, selectedDistrictId, () => setSelectedDistrictId(""))
                      }
                      disabled={!selectedDistrictId}
                    >
                      <PlusIcon className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                )}

                <div className="flex flex-wrap gap-1.5">
                  {geoScopes.length === 0 ? (
                    <span className="text-muted-foreground text-xs">No regions selected.</span>
                  ) : (
                    geoScopes.map((g) => (
                      <Badge
                        key={`${g.geoLevel}:${g.geoEntityId}`}
                        variant="secondary"
                        className="gap-1"
                      >
                        <GlobeIcon className="h-3 w-3" />
                        <span>
                          {geoNameById.get(g.geoEntityId) ?? `L${g.geoLevel} #${g.geoEntityId}`}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setDraftGeoScopes(
                              geoScopes.filter(
                                (item) =>
                                  !(
                                    item.geoLevel === g.geoLevel &&
                                    item.geoEntityId === g.geoEntityId
                                  ),
                              ),
                            )
                          }
                          aria-label="Remove geo scope"
                        >
                          <Trash2Icon className="text-destructive h-3 w-3" />
                        </button>
                      </Badge>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        <Can do={TENANT_PERMISSIONS.MEMBER_SCOPES_UPDATE}>
          <div className="flex justify-end">
            <Button
              type="button"
              onClick={handleSave}
              disabled={!activeMemberId || updateScopes.isPending}
            >
              <SaveIcon className="mr-2 h-4 w-4" />
              Save Scopes
            </Button>
          </div>
        </Can>
      </CardContent>
    </Card>
  );
}
