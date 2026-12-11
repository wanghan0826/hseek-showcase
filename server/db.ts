import { and, desc, eq, gt, inArray, isNull, ne, or, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  campusCards,
  magicLinks,
  matchCycles,
  matchOptIns,
  matchResults,
  playCupids,
  questionnaires,
  reports,
  shootYourShots,
  userProfiles,
  users,
  announcements,
  userAnnouncementReads,
  emailSendLogs,
  emailRateLimits,
  type InsertUser,
} from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;
let _connectionError: Error | null = null;

export async function getDb() {
  // 如果有之前的连接错误，尝试重新连接
  if (_connectionError) {
    console.log("[Database] Retrying connection after previous error:", _connectionError.message);
    _db = null;
    _connectionError = null;
  }

  if (!_db && process.env.DATABASE_URL) {
    try {
      console.log("[Database] Creating new connection...");
      // 配置连接池参数以适配阿里云 RDS
      _db = drizzle(process.env.DATABASE_URL);
      console.log("[Database] Connected successfully");
    } catch (error: any) {
      console.error("[Database] Failed to connect:", error?.message);
      _connectionError = error as Error;
      _db = null;
    }
  }
  
  if (!_db) {
    console.error("[Database] No database connection available");
  }
  
  return _db;
}

// ─── Users ────────────────────────────────────────────────────────────────────
export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) return;

  const values: InsertUser = { openId: user.openId };
  const updateSet: Record<string, unknown> = {};

  const textFields = ["name", "email", "loginMethod", "password"] as const;
  type TextField = (typeof textFields)[number];
  const assignNullable = (field: TextField) => {
    const value = user[field];
    if (value === undefined) return;
    const normalized = value ?? null;
    values[field] = normalized;
    updateSet[field] = normalized;
  };
  textFields.forEach(assignNullable);

  if (user.lastSignedIn !== undefined) {
    values.lastSignedIn = user.lastSignedIn;
    updateSet.lastSignedIn = user.lastSignedIn;
  }
  if (user.role !== undefined) {
    values.role = user.role;
    updateSet.role = user.role;
  } else if (user.openId === ENV.ownerOpenId) {
    values.role = "admin";
    updateSet.role = "admin";
  }
  if (user.emailVerified !== undefined) {
    values.emailVerified = user.emailVerified;
    updateSet.emailVerified = user.emailVerified;
  }
  if (user.accountStatus !== undefined) {
    values.accountStatus = user.accountStatus;
    updateSet.accountStatus = user.accountStatus;
  }
  if (!values.lastSignedIn) values.lastSignedIn = new Date();
  if (Object.keys(updateSet).length === 0) updateSet.lastSignedIn = new Date();

  await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
}

export async function getUserByOpenId(
  openId: string,
  _location?: "shenzhen" | "harbin"
): Promise<typeof users.$inferSelect | undefined> {
  try {
    const db = await getDb();
    if (!db) {
      console.error("[getUserByOpenId] Database not connected");
      throw new Error("Database connection failed");
    }
    console.log("[getUserByOpenId] Querying for:", openId);
    const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
    console.log("[getUserByOpenId] Result:", result.length > 0 ? "found" : "not found");
    return result[0];
  } catch (error: any) {
    console.error("[getUserByOpenId] Query failed for openId:", openId);
    console.error("[getUserByOpenId] Error message:", error?.message);
    console.error("[getUserByOpenId] Error code:", error?.code);
    console.error("[getUserByOpenId] Full error:", error);
    // 重置数据库连接，下次会重新连接
    _db = null;
    throw error;
  }
}

export async function getUserById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
  return result[0];
}

export async function updateUserStatus(
  userId: number,
  status: "pending_email" | "pending_card" | "pending_profile" | "active" | "banned"
) {
  const db = await getDb();
  if (!db) return;
  await db.update(users).set({ accountStatus: status }).where(eq(users.id, userId));
}

export async function getAllUsers() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(users).orderBy(desc(users.createdAt));
}

export async function getUserCount() {
  const db = await getDb();
  if (!db) return 0;
  try {
    const allUsers = await db.select({ id: users.id }).from(users);
    return allUsers.length;
  } catch (error) {
    console.error("[getUserCount] Error:", error);
    return 0;
  }
}

// ─── Magic Links ──────────────────────────────────────────────────────────────
export async function createMagicLink(
  email: string,
  token: string,
  expiresAt: Date,
  _location?: "shenzhen" | "harbin"
) {
  const db = await getDb();
  if (!db) return;
  await db.insert(magicLinks).values({ email, token, expiresAt });
}

export async function getMagicLink(token: string, _location?: "shenzhen" | "harbin") {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(magicLinks).where(eq(magicLinks.token, token)).limit(1);
  return result[0];
}

export async function markMagicLinkUsed(token: string, _location?: "shenzhen" | "harbin") {
  const db = await getDb();
  if (!db) return;
  await db.update(magicLinks).set({ used: true }).where(eq(magicLinks.token, token));
}

