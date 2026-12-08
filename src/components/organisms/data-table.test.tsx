import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { DataTable } from "./data-table";

const rows = [
  { id: "one", editable: true },
  { id: "two", editable: false },
];
const columns = [
  {
    id: "record",
    heading: "Record",
    cell: (row: (typeof rows)[number]) => (
      <label htmlFor={`field-${row.id}`}>
        Record
        <input id={`field-${row.id}`} />
      </label>
    ),
  },
];

describe("DataTable rendering and access", () => {
  it("mounts each interactive cell once so responsive layouts do not duplicate form IDs", () => {
    const html = renderToStaticMarkup(
      <DataTable
        label="Records"
        columns={columns}
        rows={rows}
        getRowId={(row) => row.id}
        loading={false}
        emptyState={null}
      />,
    );
    expect(html.match(/id="field-one"/g)).toHaveLength(1);
    expect(html.match(/id="field-two"/g)).toHaveLength(1);
  });
  it("keeps non-selectable rows disabled and exposes selection actions", () => {
    const html = renderToStaticMarkup(
      <DataTable
        label="Records"
        columns={columns}
        rows={rows}
        getRowId={(row) => row.id}
        loading={false}
        emptyState={null}
        selection={{
          selectedIds: ["one"],
          onChange: () => undefined,
          canSelect: (row) => row.editable,
          actions: <button>Export selected</button>,
        }}
      />,
    );
    expect(html).toContain("1 selected");
    expect(html).toContain("Export selected");
    expect(html).toMatch(/<button(?=[^>]*aria-label="Select row two")(?=[^>]*disabled)[^>]*>/);
  });
  it("hides rows and mutation controls when access is restricted", () => {
    const html = renderToStaticMarkup(
      <DataTable
        label="Records"
        columns={columns}
        rows={rows}
        getRowId={(row) => row.id}
        loading={false}
        emptyState={null}
        restricted
      />,
    );
    expect(html).toContain("Access Restricted");
    expect(html).not.toContain("field-one");
  });
  it("renders the column organizer in the actions column for multi-column tables", () => {
    const html = renderToStaticMarkup(
      <DataTable
        label="Multi"
        columns={[
          { id: "name", heading: "Name", cell: (row) => row.id },
          { id: "actions", heading: "Actions", cell: () => <button>Edit</button> },
        ]}
        rows={rows}
        getRowId={(row) => row.id}
        loading={false}
        emptyState={null}
      />,
    );
    expect(html).toContain('aria-label="Columns"');
  });
});
