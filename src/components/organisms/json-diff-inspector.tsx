import { EmptyState } from "@/components/molecules/empty-state";

import { DataTable } from "./data-table";

function canonical(value: unknown): string | undefined {
  return JSON.stringify(value, (_key, item: unknown) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return item;
    return Object.fromEntries(
      Object.entries(item).sort(([first], [second]) => first.localeCompare(second)),
    );
  });
}

export function JsonDiffInspector({
  before,
  after,
}: {
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
}) {
  const fields = [...new Set([...Object.keys(before ?? {}), ...Object.keys(after ?? {})])]
    .sort()
    .filter((field) => canonical(before?.[field]) !== canonical(after?.[field]));
  return (
    <DataTable
      label="Metadata changes"
      rows={fields}
      getRowId={(field) => field}
      loading={false}
      emptyState={<EmptyState title="No structured changes" />}
      columns={[
        {
          id: "field",
          heading: "Field",
          cell: (field) => <code className="text-xs break-all">{field}</code>,
        },
        {
          id: "before",
          heading: "Before",
          cell: (field) => (
            <pre className="bg-muted max-h-64 max-w-full overflow-auto rounded-lg p-3 text-xs break-all whitespace-pre-wrap">
              {JSON.stringify(before?.[field], null, 2) ?? "Not set"}
            </pre>
          ),
        },
        {
          id: "after",
          heading: "After",
          cell: (field) => (
            <pre className="bg-muted max-h-64 max-w-full overflow-auto rounded-lg p-3 text-xs break-all whitespace-pre-wrap">
              {JSON.stringify(after?.[field], null, 2) ?? "Not set"}
            </pre>
          ),
        },
      ]}
    />
  );
}