// ─── Campus Cards ─────────────────────────────────────────────────────────────
export async function createCampusCard(userId: number, imageUrl: string, imageKey: string) {
  const db = await getDb();
  if (!db) return;
  await db.insert(campusCards).values({ userId, imageUrl, imageKey });
}

export async function getCampusCardByUserId(userId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db
    .select()
    .from(campusCards)
    .where(eq(campusCards.userId, userId))
    .orderBy(desc(campusCards.submittedAt))
    .limit(1);
  return result[0];
}

export async function getPendingCampusCards() {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(campusCards)
    .where(eq(campusCards.status, "pending"))
    .orderBy(campusCards.submittedAt);
}

export async function getRejectedCampusCards() {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(campusCards)
    .where(eq(campusCards.status, "rejected"))
    .orderBy(campusCards.submittedAt);
}

export async function reviewCampusCard(
  cardId: number,
  status: "approved" | "rejected",
  reviewedBy: number,
  reviewNote?: string
) {
  const db = await getDb();
  if (!db) return;
  await db
    .update(campusCards)
    .set({ status, reviewedBy, reviewNote: reviewNote ?? null, reviewedAt: new Date() })
    .where(eq(campusCards.id, cardId));
}

// ─── User Profiles ────────────────────────────────────────────────────────────
export async function getProfileByUserId(userId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db
    .select()
    .from(userProfiles)
    .where(eq(userProfiles.userId, userId))
    .limit(1);
  return result[0];
}

export async function upsertProfile(
  userId: number,
  data: Partial<typeof userProfiles.$inferInsert>
) {
  const db = await getDb();
  if (!db) return;
  const existing = await getProfileByUserId(userId);
  if (existing) {
    await db.update(userProfiles).set(data).where(eq(userProfiles.userId, userId));
  } else {
    await db.insert(userProfiles).values({ userId, ...data });
  }
}

export async function getActiveProfiles() {
  const db = await getDb();
  if (!db) return [];
  return db
    .select({ profile: userProfiles, user: users })
    .from(userProfiles)
    .innerJoin(users, eq(users.id, userProfiles.userId))
    .where(and(eq(users.accountStatus, "active"), eq(userProfiles.isProfileComplete, true)));
}

export async function getProfilesByUserIds(userIds: number[]) {
  const db = await getDb();
  if (!db || userIds.length === 0) return [];
  return db
    .select()
    .from(userProfiles)
    .where(sql`${userProfiles.userId} IN (${userIds.join(",")})`);
}

// ─── Questionnaires ─────────────────────────────────────────────────────────--
export async function getQuestionnaireByUserId(userId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db
    .select()
    .from(questionnaires)
    .where(eq(questionnaires.userId, userId))
    .limit(1);
  return result[0];
}

export async function upsertQuestionnaire(
  userId: number,
  data: Partial<typeof questionnaires.$inferInsert>
) {
  const db = await getDb();
  if (!db) return;
  const existing = await getQuestionnaireByUserId(userId);
  if (existing) {
    await db.update(questionnaires).set(data).where(eq(questionnaires.userId, userId));
  } else {
    await db.insert(questionnaires).values({ userId, ...data });
  }
}

export async function getQuestionnairesByUserIds(userIds: number[]) {
  const db = await getDb();
  if (!db || userIds.length === 0) return [];
  return db
    .select()
    .from(questionnaires)
    .where(inArray(questionnaires.userId, userIds));
}

// ─── Match Cycles ─────────────────────────────────────────────────────────────
export async function getCurrentCycle() {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db
    .select()
    .from(matchCycles)
    .where(or(eq(matchCycles.status, "open"), eq(matchCycles.status, "processing")))
    .orderBy(desc(matchCycles.createdAt))
    .limit(1);
  return result[0];
}

export async function getCurrentCycleByLocation(location: "shenzhen" | "harbin") {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db
    .select()
    .from(matchCycles)
    .where(
      and(
        eq(matchCycles.location, location),
        or(eq(matchCycles.status, "open"), eq(matchCycles.status, "processing"))
      )
    )
    .orderBy(desc(matchCycles.createdAt))
    .limit(1);
  return result[0];
}

export async function getLatestCycle() {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db
    .select()
    .from(matchCycles)
    .orderBy(desc(matchCycles.createdAt))
    .limit(1);
  return result[0];
}

export async function getLatestCycleByLocation(location: "shenzhen" | "harbin") {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db
    .select()
    .from(matchCycles)
    .where(eq(matchCycles.location, location))
    .orderBy(desc(matchCycles.createdAt))
    .limit(1);
  return result[0];
}

export async function getCycleByWeekAndLocation(
  weekLabel: string,
  location: "shenzhen" | "harbin"
) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db
    .select()
    .from(matchCycles)
    .where(and(eq(matchCycles.weekLabel, weekLabel), eq(matchCycles.location, location)))
    .limit(1);
  return result[0];
}

export async function createMatchCycle(data: typeof matchCycles.$inferInsert) {
  const db = await getDb();
  if (!db) return;
  await db.insert(matchCycles).values(data);
}

