import type { ImportMemberRow } from "../import-export.types";

export const MAX_IMPORT_ROWS = 500;

export type CsvParseErrorCode =
  "EMPTY_FILE" | "NO_DATA_ROWS" | "MISSING_EMAIL_HEADER" | "TOO_MANY_ROWS";

export interface ParseMemberCsvResult {
  rows: ImportMemberRow[];
  error?: CsvParseErrorCode;
  totalDataRows?: number;
}

/**
 * Detects whether a CSV header line uses semicolon or comma delimiters
 * outside of quoted strings.
 */
function detectDelimiter(headerLine: string): "," | ";" {
  let inQuotes = false;
  let commas = 0;
  let semicolons = 0;

  for (let i = 0; i < headerLine.length; i++) {
    const ch = headerLine[i];
    if (ch === '"') {
      if (inQuotes && headerLine[i + 1] === '"') {
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (!inQuotes) {
      if (ch === ",") commas++;
      else if (ch === ";") semicolons++;
    }
  }

  return semicolons > commas ? ";" : ",";
}

/**
 * Parses CSV text into a 2D array of trimmed cell strings following RFC 4180
 * quoting rules (supports quoted delimiters, escaped `""`, CRLF/LF, and BOM).
 */
function parseCsvRecords(rawText: string): string[][] {
  const text = rawText.replace(/^\uFEFF/, "");
  const firstNewline = text.search(/\r?\n/);
  const firstLine = firstNewline === -1 ? text : text.slice(0, firstNewline);
  const delimiter = detectDelimiter(firstLine);

  const records: string[][] = [];
  let currentRow: string[] = [];
  let currentField = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          currentField += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        currentField += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      currentRow.push(currentField.trim());
      currentField = "";
    } else if (ch === "\r" || ch === "\n") {
      if (ch === "\r" && text[i + 1] === "\n") {
        i++;
      }
      currentRow.push(currentField.trim());
      currentField = "";
      if (currentRow.some((cell) => cell.length > 0)) {
        records.push(currentRow);
      }
      currentRow = [];
    } else {
      currentField += ch;
    }
  }

  currentRow.push(currentField.trim());
  if (currentRow.some((cell) => cell.length > 0)) {
    records.push(currentRow);
  }

  return records;
}

const optionalCell = (value: string | undefined): string | undefined => {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
};

/**
 * Parses a member import CSV string into structured rows with header normalization,
 * RFC 4180 quote handling, and row-count checks.
 */
export function parseMemberCsv(text: string): ParseMemberCsvResult {
  const records = parseCsvRecords(text);
  const headerRow = records[0];
  if (!headerRow || headerRow.length === 0) {
    return { rows: [], error: "EMPTY_FILE" };
  }

  const headers = headerRow.map((h) =>
    h
      .trim()
      .toLowerCase()
      .replace(/[\s_-]+/g, ""),
  );
  const emailIdx = headers.indexOf("email");
  if (emailIdx === -1) {
    return { rows: [], error: "MISSING_EMAIL_HEADER" };
  }

  const dataRecords = records.slice(1);
  if (dataRecords.length === 0) {
    return { rows: [], error: "NO_DATA_ROWS" };
  }

  const roleIdx = headers.indexOf("role");
  const firstIdx = headers.indexOf("firstname");
  const lastIdx = headers.indexOf("lastname");
  const titleIdx = headers.indexOf("jobtitle");
  const deptIdx = headers.indexOf("department");
  const phoneIdx = headers.indexOf("phone");
  const managerIdx = headers.indexOf("manageremail");

  const rows: ImportMemberRow[] = [];
  for (const parts of dataRecords) {
    const email = parts[emailIdx]?.trim();
    if (!email) continue;

    rows.push({
      email,
      role: roleIdx !== -1 && parts[roleIdx]?.trim() ? parts[roleIdx].trim() : "MEMBER",
      firstName: firstIdx !== -1 ? optionalCell(parts[firstIdx]) : undefined,
      lastName: lastIdx !== -1 ? optionalCell(parts[lastIdx]) : undefined,
      jobTitle: titleIdx !== -1 ? optionalCell(parts[titleIdx]) : undefined,
      department: deptIdx !== -1 ? optionalCell(parts[deptIdx]) : undefined,
      phone: phoneIdx !== -1 ? optionalCell(parts[phoneIdx]) : undefined,
      managerEmail: managerIdx !== -1 ? optionalCell(parts[managerIdx]) : undefined,
    });
  }

  if (rows.length === 0) {
    return { rows: [], error: "NO_DATA_ROWS" };
  }

  if (rows.length > MAX_IMPORT_ROWS) {
    return { rows, error: "TOO_MANY_ROWS", totalDataRows: rows.length };
  }

  return { rows };
}
