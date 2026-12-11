import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { isCampusEmail } from "../shared/const";

// ─── Test Context Factories ──────────────────────────────────────────────────

function makeCtx(overrides: Partial<TrpcContext["user"]> = {}): TrpcContext {
  const user: NonNullable<TrpcContext["user"]> = {
    id: 1,
    openId: "email:test@stu.hit.edu.cn",
    email: "test@stu.hit.edu.cn",
    name: "Test User",
    loginMethod: "magic_link",
    role: "user",
    accountStatus: "active",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
    ...overrides,
  };
  return {
    user,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {} } as TrpcContext["res"],
  };
}

function makeAdminCtx(): TrpcContext {
  return makeCtx({ role: "admin", id: 99, openId: "email:admin@stu.hit.edu.cn", email: "admin@stu.hit.edu.cn" });
}

function makeUnauthCtx(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {} } as TrpcContext["res"],
  };
}

// ─── Auth Tests ──────────────────────────────────────────────────────────────

describe("auth.me", () => {
  it("returns null for unauthenticated users", async () => {
    const caller = appRouter.createCaller(makeUnauthCtx());
    const result = await caller.auth.me();
    expect(result).toBeNull();
  });

  it("returns user for authenticated users", async () => {
    const caller = appRouter.createCaller(makeCtx());
    const result = await caller.auth.me();
    expect(result).not.toBeNull();
    expect(result?.email).toBe("test@stu.hit.edu.cn");
  });
});

describe("auth.logout", () => {
  it("clears cookie and returns success", async () => {
    const cleared: string[] = [];
    const ctx = makeCtx();
    ctx.res.clearCookie = (name: string) => { cleared.push(name); };
    const caller = appRouter.createCaller(ctx);
    const result = await caller.auth.logout();
    expect(result.success).toBe(true);
    expect(cleared.length).toBeGreaterThan(0);
  });
});

// ─── Email Validation Tests ──────────────────────────────────────────────────

describe("campus email validation", () => {
  it("rejects public email domains", () => {
    expect(isCampusEmail("test@gmail.com")).toBe(false);
  });

  it("accepts configured student email domains only", () => {
    expect(isCampusEmail("test@hit.edu.cn")).toBe(false);
    expect(isCampusEmail("test@stu.hit.edu.cn")).toBe(true);
  });
});

// ─── Profile Tests ───────────────────────────────────────────────────────────

describe("profile.update - validation", () => {
  it("throws UNAUTHORIZED for unauthenticated users", async () => {
    const caller = appRouter.createCaller(makeUnauthCtx());
    await expect(
      caller.profile.update({ displayName: "Test" })
    ).rejects.toThrow();
  });
});

// ─── Match Tests ─────────────────────────────────────────────────────────────

describe("match.optIn - auth guard", () => {
  it("throws UNAUTHORIZED for unauthenticated users", async () => {
    const caller = appRouter.createCaller(makeUnauthCtx());
    await expect(caller.match.optIn()).rejects.toThrow();
  });

  it("throws FORBIDDEN for non-active accounts", async () => {
    const caller = appRouter.createCaller(makeCtx({ accountStatus: "pending_card" }));
    await expect(caller.match.optIn()).rejects.toThrow("账号未激活");
  });
});

// ─── Shoot Your Shot Tests ───────────────────────────────────────────────────

describe("shootYourShot.shoot - self-shoot guard", () => {
  it("throws BAD_REQUEST when shooting self", async () => {
    const caller = appRouter.createCaller(makeCtx({ id: 42 }));
    await expect(
      caller.shootYourShot.shoot({ targetUserId: 42 })
    ).rejects.toThrow("不能对自己");
  });
});

// ─── Admin Tests ─────────────────────────────────────────────────────────────

describe("admin.getStats - role guard", () => {
  it("throws FORBIDDEN for non-admin users", async () => {
    const caller = appRouter.createCaller(makeCtx());
    await expect(caller.admin.getStats()).rejects.toThrow();
  });
});

describe("admin.updateUserStatus - role guard", () => {
  it("throws FORBIDDEN for non-admin users", async () => {
    const caller = appRouter.createCaller(makeCtx());
    await expect(
      caller.admin.updateUserStatus({ userId: 2, status: "banned" })
    ).rejects.toThrow();
  });
});

// ─── Report Tests ────────────────────────────────────────────────────────────

describe("report.submit - auth guard", () => {
  it("throws UNAUTHORIZED for unauthenticated users", async () => {
    const caller = appRouter.createCaller(makeUnauthCtx());
    await expect(
      caller.report.submit({ reportedUserId: 2, reason: "harassment" })
    ).rejects.toThrow();
  });
});
