import { describe, expect, it } from "vitest";

import { createSupervisorSchema, updateSupervisorSchema } from "./schemas";

const BASE = { fullName: "مشرف المرحلة", nationalId: "123456782", phone: "", isActive: true };

describe("supervisor schemas", () => {
  it("keeps stages unique and in school order", () => {
    const result = updateSupervisorSchema.parse({ ...BASE, stages: ["secondary", "primary", "secondary"] });
    expect(result.stages).toEqual(["primary", "secondary"]);
  });

  it("requires a stage and rejects drop-outs", () => {
    expect(updateSupervisorSchema.safeParse({ ...BASE, stages: [] }).error?.issues[0]?.path).toEqual(["stages"]);
    expect(updateSupervisorSchema.safeParse({ ...BASE, stages: ["dropped_out"] }).success).toBe(false);
  });

  it("needs a password on creation", () => {
    expect(createSupervisorSchema.safeParse({ ...BASE, stages: ["primary"] }).success).toBe(false);
  });
});