export async function updateCycleStatus(
  cycleId: number,
  status: "open" | "processing" | "completed" | "ready"
) {
  // 重试逻辑：长时间操作后连接可能断开，需要重试
  let attempts = 0;
  const maxAttempts = 3;
  
  while (attempts < maxAttempts) {
    try {
      const db = await getDb();
      if (!db) throw new Error("Database not available");
      await db.update(matchCycles).set({ status }).where(eq(matchCycles.id, cycleId));
      return;
    } catch (error) {
      attempts++;
      console.error(`[updateCycleStatus] Attempt ${attempts} failed:`, error);
      
      if (attempts >= maxAttempts) {
        throw error;
      }
      
      // 重置连接并重试
      _db = null;
      await new Promise(r => setTimeout(r, 1000 * attempts)); // 递增延迟
    }
  }
}

export async function updateCycle(
  cycleId: number,
  data: Partial<typeof matchCycles.$inferInsert>
) {
  const db = await getDb();
  if (!db) return;
  await db.update(matchCycles).set(data).where(eq(matchCycles.id, cycleId));
}

export async function deleteCycle(cycleId: number) {
  const db = await getDb();
  if (!db) return;
  await db.delete(matchCycles).where(eq(matchCycles.id, cycleId));
}

export async function getAllCycles() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(matchCycles).orderBy(desc(matchCycles.createdAt));
}

// ─── Match Opt-ins ────────────────────────────────────────────────────────────
export async function getOptIn(cycleId: number, userId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db
    .select()
    .from(matchOptIns)
    .where(and(eq(matchOptIns.cycleId, cycleId), eq(matchOptIns.userId, userId)))
    .limit(1);
  return result[0];
}

export async function createOptIn(cycleId: number, userId: number) {
  const db = await getDb();
  if (!db) return;
  await db.insert(matchOptIns).values({ cycleId, userId });
}

export async function getOptInsForCycle(cycleId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(matchOptIns).where(eq(matchOptIns.cycleId, cycleId));
}

export async function cancelOptIn(cycleId: number, userId: number) {
  const db = await getDb();
  if (!db) return;
  await db.delete(matchOptIns).where(and(eq(matchOptIns.cycleId, cycleId), eq(matchOptIns.userId, userId)));
}

// ─── Match Results ────────────────────────────────────────────────────────────
export async function createMatchResult(data: typeof matchResults.$inferInsert) {
  const db = await getDb();
  if (!db) return;
  await db.insert(matchResults).values(data);
}

export async function getMatchResultsForUser(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(matchResults)
    .where(or(eq(matchResults.userAId, userId), eq(matchResults.userBId, userId)))
    .orderBy(desc(matchResults.createdAt));
}

export async function getMatchResultById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(matchResults).where(eq(matchResults.id, id)).limit(1);
  return result[0];
}

export async function revealMatch(matchId: number, userId: number, isUserA: boolean) {
  const db = await getDb();
  if (!db) return;
  const field = isUserA ? { userARevealed: true } : { userBRevealed: true };
  await db.update(matchResults).set(field).where(eq(matchResults.id, matchId));
}

export async function getMatchResultsForCycle(cycleId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(matchResults).where(eq(matchResults.cycleId, cycleId));
}

/**
 * 获取用户最近N个周期匹配过的对象ID列表
 * @param userId 用户ID
 * @param currentCycleId 当前周期ID
 * @param cooldownCycles 冷却周期数（默认4个周期）
 * @returns 匹配过的用户ID数组
 */
export async function getRecentMatchPartners(
  userId: number,
  currentCycleId: number,
  cooldownCycles: number = 4
): Promise<number[]> {
  const db = await getDb();
  if (!db) return [];

  const minCycleId = currentCycleId - cooldownCycles;

  // 查询最近N个周期内该用户所有的匹配记录
  const results = await db
    .select({
      userAId: matchResults.userAId,
      userBId: matchResults.userBId,
    })
    .from(matchResults)
    .where(
      and(
        gt(matchResults.cycleId, minCycleId),
        or(eq(matchResults.userAId, userId), eq(matchResults.userBId, userId))
      )
    );

  // 提取匹配对象的ID（排除自己）
  const partnerIds = results.map((r) => 
    r.userAId === userId ? r.userBId : r.userAId
  );

  return [...new Set(partnerIds)]; // 去重
}

/**
 * 批量获取多个用户最近N个周期匹配过的对象ID
 * @param userIds 用户ID数组
 * @param currentCycleId 当前周期ID
 * @param cooldownCycles 冷却周期数（默认4个周期）
 * @returns Map<userId, Set<partnerId>>
 */
export async function getRecentMatchPartnersForUsers(
  userIds: number[],
  currentCycleId: number,
  cooldownCycles: number = 4
): Promise<Map<number, Set<number>>> {
  const db = await getDb();
  const result = new Map<number, Set<number>>();
  
  // 初始化所有用户的空集合
  for (const userId of userIds) {
    result.set(userId, new Set());
  }
  
  if (!db || userIds.length === 0) return result;

  const minCycleId = currentCycleId - cooldownCycles;

  // 一次性查询所有相关用户的匹配记录
  const matches = await db
    .select({
      userAId: matchResults.userAId,
      userBId: matchResults.userBId,
    })
    .from(matchResults)
    .where(
      and(
        gt(matchResults.cycleId, minCycleId),
        or(
          inArray(matchResults.userAId, userIds),
          inArray(matchResults.userBId, userIds)
        )
      )
    );

  // 将结果分配到各个用户的集合中
  for (const match of matches) {
    // userA 的匹配对象
    if (result.has(match.userAId)) {
      result.get(match.userAId)?.add(match.userBId);
    }
    // userB 的匹配对象
    if (result.has(match.userBId)) {
      result.get(match.userBId)?.add(match.userAId);
    }
  }

  return result;
}

