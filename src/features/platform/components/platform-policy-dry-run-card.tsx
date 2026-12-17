"use client";

import { useState } from "react";
import { CheckCircle2Icon, PlayIcon, XCircleIcon } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Typography } from "@/components/ui/typography";
import type {
  EvaluationResult,
  PolicyConditionTree,
  PolicyEffect,
} from "@/features/access/policies";
import { getErrorMessage } from "@/lib/api/errors";

import { usePlatformDryRunEvaluation } from "../queries";

interface PlatformPolicyDryRunCardProps {
  resource: string;
  action: string;
  effect: PolicyEffect;
  conditions?: PolicyConditionTree | Record<string, unknown>;
  conditionsJson?: string;
  policyId?: string;
}

/** Interactive Dry-Run evaluator panel for testing platform PBAC rules before saving. */
export function PlatformPolicyDryRunCard({
  resource,
  action,
  effect,
  conditions,
  conditionsJson,
  policyId,
}: PlatformPolicyDryRunCardProps) {
  const dryRunMutation = usePlatformDryRunEvaluation();
  const [testRecordJson, setTestRecordJson] = useState(
    '{\n  "plan": "FREE",\n  "status": "ACTIVE"\n}',
  );
  const [testActorJson, setTestActorJson] = useState(
    '{\n  "userId": "dry-run-staff",\n  "roleKeys": ["SUPPORT_STAFF"]\n}',
  );
  const [dryRunResult, setDryRunResult] = useState<EvaluationResult | null>(null);
  const [dryRunError, setDryRunError] = useState<string | null>(null);

  const handleRunTest = async () => {
    setDryRunError(null);
    setDryRunResult(null);

    let parsedConditions: PolicyConditionTree | Record<string, unknown> | undefined = conditions;
    if (conditionsJson !== undefined) {
      try {
        parsedConditions = JSON.parse(conditionsJson) as PolicyConditionTree;
      } catch {
        setDryRunError("Condition expression must be valid JSON before running test.");
        return;
      }
    }

    let parsedRecord: Record<string, unknown>;
    let parsedActor: Record<string, unknown>;
    try {
      parsedRecord = JSON.parse(testRecordJson) as Record<string, unknown>;
    } catch {
      setDryRunError("Test Record must be valid JSON.");
      return;
    }
    try {
      parsedActor = JSON.parse(testActorJson) as Record<string, unknown>;
    } catch {
      setDryRunError("Test Actor Context must be valid JSON.");
      return;
    }

    try {
      const result = await dryRunMutation.mutateAsync({
        policyId,
        resource,
        action,
        effect,
        conditions: parsedConditions,
        record: parsedRecord,
        actor: parsedActor as {
          userId?: string;
          roleKeys?: string[];
          attributes?: Record<string, unknown>;
        },
      });
      setDryRunResult(result);
    } catch (err) {
      setDryRunError(getErrorMessage(err, "Failed to run platform policy evaluation."));
    }
  };

  return (
    <Card className="border-border/80 shadow-xs">
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <div>
            <CardTitle className="text-base font-semibold">Dry-Run Policy Simulator</CardTitle>
            <CardDescription className="text-xs">
              Simulate this rule against a sample platform record and operator context without
              persisting changes.
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => void handleRunTest()}
            disabled={dryRunMutation.isPending}
            className="gap-1.5"
          >
            <PlayIcon className="h-3.5 w-3.5" />
            {dryRunMutation.isPending ? "Evaluating..." : "Run Test"}
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <Typography variant="small">Sample Target Record (JSON)</Typography>
            <Textarea
              value={testRecordJson}
              onChange={(e) => setTestRecordJson(e.target.value)}
              rows={5}
              className="font-mono text-xs"
            />
          </div>
          <div className="space-y-1.5">
            <Typography variant="small">Sample Operator Context (JSON)</Typography>
            <Textarea
              value={testActorJson}
              onChange={(e) => setTestActorJson(e.target.value)}
              rows={5}
              className="font-mono text-xs"
            />
          </div>
        </div>

        {dryRunError ? (
          <Alert variant="destructive">
            <AlertTitle>Dry-run evaluation failed</AlertTitle>
            <AlertDescription>{dryRunError}</AlertDescription>
          </Alert>
        ) : null}

        {dryRunResult ? (
          <div className="bg-muted/30 space-y-2 rounded-lg border p-3">
            <div className="flex items-center gap-2">
              {dryRunResult.allowed ? (
                <CheckCircle2Icon className="text-success h-4 w-4" />
              ) : (
                <XCircleIcon className="text-destructive h-4 w-4" />
              )}
              <span className="text-sm font-medium">
                Decision: {dryRunResult.allowed ? "ALLOWED" : "DENIED"}
              </span>
              <Badge variant="outline" className="font-mono text-xs">
                {dryRunResult.effect}
              </Badge>
            </div>
            {dryRunResult.traces?.map((trace) => (
              <div
                key={trace.policyId}
                className="text-muted-foreground flex items-center justify-between text-xs"
              >
                <span>{trace.policyName}</span>
                <span>{trace.reason}</span>
              </div>
            ))}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
