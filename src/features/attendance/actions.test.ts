import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ authorize: vi.fn(), rpc: vi.fn(), revalidate: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidate }));
vi.mock("@/features/auth/session", () => ({ authorize: mocks.authorize }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ rpc: mocks.rpc }) }));
import { saveAttendanceAction } from "./actions";
import { centerToday } from "@/features/tajweed/schedule";
const id = "00000000-0000-4000-8000-000000000001";
function form(kind = "students") {
  const value = new FormData();
  for (const [key, v] of Object.entries({
    kind,
    halaqaId: kind === "students" ? id : "",
    date: centerToday(),
    activity: "حفظ",
    completed: "true",
    revision: "2",
    entries: JSON.stringify([{ id, status: "present" }]),
  }))
    value.set(key, v);
  return value;
}
beforeEach(() => {
  vi.clearAllMocks();
  mocks.authorize.mockResolvedValue({ id, role: "teacher" });
  mocks.rpc.mockResolvedValue({ error: null });
});
describe("attendance actions", () => {
  it("rejects malformed input and unauthorized staff writes before calling the RPC", async () => {
    expect((await saveAttendanceAction(null, new FormData())).ok).toBe(false);
    expect((await saveAttendanceAction(null, form("staff"))).ok).toBe(false);
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it("uses the validated scope and expected revision, and revalidates both role pages", async () => {
    expect((await saveAttendanceAction(null, form())).ok).toBe(true);
    expect(mocks.rpc).toHaveBeenCalledWith(
      "save_center_attendance",
      expect.objectContaining({
        p_kind: "students",
        p_halaqa_id: id,
        p_revision: 2,
        p_completed: true,
        p_entries: [{ id, status: "present" }],
      }),
    );
    expect(mocks.revalidate).toHaveBeenCalledWith("/admin/attendance");
    expect(mocks.revalidate).toHaveBeenCalledWith("/teacher/attendance");
    expect(mocks.revalidate).toHaveBeenCalledWith("/teacher");
    expect(mocks.revalidate).toHaveBeenCalledWith("/student");
  });
  it("returns a conflict for review and does not revalidate a failed mutation", async () => {
    mocks.rpc.mockResolvedValue({ error: { code: "40001", message: "revision_conflict" } });
    const result = await saveAttendanceAction(null, form());
    expect(result.ok).toBe(false);
    expect(result.message).toContain("عدّل شخص آخر");
    expect(mocks.revalidate).not.toHaveBeenCalled();
  });
});