// ─── Shoot Your Shot ──────────────────────────────────────────────────────────
export async function getShootYourShot(fromUserId: number, toUserId: number, cycleId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db
    .select()
    .from(shootYourShots)
    .where(
      and(
        eq(shootYourShots.fromUserId, fromUserId),
        eq(shootYourShots.toUserId, toUserId),
        eq(shootYourShots.cycleId, cycleId),
        sql`${shootYourShots.toUserId} IS NOT NULL`
      )
    )
    .limit(1);
  return result[0];
}

// 通过标识符查找 shoot（用于检查是否已对该标识符 shoot）
export async function getShootYourShotByIdentifier(fromUserId: number, identifier: string, cycleId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db
    .select()
    .from(shootYourShots)
    .where(
      and(
        eq(shootYourShots.fromUserId, fromUserId),
        eq(shootYourShots.toUserIdentifier, identifier),
        eq(shootYourShots.cycleId, cycleId)
      )
    )
    .limit(1);
  return result[0];
}

export async function createShootYourShot(fromUserId: number, toUserId: number | null, cycleId: number, toUserIdentifier?: string) {
  const db = await getDb();
  if (!db) return;
  await db.insert(shootYourShots).values({ 
    fromUserId, 
    toUserId, 
    toUserIdentifier,
    cycleId,
    status: toUserId ? "pending" : "unregistered"
  });
}

export async function getShootYourShotsForUser(userId: number) {
  const db = await getDb();
  if (!db) return [];
  const results = await db
    .select({
      shot: shootYourShots,
      profile: userProfiles,
    })
    .from(shootYourShots)
    .leftJoin(userProfiles, eq(shootYourShots.toUserId, userProfiles.userId))
    .where(eq(shootYourShots.fromUserId, userId))
    .orderBy(desc(shootYourShots.createdAt));
  
  return results.map(({ shot, profile }) => ({
    ...shot,
    targetDisplayName: profile?.displayName ?? shot.toUserIdentifier,
    targetGrade: profile?.grade,
    targetMajor: profile?.major,
    isUnregistered: !shot.toUserId, // 标记是否未注册
  }));
}

export async function updateShootYourShotStatus(
  id: number,
  status: "pending" | "matched" | "expired" | "unregistered"
) {
  const db = await getDb();
  if (!db) return;
  await db.update(shootYourShots).set({ status }).where(eq(shootYourShots.id, id));
}

// 在匹配前尝试解析未注册的 shoot 记录
export async function resolveUnregisteredShoots(cycleId: number) {
  const db = await getDb();
  if (!db) return;
  
  // 获取所有未注册的 shoots
  const unregisteredShoots = await db
    .select()
    .from(shootYourShots)
    .where(
      and(
        eq(shootYourShots.cycleId, cycleId),
        eq(shootYourShots.status, "unregistered"),
        // 有标识符的
        sql`${shootYourShots.toUserIdentifier} IS NOT NULL`
      )
    );
  
  console.log(`[DB] Resolving ${unregisteredShoots.length} unregistered shoots for cycle ${cycleId}`);
  
  let resolvedCount = 0;
  
  for (const shoot of unregisteredShoots) {
    if (!shoot.toUserIdentifier) continue;
    
    // 尝试通过标识符查找用户
    const result = await getUserByWechatOrEmail(shoot.toUserIdentifier);
    
    if (result && result.user) {
      // 找到了用户，更新记录
      await db
        .update(shootYourShots)
        .set({ 
          toUserId: result.user.id, 
          status: "pending" 
        })
        .where(eq(shootYourShots.id, shoot.id));
      
      console.log(`[DB] Resolved shoot ${shoot.id} to user ${result.user.id}`);
      resolvedCount++;
    }
  }
  
  console.log(`[DB] Resolved ${resolvedCount} shoots, ${unregisteredShoots.length - resolvedCount} remain unregistered`);
  
  return { total: unregisteredShoots.length, resolved: resolvedCount };
}

export async function getPendingShootsForCycle(cycleId: number) {
  const db = await getDb();
  if (!db) return [];
  // 只返回已注册用户的 pending shoots（未注册的会在匹配前尝试解析，解析失败的静默丢弃）
  return db
    .select()
    .from(shootYourShots)
    .where(
      and(
        eq(shootYourShots.cycleId, cycleId), 
        eq(shootYourShots.status, "pending"),
        sql`${shootYourShots.toUserId} IS NOT NULL`
      )
    );
}

