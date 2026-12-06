"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";

import { Can } from "@/components/auth/can";
import { ControlledCheckbox, ControlledSelect, FormWrapper } from "@/components/molecules/forms";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
}

const formSchema = z.object({
  departments: z.record(z.string(), z.boolean()),
  shifts: z.record(z.string(), z.boolean()),
  geoScopes: z.array(
    z.object({
      geoLevel: z.number().int().min(1).max(10),
      geoEntityId: z.number().int().positive(),
      includeChildren: z.boolean(),
    }),
  ),
  countryId: z.string(),
  stateId: z.string(),
  districtId: z.string(),
});
type FormValues = z.infer<typeof formSchema>;

const emptyValues: FormValues = {
  departments: {},
  shifts: {},
  geoScopes: [],
  countryId: "",
  stateId: "",
  districtId: "",
};

function memberLabel(member: OrgMemberSummary): string {
  if (member.displayName) return member.displayName;
  const full = `${member.firstName ?? ""} ${member.lastName ?? ""}`.trim();
  return full ? `${full} (${member.email})` : member.email;
}

/** Edit a member's department, shift, and geographic data scopes. */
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
    queryFn: ({ signal }) => api.get<GeoItem[]>("/geo/countries", { signal }),
  });
  const { data: states = [] } = useQuery({
    queryKey: ["geo", "states"],
    queryFn: ({ signal }) => api.get<GeoItem[]>("/geo/states", { signal }),
  });
  const [selectedMemberId, setSelectedMemberId] = useState("");
  const activeMemberId = selectedMemberId || members[0]?.id || "";
  const { data: scopes, isLoading: scopesLoading } = useMemberScopes(activeMemberId || null);
  const updateScopes = useUpdateMemberScopes(activeMemberId);
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: emptyValues,
  });
  const stateId = useWatch({ control: form.control, name: "stateId" });
  const geoScopes = useWatch({ control: form.control, name: "geoScopes" }) ?? [];
  const departmentsSelected = useWatch({ control: form.control, name: "departments" }) ?? {};
  const shiftsSelected = useWatch({ control: form.control, name: "shifts" }) ?? {};
  const { data: districts = [] } = useQuery({
    queryKey: ["geo", "districts", stateId],
    queryFn: ({ signal }) =>
      api.get<GeoItem[]>("/geo/children", { params: { parentId: stateId, level: 3 }, signal }),
    enabled: Boolean(stateId),
  });
  const initializedMember = useRef("");
  useEffect(() => {
    if (!activeMemberId || !scopes || initializedMember.current === activeMemberId) return;
    form.reset({
      ...emptyValues,
      departments: Object.fromEntries(scopes.departmentIds.map((id) => [id, true])),
      shifts: Object.fromEntries(scopes.shiftIds.map((id) => [id, true])),
      geoScopes: scopes.geoScopes,
    });
    initializedMember.current = activeMemberId;
  }, [activeMemberId, scopes, form]);

  const geoNames = useMemo(
    () => new Map([...countries, ...states, ...districts].map((item) => [item.id, item.name])),
    [countries, states, districts],
  );

  const addGeoScope = (level: number, field: "countryId" | "stateId" | "districtId") => {
    const geoEntityId = Number(form.getValues(field));
    if (
      !geoEntityId ||
      geoScopes.some((scope) => scope.geoLevel === level && scope.geoEntityId === geoEntityId)
    )
      return;
    const next: GeoScopeItem = { geoLevel: level, geoEntityId, includeChildren: true };
    form.setValue("geoScopes", [...geoScopes, next], { shouldDirty: true });
    form.setValue(field, "");
  };
  const hasNoScopes =
    !Object.values(departmentsSelected).some(Boolean) &&
    !Object.values(shiftsSelected).some(Boolean) &&
    geoScopes.length === 0;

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
          <span className="text-sm font-medium">Workspace Member</span>
          <Select
            value={activeMemberId}
            onValueChange={(id) => {
              setSelectedMemberId(id);
              initializedMember.current = "";
              form.reset(emptyValues);
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select member..." />
            </SelectTrigger>
            <SelectContent>
              {members.map((member) => (
                <SelectItem key={member.id} value={member.id}>
                  {memberLabel(member)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {activeMemberId && !scopesLoading && hasNoScopes && (
          <p className="bg-muted/50 rounded-md border p-3 text-xs">
            No department, shift, or region scope assigned: this member can only access own and
            assigned records.
          </p>
        )}
        {activeMemberId && (
          <FormWrapper
            methods={form}
            className="space-y-5"
            onSubmit={async (values) => {
              await updateScopes.mutateAsync({
                departmentIds: Object.keys(values.departments).filter(
                  (id) => values.departments[id],
                ),
                shiftIds: Object.keys(values.shifts).filter((id) => values.shifts[id]),
                geoScopes: values.geoScopes,
              });
              form.reset(values);
            }}
          >
            <div className="grid gap-6 md:grid-cols-3">
              <div className="space-y-2">
                <h3 className="text-sm font-medium">Departments</h3>
                <div className="space-y-2 rounded-md border p-3">
                  {departments.length === 0 ? (
                    <p className="text-muted-foreground text-xs">No departments configured.</p>
                  ) : (
                    departments.map((department) => (
                      <Can
                        key={department.id}
                        do={TENANT_PERMISSIONS.MEMBER_SCOPES_UPDATE}
                        fallback={<span className="block text-sm">{department.name}</span>}
                      >
                        <ControlledCheckbox
                          name={`departments.${department.id}`}
                          label={department.name}
                        />
                      </Can>
                    ))
                  )}
                </div>
              </div>
              <div className="space-y-2">
                <h3 className="text-sm font-medium">Shifts</h3>
                <div className="space-y-2 rounded-md border p-3">
                  {shifts.length === 0 ? (
                    <p className="text-muted-foreground text-xs">No shifts configured.</p>
                  ) : (
                    shifts.map((shift) => (
                      <Can
                        key={shift.id}
                        do={TENANT_PERMISSIONS.MEMBER_SCOPES_UPDATE}
                        fallback={<span className="block text-sm">{shift.name}</span>}
                      >
                        <ControlledCheckbox name={`shifts.${shift.id}`} label={shift.name} />
                      </Can>
                    ))
                  )}
                </div>
              </div>
              <div className="space-y-3">
                <h3 className="text-sm font-medium">Geographic Regions</h3>
                <Can do={TENANT_PERMISSIONS.MEMBER_SCOPES_UPDATE}>
                  <div className="space-y-3">
                    <div className="flex items-end gap-2">
                      <ControlledSelect
                        name="countryId"
                        label="Country"
                        returnPrimitiveValue
                        options={countries.map((item) => ({
                          value: String(item.id),
                          label: item.name,
                        }))}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => addGeoScope(1, "countryId")}
                      >
                        Add
                      </Button>
                    </div>
                    <div className="flex items-end gap-2">
                      <ControlledSelect
                        name="stateId"
                        label="State"
                        returnPrimitiveValue
                        options={states.map((item) => ({
                          value: String(item.id),
                          label: item.name,
                        }))}
                        handleChange={() => form.setValue("districtId", "")}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => addGeoScope(2, "stateId")}
                      >
                        Add
                      </Button>
                    </div>
                    {stateId && (
                      <div className="flex items-end gap-2">
                        <ControlledSelect
                          name="districtId"
                          label="District"
                          returnPrimitiveValue
                          options={districts.map((item) => ({
                            value: String(item.id),
                            label: item.name,
                          }))}
                        />
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => addGeoScope(3, "districtId")}
                        >
                          Add
                        </Button>
                      </div>
                    )}
                  </div>
                </Can>
                <div className="space-y-2">
                  {geoScopes.length === 0 ? (
                    <span className="text-muted-foreground text-xs">No regions selected.</span>
                  ) : (
                    geoScopes.map((scope, index) => (
                      <div
                        key={`${scope.geoLevel}:${scope.geoEntityId}`}
                        className="flex flex-wrap items-center gap-2 text-sm"
                      >
                        <span>
                          {geoNames.get(scope.geoEntityId) ??
                            `L${scope.geoLevel} #${scope.geoEntityId}`}
                        </span>
                        <Can do={TENANT_PERMISSIONS.MEMBER_SCOPES_UPDATE}>
                          <ControlledCheckbox
                            name={`geoScopes.${index}.includeChildren`}
                            label="Include children"
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                              form.setValue(
                                "geoScopes",
                                geoScopes.filter((_, itemIndex) => itemIndex !== index),
                                { shouldDirty: true },
                              )
                            }
                          >
                            Remove
                          </Button>
                        </Can>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
            <Can do={TENANT_PERMISSIONS.MEMBER_SCOPES_UPDATE}>
              <div className="flex justify-end">
                <Button type="submit" disabled={!form.formState.isDirty || updateScopes.isPending}>
                  Save Scopes
                </Button>
              </div>
            </Can>
          </FormWrapper>
        )}
      </CardContent>
    </Card>
  );
}
