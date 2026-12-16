import { renderToStaticMarkup } from "react-dom/server";
import { useForm, type FieldValues } from "react-hook-form";
import { describe, expect, it } from "vitest";

import {
  formatLocalIsoDate,
  formatLocalIsoDateTime,
  parseDatePickerValue,
} from "@/components/ui/date-picker";

import { FormWrapper } from "../form-wrapper";
import { ControlledDatePicker, ControlledTimePicker } from "./controlled-date-picker";

describe("date-picker helpers and ControlledDatePicker", () => {
  it("parses date and local datetime strings without shifting wall-clock time", () => {
    expect(parseDatePickerValue("2026-12-16")).toEqual({
      datePart: "2026-12-16",
      timePart: "",
    });
    expect(parseDatePickerValue("2026-12-16T14:45")).toEqual({
      datePart: "2026-12-16",
      timePart: "14:45",
    });
    expect(parseDatePickerValue("")).toEqual({ datePart: "", timePart: "" });
  });

  it("formats local Date values accurately", () => {
    const dt = new Date(2026, 11, 16, 9, 5);
    expect(formatLocalIsoDate(dt)).toBe("2026-12-16");
    expect(formatLocalIsoDateTime(dt)).toBe("2026-12-16T09:05");
  });

  it("integrates ControlledDatePicker and ControlledTimePicker with FormWrapper", () => {
    function DemoForm() {
      const methods = useForm<FieldValues>({
        defaultValues: { startDate: "2026-12-16", startTime: "09:30" },
      });
      return (
        <FormWrapper methods={methods} onSubmit={() => {}}>
          <ControlledDatePicker name="startDate" label="Start date" />
          <ControlledTimePicker name="startTime" label="Shift start" />
        </FormWrapper>
      );
    }

    const html = renderToStaticMarkup(<DemoForm />);
    expect(html).toContain("Start date");
    expect(html).toContain("Shift start");
    expect(html).not.toContain('type="date"');
    expect(html).not.toContain('type="time"');
  });
});
