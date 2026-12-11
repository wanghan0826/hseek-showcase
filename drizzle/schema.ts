import {
  boolean,
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
  json,
} from "drizzle-orm/mysql-core";
import { sql } from "drizzle-orm";

// ─── Core Users ───────────────────────────────────────────────────────────────
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  // ✅ 修改：openId 长度 64→128，支持城市前缀 email:shenzhen:xxx@example.com
  openId: varchar("openId", { length: 128 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  // Account status: pending_email → pending_card → pending_profile → active | banned
  accountStatus: mysqlEnum("accountStatus", [
    "pending_email",
    "pending_card",
    "pending_profile",
    "active",
    "banned",
  ])
    .default("pending_email")
    .notNull(),
  // ✅ 新增：城市字段，注册时确定，不可修改
  location: mysqlEnum("location", ["shenzhen", "harbin"])
    .default("shenzhen")
    .notNull(),
  createdAt: timestamp("createdAt").default(sql`CURRENT_TIMESTAMP`).notNull(),
  updatedAt: timestamp("updatedAt").default(sql`CURRENT_TIMESTAMP`).notNull(),
  lastSignedIn: timestamp("lastSignedIn").default(sql`CURRENT_TIMESTAMP`).notNull(),
  // 密码登录相关字段
  password: varchar("password", { length: 255 }),
  emailVerified: boolean("emailVerified").default(false).notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// ─── Magic Link Tokens ────────────────────────────────────────────────────────
export const magicLinks = mysqlTable("magic_links", {
  id: int("id").autoincrement().primaryKey(),
  email: varchar("email", { length: 320 }).notNull(),
  token: varchar("token", { length: 128 }).notNull().unique(),
  expiresAt: timestamp("expiresAt").default(sql`CURRENT_TIMESTAMP`),
  used: boolean("used").default(false).notNull(),
  createdAt: timestamp("createdAt").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export type MagicLink = typeof magicLinks.$inferSelect;

// ─── Campus Card Verification ─────────────────────────────────────────────────
export const campusCards = mysqlTable("campus_cards", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  imageUrl: text("imageUrl").notNull(),
  imageKey: text("imageKey").notNull(),
  status: mysqlEnum("status", ["pending", "approved", "rejected"])
    .default("pending")
    .notNull(),
  reviewNote: text("reviewNote"),
  reviewedBy: int("reviewedBy"), // admin user id
  reviewedAt: timestamp("reviewedAt"),
  submittedAt: timestamp("submittedAt").default(sql`CURRENT_TIMESTAMP`),
});

export type CampusCard = typeof campusCards.$inferSelect;

// ─── User Profiles ────────────────────────────────────────────────────────────
export const userProfiles = mysqlTable("user_profiles", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().unique(),
  displayName: varchar("displayName", { length: 64 }),
  avatarUrl: text("avatarUrl"),
  avatarKey: text("avatarKey"),
  gender: mysqlEnum("gender", ["male", "female"]),
  
  school: varchar("school", { length: 128 }), // 学校名称
  grade: mysqlEnum("grade", ["freshman", "sophomore", "junior", "senior", "graduate", "phd"]),
  major: varchar("major", { length: 128 }),
  mbti: mysqlEnum("mbti", [
    "INTJ","INTP","ENTJ","ENTP",
    "INFJ","INFP","ENFJ","ENFP",
    "ISTJ","ISFJ","ESTJ","ESFJ",
    "ISTP","ISFP","ESTP","ESFP",
    "unknown",
  ]),
  // Core value tags: e.g. ["adventure", "family", "creativity", "ambition"]
  valueTags: json("valueTags").$type<string[]>().default([]),
  // Interest tags: e.g. ["hiking", "photography", "coding"]
  interestTags: json("interestTags").$type<string[]>().default([]),
  bio: text("bio"),
  // Contact info for matching
  wechatId: varchar("wechatId", { length: 64 }),
  // Preference: who they want to match with
  preferGender: mysqlEnum("preferGender", ["male", "female", "any"]).default("any"),
  isProfileComplete: boolean("isProfileComplete").default(false).notNull(),
  
  // 新增匹配偏好字段
  height: int("height"), // 身高 cm
  weight: int("weight"), // 体重 kg
  age: int("age"), // 年龄 0-99
  willingToMeet: mysqlEnum("willingToMeet", ["yes", "not_sure"]), // 是否愿意尽快见面
  // 学校匹配偏好
  preferSchool: mysqlEnum("preferSchool", ["same_school", "other_school", "any"]).default("any"), // 仅本校/仅外校/都可以
  // 身高匹配范围
  preferHeightMin: int("preferHeightMin").default(150), // 希望匹配身高最小值
  preferHeightMax: int("preferHeightMax").default(210), // 希望匹配身高最大值
  // 体重匹配范围
  preferWeightMin: int("preferWeightMin").default(0), // 希望匹配体重最小值
  preferWeightMax: int("preferWeightMax").default(200), // 希望匹配体重最大值
  // 年龄匹配范围
  preferAgeMin: int("preferAgeMin").default(18), // 希望匹配年龄最小值
  preferAgeMax: int("preferAgeMax").default(99), // 希望匹配年龄最大值
  preferDegree: mysqlEnum("preferDegree", ["graduate", "undergraduate", "any"]), // 希望匹配学历
  hometown: varchar("hometown", { length: 32 }), // 家乡
  preferHometown: mysqlEnum("preferHometown", ["yes", "no_preference"]), // 是否倾向匹配家乡
  
  createdAt: timestamp("createdAt").default(sql`CURRENT_TIMESTAMP`).notNull(),
  updatedAt: timestamp("updatedAt").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export type UserProfile = typeof userProfiles.$inferSelect;

// ─── AI Questionnaire ─────────────────────────────────────────────────────────
export const questionnaires = mysqlTable("questionnaires", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().unique(),
  // 旧格式兼容：Raw answers as JSON array of {question, answer}
  answers: json("answers").$type<{ question: string; answer: string }[]>().default([]),
  // 新格式：Likert量表 (Q1-Q15)
  scales: json("scales").$type<Record<string, number>>(),
  // 新格式：兴趣多选 (Q16-Q18)
  interests: json("interests").$type<Record<string, string[]>>(),
  // 各维度得分
  dimensions: json("dimensions").$type<{ values: number; lifestyle: number; personality: number; interests: number }>(),
  // 生成的性格描述
  personalitySummary: text("personalitySummary"),
  // 性格向量 (for matching scoring)
  personalityVector: json("personalityVector").$type<number[]>(),
  completedAt: timestamp("completedAt"),
  createdAt: timestamp("createdAt").default(sql`CURRENT_TIMESTAMP`).notNull(),
  updatedAt: timestamp("updatedAt").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export type Questionnaire = typeof questionnaires.$inferSelect;

// ─── Weekly Match Cycles ──────────────────────────────────────────────────────
export const matchCycles = mysqlTable("match_cycles", {
  id: int("id").autoincrement().primaryKey(),
  // ISO week string e.g. "2025-W10"
  weekLabel: varchar("weekLabel", { length: 16 }).notNull(),
  // ✅ 新增：所属城市
  location: mysqlEnum("location", ["shenzhen", "harbin"])
    .default("shenzhen")
    .notNull(),
  optInStartAt: timestamp("optInStartAt").default(sql`CURRENT_TIMESTAMP`), // Wednesday
  optInEndAt: timestamp("optInEndAt").default(sql`CURRENT_TIMESTAMP`),     // Sunday midnight
  dropAt: timestamp("dropAt").default(sql`CURRENT_TIMESTAMP`),             // Tuesday 21:00
  status: mysqlEnum("status", ["open", "processing", "ready", "completed"]).default("open").notNull(),
  createdAt: timestamp("createdAt").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (table) => ({
  // ✅ 新增唯一约束：同一周同一城市只能有一个周期
  weekLocationUnique: sql`UNIQUE(${table.weekLabel}, ${table.location})`,
}));

export type MatchCycle = typeof matchCycles.$inferSelect;

// ─── Match Opt-ins ────────────────────────────────────────────────────────────
export const matchOptIns = mysqlTable("match_opt_ins", {
  id: int("id").autoincrement().primaryKey(),
  cycleId: int("cycleId").notNull(),
  userId: int("userId").notNull(),
  createdAt: timestamp("createdAt").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export type MatchOptIn = typeof matchOptIns.$inferSelect;

// ─── Match Results ────────────────────────────────────────────────────────────
export const matchResults = mysqlTable("match_results", {
  id: int("id").autoincrement().primaryKey(),
  cycleId: int("cycleId").notNull(),
  userAId: int("userAId").notNull(),
  userBId: int("userBId").notNull(),
  // How the match was made
  matchType: mysqlEnum("matchType", ["algorithm", "shoot_your_shot"]).default("algorithm").notNull(),
  // LLM-generated match reason (shown after reveal)
  matchReason: text("matchReason"),
  // Shared interest tags
  sharedInterests: json("sharedInterests").$type<string[]>().default([]),
  compatibilityScore: int("compatibilityScore"), // 0-100
  // Both users must "reveal" to see each other's full profile
  userARevealed: boolean("userARevealed").default(false).notNull(),
  userBRevealed: boolean("userBRevealed").default(false).notNull(),
  createdAt: timestamp("createdAt").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export type MatchResult = typeof matchResults.$inferSelect;

// ─── Shoot Your Shot ──────────────────────────────────────────────────────────
export const shootYourShots = mysqlTable("shoot_your_shots", {
  id: int("id").autoincrement().primaryKey(),
  fromUserId: int("fromUserId").notNull(),
  toUserId: int("toUserId"), // nullable: 如果用户未注册，则为 null
  toUserIdentifier: varchar("toUserIdentifier", { length: 320 }), // 存储微信号或邮箱（当 toUserId 为 null 时使用）
  // Status: pending until mutual, or expired at cycle end
  status: mysqlEnum("status", ["pending", "matched", "expired", "unregistered"]).default("pending").notNull(),
  cycleId: int("cycleId"), // which cycle this belongs to
  createdAt: timestamp("createdAt").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export type ShootYourShot = typeof shootYourShots.$inferSelect;

// ─── Play Cupid ───────────────────────────────────────────────────────────────
export const playCupids = mysqlTable("play_cupids", {
  id: int("id").autoincrement().primaryKey(),
  cupidUserId: int("cupidUserId").notNull(),  // who is recommending
  userAId: int("userAId"),                     // recommended person A (nullable)
  userBId: int("userBId"),                     // recommended person B (nullable)
  userAIdentifier: varchar("userAIdentifier", { length: 320 }), // 存储用户A的微信号或邮箱
  userBIdentifier: varchar("userBIdentifier", { length: 320 }), // 存储用户B的微信号或邮箱
  message: text("message"),                    // optional note from cupid
  status: mysqlEnum("status", ["pending", "accepted", "declined", "unregistered"]).default("pending").notNull(),
  cycleId: int("cycleId"),
  createdAt: timestamp("createdAt").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export type PlayCupid = typeof playCupids.$inferSelect;

// ─── Email Send Logs ───────────────────────────────────────────────────────────
// 记录邮件发送历史，防止撤回后重复发送
export const emailSendLogs = mysqlTable("email_send_logs", {
  id: int("id").autoincrement().primaryKey(),
  senderUserId: int("senderUserId").notNull(),
  targetUserId: int("targetUserId"), // 已注册用户
  targetIdentifier: varchar("targetIdentifier", { length: 320 }), // 未注册用户的微信号/邮箱
  type: mysqlEnum("type", ["shoot_your_shot", "play_cupid_a", "play_cupid_b"]).notNull(),
  cycleId: int("cycleId").notNull(),
  createdAt: timestamp("createdAt").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export type EmailSendLog = typeof emailSendLogs.$inferSelect;

// ─── Email Rate Limits ────────────────────────────────────────────────────────
// 邮件发送频率限制表
export const emailRateLimits = mysqlTable("email_rate_limits", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId"),                    // 登录用户ID
  ipAddress: varchar("ipAddress", { length: 45 }), // IPv4/IPv6 地址
  emailType: varchar("emailType", { length: 50 }).notNull(),
  count: int("count").default(0),           // 本窗口已发送次数
  windowStart: timestamp("windowStart").notNull(), // 时间窗口开始
  createdAt: timestamp("createdAt").default(sql`CURRENT_TIMESTAMP`),
  updatedAt: timestamp("updatedAt").default(sql`CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP`),
});

export type EmailRateLimit = typeof emailRateLimits.$inferSelect;

// ─── Reports ──────────────────────────────────────────────────────────────────
export const reports = mysqlTable("reports", {
  id: int("id").autoincrement().primaryKey(),
  reporterUserId: int("reporterUserId").notNull(),
  reportedUserId: int("reportedUserId").notNull(),
  reason: mysqlEnum("reason", [
    "harassment",
    "fake_profile",
    "inappropriate_content",
    "spam",
    "other",
  ]).notNull(),
  description: text("description"),
  status: mysqlEnum("status", ["pending", "reviewed", "resolved"]).default("pending").notNull(),
  adminNote: text("adminNote"),
  reviewedBy: int("reviewedBy"),
  reviewedAt: timestamp("reviewedAt"),
  createdAt: timestamp("createdAt").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export type Report = typeof reports.$inferSelect;

// ─── Announcements (通知公告) ─────────────────────────────────────────────────
export const announcements = mysqlTable("announcements", {
  id: int("id").autoincrement().primaryKey(),
  title: varchar("title", { length: 128 }).notNull(),
  content: text("content").notNull(), // 富文本 HTML
  type: mysqlEnum("type", ["info", "warning", "success"]).default("info").notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  expireAt: timestamp("expire_at"), // NULL 表示永不过期
  createdBy: int("created_by").notNull(), // admin user id
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export type Announcement = typeof announcements.$inferSelect;

// ─── User Announcement Reads (用户已读记录) ─────────────────────────────────────
export const userAnnouncementReads = mysqlTable("user_announcement_reads", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  announcementId: int("announcement_id").notNull(),
  readAt: timestamp("read_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export type UserAnnouncementRead = typeof userAnnouncementReads.$inferSelect;
