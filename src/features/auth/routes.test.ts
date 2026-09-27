import { describe, expect, it } from "vitest";

import { isAppRole, roleForPath } from "./routes";

describe("roleForPath", () => {
  it("maps protected areas to their role", () => {
    expect(roleForPath("/admin")).toBe("admin");
    expect(roleForPath("/admin/students")).toBe("admin");
    expect(roleForPath("/teacher/halaqat/1")).toBe("teacher");
    expect(roleForPath("/student")).toBe("student");
    expect(roleForPath("/supervisor/tajweed")).toBe("supervisor");
  });

  it("does not match look-alike or public paths", () => {
    expect(roleForPath("/administrator")).toBeNull();
    expect(roleForPath("/login")).toBeNull();
    expect(roleForPath("/")).toBeNull();
  });

  it("validates role values", () => {
    expect(isAppRole("teacher")).toBe(true);
    expect(isAppRole("supervisor")).toBe(true);
    expect(isAppRole("root")).toBe(false);
    expect(isAppRole(undefined)).toBe(false);
  });
});
