import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";

import { TaskWorkspaceView } from "./task-workspace-view";

const state = vi.hoisted(() => ({
  params: new URLSearchParams(),
  sheet: { taskId: null as string | null, open: false, onOpenChange: (_open: boolean) => {} },
  setParams: vi.fn(),
  tableSelection: undefined as unknown,
}));

vi.mock("@/lib/hooks", () => ({
  useSearchQueryParams: () => ({
    get: (key: string) => state.params.get(key),
    getBoolean: () => false,
    getNumber: () => 1,
    setParams: state.setParams,
  }),
  useDebouncedValue: (value: string) => value,
}));
vi.mock("../queries", () => ({
  useTasks: () => ({ data: { items: [] }, isLoading: false }),
  useTaskSummary: () => ({ data: {}, isLoading: false }),
  useDeleteTask: () => ({}),
  useDuplicateTask: () => ({}),
  useUpdateTaskStatus: () => ({}),
  useBulkUpdateTaskStatus: () => ({ isPending: false, mutateAsync: vi.fn() }),
  useBulkAssignTasks: () => ({ isPending: false, mutateAsync: vi.fn() }),
  useBulkDeleteTasks: () => ({ isPending: false, mutateAsync: vi.fn() }),
}));
vi.mock("@/components/organisms/data-table", () => ({
  DataTable: (props: { selection?: unknown }) => {
    state.tableSelection = props.selection;
    return null;
  },
}));
vi.mock("./task-form-dialog", () => ({ TaskFormDialog: () => null }));
vi.mock("./task-detail-sheet", () => ({
  TaskDetailSheet: (props: typeof state.sheet) => {
    state.sheet = props;
    return null;
  },
}));

beforeEach(() => {
  state.params = new URLSearchParams();
  state.setParams.mockReset();
});

function renderWorkspace(overrides?: Partial<Parameters<typeof TaskWorkspaceView>[0]>) {
  renderToStaticMarkup(
    createElement(TaskWorkspaceView, {
      taskApi: { scope: "tenant" } as Parameters<typeof TaskWorkspaceView>[0]["taskApi"],
      scopeId: "tenant-a",
      calendarHref: "/w/workspace-a/calendar",
      ...overrides,
    }),
  );
}

it("opens a notification's task even when the task is absent from the current list", () => {
  state.params = new URLSearchParams("taskId=task-a&status=COMPLETED&page=2");
  renderWorkspace();
  expect(state.sheet.taskId).toBe("task-a");
  expect(state.sheet.open).toBe(true);
});

it("follows a second notification and browser navigation in the same workspace", () => {
  state.params.set("taskId", "task-a");
  renderWorkspace();
  state.params.set("taskId", "task-b");
  renderWorkspace();
  expect(state.sheet.taskId).toBe("task-b");
  state.params.delete("taskId");
  renderWorkspace();
  expect(state.sheet.open).toBe(false);
});

it("clears only the selected task parameter when the detail sheet closes", () => {
  state.params = new URLSearchParams("taskId=task-a&status=TODO&search=review");
  renderWorkspace();
  state.sheet.onOpenChange(false);
  expect(state.setParams).toHaveBeenCalledExactlyOnceWith({ taskId: null });
});

it("passes DataTable selection only when batch task actions are permitted", () => {
  renderWorkspace();
  expect(state.tableSelection).toBeUndefined();

  renderWorkspace({ canUpdate: true, canDelete: true });
  expect(state.tableSelection).toBeDefined();
});