// ─── Play Cupid ───────────────────────────────────────────────────────────────
export async function createPlayCupid(data: typeof playCupids.$inferInsert) {
  const db = await getDb();
  if (!db) return;
  await db.insert(playCupids).values(data);
}

export async function getPlayCupidsForUser(userId: number) {
  const db = await getDb();
  if (!db) return [];
  
  // 先获取 Play Cupid 记录
  const cupids = await db
    .select()
    .from(playCupids)
    .where(
      or(
        eq(playCupids.cupidUserId, userId),
        eq(playCupids.userAId, userId),
        eq(playCupids.userBId, userId)
      )
    )
    .orderBy(desc(playCupids.createdAt));
  
  // 获取所有相关用户的资料（过滤掉 null 的 userId）
  const userIds = Array.from(new Set(
    cupids.flatMap(c => [c.userAId, c.userBId, c.cupidUserId]).filter((id): id is number => id !== null)
  ));
  
  const profiles = userIds.length > 0 ? await db
    .select()
    .from(userProfiles)
    .where(inArray(userProfiles.userId, userIds)) : [];
  
  const usersData = userIds.length > 0 ? await db
    .select()
    .from(users)
    .where(inArray(users.id, userIds)) : [];
  
  const profileMap = new Map(profiles.map(p => [p.userId, p]));
  const userMap = new Map(usersData.map(u => [u.id, u]));
  
  return cupids.map(cupid => ({
    ...cupid,
    userADisplayName: profileMap.get(cupid.userAId!)?.displayName ?? cupid.userAIdentifier,
    userAGrade: profileMap.get(cupid.userAId!)?.grade,
    userBDisplayName: profileMap.get(cupid.userBId!)?.displayName ?? cupid.userBIdentifier,
    userBGrade: profileMap.get(cupid.userBId!)?.grade,
    cupidDisplayName: profileMap.get(cupid.cupidUserId)?.displayName,
    userAWechatId: profileMap.get(cupid.userAId!)?.wechatId,
    userBWechatId: profileMap.get(cupid.userBId!)?.wechatId,
    userAEmail: userMap.get(cupid.userAId!)?.email,
    userBEmail: userMap.get(cupid.userBId!)?.email,
    isAUnregistered: !cupid.userAId, // 标记用户A是否未注册
    isBUnregistered: !cupid.userBId, // 标记用户B是否未注册
  }));
}

// 获取指定周期的所有 Cupid 推荐（只返回已注册的）
export async function getCupidsForCycle(cycleId: number) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(playCupids)
    .where(
      and(
        eq(playCupids.cycleId, cycleId),
        // 只返回已注册的
        sql`${playCupids.userAId} IS NOT NULL`,
        sql`${playCupids.userBId} IS NOT NULL`
      )
    )
    .orderBy(desc(playCupids.createdAt));
}

// 删除 Cupid 推荐（撤回）
export async function deletePlayCupid(cupidId: number, userId: number) {
  const db = await getDb();
  if (!db) return;
  await db
    .delete(playCupids)
    .where(and(eq(playCupids.id, cupidId), eq(playCupids.cupidUserId, userId)));
}

// 检查是否已存在相同的 Cupid 推荐（通过用户ID或标识符）
export async function getExistingCupid(
  cupidUserId: number, 
  userAId: number | null, 
  userBId: number | null,
  userAIdentifier: string | null,
  userBIdentifier: string | null,
  cycleId: number
) {
  const db = await getDb();
  if (!db) return undefined;
  
  // 如果都有用户ID，检查用户ID组合
  if (userAId && userBId) {
    const result = await db
      .select()
      .from(playCupids)
      .where(
        and(
          eq(playCupids.cupidUserId, cupidUserId),
          or(
            and(eq(playCupids.userAId, userAId), eq(playCupids.userBId, userBId)),
            and(eq(playCupids.userAId, userBId), eq(playCupids.userBId, userAId))
          ),
          eq(playCupids.cycleId, cycleId)
        )
      )
      .limit(1);
    return result[0];
  }
  
  // 如果有标识符，检查标识符组合
  if (userAIdentifier && userBIdentifier) {
    const result = await db
      .select()
      .from(playCupids)
      .where(
        and(
          eq(playCupids.cupidUserId, cupidUserId),
          or(
            and(eq(playCupids.userAIdentifier, userAIdentifier), eq(playCupids.userBIdentifier, userBIdentifier)),
            and(eq(playCupids.userAIdentifier, userBIdentifier), eq(playCupids.userBIdentifier, userAIdentifier))
          ),
          eq(playCupids.cycleId, cycleId)
        )
      )
      .limit(1);
    return result[0];
  }
  
  return undefined;
}

