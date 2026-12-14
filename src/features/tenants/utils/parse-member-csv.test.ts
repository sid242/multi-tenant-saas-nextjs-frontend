import { describe, expect, it } from "vitest";

import { MAX_IMPORT_ROWS, parseMemberCsv } from "./parse-member-csv";

describe("parseMemberCsv", () => {
  it("parses quoted fields with commas and escaped quotes (RFC 4180)", () => {
    const csv = [
      "email,role,firstName,lastName,jobTitle,department,phone",
      'alice.r1@yopmail.com,MEMBER,Alice,Smith,"Manager, Engineering, R&D",Engineering,+15551230001',
      'bob.r1@yopmail.com,ADMIN,Bob,Jones,"VP ""Product""",Product,+15551230002',
    ].join("\n");

    const res = parseMemberCsv(csv);
    expect(res.error).toBeUndefined();
    expect(res.rows).toEqual([
      {
        email: "alice.r1@yopmail.com",
        role: "MEMBER",
        firstName: "Alice",
        lastName: "Smith",
        jobTitle: "Manager, Engineering, R&D",
        department: "Engineering",
        phone: "+15551230001",
        managerEmail: undefined,
      },
      {
        email: "bob.r1@yopmail.com",
        role: "ADMIN",
        firstName: "Bob",
        lastName: "Jones",
        jobTitle: 'VP "Product"',
        department: "Product",
        phone: "+15551230002",
        managerEmail: undefined,
      },
    ]);
  });

  it("supports semicolon-delimited CSV files", () => {
    const csv = [
      "email;role;firstName;lastName",
      "alice@yopmail.com;ADMIN;Alice;Smith",
      "bob@yopmail.com;MEMBER;Bob;Jones",
    ].join("\n");

    const res = parseMemberCsv(csv);
    expect(res.error).toBeUndefined();
    expect(res.rows).toHaveLength(2);
    expect(res.rows[0]?.role).toBe("ADMIN");
    expect(res.rows[1]?.firstName).toBe("Bob");
  });

  it("handles UTF-8 BOM, CRLF line endings, and blank lines", () => {
    const csv = "\uFEFFemail,role,firstName\r\n\r\nUSER@YOPMAIL.COM,admin,Alice\r\n";
    const res = parseMemberCsv(csv);
    expect(res.error).toBeUndefined();
    expect(res.rows).toHaveLength(1);
    expect(res.rows[0]?.email).toBe("USER@YOPMAIL.COM");
    expect(res.rows[0]?.role).toBe("admin");
  });

  it("normalizes headers with spaces and omits blank optional cells", () => {
    const csv = [
      "Email,Role,First Name,Last Name,Job Title,Manager Email",
      "a@yopmail.com,MEMBER,Alice,Smith,Engineer,",
      "b@yopmail.com,ADMIN,Bob,Jones,Lead,a@yopmail.com",
    ].join("\n");

    const res = parseMemberCsv(csv);
    expect(res.error).toBeUndefined();
    expect(res.rows[0]).toMatchObject({
      email: "a@yopmail.com",
      firstName: "Alice",
      lastName: "Smith",
      jobTitle: "Engineer",
      managerEmail: undefined,
    });
    expect(res.rows[1]?.managerEmail).toBe("a@yopmail.com");
  });

  it("reports MISSING_EMAIL_HEADER, NO_DATA_ROWS, and TOO_MANY_ROWS", () => {
    expect(parseMemberCsv("Email Address,Role\na@b.com,MEMBER").error).toBe("MISSING_EMAIL_HEADER");
    expect(parseMemberCsv("email,role\n").error).toBe("NO_DATA_ROWS");

    const manyRows = [
      "email",
      ...Array.from({ length: MAX_IMPORT_ROWS + 1 }, (_, i) => `u${i}@yopmail.com`),
    ].join("\n");
    const overLimit = parseMemberCsv(manyRows);
    expect(overLimit.error).toBe("TOO_MANY_ROWS");
    expect(overLimit.totalDataRows).toBe(MAX_IMPORT_ROWS + 1);
  });
});
