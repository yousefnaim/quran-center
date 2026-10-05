import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ authorize: vi.fn(), rpc: vi.fn(), range: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/features/auth/session", () => ({ authorize: mocks.authorize }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ rpc: mocks.rpc }) }));
import { getMyAttendance } from "./personal-queries";
const row = {
  sheet_id: "00000000-0000-4000-8000-000000000001",
  attendance_date: "2026-10-05",
  status: "present",
  scope_name: "حلقة",
  activity: "حفظ",
};
beforeEach(() => {
  vi.clearAllMocks();
  mocks.authorize.mockResolvedValue({ role: "student" });
  const query = { order: vi.fn(), range: mocks.range };
  query.order.mockReturnValue(query);
  mocks.rpc.mockReturnValue(query);
  mocks.range.mockResolvedValue({ data: [row], error: null });
});
describe("personal attendance queries", () => {
  it("authorizes student and teacher and never accepts a user-supplied identity", async () => {
    expect(await getMyAttendance()).toEqual([row]);
    expect(mocks.authorize).toHaveBeenCalledWith("student", "teacher");
    expect(mocks.rpc).toHaveBeenCalledWith("my_center_attendance");
  });
  it("rejects unauthorized accounts before querying", async () => {
    mocks.authorize.mockResolvedValue(null);
    await expect(getMyAttendance()).rejects.toThrow("غير مصرح");
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it("paginates beyond the API cap without truncating history", async () => {
    mocks.range
      .mockResolvedValueOnce({ data: Array.from({ length: 500 }, () => row), error: null })
      .mockResolvedValueOnce({ data: [row], error: null });
    expect(await getMyAttendance()).toHaveLength(501);
    expect(mocks.range).toHaveBeenNthCalledWith(2, 500, 999);
  });
  it("does not mask database failures as empty attendance", async () => {
    mocks.range.mockResolvedValue({ data: null, error: new Error("database failed") });
    await expect(getMyAttendance()).rejects.toThrow("database failed");
  });
});