// 在匹配前尝试解析未注册的 Cupid 推荐
export async function resolveUnregisteredCupids(cycleId: number) {
  const db = await getDb();
  if (!db) return;
  
  // 获取所有未注册的 cupids
  const unregisteredCupids = await db
    .select()
    .from(playCupids)
    .where(
      and(
        eq(playCupids.cycleId, cycleId),
        eq(playCupids.status, "unregistered"),
        // 有至少一个标识符
        or(
          sql`${playCupids.userAIdentifier} IS NOT NULL`,
          sql`${playCupids.userBIdentifier} IS NOT NULL`
        )
      )
    );
  
  console.log(`[DB] Resolving ${unregisteredCupids.length} unregistered cupids for cycle ${cycleId}`);
  
  let resolvedCount = 0;
  
  for (const cupid of unregisteredCupids) {
    let resolvedA = cupid.userAId;
    let resolvedB = cupid.userBId;
    
    // 尝试解析用户A
    if (!resolvedA && cupid.userAIdentifier) {
      const resultA = await getUserByWechatOrEmail(cupid.userAIdentifier);
      if (resultA?.user) {
        resolvedA = resultA.user.id;
        console.log(`[DB] Resolved cupid ${cupid.id} userA to ${resolvedA}`);
      }
    }
    
    // 尝试解析用户B
    if (!resolvedB && cupid.userBIdentifier) {
      const resultB = await getUserByWechatOrEmail(cupid.userBIdentifier);
      if (resultB?.user) {
        resolvedB = resultB.user.id;
        console.log(`[DB] Resolved cupid ${cupid.id} userB to ${resolvedB}`);
      }
    }
    
    // 如果两个都解析成功，更新状态
    if (resolvedA && resolvedB) {
      await db
        .update(playCupids)
        .set({ 
          userAId: resolvedA, 
          userBId: resolvedB,
          status: "pending" 
        })
        .where(eq(playCupids.id, cupid.id));
      resolvedCount++;
    } else if (resolvedA !== cupid.userAId || resolvedB !== cupid.userBId) {
      // 部分解析，更新已解析的ID
      await db
        .update(playCupids)
        .set({ 
          userAId: resolvedA, 
          userBId: resolvedB 
        })
        .where(eq(playCupids.id, cupid.id));
    }
  }
  
  console.log(`[DB] Resolved ${resolvedCount} cupids fully, ${unregisteredCupids.length - resolvedCount} remain unresolved`);
  
  return { total: unregisteredCupids.length, resolved: resolvedCount };
}

// ─── Reports ──────────────────────────────────────────────────────────────────
export async function createReport(data: typeof reports.$inferInsert) {
  const db = await getDb();
  if (!db) return;
  await db.insert(reports).values(data);
}

export async function getPendingReports() {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(reports)
    .where(eq(reports.status, "pending"))
    .orderBy(reports.createdAt);
}

export async function getAllReports() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(reports).orderBy(desc(reports.createdAt));
}

export async function reviewReport(
  reportId: number,
  status: "reviewed" | "resolved",
  reviewedBy: number,
  adminNote?: string
) {
  const db = await getDb();
  if (!db) return;
  await db
    .update(reports)
    .set({ status, reviewedBy, adminNote: adminNote ?? null, reviewedAt: new Date() })
    .where(eq(reports.id, reportId));
}

// ─── Stats ────────────────────────────────────────────────────────────────────
export async function getStats() {
  const db = await getDb();
  if (!db) return { totalUsers: 0, activeUsers: 0, pendingCards: 0, pendingReports: 0, totalMatches: 0 };

  const [totalUsersResult] = await db.select().from(users);
  const allUsers = await db.select().from(users);
  const activeUsers = allUsers.filter((u) => u.accountStatus === "active").length;
  const pendingCardsCount = (await getPendingCampusCards()).length;
  const pendingReportsCount = (await getPendingReports()).length;
  const allMatches = await db.select().from(matchResults);

  return {
    totalUsers: allUsers.length,
    activeUsers,
    pendingCards: pendingCardsCount,
    pendingReports: pendingReportsCount,
    totalMatches: allMatches.length,
  };
}

// ─── Password Login ───────────────────────────────────────────────────────────
export async function getUserByEmail(email: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.email, email)).limit(1);
  return result[0];
}

// ─── WeChat ID Lookup ─────────────────────────────────────────────────────────
export async function getUserByWechatId(wechatId: string) {
  const db = await getDb();
  if (!db) return undefined;
  
  // 微信号处理：去除空格，确保不为空
  const searchWechatId = wechatId.trim();
  if (!searchWechatId) {
    console.log(`[DB] Empty wechatId provided`);
    return undefined;
  }
  
  console.log(`[DB] Searching user by wechatId: ${searchWechatId}`);
  
  // 使用 sql 进行大小写不敏感搜索
  const { sql } = await import("drizzle-orm");
  const result = await db
    .select({ user: users, profile: userProfiles })
    .from(userProfiles)
    .innerJoin(users, eq(users.id, userProfiles.userId))
    .where(
      and(
        sql`LOWER(${userProfiles.wechatId}) = LOWER(${searchWechatId})`,
        sql`${userProfiles.wechatId} IS NOT NULL`,
        sql`${userProfiles.wechatId} != ''`
      )
    )
    .limit(1);
  
  console.log(`[DB] Search result: ${result.length > 0 ? "found" : "not found"}`);
  
  return result[0];
}

// 通过微信号或邮箱查找用户
export async function getUserByWechatOrEmail(identifier: string) {
  const searchIdentifier = identifier.trim();
  
  console.log(`[DB] Searching user by identifier: ${searchIdentifier}`);
  
  // 先尝试通过邮箱查找（邮箱通常包含 @）
  if (searchIdentifier.includes("@")) {
    const userByEmail = await getUserByEmail(searchIdentifier);
    if (userByEmail) {
      const profile = await getProfileByUserId(userByEmail.id);
      console.log(`[DB] Found user by email: ${userByEmail.email}`);
      return { user: userByEmail, profile, source: "email" as const };
    }
  }
  
  // 再尝试通过微信号查找
  const result = await getUserByWechatId(searchIdentifier);
  if (result) {
    console.log(`[DB] Found user by wechatId: ${result.profile.wechatId}`);
    return { user: result.user, profile: result.profile, source: "wechatId" as const };
  }
  
  console.log(`[DB] User not found for identifier: ${searchIdentifier}`);
  return undefined;
}

export async function setUserPassword(userId: number, password: string) {
  const db = await getDb();
  if (!db) return;
  await db.update(users).set({ password }).where(eq(users.id, userId));
}

export async function verifyUserEmail(userId: number) {
  const db = await getDb();
  if (!db) return;
  await db.update(users).set({ emailVerified: true }).where(eq(users.id, userId));
}

// ═══════════════════════════════════════════════════════════════════════════════
// Announcements (通知公告)
// ═══════════════════════════════════════════════════════════════════════════════

export type CreateAnnouncementInput = {
  title: string;
  content: string;
  type?: "info" | "warning" | "success";
  expireAt?: Date | null;
  createdBy: number;
};

export async function createAnnouncement(input: CreateAnnouncementInput) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.insert(announcements).values({
    title: input.title,
    content: input.content,
    type: input.type ?? "info",
    expireAt: input.expireAt ?? null,
    createdBy: input.createdBy,
  });

  return result;
}

export async function getAllAnnouncements(limit = 50) {
  const db = await getDb();
  if (!db) return [];

  return db.select().from(announcements).orderBy(desc(announcements.createdAt)).limit(limit);
}

export async function getActiveAnnouncements() {
  const db = await getDb();
  if (!db) return [];

  const now = new Date();

  return db
    .select()
    .from(announcements)
    .where(
      and(
        eq(announcements.isActive, true),
        or(isNull(announcements.expireAt), sql`${announcements.expireAt} > ${now}`)
      )
    )
    .orderBy(desc(announcements.createdAt));
}

export async function getAnnouncementById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(announcements).where(eq(announcements.id, id)).limit(1);
  return result[0];
}

export async function getUnreadAnnouncements(userId: number) {
  const db = await getDb();
  if (!db) return [];

  console.log(`[getUnreadAnnouncements] userId: ${userId}`);

  // 使用 NOT EXISTS 子查询获取未读通知
  const result = await db.execute(sql`
    SELECT 
      id,
      title,
      content,
      type,
      created_at as createdAt
    FROM announcements
    WHERE is_active = 1
      AND (expire_at IS NULL OR expire_at > NOW())
      AND NOT EXISTS (
        SELECT 1 FROM user_announcement_reads 
        WHERE announcement_id = announcements.id 
        AND user_id = ${userId}
      )
    ORDER BY created_at DESC
  `);

  console.log(`[getUnreadAnnouncements] result count:`, result);
  return result[0] as unknown as any[];
}

export async function markAnnouncementRead(userId: number, announcementId: number) {
  const db = await getDb();
  if (!db) return;

  await db.insert(userAnnouncementReads).values({
    userId,
    announcementId,
  });
}

export async function getUserAnnouncementHistory(userId: number, limit = 50) {
  const db = await getDb();
  if (!db) return [];

  // 获取所有通知及其已读状态
  const result = await db
    .select({
      id: announcements.id,
      title: announcements.title,
      content: announcements.content,
      type: announcements.type,
      createdAt: announcements.createdAt,
      readAt: userAnnouncementReads.readAt,
    })
    .from(announcements)
    .leftJoin(
      userAnnouncementReads,
      and(
        eq(userAnnouncementReads.announcementId, announcements.id),
        eq(userAnnouncementReads.userId, userId)
      )
    )
    .orderBy(desc(announcements.createdAt))
    .limit(limit);

  return result;
}

export async function deactivateAnnouncement(id: number) {
  const db = await getDb();
  if (!db) return;

  await db.update(announcements).set({ isActive: false }).where(eq(announcements.id, id));
}

export async function deleteAnnouncement(id: number) {
  const db = await getDb();
  if (!db) return;

  // 先删除相关的已读记录
  await db.delete(userAnnouncementReads).where(eq(userAnnouncementReads.announcementId, id));
  // 再删除通知
  await db.delete(announcements).where(eq(announcements.id, id));
}

export async function updateAnnouncement(
  id: number,
  input: Partial<Omit<CreateAnnouncementInput, "createdBy">>
) {
  const db = await getDb();
  if (!db) return;

  const updateData: Record<string, unknown> = {};

  if (input.title !== undefined) updateData.title = input.title;
  if (input.content !== undefined) updateData.content = input.content;
  if (input.type !== undefined) updateData.type = input.type;
  if (input.expireAt !== undefined) updateData.expireAt = input.expireAt;

  if (Object.keys(updateData).length > 0) {
    await db.update(announcements).set(updateData).where(eq(announcements.id, id));
  }
}


// ─── Email Send Logs ───────────────────────────────────────────────────────────
export async function hasSentEmailThisCycle(
  senderUserId: number,
  targetUserId: number | null,
  targetIdentifier: string | null,
  type: "shoot_your_shot" | "play_cupid_a" | "play_cupid_b",
  cycleId: number
): Promise<boolean> {
  const db = await getDb();
  if (!db) return false;

  // 如果存在 targetUserId，先检查 targetUserId
  if (targetUserId) {
    const result = await db
      .select()
      .from(emailSendLogs)
      .where(
        and(
          eq(emailSendLogs.senderUserId, senderUserId),
          eq(emailSendLogs.targetUserId, targetUserId),
          eq(emailSendLogs.type, type),
          eq(emailSendLogs.cycleId, cycleId)
        )
      )
      .limit(1);
    if (result.length > 0) return true;
  }
  
  // 再检查 targetIdentifier
  if (targetIdentifier) {
    const result = await db
      .select()
      .from(emailSendLogs)
      .where(
        and(
          eq(emailSendLogs.senderUserId, senderUserId),
          eq(emailSendLogs.targetIdentifier, targetIdentifier),
          eq(emailSendLogs.type, type),
          eq(emailSendLogs.cycleId, cycleId)
        )
      )
      .limit(1);
    if (result.length > 0) return true;
  }
  
  return false;
}

// 记录邮件发送
export async function logEmailSend(
  senderUserId: number,
  targetUserId: number | null,
  targetIdentifier: string | null,
  type: "shoot_your_shot" | "play_cupid_a" | "play_cupid_b",
  cycleId: number
) {
  const db = await getDb();
  if (!db) return;

  await db.insert(emailSendLogs).values({
    senderUserId,
    targetUserId,
    targetIdentifier,
    type,
    cycleId,
  });
}

// ─── Email Rate Limits ────────────────────────────────────────────────────────
// 检查邮件发送频率限制
export async function checkEmailRateLimit(
  userId: number | null,
  ipAddress: string,
  emailType: 'magic_link' | 'shoot_your_shot' | 'cupid',
  maxPerMinute: number
): Promise<{ allowed: boolean; remaining: number; resetAt: Date; retryAfter?: number }> {
  const db = await getDb();
  if (!db) return { allowed: false, remaining: 0, resetAt: new Date() };

  const now = new Date();
  // 计算当前分钟的开始时间（整分钟）
  const windowStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours(), now.getMinutes());
  const windowStartStr = windowStart.toISOString().slice(0, 19).replace('T', ' ');
  const nextWindow = new Date(windowStart.getTime() + 60000);
  const retryAfter = Math.ceil((nextWindow.getTime() - now.getTime()) / 1000);

  interface RateLimitRecord {
    id: number;
    userId: number | null;
    ipAddress: string | null;
    emailType: string;
    count: number;
    windowStart: Date;
    createdAt: Date | null;
    updatedAt: Date | null;
  }

  let record: RateLimitRecord | undefined;

  try {
    if (userId) {
      const result = await db.execute(
        sql`SELECT * FROM email_rate_limits 
            WHERE userId = ${userId} 
            AND emailType = ${emailType} 
            AND windowStart = ${windowStartStr}
            LIMIT 1`
      );
      const rows = result as unknown as RateLimitRecord[];
      record = rows[0];
    } else {
      const result = await db.execute(
        sql`SELECT * FROM email_rate_limits 
            WHERE ipAddress = ${ipAddress} 
            AND emailType = ${emailType} 
            AND windowStart = ${windowStartStr}
            LIMIT 1`
      );
      const rows = result as unknown as RateLimitRecord[];
      record = rows[0];
    }
  } catch (error) {
    console.error("[RateLimit] Query error:", error);
    return { allowed: true, remaining: maxPerMinute - 1, resetAt: nextWindow };
  }

  if (!record) {
    try {
      await db.execute(
        sql`INSERT INTO email_rate_limits (userId, ipAddress, emailType, count, windowStart) 
            VALUES (${userId}, ${userId ? null : ipAddress}, ${emailType}, 1, ${windowStartStr})`
      );
    } catch (error) {
      console.error("[RateLimit] Insert error:", error);
    }
    return { allowed: true, remaining: maxPerMinute - 1, resetAt: nextWindow };
  }

  const currentCount = record.count ?? 0;

  if (currentCount >= maxPerMinute) {
    return { allowed: false, remaining: 0, resetAt: nextWindow, retryAfter };
  }

  try {
    await db.execute(
      sql`UPDATE email_rate_limits SET count = count + 1 WHERE id = ${record.id}`
    );
  } catch (error) {
    console.error("[RateLimit] Update error:", error);
  }

  return { allowed: true, remaining: maxPerMinute - currentCount - 1, resetAt: nextWindow };
}
