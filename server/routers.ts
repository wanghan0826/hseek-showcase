import { COOKIE_NAME, ONE_YEAR_MS, isCampusEmail, getSchoolFromEmail, getLocationFromEmail } from "@shared/const";
import { TRPCError } from "@trpc/server";
import { nanoid } from "nanoid";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { users } from "../drizzle/schema";
import { getDb } from "./db";
import { sendSecretAdmirerEmail, sendCupidMatchEmail } from "./_core/email";
import {
  createCampusCard,
  createMatchCycle,
  createMatchResult,
  createOptIn,
  cancelOptIn,
  createPlayCupid,
  createReport,
  createShootYourShot,
  getAllCycles,
  getAllReports,
  getAllUsers,
  getActiveProfiles,
  getCampusCardByUserId,
  getCurrentCycle,
  getCurrentCycleByLocation,
  getLatestCycle,
  getLatestCycleByLocation,
  getCycleByWeekAndLocation,
  getMagicLink,
  getMatchResultById,
  getMatchResultsForCycle,
  getMatchResultsForUser,
  getOptIn,
  getOptInsForCycle,
  getPendingCampusCards,
  getRejectedCampusCards,
  getPendingReports,
  getPendingShootsForCycle,
  getProfileByUserId,
  getProfilesByUserIds,
  getQuestionnaireByUserId,
  getQuestionnairesByUserIds,
  getShootYourShot,
  getShootYourShotsForUser,
  getStats,
  getUserById,
  getUserByOpenId,
  getUserCount,
  getPlayCupidsForUser,
  getCupidsForCycle,
  getUserByWechatOrEmail,
  getExistingCupid,
  deletePlayCupid,
  hasSentEmailThisCycle,
  logEmailSend,
  checkEmailRateLimit,
  markMagicLinkUsed,
  revealMatch,
  reviewCampusCard,
  reviewReport,
  updateCycleStatus,
  updateCycle,
  deleteCycle,
  updateShootYourShotStatus,
  updateUserStatus,
  upsertProfile,
  upsertQuestionnaire,
  upsertUser,
  createMagicLink,
  // Announcement functions
  createAnnouncement,
  getAllAnnouncements,
  getActiveAnnouncements,
  getAnnouncementById,
  getUnreadAnnouncements,
  markAnnouncementRead,
  getUserAnnouncementHistory,
  deactivateAnnouncement,
  deleteAnnouncement,
  updateAnnouncement,
} from "./db";
import { 
  executeAIMatching, 
  calculateMatchScore, 
  generateMatchPreview, 
  analyzeMatchQuality,
  generateMatchReport,
  type UserMatchData 
} from "./_core/matching";

import { storagePut, storageGet } from "./storage";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { notifyOwner, notifyOwnerRich } from "./_core/notification";
import { ENV } from "./_core/env";
import {
  SHOWCASE_ADMIN_ANNOUNCEMENTS,
  SHOWCASE_ADMIN_COOKIE,
  SHOWCASE_ADMIN_CYCLE_ANALYSIS,
  SHOWCASE_ADMIN_CYCLES,
  SHOWCASE_ADMIN_MATCHING_PREVIEW,
  SHOWCASE_ADMIN_PENDING_CARDS,
  SHOWCASE_ADMIN_REJECTED_CARDS,
  SHOWCASE_ADMIN_REPORTS,
  SHOWCASE_ADMIN_STATS,
  SHOWCASE_ADMIN_USERS,
  SHOWCASE_ADMIN_USER_PREVIEW,
  SHOWCASE_DEMO_COOKIE,
  SHOWCASE_DEMO_CYCLE,
  SHOWCASE_DEMO_HISTORY,
  SHOWCASE_DEMO_MATCH_RESULT,
  SHOWCASE_DEMO_OPT_IN,
  SHOWCASE_DEMO_PROFILE,
  SHOWCASE_DEMO_QUESTIONNAIRE,
  SHOWCASE_MODE,
} from "./_core/showcase";

// ─── Helpers ──────────────────────────────────────────────────────────────────
function getISOWeek(date: Date): string {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
}

function getNextCycleDates() {
  const now = new Date();
  // Find the next Wednesday
  const dayOfWeek = now.getDay(); // 0=Sun, 3=Wed, 2=Tue
  const daysUntilWed = (3 - dayOfWeek + 7) % 7 || 7;
  const optInStart = new Date(now);
  optInStart.setDate(now.getDate() + daysUntilWed);
  optInStart.setHours(0, 0, 0, 0);

  const optInEnd = new Date(optInStart);
  optInEnd.setDate(optInStart.getDate() + 4); // Sunday
  optInEnd.setHours(23, 59, 59, 0);

  const dropAt = new Date(optInStart);
  dropAt.setDate(optInStart.getDate() + 6); // Tuesday
  dropAt.setHours(21, 0, 0, 0);

  return { optInStart, optInEnd, dropAt };
}

// ─── Gale-Shapley Algorithm ───────────────────────────────────────────────────
function galeShapley(
  men: number[],
  women: number[],
  menPrefs: Map<number, number[]>,
  womenPrefs: Map<number, number[]>
): Map<number, number> {
  const freeMen = [...men];
  const womanPartner = new Map<number, number>(); // woman → man
  const manPartner = new Map<number, number>(); // man → woman
  const nextProposal = new Map<number, number>(men.map((m) => [m, 0]));

  while (freeMen.length > 0) {
    const man = freeMen[0]!;
    const prefs = menPrefs.get(man) ?? [];
    const idx = nextProposal.get(man) ?? 0;

    if (idx >= prefs.length) {
      freeMen.shift();
      continue;
    }

    const woman = prefs[idx]!;
    nextProposal.set(man, idx + 1);

    if (!womanPartner.has(woman)) {
      womanPartner.set(woman, man);
      manPartner.set(man, woman);
      freeMen.shift();
    } else {
      const currentMan = womanPartner.get(woman)!;
      const wPrefs = womenPrefs.get(woman) ?? [];
      const currentRank = wPrefs.indexOf(currentMan);
      const newRank = wPrefs.indexOf(man);

      if (newRank !== -1 && (currentRank === -1 || newRank < currentRank)) {
        womanPartner.set(woman, man);
        manPartner.set(man, woman);
        freeMen.shift();
        freeMen.push(currentMan);
        manPartner.delete(currentMan);
      }
    }
  }

  return manPartner;
}

// ─── Router ───────────────────────────────────────────────────────────────────
export const appRouter = router({
  system: systemRouter,

  // ── Stats ─────────────────────────────────────────────────────────────────────
  stats: router({
    getUserCount: publicProcedure.query(async () => {
      if (SHOWCASE_MODE) return { count: 2724 };
      const count = await getUserCount();
      const OFFSET = 250;
      return { count: count + OFFSET };
    }),
  }),

  // ── Auth ────────────────────────────────────────────────────────────────────
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),

    demoLogin: publicProcedure.mutation(({ ctx }) => {
      if (!SHOWCASE_MODE) {
        throw new TRPCError({ code: "FORBIDDEN", message: "演示登录未启用" });
      }
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.cookie(COOKIE_NAME, SHOWCASE_DEMO_COOKIE, {
        ...cookieOptions,
        maxAge: ONE_YEAR_MS,
      });
      return { success: true } as const;
    }),

    demoAdminLogin: publicProcedure.mutation(({ ctx }) => {
      if (!SHOWCASE_MODE) {
        throw new TRPCError({ code: "FORBIDDEN", message: "后台演示未启用" });
      }
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.cookie(COOKIE_NAME, SHOWCASE_ADMIN_COOKIE, {
        ...cookieOptions,
        maxAge: ONE_YEAR_MS,
      });
      return { success: true } as const;
    }),

    // Send magic link
    sendMagicLink: publicProcedure
      .input(z.object({ 
        email: z.string().email(), 
        origin: z.string(),
        location: z.enum(["shenzhen", "harbin"]).optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const email = input.email.toLowerCase().trim();
        // ✅ 根据邮箱自动判断城市
        const location = input.location ?? getLocationFromEmail(email);
        
        // ✅ 修改：使用带城市前缀的 openId 查询用户
        const openIdWithLocation = `email:${location}:${email}`;
        let user = await getUserByOpenId(openIdWithLocation);
        
        // ✅ 确定用户实际所在的城市（兼容旧数据）
        let actualLocation: 'shenzhen' | 'harbin' = location;
        
        // 如果在当前城市找不到用户，尝试查找旧格式 openId（不带 location 前缀）
        if (!user) {
          const oldFormatOpenId = `email:${email}`;
          const userWithOldOpenId = await getUserByOpenId(oldFormatOpenId);
          if (userWithOldOpenId) {
            user = userWithOldOpenId;
            console.log(`[sendMagicLink] User found with old format openId in ${location}`);
          }
        }
        
        // 如果还是找不到，尝试在另一个城市查找（新旧格式都试）
        if (!user) {
          const otherLocation = location === 'shenzhen' ? 'harbin' : 'shenzhen';
          // 先试新格式
          const openIdOtherLocation = `email:${otherLocation}:${email}`;
          let userInOtherLocation = await getUserByOpenId(openIdOtherLocation);
          // 再试旧格式
          if (!userInOtherLocation) {
            const oldFormatOpenId = `email:${email}`;
            userInOtherLocation = await getUserByOpenId(oldFormatOpenId);
          }
          if (userInOtherLocation) {
            user = userInOtherLocation;
            actualLocation = otherLocation;
            console.log(`[sendMagicLink] User found in ${otherLocation} instead of ${location}`);
          }
        }
        
        const campusEmail = isCampusEmail(email);
        
        if (!campusEmail) {
          if (!user) {
            // 新用户 + 外部邮箱：拒绝，引导去上传学生证注册页
            throw new TRPCError({
              code: "BAD_REQUEST",
              message: "请您到外部邮箱注册入口注册",
            });
          }
          // 老用户 + 外部邮箱：允许登录（之前已通过审核），但需检查状态
          if (user.accountStatus === "pending_email" || user.accountStatus === "banned") {
            throw new TRPCError({
              code: "BAD_REQUEST",
              message: "账号未完成验证或已被禁用",
            });
          }
        }

        // 检查邮件发送频率限制（每分钟最多3次）
        const rateCheck = await checkEmailRateLimit(
          user?.id ?? null,
          ctx.ip,
          'magic_link',
          3
        );

        if (!rateCheck.allowed) {
          throw new TRPCError({
            code: "TOO_MANY_REQUESTS",
            message: `发送次数过多，请在 ${rateCheck.retryAfter} 秒后再试`,
          });
        }

        const rawToken = nanoid(48);
        // ✅ 把 actualLocation 编码到 token 中，格式: token:location
        const token = `${rawToken}:${actualLocation}`;
        const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days
        await createMagicLink(email, rawToken, expiresAt, actualLocation);

        const magicUrl = `${input.origin}/auth/verify?token=${token}`;

        // 发送邮件通知（通过邮件服务）
        const { sendMagicLinkEmail } = await import("./_core/email");
        const emailSent = await sendMagicLinkEmail(email, magicUrl);
        
        if (!emailSent) {
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: "邮件发送失败，请稍后重试或联系管理员",
          });
        }

        return { success: true, message: "登录链接已发送到您的邮箱" };
      }),

    // Verify magic link token
    verifyMagicLink: publicProcedure
      .input(z.object({ 
        token: z.string(),
        
      }))
      .mutation(async ({ input, ctx }) => {
        // ✅ 从 token 解析 location，格式: rawToken:location
        const tokenParts = input.token.split(':');
        const rawToken = tokenParts[0]!;
        const locationFromToken = tokenParts[1] as 'shenzhen' | 'harbin' | undefined;
        
        // 优先从 token 解析 location
        let location = locationFromToken;
        
        // 如果没有 location，先用 shenzhen 查询 link 获取 email，再根据邮箱判断
        if (!location) {
          const linkTemp = await getMagicLink(rawToken, 'shenzhen') ?? await getMagicLink(rawToken, 'harbin');
          if (!linkTemp) throw new TRPCError({ code: "NOT_FOUND", message: "无效的登录链接" });
          location = getLocationFromEmail(linkTemp.email);
        }
        
        const link = await getMagicLink(rawToken, location);
        if (!link) throw new TRPCError({ code: "NOT_FOUND", message: "无效的登录链接" });
        // 移除了 "该链接已使用" 检查，支持7天内多次点击登录
        if (link.expiresAt && new Date() > link.expiresAt)
          throw new TRPCError({ code: "BAD_REQUEST", message: "登录链接已过期，请重新申请" });

        // 记录使用情况，但不阻止重复登录
        await markMagicLinkUsed(rawToken, location);
        
        // ✅ 修改：使用带城市前缀的 openId 查找用户
        const openIdWithLocation = `email:${location}:${link.email}`;
        
        // Find or create user
        let user = await getUserByOpenId(openIdWithLocation);
        
        // ✅ 兼容旧格式：如果不存在，尝试查找旧格式 openId（不带 location 前缀）
        if (!user) {
          const oldFormatOpenId = `email:${link.email}`;
          user = await getUserByOpenId(oldFormatOpenId, location);
          if (user) {
            console.log(`[verifyMagicLink] User found with old format openId: ${oldFormatOpenId}`);
          }
        }
        
        const campusEmail = isCampusEmail(link.email);
        
        if (!user) {
          // 新用户：需要填写资料后激活
          await upsertUser({
            openId: openIdWithLocation,
            email: link.email,
            location: location, // ✅ 传入城市
            name: link.email.split("@")[0],
            loginMethod: "magic_link",
            accountStatus: campusEmail ? "pending_profile" : "pending_card",
          });
          user = await getUserByOpenId(openIdWithLocation, location);
        }

        if (!user) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "用户创建失败" });

        // 自动创建 profile 并设置学校（如果是校园邮箱）
        const existingProfile = await getProfileByUserId(user.id);
        if (!existingProfile) {
          const school = getSchoolFromEmail(link.email);
          if (school) {
            await upsertProfile(user.id, { school });
          }
        }

        // Issue JWT session via SDK
        const { sdk } = await import("./_core/sdk");
        const { ONE_YEAR_MS } = await import("../shared/const");
        const sessionToken = await sdk.createSessionToken(user.openId, { name: user.name ?? "", expiresInMs: ONE_YEAR_MS });
        const cookieOptions = getSessionCookieOptions(ctx.req);
        ctx.res.cookie(COOKIE_NAME, sessionToken, { ...cookieOptions, maxAge: ONE_YEAR_MS });

        return { success: true, user };
      }),
    // Register with any email + student card photo
    registerWithCard: publicProcedure
      .input(
        z.object({
          email: z.string().email(),
          cardImageBase64: z.string(),
          cardImageMimeType: z.string().default("image/jpeg"),
          origin: z.string(),
          location: z.enum(["shenzhen", "harbin"]).optional(),
        })
      )
      .mutation(async ({ input }) => {
        const email = input.email.toLowerCase().trim();
        // ✅ 根据邮箱自动判断城市
        const location = input.location ?? getLocationFromEmail(email);
        
        // ✅ 修改：使用带城市前缀的 openId
        const openIdWithLocation = `email:${location}:${email}`;

        // Check if user already exists
        let user = await getUserByOpenId(openIdWithLocation);
        if (user && user.accountStatus !== "pending_email") {
          throw new TRPCError({
            code: "CONFLICT",
            message: "该邮箱已注册，请直接登录",
          });
        }

        // Create user if not exists
        if (!user) {
          await upsertUser({
            openId: openIdWithLocation,
            email,
            location: location, // ✅ 传入城市
            name: email.split("@")[0],
            loginMethod: "card_review",
            accountStatus: "pending_card",
          });
          user = await getUserByOpenId(openIdWithLocation, location);
        }

        if (!user) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "用户创建失败" });

        // Upload card image to S3
        // 校验图片格式
        const ALLOWED_MIME_TYPES = ['image/heic', 'image/heif', 'image/jpeg', 'image/png'];
        const mimeType = input.cardImageMimeType.toLowerCase();
        if (!ALLOWED_MIME_TYPES.includes(mimeType)) {
          throw new TRPCError({ 
            code: "BAD_REQUEST", 
            message: "仅支持 HEIC、JPG、JPEG、PNG 格式的图片" 
          });
        }
        
        const buffer = Buffer.from(input.cardImageBase64, "base64");
        if (buffer.length > 3 * 1024 * 1024) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "图片大小不能超过 3MB" });
        }
        
        // HEIC/HEIF 统一转为 jpg 后缀存储
        const fileExt = mimeType === 'image/heic' || mimeType === 'image/heif' ? '.jpg' : '.jpg';
        const key = `campus-cards/${user.id}-${nanoid(8)}${fileExt}`;
        const { url } = await storagePut(key, buffer, input.cardImageMimeType);
        await createCampusCard(user.id, url, key);

        // Notify admin via Feishu
        await notifyOwnerRich({
          title: "📝 新学生证审核申请",
          content: `用户 ${email} 通过"其他邮箱+学生证"方式注册，请前往管理后台审核。\n审核通过后系统将自动向该邮箱发送登录链接。`,
          titleColor: "orange",
          buttons: [
            { text: "👉 前往管理后台处理", url: `${ENV.appUrl}/admin/cards` }
          ]
        });

        return { success: true, message: "提交成功，审核通过后会向您的邮箱发送登录链接" };
      }),
  }),

  // ── Campus Card ──────────────────────────────────────────────────────────────
  campusCard: router({
    getMyCard: protectedProcedure.query(async ({ ctx }) => {
      return getCampusCardByUserId(ctx.user.id);
    }),

    upload: protectedProcedure
      .input(
        z.object({
          imageBase64: z.string(),
          mimeType: z.string().default("image/jpeg"),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const buffer = Buffer.from(input.imageBase64, "base64");
        if (buffer.length > 3 * 1024 * 1024) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "图片大小不能超过 3MB" });
        }

        const key = `campus-cards/${ctx.user.id}-${nanoid(8)}.jpg`;
        const { url } = await storagePut(key, buffer, input.mimeType);

        await createCampusCard(ctx.user.id, url, key);
        await notifyOwnerRich({
          title: "📝 新学生证审核申请",
          content: `用户 ${ctx.user.email} 通过"校园邮箱"方式注册，请前往管理后台审核。\n审核通过后系统将自动向该邮箱发送登录链接。`,
          titleColor: "orange",
          buttons: [
            { text: "👉 前往管理后台处理", url: `${ENV.appUrl}/admin/cards` }
          ]
        });

        return { success: true, imageUrl: url };
      }),
  }),

  // ── User Profile ─────────────────────────────────────────────────────────────
  profile: router({
    get: protectedProcedure.query(async ({ ctx }) => {
      if (SHOWCASE_MODE) return SHOWCASE_DEMO_PROFILE;
      return getProfileByUserId(ctx.user.id);
    }),

    update: protectedProcedure
      .input(
        z.object({
          displayName: z.string().min(1).max(64).optional(),
          gender: z.enum(["male", "female"]).optional(),
          
          school: z.string().min(1).max(128).optional(),
          grade: z.enum(["freshman", "sophomore", "junior", "senior", "graduate", "phd"]).optional(),
          major: z.string().max(128).optional(),
          mbti: z
            .enum(["INTJ","INTP","ENTJ","ENTP","INFJ","INFP","ENFJ","ENFP","ISTJ","ISFJ","ESTJ","ESFJ","ISTP","ISFP","ESTP","ESFP","unknown"])
            .optional(),
          valueTags: z.array(z.string()).max(10).optional(),
          interestTags: z.array(z.string()).max(20).optional(),
          bio: z.string().max(500).optional(),
          wechatId: z.string().max(64).optional(),
          preferGender: z.enum(["male", "female", "any"]).optional(),
          isProfileComplete: z.boolean().optional(),
          // 新增匹配偏好字段
          height: z.number().int().optional(),
          weight: z.number().int().optional(),
          age: z.number().int().optional(),
          willingToMeet: z.enum(["yes", "not_sure"]).optional(),
          // 学校匹配偏好
          preferSchool: z.enum(["same_school", "other_school", "any"]).optional(),
          // 身高匹配范围
          preferHeightMin: z.number().int().optional(),
          preferHeightMax: z.number().int().optional(),
          // 体重匹配范围
          preferWeightMin: z.number().int().optional(),
          preferWeightMax: z.number().int().optional(),
          // 年龄匹配范围
          preferAgeMin: z.number().int().min(0).max(99).optional(),
          preferAgeMax: z.number().int().min(0).max(99).optional(),
          preferDegree: z.enum(["graduate", "undergraduate", "any"]).optional(),
          hometown: z.string().max(32).optional(),
          preferHometown: z.enum(["yes", "no_preference"]).optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        await upsertProfile(ctx.user.id, input);

        // If profile is now complete, update account status
        if (input.isProfileComplete && ctx.user.accountStatus === "pending_profile") {
          await updateUserStatus(ctx.user.id, "active");
        }

        return { success: true };
      }),
  }),

  // ── Questionnaire ─────────────────────────────────────────────────────────────
  questionnaire: router({
    get: protectedProcedure.query(async ({ ctx }) => {
      if (SHOWCASE_MODE) return SHOWCASE_DEMO_QUESTIONNAIRE;
      return getQuestionnaireByUserId(ctx.user.id);
    }),

    // 新的量表问卷提交（18题，代码计算相似度）
    submitScales: protectedProcedure
      .input(
        z.object({
          scales: z.any(),      // Q1-Q15 Likert 量表
          interests: z.any(),   // Q16-Q18 兴趣多选
        })
      )
      .mutation(async ({ input, ctx }) => {
        console.log("[Questionnaire] Submitting scales for user:", ctx.user.id);

        // 转换 scales 为数字
        const scales: Record<string, number> = {};
        for (const [key, value] of Object.entries(input.scales || {})) {
          const num = typeof value === 'string' ? parseInt(value, 10) : Number(value);
          scales[key] = isNaN(num) ? 4 : Math.max(1, Math.min(7, num));
        }
        
        // 转换 interests
        const interests: Record<string, string[]> = input.interests || {};

        // 1. 计算各维度得分（归一化到 [0,1]）
        const dimensionScores = calculateDimensionScores(scales, interests);

        // 2. 生成性格描述
        const personalitySummary = generatePersonalitySummary(dimensionScores, interests);

        // 3. 保存到数据库
        await upsertQuestionnaire(ctx.user.id, {
          answers: [], // 旧格式兼容
          scales,
          interests,
          dimensions: dimensionScores,
          personalitySummary,
          personalityVector: [
            dimensionScores.values,
            dimensionScores.lifestyle,
            dimensionScores.personality,
            dimensionScores.interests,
            0.5, // 保留字段
            0.5,
            0.5,
            0.5,
            0.5,
            0.5,
          ],
          completedAt: new Date(),
        });

        console.log("[Questionnaire] Saved for user:", ctx.user.id, "dimensions:", dimensionScores);

        return { 
          success: true, 
          personalitySummary,
          dimensions: dimensionScores
        };
      }),

    // 计算两个用户之间的相似度
    calculateCompatibility: protectedProcedure
      .input(z.object({ targetUserId: z.number() }))
      .query(async ({ input, ctx }) => {
        const myQ = await getQuestionnaireByUserId(ctx.user.id);
        const targetQ = await getQuestionnaireByUserId(input.targetUserId);

        if (!myQ?.scales || !targetQ?.scales) {
          throw new TRPCError({ code: "NOT_FOUND", message: "问卷数据不完整" });
        }

        const compatibility = calculateCompatibilityScore(
          { scales: myQ.scales as Record<string, number>, interests: myQ.interests as Record<string, string[]> },
          { scales: targetQ.scales as Record<string, number>, interests: targetQ.interests as Record<string, string[]> }
        );

        return { compatibility };
      }),
  }),

  // ── Match ─────────────────────────────────────────────────────────────────────
  match: router({
    getCurrentCycle: protectedProcedure.query(async () => {
      if (SHOWCASE_MODE) return SHOWCASE_DEMO_CYCLE;
      return getCurrentCycle();
    }),

    getLatestCycle: protectedProcedure.query(async () => {
      if (SHOWCASE_MODE) return SHOWCASE_DEMO_CYCLE;
      return getLatestCycle();
    }),

    getMyOptIn: protectedProcedure.query(async ({ ctx }) => {
      if (SHOWCASE_MODE) return SHOWCASE_DEMO_OPT_IN;
      const cycle = await getCurrentCycle();
      if (!cycle) return null;
      return getOptIn(cycle.id, ctx.user.id);
    }),

    optIn: protectedProcedure.mutation(async ({ ctx }) => {
      if (ctx.user.accountStatus !== "active") {
        throw new TRPCError({ code: "FORBIDDEN", message: "账号未激活，无法参与匹配" });
      }

      // 校验用户资料是否完整
      const profile = await getProfileByUserId(ctx.user.id);
      if (!profile || !profile.isProfileComplete) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "请补充个人信息或问卷" });
      }

      // 校验问卷是否填写完成
      const questionnaire = await getQuestionnaireByUserId(ctx.user.id);
      if (!questionnaire || !questionnaire.scales) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "请补充个人信息或问卷" });
      }

      const cycle = await getCurrentCycle();
      if (!cycle) {
        throw new TRPCError({ code: "NOT_FOUND", message: "暂无开放的匹配周期" });
      }

      const now = new Date();
      if (!cycle.optInStartAt || !cycle.optInEndAt || now < cycle.optInStartAt || now > cycle.optInEndAt) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "当前不在报名时间内" });
      }

      const existing = await getOptIn(cycle.id, ctx.user.id);
      if (existing) {
        throw new TRPCError({ code: "CONFLICT", message: "您已报名本周匹配" });
      }

      await createOptIn(cycle.id, ctx.user.id);
      return { success: true };
    }),

    cancelOptIn: protectedProcedure.mutation(async ({ ctx }) => {
      const cycle = await getCurrentCycle();
      if (!cycle) {
        throw new TRPCError({ code: "NOT_FOUND", message: "当前没有开放的匹配周期" });
      }

      // 只允许在报名期间取消
      const now = new Date();
      if (!cycle.optInEndAt || now > cycle.optInEndAt) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "报名已结束，无法取消" });
      }

      const existing = await getOptIn(cycle.id, ctx.user.id);
      if (!existing) {
        throw new TRPCError({ code: "NOT_FOUND", message: "您未报名本周匹配" });
      }

      await cancelOptIn(cycle.id, ctx.user.id);
      return { success: true };
    }),

    getMyResults: protectedProcedure.query(async ({ ctx }) => {
      if (SHOWCASE_MODE) return [SHOWCASE_DEMO_MATCH_RESULT];
      const results = await getMatchResultsForUser(ctx.user.id);
      
      // Get all partner IDs to fetch their profiles
      const partnerIds = results.map(r => {
        const isUserA = r.userAId === ctx.user.id;
        return isUserA ? r.userBId : r.userAId;
      });
      
      console.log(`[getMyResults] User ${ctx.user.id}, results count: ${results.length}, partnerIds: ${JSON.stringify(partnerIds)}`);
      
      // Fetch all partner profiles
      const partnerProfiles = await getProfilesByUserIds(partnerIds);
      console.log(`[getMyResults] Fetched ${partnerProfiles.length} profiles, expected ${partnerIds.length}`);
      
      // Debug: check which profiles are missing
      const foundIds = new Set(partnerProfiles.map(p => p.userId));
      const missingIds = partnerIds.filter(id => !foundIds.has(id));
      if (missingIds.length > 0) {
        console.log(`[getMyResults] Missing profiles for userIds: ${JSON.stringify(missingIds)}`);
      }
      
      // 使用 String 作为 key 避免类型不匹配
      const profileMap = new Map(partnerProfiles.map(p => [String(p.userId), p]));
      
      // Desensitize: only show full info if both revealed
      return results.map((r) => {
        const isUserA = r.userAId === ctx.user.id;
        const partnerRevealed = isUserA ? r.userBRevealed : r.userARevealed;
        const myRevealed = isUserA ? r.userARevealed : r.userBRevealed;
        const partnerId = isUserA ? r.userBId : r.userAId;
        
        // 总是返回对方的基本信息，让用户在揭晓前可以看到
        // 只有 partnerId 和联系方式（wechatId）在双方都揭晓后才显示
        const fullProfile = profileMap.get(String(partnerId));
        const basicProfile = fullProfile ? {
          ...fullProfile,
          // 隐藏敏感信息直到双方都揭晓
          wechatId: myRevealed && partnerRevealed ? fullProfile.wechatId : null,
        } : null;
        
        return {
          ...r,
          partnerRevealed,
          myRevealed,
          // Don't expose partner ID until both revealed
          partnerId: myRevealed && partnerRevealed ? partnerId : null,
          // 总是返回对方基本信息（身高、体重、年龄、年级、专业、家乡、MBTI等）
          partnerProfile: basicProfile,
        };
      });
    }),

    // 获取用户完整的匹配历史（包括报名但未匹配的周期）
    getMyMatchHistory: protectedProcedure.query(async ({ ctx }) => {
      if (SHOWCASE_MODE) return SHOWCASE_DEMO_HISTORY;
      // 1. 获取所有周期
      const cycles = await getAllCycles();
      
      // 2. 获取用户的所有报名表
      const allOptIns = [];
      for (const cycle of cycles) {
        const optIn = await getOptIn(cycle.id, ctx.user.id);
        if (optIn) {
          allOptIns.push({
            cycleId: cycle.id,
            weekLabel: cycle.weekLabel,
            status: cycle.status,
            dropAt: cycle.dropAt,
            optInAt: optIn.createdAt,
          });
        }
      }
      
      // 3. 获取用户的匹配结果（按时间倒序，最新在前）
      const results = await getMatchResultsForUser(ctx.user.id);
      const resultsByCycle = new Map<number, typeof results>();
      
      // 按周期分组，保留每个周期的所有匹配（不再去重）
      for (const r of results) {
        if (!resultsByCycle.has(r.cycleId)) {
          resultsByCycle.set(r.cycleId, []);
        }
        resultsByCycle.get(r.cycleId)!.push(r);
      }
      
      // 4. 组合数据（按周期ID降序）
      const history = allOptIns
        .sort((a, b) => b.cycleId - a.cycleId)
        .map((optIn) => {
          const cycleMatches = resultsByCycle.get(optIn.cycleId) || [];
          
          // 转换所有匹配记录
          let allMatches = cycleMatches.map((result) => {
            const isUserA = result.userAId === ctx.user.id;
            return {
              ...result,
              myRevealed: isUserA ? result.userARevealed : result.userBRevealed,
              partnerRevealed: isUserA ? result.userBRevealed : result.userARevealed,
            };
          });
          
          // 特殊处理：cycleId=83 有多个匹配的周期，显示 id 最大和最小的两条
          if (optIn.cycleId === 83 && allMatches.length > 1) {
            const maxIdMatch = allMatches.reduce((max, m) => m.id > max.id ? m : max, allMatches[0]);
            const minIdMatch = allMatches.reduce((min, m) => m.id < min.id ? m : min, allMatches[0]);
            
            // 如果最大和最小是同一条，就只显示一条
            if (maxIdMatch.id === minIdMatch.id) {
              allMatches = [maxIdMatch];
            } else {
              // 按 id 降序排列（最大的在前）
              allMatches = [maxIdMatch, minIdMatch];
            }
          }
          // 其他周期如果有多条，只保留第一条
          else if (allMatches.length > 1) {
            allMatches = [allMatches[0]];
          }
          
          // 取第一个作为主要匹配（向后兼容）
          const primaryMatch = allMatches[0] || null;
          
          return {
            cycleId: optIn.cycleId,
            weekLabel: optIn.weekLabel,
            status: optIn.status,
            dropAt: optIn.dropAt,
            optInAt: optIn.optInAt,
            hasMatch: allMatches.length > 0,
            match: primaryMatch,  // 向后兼容
            matches: allMatches,  // 新增：所有匹配
            matchCount: allMatches.length,  // 新增：匹配数量
          };
        });
      
      return history;
    }),

    reveal: protectedProcedure
      .input(z.object({ matchId: z.number() }))
      .mutation(async ({ input, ctx }) => {
        const match = await getMatchResultById(input.matchId);
        if (!match) throw new TRPCError({ code: "NOT_FOUND", message: "匹配结果不存在" });

        const isUserA = match.userAId === ctx.user.id;
        if (!isUserA && match.userBId !== ctx.user.id) {
          throw new TRPCError({ code: "FORBIDDEN", message: "无权操作此匹配" });
        }

        await revealMatch(input.matchId, ctx.user.id, isUserA);
        return { success: true };
      }),

    // Admin: run matching algorithm
    runMatching: protectedProcedure
      .input(z.object({ 
        location: z.enum(["shenzhen", "harbin"]).optional(),
      }))
      .mutation(async ({ input, ctx }) => {
      if (ctx.user.role !== "admin") {
        throw new TRPCError({ code: "FORBIDDEN", message: "仅管理员可执行匹配" });
      }

      if (SHOWCASE_MODE) {
        return { success: true, matchCount: 62 };
      }

      // ✅ 修改：根据指定城市获取周期
      const cycle = input.location 
        ? await getCurrentCycleByLocation(input.location)
        : await getCurrentCycle();
      if (!cycle) throw new TRPCError({ code: "NOT_FOUND", message: "没有活跃的匹配周期" });

      await updateCycleStatus(cycle.id, "processing");

      // 解析未注册的 Shoot Your Shot 记录
      const { resolveUnregisteredShoots } = await import("./db");
      const shootResolution = await resolveUnregisteredShoots(cycle.id);
      console.log(`[Matching] Resolved ${shootResolution?.resolved ?? 0}/${shootResolution?.total ?? 0} unregistered shoots`);

      // 解析未注册的 Cupid 推荐
      const { resolveUnregisteredCupids } = await import("./db");
      const cupidResolution = await resolveUnregisteredCupids(cycle.id);
      console.log(`[Matching] Resolved ${cupidResolution?.resolved ?? 0}/${cupidResolution?.total ?? 0} unregistered cupids`);

      // Get all opt-ins
      const optIns = await getOptInsForCycle(cycle.id);
      const userIds = optIns.map((o) => o.userId);

      // Check for mutual Shoot Your Shot first
      const pendingShoots = await getPendingShootsForCycle(cycle.id);
      const mutualPairs = new Set<string>();
      const matchedUsers = new Set<number>();

      for (const shoot of pendingShoots) {
        if (!shoot.toUserId) continue; // 跳过未注册的目标
        
        const reverse = pendingShoots.find(
          (s) => s.fromUserId === shoot.toUserId && s.toUserId === shoot.fromUserId
        );
        if (reverse && shoot.fromUserId && shoot.toUserId) {
          const pairKey = [shoot.fromUserId, shoot.toUserId].sort().join("-");
          if (!mutualPairs.has(pairKey)) {
            mutualPairs.add(pairKey);
            
            // 获取双向心仪匹配的详细数据
            const profileA = await getProfileByUserId(shoot.fromUserId);
            const profileB = await getProfileByUserId(shoot.toUserId);
            const questionnaireA = await getQuestionnaireByUserId(shoot.fromUserId);
            const questionnaireB = await getQuestionnaireByUserId(shoot.toUserId);
            
            if (!profileA || !profileB) continue; // 跳过资料不完整的
            
            const userDataA: UserMatchData = {
              userId: shoot.fromUserId,
              profile: profileA,
              questionnaire: questionnaireA || null,
            };
            const userDataB: UserMatchData = {
              userId: shoot.toUserId,
              profile: profileB,
              questionnaire: questionnaireB || null,
            };
            
            // 计算匹配分数
            const score = calculateMatchScore(userDataA, userDataB);

            await createMatchResult({
              cycleId: cycle.id,
              userAId: shoot.fromUserId,
              userBId: shoot.toUserId,
              matchType: "shoot_your_shot",
              compatibilityScore: Math.max(score.overallScore, 100), // 双向心仪保底100分
              sharedInterests: score.sharedInterests,
              matchReason: "你们互相选择了对方！这是命中注定的相遇。",
            });
            await updateShootYourShotStatus(shoot.id, "matched");
            await updateShootYourShotStatus(reverse.id, "matched");
            matchedUsers.add(shoot.fromUserId);
            matchedUsers.add(shoot.toUserId);
          }
        }
      }

      // Remaining users for AI Matching
      const remainingUserIds = userIds.filter((id) => !matchedUsers.has(id));

      if (remainingUserIds.length >= 2) {
        // 批量获取用户资料和问卷数据
        const profiles = await getActiveProfiles();
        const profileMap = new Map(profiles.map((p) => [p.user.id, p.profile]));
        
        // 获取所有问卷数据
        const questionnaires = await getQuestionnairesByUserIds(remainingUserIds);
        const questionnaireMap = new Map(questionnaires.map((q) => [q.userId, q]));

        // 构建UserMatchData列表
        const userDataList: UserMatchData[] = [];
        for (const userId of remainingUserIds) {
          const profile = profileMap.get(userId);
          if (!profile) continue;
          
          userDataList.push({
            userId,
            profile,
            questionnaire: questionnaireMap.get(userId) || null,
          });
        }

        if (userDataList.length >= 2) {
          // 获取当前周期的 Cupid 推荐
          const cupids = await getCupidsForCycle(cycle.id);
          const cupidPairs = new Set<string>();
          for (const cupid of cupids) {
            // 只统计两人都报名了本周匹配的 Cupid 推荐
            if (cupid.userAId && cupid.userBId && 
                remainingUserIds.includes(cupid.userAId) && remainingUserIds.includes(cupid.userBId)) {
              const pairKey = [cupid.userAId, cupid.userBId].sort().join("-");
              cupidPairs.add(pairKey);
            }
          }

          // 执行AI智能匹配，传入 Cupid 推荐数据和当前周期ID（启用4周期冷却期）
          const aiMatchResult = await executeAIMatching(userDataList, cycle.id, cupidPairs, 4);

          // 保存匹配结果
          for (const match of aiMatchResult.matches) {
            await createMatchResult({
              cycleId: cycle.id,
              userAId: match.userAId,
              userBId: match.userBId,
              matchType: "algorithm",
              compatibilityScore: match.overallScore,
              sharedInterests: match.sharedInterests,
              matchReason: match.matchReason,
            });
          }

          console.log(`[AI Matching] Cycle ${cycle.id}: ${aiMatchResult.stats.matchCount} matches, avg score: ${aiMatchResult.stats.averageScore}, cupid pairs: ${cupidPairs.size}`);
        }
      }

      // 匹配计算完成，状态设置为 ready（等待管理员手动释放）
      await updateCycleStatus(cycle.id, "ready");
      return { 
        success: true, 
        matchCount: mutualPairs.size + Math.max(0, Math.floor((remainingUserIds.length) / 2))
      };
    }),

    // 释放匹配结果（用户可见）
    releaseResults: protectedProcedure
      .input(z.object({ 
        location: z.enum(["shenzhen", "harbin"]).optional(),
      }))
      .mutation(async ({ input, ctx }) => {
      if (ctx.user.role !== "admin") {
        throw new TRPCError({ code: "FORBIDDEN", message: "仅管理员可释放结果" });
      }

      if (SHOWCASE_MODE) {
        return { success: true, releasedAt: new Date().toISOString() };
      }

      // ✅ 修改：根据指定城市获取最新周期
      const cycle = input.location
        ? await getLatestCycleByLocation(input.location)
        : await getLatestCycle();
      if (!cycle) throw new TRPCError({ code: "NOT_FOUND", message: "没有匹配周期" });
      
      if (cycle.status !== "ready") {
        throw new TRPCError({ code: "BAD_REQUEST", message: "当前周期尚未完成匹配计算" });
      }

      await updateCycleStatus(cycle.id, "completed");
      
      return { 
        success: true, 
        releasedAt: new Date().toISOString()
      };
    }),

    // Admin: create new cycle
    createCycle: protectedProcedure
      .input(z.object({
        location: z.enum(['shenzhen', 'harbin']).default('shenzhen'),
      }))
      .mutation(async ({ input, ctx }) => {
      if (ctx.user.role !== "admin") {
        throw new TRPCError({ code: "FORBIDDEN" });
      }

      if (SHOWCASE_MODE) {
        const cycle = SHOWCASE_ADMIN_CYCLES[0];
        return { success: true, weekLabel: cycle.weekLabel, location: input.location };
      }
      
      const { location } = input;
      
      // ✅ 修改：检查该城市是否已有同周周期
      let { optInStart, optInEnd, dropAt } = getNextCycleDates();
      let weekLabel = getISOWeek(optInStart);
      
      // 如果该城市已有同周周期，递增到下一周
      let attempts = 0;
      let existingCycle = await getCycleByWeekAndLocation(weekLabel, location);
      while (existingCycle && attempts < 52) {
        optInStart.setDate(optInStart.getDate() + 7);
        optInEnd.setDate(optInEnd.getDate() + 7);
        dropAt.setDate(dropAt.getDate() + 7);
        weekLabel = getISOWeek(optInStart);
        existingCycle = await getCycleByWeekAndLocation(weekLabel, location);
        attempts++;
      }
      
      if (existingCycle) {
        throw new TRPCError({ 
          code: "CONFLICT", 
          message: `无法生成唯一的周期标识，请检查${location === 'shenzhen' ? '深圳' : '哈尔滨'}已有周期` 
        });
      }

      await createMatchCycle({
        weekLabel,
        location, // ✅ 传入城市
        optInStartAt: optInStart,
        optInEndAt: optInEnd,
        dropAt,
        status: "open",
      });

      return { success: true, weekLabel, location };
    }),

    getAllCycles: protectedProcedure.query(async ({ ctx }) => {
      if (ctx.user.role !== "admin") throw new TRPCError({ code: "FORBIDDEN" });
      if (SHOWCASE_MODE) return SHOWCASE_ADMIN_CYCLES;
      return getAllCycles();
    }),

    updateCycle: protectedProcedure
      .input(
        z.object({
          cycleId: z.number(),
          weekLabel: z.string().optional(),
          optInStartAt: z.string().optional(),
          optInEndAt: z.string().optional(),
          dropAt: z.string().optional(),
          status: z.enum(["open", "processing", "ready", "completed"]).optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "admin") throw new TRPCError({ code: "FORBIDDEN" });
        if (SHOWCASE_MODE) return { success: true };
        
        const { cycleId, ...data } = input;
        
        // 转换字符串时间为 Date 对象（支持 datetime-local 格式）
        const updateData: Partial<typeof import("../drizzle/schema").matchCycles.$inferInsert> = {};
        if (data.weekLabel) updateData.weekLabel = data.weekLabel;
        if (data.optInStartAt) updateData.optInStartAt = new Date(data.optInStartAt);
        if (data.optInEndAt) updateData.optInEndAt = new Date(data.optInEndAt);
        if (data.dropAt) updateData.dropAt = new Date(data.dropAt);
        if (data.status) updateData.status = data.status;
        
        await updateCycle(cycleId, updateData);
        return { success: true };
      }),

    deleteCycle: protectedProcedure
      .input(z.object({ cycleId: z.number() }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "admin") throw new TRPCError({ code: "FORBIDDEN" });
        if (SHOWCASE_MODE) return { success: true };
        await deleteCycle(input.cycleId);
        return { success: true };
      }),

    // Admin: preview matching results (without saving)
    previewMatching: protectedProcedure.query(async ({ ctx }) => {
      const startTime = Date.now();
      console.log("[previewMatching] Starting...");
      
      if (ctx.user.role !== "admin") {
        throw new TRPCError({ code: "FORBIDDEN", message: "仅管理员可预览匹配" });
      }

      if (SHOWCASE_MODE) return SHOWCASE_ADMIN_MATCHING_PREVIEW;

      // 使用最新的周期，不一定是开放的
      let cycle = await getLatestCycle();
      console.log("[previewMatching] Latest cycle:", cycle?.id, cycle?.weekLabel, cycle?.status);
      
      // 备用方案：如果 getLatestCycle 返回 undefined，尝试获取所有周期
      if (!cycle) {
        const allCycles = await getAllCycles();
        console.log("[previewMatching] All cycles:", allCycles?.length);
        if (allCycles && allCycles.length > 0) {
          cycle = allCycles[0];
          console.log("[previewMatching] Using first cycle:", cycle?.id);
        }
      }
      
      // 如果没有周期，返回默认空数据而不是抛出错误
      if (!cycle) {
        console.log("[previewMatching] No cycle found, returning default empty data");
        return {
          preview: {
            cycleId: 0,
            weekLabel: "暂无周期",
            totalUsers: 0,
            expectedMatches: 0,
            averageScore: 0,
            highScoreMatches: 0,
            potentialMatches: [],
            userStats: {
              maleCount: 0,
              femaleCount: 0,
              maleAvgHeight: 0,
              femaleAvgHeight: 0,
              maleAvgWeight: 0,
              femaleAvgWeight: 0,
              malePreferHeightMinAvg: 0,
              malePreferHeightMaxAvg: 0,
              femalePreferHeightMinAvg: 0,
              femalePreferHeightMaxAvg: 0,
            },
            schoolStats: {},
          },
          analysis: {
            overall: {
              totalMatches: 0,
              averageScore: 0,
              medianScore: 0,
              stdDeviation: 0,
              highQualityRate: 0,
            },
            distribution: {
              ranges: ["0-59", "60-69", "70-79", "80-89", "90-100"],
              counts: [0, 0, 0, 0, 0],
            },
            dimensionAnalysis: {
              personality: { average: 0, correlation: 0 },
              interest: { average: 0, correlation: 0 },
              mbti: { average: 0, correlation: 0 },
            },
            insights: ["暂无匹配数据，请先创建匹配周期"],
          },
          sampleMatches: [],
        };
      }

      // Get all opt-ins
      const optIns = await getOptInsForCycle(cycle.id);
      const userIds = optIns.map((o) => o.userId);
      console.log("[previewMatching] Opt-ins:", optIns.length, "User IDs:", userIds);

      if (userIds.length < 2) {
        return {
          preview: {
            cycleId: cycle.id,
            weekLabel: cycle.weekLabel,
            totalUsers: 0,
            expectedMatches: 0,
            averageScore: 0,
            highScoreMatches: 0,
            potentialMatches: [],
            userStats: {
              maleCount: 0,
              femaleCount: 0,
              maleAvgHeight: 0,
              femaleAvgHeight: 0,
              maleAvgWeight: 0,
              femaleAvgWeight: 0,
              malePreferHeightMinAvg: 0,
              malePreferHeightMaxAvg: 0,
              femalePreferHeightMinAvg: 0,
              femalePreferHeightMaxAvg: 0,
            },
            schoolStats: {},
          },
          analysis: {
            overall: {
              totalMatches: 0,
              averageScore: 0,
              medianScore: 0,
              stdDeviation: 0,
              highQualityRate: 0,
            },
            distribution: {
              ranges: ["0-59", "60-69", "70-79", "80-89", "90-100"],
              counts: [0, 0, 0, 0, 0],
            },
            dimensionAnalysis: {
              personality: { average: 0, correlation: 0 },
              interest: { average: 0, correlation: 0 },
              mbti: { average: 0, correlation: 0 },
            },
            insights: ["报名人数不足，无法进行匹配预览"],
          },
          sampleMatches: [],
        };
      }

      // Get user profiles and questionnaires
      const profiles = await getActiveProfiles();
      console.log("[previewMatching] Active profiles:", profiles.length);
      
      // Filter only opted-in users
      const optedInProfiles = profiles.filter((p) => userIds.includes(p.user.id));
      console.log("[previewMatching] Opted-in profiles:", optedInProfiles.length);
      
      if (optedInProfiles.length < 2) {
        return {
          preview: {
            cycleId: cycle.id,
            weekLabel: cycle.weekLabel,
            totalUsers: userIds.length,
            expectedMatches: 0,
            averageScore: 0,
            highScoreMatches: 0,
            potentialMatches: [],
            userStats: {
              maleCount: 0,
              femaleCount: 0,
              maleAvgHeight: 0,
              femaleAvgHeight: 0,
              maleAvgWeight: 0,
              femaleAvgWeight: 0,
              malePreferHeightMinAvg: 0,
              malePreferHeightMaxAvg: 0,
              femalePreferHeightMinAvg: 0,
              femalePreferHeightMaxAvg: 0,
            },
            schoolStats: {},
          },
          analysis: {
            overall: {
              totalMatches: 0,
              averageScore: 0,
              medianScore: 0,
              stdDeviation: 0,
              highQualityRate: 0,
            },
            distribution: {
              ranges: ["0-59", "60-69", "70-79", "80-89", "90-100"],
              counts: [0, 0, 0, 0, 0],
            },
            dimensionAnalysis: {
              personality: { average: 0, correlation: 0 },
              interest: { average: 0, correlation: 0 },
              mbti: { average: 0, correlation: 0 },
            },
            insights: ["符合条件的报名用户不足"],
          },
          sampleMatches: [],
        };
      }

      // Get questionnaires for all users
      const questionnaires = await getQuestionnairesByUserIds(userIds);
      const questionnaireMap = new Map(questionnaires.map((q) => [q.userId, q]));

      // Build UserMatchData list
      const userDataList: UserMatchData[] = optedInProfiles
        .filter((p) => p.profile) // Ensure profile exists
        .map((p) => ({
          userId: p.user.id,
          profile: p.profile,
          questionnaire: questionnaireMap.get(p.user.id) || null,
        }));

      // Calculate user statistics
      const maleUsers = userDataList.filter((u) => u.profile.gender === "male");
      const femaleUsers = userDataList.filter((u) => u.profile.gender === "female");
      
      const calcAvg = (arr: number[]) => arr.length > 0 ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;
      
      const maleHeights = maleUsers.map((u) => u.profile.height).filter((h): h is number => h !== null && h !== undefined);
      const femaleHeights = femaleUsers.map((u) => u.profile.height).filter((h): h is number => h !== null && h !== undefined);
      const maleWeights = maleUsers.map((u) => u.profile.weight).filter((w): w is number => w !== null && w !== undefined);
      const femaleWeights = femaleUsers.map((u) => u.profile.weight).filter((w): w is number => w !== null && w !== undefined);
      
      const malePreferHeightMin = maleUsers.map((u) => u.profile.preferHeightMin).filter((h): h is number => h !== null && h !== undefined);
      const malePreferHeightMax = maleUsers.map((u) => u.profile.preferHeightMax).filter((h): h is number => h !== null && h !== undefined);
      const femalePreferHeightMin = femaleUsers.map((u) => u.profile.preferHeightMin).filter((h): h is number => h !== null && h !== undefined);
      const femalePreferHeightMax = femaleUsers.map((u) => u.profile.preferHeightMax).filter((h): h is number => h !== null && h !== undefined);

      const userStats = {
        maleCount: maleUsers.length,
        femaleCount: femaleUsers.length,
        maleAvgHeight: Math.round(calcAvg(maleHeights)),
        femaleAvgHeight: Math.round(calcAvg(femaleHeights)),
        maleAvgWeight: Math.round(calcAvg(maleWeights)),
        femaleAvgWeight: Math.round(calcAvg(femaleWeights)),
        malePreferHeightMinAvg: Math.round(calcAvg(malePreferHeightMin)),
        malePreferHeightMaxAvg: Math.round(calcAvg(malePreferHeightMax)),
        femalePreferHeightMinAvg: Math.round(calcAvg(femalePreferHeightMin)),
        femalePreferHeightMaxAvg: Math.round(calcAvg(femalePreferHeightMax)),
      };

      // 按学校统计
      const schoolStats: Record<string, { total: number; male: number; female: number }> = {};
      userDataList.forEach((u) => {
        const school = u.profile.school || "未知学校";
        if (!schoolStats[school]) {
          schoolStats[school] = { total: 0, male: 0, female: 0 };
        }
        schoolStats[school].total++;
        if (u.profile.gender === "male") {
          schoolStats[school].male++;
        } else if (u.profile.gender === "female") {
          schoolStats[school].female++;
        }
      });

      // Generate preview（传入当前周期ID启用冷却期）
      console.log("[previewMatching] Generating preview for", userDataList.length, "users");
      let preview;
      try {
        preview = await generateMatchPreview(userDataList, cycle.id);
        console.log("[previewMatching] Preview generated:", preview ? "success" : "null", "Stats:", preview?.stats);
      } catch (error) {
        console.error("[previewMatching] generateMatchPreview failed:", error);
        preview = {
          matches: [],
          unmatched: [],
          stats: {
            totalUsers: userDataList.length,
            matchCount: 0,
            averageScore: 0,
            highScoreCount: 0,
          },
          potentialMatches: [],
        };
      }
      
      // Analyze quality
      const analysis = analyzeMatchQuality(preview?.matches || []);

      const result = {
        preview: {
          cycleId: cycle.id,
          weekLabel: cycle.weekLabel,
          totalUsers: preview?.stats?.totalUsers ?? userDataList.length,
          expectedMatches: preview?.stats?.matchCount ?? 0,
          averageScore: preview?.stats?.averageScore ?? 0,
          highScoreMatches: preview?.stats?.highScoreCount ?? 0,
          potentialMatches: preview?.potentialMatches ?? [],
          userStats,
          schoolStats,
        },
        analysis,
        sampleMatches: (preview?.matches || []).slice(0, 5).map((m) => ({
          score: m?.overallScore ?? 0,
          personalityScore: m?.personalityScore ?? 0,
          interestScore: m?.interestScore ?? 0,
          mbtiScore: m?.mbtiScore ?? 0,
          sharedInterests: m?.sharedInterests ?? [],
          matchReason: (m?.matchReason ?? "").substring(0, 100) + "...",
        })),
      };
      const totalTime = Date.now() - startTime;
      console.log(`[previewMatching] 总耗时: ${totalTime}ms`);
      console.log("[previewMatching] Returning result:", JSON.stringify(result, null, 2));
      return result;
    }),

    // Admin: analyze match quality for a completed cycle
    analyzeCycle: protectedProcedure
      .input(z.object({ cycleId: z.number() }))
      .query(async ({ input, ctx }) => {
        if (ctx.user.role !== "admin") {
          throw new TRPCError({ code: "FORBIDDEN", message: "仅管理员可分析匹配" });
        }

        if (SHOWCASE_MODE) return SHOWCASE_ADMIN_CYCLE_ANALYSIS;

        // Get match results for the cycle
        const results = await getMatchResultsForCycle(input.cycleId);
        
        if (results.length === 0) {
          return {
            analysis: null,
            message: "该周期暂无匹配结果",
          };
        }

        // Convert to MatchScore format
        const matchScores = results.map((r) => ({
          userAId: r.userAId,
          userBId: r.userBId,
          overallScore: r.compatibilityScore || 0,
          personalityScore: 0, // Historical data may not have this
          interestScore: 0,
          mbtiScore: 0,
          sharedInterests: r.sharedInterests || [],
          matchReason: r.matchReason || "",
        }));

        const analysis = analyzeMatchQuality(matchScores);
        const report = generateMatchReport(analysis);

        return {
          analysis,
          report,
          rawData: matchScores,
        };
      }),

    // Admin: get detailed preview for specific users
    previewUserMatching: protectedProcedure
      .input(z.object({ userId: z.number() }))
      .query(async ({ input, ctx }) => {
        if (ctx.user.role !== "admin") {
          throw new TRPCError({ code: "FORBIDDEN", message: "仅管理员可查看" });
        }

        if (SHOWCASE_MODE) {
          return { ...SHOWCASE_ADMIN_USER_PREVIEW, userId: input.userId };
        }

        const cycle = await getCurrentCycle();
        if (!cycle) throw new TRPCError({ code: "NOT_FOUND", message: "没有活跃的匹配周期" });

        // Get all opt-ins
        const optIns = await getOptInsForCycle(cycle.id);
        const userIds = optIns.map((o) => o.userId);

        if (!userIds.includes(input.userId)) {
          throw new TRPCError({ code: "NOT_FOUND", message: "该用户未报名本周匹配" });
        }

        // Get target user data
        const targetProfile = await getProfileByUserId(input.userId);
        const targetQuestionnaire = await getQuestionnaireByUserId(input.userId);
        
        if (!targetProfile) {
          throw new TRPCError({ code: "NOT_FOUND", message: "用户资料不存在" });
        }

        const targetUser: UserMatchData = {
          userId: input.userId,
          profile: targetProfile,
          questionnaire: targetQuestionnaire || null,
        };

        // Get all other opted-in users
        const otherUserIds = userIds.filter((id) => id !== input.userId);
        const profiles = await getActiveProfiles();
        const questionnaires = await getQuestionnairesByUserIds(otherUserIds);
        const questionnaireMap = new Map(questionnaires.map((q) => [q.userId, q]));

        // Calculate scores with all candidates
        const candidateScores = [];
        for (const profile of profiles) {
          if (profile.user.id === input.userId) continue;
          if (!otherUserIds.includes(profile.user.id)) continue;

          const candidate: UserMatchData = {
            userId: profile.user.id,
            profile: profile.profile,
            questionnaire: questionnaireMap.get(profile.user.id) || null,
          };

          const score = calculateMatchScore(targetUser, candidate);
          candidateScores.push({
            userId: profile.user.id,
            displayName: profile.profile.displayName || `用户${profile.user.id}`,
            gender: profile.profile.gender,
            mbti: profile.profile.mbti,
            score: score.overallScore,
            personalityScore: score.personalityScore,
            interestScore: score.interestScore,
            mbtiScore: score.mbtiScore,
            sharedInterests: score.sharedInterests,
          });
        }

        // Sort by score
        candidateScores.sort((a, b) => b.score - a.score);

        return {
          userId: input.userId,
          displayName: targetProfile.displayName || `用户${input.userId}`,
          totalCandidates: candidateScores.length,
          topMatches: candidateScores.slice(0, 10),
          scoreDistribution: {
            "90-100": candidateScores.filter((c) => c.score >= 90).length,
            "80-89": candidateScores.filter((c) => c.score >= 80 && c.score < 90).length,
            "70-79": candidateScores.filter((c) => c.score >= 70 && c.score < 80).length,
            "60-69": candidateScores.filter((c) => c.score >= 60 && c.score < 70).length,
            "<60": candidateScores.filter((c) => c.score < 60).length,
          },
        };
      }),
  }),

  // ── Shoot Your Shot ──────────────────────────────────────────────────────────
  shootYourShot: router({
    getMyShoots: protectedProcedure.query(async ({ ctx }) => {
      return getShootYourShotsForUser(ctx.user.id);
    }),
    searchByWechatOrEmail: protectedProcedure
      .input(z.object({ identifier: z.string().min(1) }))
      .mutation(async ({ input, ctx }) => {
        const result = await getUserByWechatOrEmail(input.identifier);
        
        // 如果找到了用户且不是用户自己，返回用户信息
        if (result && result.user.id !== ctx.user.id) {
          return { 
            id: result.user.id, 
            displayName: result.profile?.displayName ?? result.user.name ?? "匿名用户", 
            grade: result.profile?.grade ?? "", 
            major: result.profile?.major ?? "",
            source: result.source,
            wechatId: result.profile?.wechatId,
            email: result.user.email,
            isRegistered: true,
          };
        }
        
        // 如果未找到用户，返回标识符信息（允许选择未注册用户）
        return {
          id: null,
          displayName: input.identifier,
          grade: "",
          major: "",
          source: input.identifier.includes("@") ? "email" : "wechatId",
          wechatId: input.identifier.includes("@") ? null : input.identifier,
          email: input.identifier.includes("@") ? input.identifier : null,
          isRegistered: false,
        };
      }),
    remove: protectedProcedure
      .input(z.object({ shootId: z.number() }))
      .mutation(async ({ input, ctx }) => {
        const { and, eq } = await import("drizzle-orm");
        const { shootYourShots } = await import("../drizzle/schema");
        const { drizzle } = await import("drizzle-orm/mysql2");
        const db2 = drizzle(process.env.DATABASE_URL!);
        // 通过 shootId 删除，支持删除任何 shoot（包括未注册用户）
        await db2.delete(shootYourShots).where(and(eq(shootYourShots.id, input.shootId), eq(shootYourShots.fromUserId, ctx.user.id)));
        return { success: true };
      }),

    shoot: protectedProcedure
      .input(z.object({ 
        targetUserId: z.number().optional(),
        targetIdentifier: z.string().optional(),
        sendEmail: z.boolean().default(false),
      }))
      .mutation(async ({ input, ctx }) => {
        // 验证参数
        if (!input.targetUserId && !input.targetIdentifier) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "请提供目标用户ID或标识符" });
        }
        
        // 检查是否对自己操作
        if (input.targetUserId === ctx.user.id) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "不能对自己 Shoot Your Shot" });
        }

        const cycle = await getCurrentCycle();
        if (!cycle) {
          throw new TRPCError({ code: "NOT_FOUND", message: "当前没有开放的匹配周期" });
        }

        // 检查当前周期内是否已对该目标表白过（同一周期内不能重复表白同一人）
        if (input.targetUserId) {
          const existing = await getShootYourShot(ctx.user.id, input.targetUserId, cycle.id);
          if (existing) {
            throw new TRPCError({ code: "CONFLICT", message: "您本周已经对该用户表白过了，不能重复表白" });
          }
        }
        
        // 检查当前周期内是否已对该标识符表白过
        if (input.targetIdentifier) {
          const { getShootYourShotByIdentifier } = await import("./db");
          const existing = await getShootYourShotByIdentifier(ctx.user.id, input.targetIdentifier, cycle.id);
          if (existing) {
            throw new TRPCError({ code: "CONFLICT", message: "您本周已经向该用户表白过了，不能重复表白" });
          }
        }

        await createShootYourShot(
          ctx.user.id, 
          input.targetUserId ?? null, 
          cycle.id, 
          input.targetIdentifier
        );

        // 根据用户选择发送暗恋通知邮件（一个周期内对同一目标只能发送一次）
        if (input.sendEmail) {
          try {
            // 检查邮件发送频率限制（每分钟最多3次）
            const rateCheck = await checkEmailRateLimit(
              ctx.user.id,
              ctx.ip,
              'shoot_your_shot',
              3
            );

            if (!rateCheck.allowed) {
              console.log(`[ShootYourShot] Rate limit exceeded for user ${ctx.user.id}, skipping email`);
              // 频率限制不阻断主业务流程，只记录日志
            } else {
              // 检查本周期是否已发送过邮件给该目标
              const hasSent = await hasSentEmailThisCycle(
                ctx.user.id,
                input.targetUserId ?? null,
                input.targetIdentifier ?? null,
                "shoot_your_shot",
                cycle.id
              );
              
              if (hasSent) {
                console.log(`[ShootYourShot] Email already sent to this target in this cycle, skipping`);
              } else {
                let emailToSend: string | null = null;
                
                if (input.targetUserId) {
                  // 已注册用户：获取邮箱
                  const targetUser = await getUserById(input.targetUserId);
                  if (targetUser?.email) {
                    emailToSend = targetUser.email;
                  }
                }
                
                // 如果用户没有绑定邮箱，但搜索时使用的是邮箱格式，则使用搜索时的邮箱
                if (!emailToSend && input.targetIdentifier?.includes("@")) {
                  emailToSend = input.targetIdentifier;
                }
                
                if (emailToSend) {
                  await sendSecretAdmirerEmail(emailToSend, ctx.user.id);
                  await logEmailSend(ctx.user.id, input.targetUserId ?? null, input.targetIdentifier ?? null, "shoot_your_shot", cycle.id);
                  console.log(`[ShootYourShot] Sent secret admirer email to ${emailToSend}`);
                } else {
                  console.log(`[ShootYourShot] No email available for target, skipping email send`);
                }
              }
            }
          } catch (emailError) {
            // 邮件发送失败不影响主业务流程，仅记录日志
            console.error("[ShootYourShot] Failed to send email:", emailError);
          }
        } else {
          // 即使不发送邮件，也记录一次 "未发送" 记录，防止用户先不勾选，撤回后再勾选发送
          // 但这会阻止用户之后发送邮件，所以需要权衡
          // 当前策略：不记录，允许用户之后重新表白并勾选发送邮件
        }
        
        return { 
          success: true,
          message: "已秘密表达心意！"
        };
      }),

    getActiveUsers: protectedProcedure.query(async ({ ctx }) => {
      const profiles = await getActiveProfiles();
      // Return anonymized list (no names, just IDs and basic info)
      return profiles
        .filter((p) => p.user.id !== ctx.user.id)
        .map((p) => ({
          userId: p.user.id,
          grade: p.profile.grade,
          mbti: p.profile.mbti,
          interestTags: p.profile.interestTags,
          valueTags: p.profile.valueTags,
        }));
    }),
  }),

  // ── Play Cupid ───────────────────────────────────────────────────────────────
  playCupid: router({
    getMyCupids: protectedProcedure.query(async ({ ctx }) => {
      return getPlayCupidsForUser(ctx.user.id);
    }),

    // 通过微信号或邮箱搜索用户
    searchUsers: protectedProcedure
      .input(z.object({ 
        identifierA: z.string().min(1),
        identifierB: z.string().min(1),
      }))
      .mutation(async ({ input, ctx }) => {
        const resultA = await getUserByWechatOrEmail(input.identifierA);
        const resultB = await getUserByWechatOrEmail(input.identifierB);

        // 检查是否同一个人
        if (resultA?.user.id === resultB?.user.id && resultA?.user.id) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "不能为同一个人推荐" });
        }
        
        // 检查是否推荐自己
        if (resultA?.user.id === ctx.user.id || resultB?.user.id === ctx.user.id) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "不能推荐自己" });
        }

        return {
          userA: resultA ? {
            id: resultA.user.id,
            displayName: resultA.profile?.displayName ?? resultA.user.name ?? "匿名用户",
            grade: resultA.profile?.grade ?? "",
            major: resultA.profile?.major ?? "",
            wechatId: resultA.profile?.wechatId,
            email: resultA.user.email,
            source: resultA.source,
            isRegistered: true,
          } : {
            id: null,
            displayName: input.identifierA,
            grade: "",
            major: "",
            wechatId: input.identifierA.includes("@") ? null : input.identifierA,
            email: input.identifierA.includes("@") ? input.identifierA : null,
            source: input.identifierA.includes("@") ? "email" : "wechatId",
            isRegistered: false,
          },
          userB: resultB ? {
            id: resultB.user.id,
            displayName: resultB.profile?.displayName ?? resultB.user.name ?? "匿名用户",
            grade: resultB.profile?.grade ?? "",
            major: resultB.profile?.major ?? "",
            wechatId: resultB.profile?.wechatId,
            email: resultB.user.email,
            source: resultB.source,
            isRegistered: true,
          } : {
            id: null,
            displayName: input.identifierB,
            grade: "",
            major: "",
            wechatId: input.identifierB.includes("@") ? null : input.identifierB,
            email: input.identifierB.includes("@") ? input.identifierB : null,
            source: input.identifierB.includes("@") ? "email" : "wechatId",
            isRegistered: false,
          },
        };
      }),

    recommend: protectedProcedure
      .input(
        z.object({
          userAId: z.number().optional(),
          userBId: z.number().optional(),
          userAIdentifier: z.string().optional(),
          userBIdentifier: z.string().optional(),
          message: z.string().max(200).optional(),
          sendEmail: z.boolean().default(false),
        })
      )
      .mutation(async ({ input, ctx }) => {
        // 验证至少有一个标识方式
        if (!input.userAId && !input.userAIdentifier) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "请提供用户A的信息" });
        }
        if (!input.userBId && !input.userBIdentifier) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "请提供用户B的信息" });
        }
        
        // 检查是否同一个人
        if (input.userAId && input.userBId && input.userAId === input.userBId) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "不能推荐同一个人" });
        }
        
        // 检查是否推荐自己（对已注册用户）
        if (input.userAId === ctx.user.id || input.userBId === ctx.user.id) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "不能推荐自己" });
        }

        const cycle = await getCurrentCycle();
        if (!cycle) {
          throw new TRPCError({ code: "NOT_FOUND", message: "当前没有开放的匹配周期" });
        }

        // 导入 getExistingCupid
        const { getExistingCupid: getExistingCupidEnhanced } = await import("./db");
        
        // 检查当前周期内是否已为这两人牵线过（同一周期内不能重复推荐相同两人）
        const existing = await getExistingCupidEnhanced(
          ctx.user.id, 
          input.userAId ?? null, 
          input.userBId ?? null,
          input.userAIdentifier ?? null,
          input.userBIdentifier ?? null,
          cycle.id
        );
        if (existing) {
          throw new TRPCError({ code: "CONFLICT", message: "你已经为这两人推荐过了" });
        }

        // 判断是否完全注册
        const isFullyRegistered = !!(input.userAId && input.userBId);
        
        await createPlayCupid({
          cupidUserId: ctx.user.id,
          userAId: input.userAId != null ? input.userAId : null,
          userBId: input.userBId != null ? input.userBId : null,
          userAIdentifier: input.userAIdentifier || null,
          userBIdentifier: input.userBIdentifier || null,
          message: input.message || null,
          cycleId: cycle.id,
          status: isFullyRegistered ? "pending" : "unregistered",
        });

        // 根据用户选择发送牵线通知邮件（一个周期内对同一目标只能发送一次）
        if (input.sendEmail) {
          try {
            // 检查邮件发送频率限制（每分钟最多3次）
            const rateCheck = await checkEmailRateLimit(
              ctx.user.id,
              ctx.ip,
              'cupid',
              3
            );

            if (!rateCheck.allowed) {
              console.log(`[PlayCupid] Rate limit exceeded for user ${ctx.user.id}, skipping email`);
              // 频率限制不阻断主业务流程，只记录日志
            } else {
              const { getUserByWechatOrEmail } = await import("./db");

              // 给用户A发送邮件（检查是否已发送过）
              const hasSentToA = await hasSentEmailThisCycle(
                ctx.user.id,
                input.userAId ?? null,
                input.userAIdentifier ?? null,
                "play_cupid_a",
                cycle.id
              );
              
              // 给用户A发送邮件
              if (hasSentToA) {
                console.log(`[PlayCupid] Email already sent to userA in this cycle, skipping`);
              } else {
                let emailToSendA: string | null = null;
                
                if (input.userAId) {
                  const userA = await getUserById(input.userAId);
                  if (userA?.email) {
                    emailToSendA = userA.email;
                  }
                }
                
                // 如果用户没有绑定邮箱，但搜索时使用的是邮箱格式，则使用搜索时的邮箱
                if (!emailToSendA && input.userAIdentifier?.includes("@")) {
                  emailToSendA = input.userAIdentifier;
                }
                
                if (emailToSendA) {
                  await sendCupidMatchEmail(emailToSendA, ctx.user.id);
                  await logEmailSend(ctx.user.id, input.userAId ?? null, input.userAIdentifier ?? null, "play_cupid_a", cycle.id);
                  console.log(`[PlayCupid] Sent match email to userA ${emailToSendA}`);
                } else {
                  console.log(`[PlayCupid] No email available for userA, skipping email send`);
                }
              }

              // 给用户B发送邮件（检查是否已发送过）
              const hasSentToB = await hasSentEmailThisCycle(
                ctx.user.id,
                input.userBId ?? null,
                input.userBIdentifier ?? null,
                "play_cupid_b",
                cycle.id
              );
              
              if (hasSentToB) {
                console.log(`[PlayCupid] Email already sent to userB in this cycle, skipping`);
              } else {
                let emailToSendB: string | null = null;
                
                if (input.userBId) {
                  const userB = await getUserById(input.userBId);
                  if (userB?.email) {
                    emailToSendB = userB.email;
                  }
                }
                
                // 如果用户没有绑定邮箱，但搜索时使用的是邮箱格式，则使用搜索时的邮箱
                if (!emailToSendB && input.userBIdentifier?.includes("@")) {
                  emailToSendB = input.userBIdentifier;
                }
                
                if (emailToSendB) {
                  await sendCupidMatchEmail(emailToSendB, ctx.user.id);
                  await logEmailSend(ctx.user.id, input.userBId ?? null, input.userBIdentifier ?? null, "play_cupid_b", cycle.id);
                  console.log(`[PlayCupid] Sent match email to userB ${emailToSendB}`);
                } else {
                  console.log(`[PlayCupid] No email available for userB, skipping email send`);
                }
              }
            }
          } catch (emailError) {
            // 邮件发送失败不影响主业务流程，仅记录日志
            console.error("[PlayCupid] Failed to send email:", emailError);
          }
        }

        return { 
          success: true,
          message: "推荐成功！已为两位朋友增加匹配权重。"
        };
      }),

    // 撤回 Cupid 推荐
    remove: protectedProcedure
      .input(z.object({ cupidId: z.number() }))
      .mutation(async ({ input, ctx }) => {
        await deletePlayCupid(input.cupidId, ctx.user.id);
        return { success: true };
      }),
  }),

  // ── Reports ───────────────────────────────────────────────────────────────────
  report: router({
    submit: protectedProcedure
      .input(
        z.object({
          reportedUserId: z.number(),
          reason: z.enum(["harassment", "fake_profile", "inappropriate_content", "spam", "other"]),
          description: z.string().max(500).optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        if (input.reportedUserId === ctx.user.id) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "不能举报自己" });
        }

        await createReport({
          reporterUserId: ctx.user.id,
          reportedUserId: input.reportedUserId,
          reason: input.reason,
          description: input.description,
        });

        await notifyOwner({
          title: "新举报待处理",
          content: `用户 ${ctx.user.id} 举报了用户 ${input.reportedUserId}，原因：${input.reason}`,
        });

        return { success: true };
      }),
  }),

  // ── Admin ─────────────────────────────────────────────────────────────────────
  admin: router({
    getStats: protectedProcedure.query(async ({ ctx }) => {
      if (ctx.user.role !== "admin") throw new TRPCError({ code: "FORBIDDEN" });
      if (SHOWCASE_MODE) return SHOWCASE_ADMIN_STATS;
      return getStats();
    }),

    getPendingCards: protectedProcedure.query(async ({ ctx }) => {
      console.log("[Admin] getPendingCards called, user:", ctx.user?.email, "role:", ctx.user?.role);
      if (ctx.user.role !== "admin") {
        console.warn("[Admin] Access denied for user:", ctx.user?.email);
        throw new TRPCError({ code: "FORBIDDEN" });
      }
      if (SHOWCASE_MODE) return SHOWCASE_ADMIN_PENDING_CARDS;
      try {
        const cards = await getPendingCampusCards();
        console.log(`[Admin] Found ${cards.length} pending cards`);
        
        // Attach user info and refresh image URL
        const result = await Promise.all(
          cards.map(async (card) => {
            try {
              const user = await getUserById(card.userId);
              // 重新生成 OSS 签名 URL（解决过期问题）
              let freshImageUrl = card.imageUrl;
              if (card.imageKey) {
                try {
                  const { url } = await storageGet(card.imageKey);
                  freshImageUrl = url;
                  console.log(`[Admin] Refreshed URL for card ${card.id}: ${url.substring(0, 50)}...`);
                } catch (e) {
                  console.warn(`[Admin] Failed to refresh image URL for card ${card.id}:`, e);
                }
              }
              return { ...card, user, freshImageUrl };
            } catch (cardError) {
              console.error(`[Admin] Error processing card ${card.id}:`, cardError);
              return { ...card, user: null, freshImageUrl: card.imageUrl };
            }
          })
        );
        return result;
      } catch (error) {
        console.error("[Admin] getPendingCards error:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to fetch pending cards",
        });
      }
    }),

    getRejectedCards: protectedProcedure.query(async ({ ctx }) => {
      if (ctx.user.role !== "admin") throw new TRPCError({ code: "FORBIDDEN" });
      if (SHOWCASE_MODE) return SHOWCASE_ADMIN_REJECTED_CARDS;
      try {
        const cards = await getRejectedCampusCards();
        console.log(`[Admin] Found ${cards.length} rejected cards`);
        
        // Attach user info and refresh image URL
        const result = await Promise.all(
          cards.map(async (card) => {
            try {
              const user = await getUserById(card.userId);
              // 重新生成 OSS 签名 URL（解决过期问题）
              let freshImageUrl = card.imageUrl;
              if (card.imageKey) {
                try {
                  const { url } = await storageGet(card.imageKey);
                  freshImageUrl = url;
                } catch (e) {
                  console.warn(`[Admin] Failed to refresh image URL for card ${card.id}:`, e);
                }
              }
              return { ...card, user, freshImageUrl };
            } catch (cardError) {
              console.error(`[Admin] Error processing card ${card.id}:`, cardError);
              return { ...card, user: null, freshImageUrl: card.imageUrl };
            }
          })
        );
        return result;
      } catch (error) {
        console.error("[Admin] getRejectedCards error:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to fetch rejected cards",
        });
      }
    }),

    reviewCard: protectedProcedure
      .input(
        z.object({
          cardId: z.number(),
          status: z.enum(["approved", "rejected"]),
          reviewNote: z.string().optional(),
          origin: z.string().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "admin") throw new TRPCError({ code: "FORBIDDEN" });
        if (SHOWCASE_MODE) return { success: true };

        await reviewCampusCard(input.cardId, input.status, ctx.user.id, input.reviewNote);

        // Get the card to find the user
        const { getDb } = await import("./db");
        const db = await getDb();
        if (!db) return { success: true };

        const { campusCards } = await import("../drizzle/schema");
        const { eq } = await import("drizzle-orm");
        const cardRows = await db
          .select()
          .from(campusCards)
          .where(eq(campusCards.id, input.cardId))
          .limit(1);
        const card = cardRows[0];
        if (!card) return { success: true };

        if (input.status === "approved") {
          await updateUserStatus(card.userId, "pending_profile");

          // Auto-send magic link to user's email for card_review registrations
          const user = await getUserById(card.userId);
          if (user?.email && user.loginMethod === "card_review") {
            const token = nanoid(48);
            const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days
            await createMagicLink(user.email, token, expiresAt);

            const origin = input.origin || ENV.appUrl;
            const magicUrl = `${origin}/auth/verify?token=${token}`;

            // 发送邮件通知用户（生产环境）
            try {
              const { sendMagicLinkEmail } = await import("./_core/email");
              await sendMagicLinkEmail(user.email, magicUrl);
              console.log(`[Admin] Magic link email sent to ${user.email}`);
            } catch (emailError) {
              console.error(`[Admin] Failed to send email to ${user.email}:`, emailError);
            }

            // 通知管理员
            await notifyOwner({
              title: `✅ 审核通过 - 邮件已发送`,
              content: `用户 ${user.email} 的学生证已审核通过，登录链接已发送至用户邮箱。`,
            });
          }
        }

        return { success: true };
      }),

    getAllReports: protectedProcedure.query(async ({ ctx }) => {
      if (ctx.user.role !== "admin") throw new TRPCError({ code: "FORBIDDEN" });
      if (SHOWCASE_MODE) return SHOWCASE_ADMIN_REPORTS;
      const rpts = await getAllReports();
      const result = await Promise.all(
        rpts.map(async (r) => {
          const reporter = await getUserById(r.reporterUserId);
          const reported = await getUserById(r.reportedUserId);
          return { ...r, reporter, reported };
        })
      );
      return result;
    }),

    reviewReport: protectedProcedure
      .input(
        z.object({
          reportId: z.number(),
          status: z.enum(["reviewed", "resolved"]),
          adminNote: z.string().optional(),
          banUser: z.boolean().default(false),
        })
      )
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "admin") throw new TRPCError({ code: "FORBIDDEN" });
        if (SHOWCASE_MODE) return { success: true };

        await reviewReport(input.reportId, input.status, ctx.user.id, input.adminNote);

        if (input.banUser) {
          const rpts = await getAllReports();
          const report = rpts.find((r) => r.id === input.reportId);
          if (report) {
            await updateUserStatus(report.reportedUserId, "banned");
          }
        }

        return { success: true };
      }),

    getAllUsers: protectedProcedure.query(async ({ ctx }) => {
      if (ctx.user.role !== "admin") throw new TRPCError({ code: "FORBIDDEN" });
      if (SHOWCASE_MODE) return SHOWCASE_ADMIN_USERS;
      return getAllUsers();
    }),

    updateUserStatus: protectedProcedure
      .input(
        z.object({
          userId: z.number(),
          status: z.enum(["pending_email", "pending_card", "pending_profile", "active", "banned"]),
        })
      )
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "admin") throw new TRPCError({ code: "FORBIDDEN" });
        if (SHOWCASE_MODE) return { success: true };
        await updateUserStatus(input.userId, input.status);
        return { success: true };
      }),

    setUserRole: protectedProcedure
      .input(
        z.object({
          userId: z.number(),
          role: z.enum(["user", "admin"]),
        })
      )
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "admin") throw new TRPCError({ code: "FORBIDDEN" });
        if (SHOWCASE_MODE) return { success: true };
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database not available" });
        await db.update(users).set({ role: input.role }).where(eq(users.id, input.userId));
        return { success: true };
      }),

    // Admin: 执行匹配算法（报名截止后调用）
    executeMatching: protectedProcedure
      .input(z.object({ cycleId: z.number() }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "admin") {
          throw new TRPCError({ code: "FORBIDDEN", message: "仅管理员可执行匹配" });
        }

        if (SHOWCASE_MODE) {
          return {
            success: true,
            stats: { totalUsers: 124, matchCount: 62, averageScore: 84, highScoreCount: 38 },
            executionTime: 36,
          };
        }

        const startTime = Date.now();
        console.log(`[admin.executeMatching] 开始执行匹配，周期ID: ${input.cycleId}`);

        // 1. 获取周期信息
        const cycles = await getAllCycles();
        const cycle = cycles.find((c) => c.id === input.cycleId);
        if (!cycle) {
          throw new TRPCError({ code: "NOT_FOUND", message: "周期不存在" });
        }

        // 2. 检查是否已执行过匹配
        const existingResults = await getMatchResultsForCycle(input.cycleId);
        if (existingResults.length > 0) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "该周期已执行过匹配，请勿重复执行" });
        }

        // 3. 获取本期所有报名用户
        const optIns = await getOptInsForCycle(input.cycleId);
        const userIds = optIns.map((o) => o.userId);

        if (userIds.length < 2) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "报名人数不足，无法执行匹配" });
        }

        // 4. 获取用户资料和问卷
        const profiles = await getActiveProfiles();
        const optedInProfiles = profiles.filter((p) => userIds.includes(p.user.id));
        const questionnaires = await getQuestionnairesByUserIds(userIds);
        const questionnaireMap = new Map(questionnaires.map((q) => [q.userId, q]));

        const userDataList: UserMatchData[] = optedInProfiles
          .filter((p) => p.profile)
          .map((p) => ({
            userId: p.user.id,
            profile: p.profile,
            questionnaire: questionnaireMap.get(p.user.id) || null,
          }));

        // 5. 获取 Cupid 推荐
        const cupids = await getCupidsForCycle(input.cycleId);
        const cupidPairs = new Set<string>();
        for (const cupid of cupids) {
          if (cupid.userAId && cupid.userBId && 
              userIds.includes(cupid.userAId) && userIds.includes(cupid.userBId)) {
            const pairKey = [cupid.userAId, cupid.userBId].sort().join("-");
            cupidPairs.add(pairKey);
          }
        }

        // 6. 执行匹配算法
        const aiMatchResult = await executeAIMatching(userDataList, input.cycleId, cupidPairs, 4);

        // 7. 保存匹配结果到数据库
        for (const match of aiMatchResult.matches) {
          await createMatchResult({
            cycleId: input.cycleId,
            userAId: match.userAId,
            userBId: match.userBId,
            matchType: "algorithm",
            compatibilityScore: match.overallScore,
            sharedInterests: match.sharedInterests,
            matchReason: match.matchReason,
          });
        }

        // 8. 更新周期状态为 ready（已计算，等待释放）
        await updateCycle(input.cycleId, { status: "ready" });

        const totalTime = Date.now() - startTime;
        console.log(`[admin.executeMatching] 匹配执行完成，生成 ${aiMatchResult.matches.length} 对匹配，耗时: ${totalTime}ms`);

        return {
          success: true,
          stats: aiMatchResult.stats,
          executionTime: totalTime,
        };
      }),

    // Admin: 释放匹配结果（用户可见）
    releaseResults: protectedProcedure
      .input(z.object({ cycleId: z.number() }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "admin") {
          throw new TRPCError({ code: "FORBIDDEN", message: "仅管理员可释放结果" });
        }

        if (SHOWCASE_MODE) {
          return { success: true, releasedAt: new Date().toISOString(), totalMatches: 62 };
        }

        console.log(`[admin.releaseResults] 释放匹配结果，周期ID: ${input.cycleId}`);

        // 1. 检查周期是否存在
        const cycles = await getAllCycles();
        const cycle = cycles.find((c) => c.id === input.cycleId);
        if (!cycle) {
          throw new TRPCError({ code: "NOT_FOUND", message: "周期不存在" });
        }

        // 2. 检查是否已执行过匹配
        const existingResults = await getMatchResultsForCycle(input.cycleId);
        if (existingResults.length === 0) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "该周期尚未执行匹配，请先执行匹配" });
        }

        // 3. 更新周期状态为 completed（已释放）
        await updateCycle(input.cycleId, { status: "completed" });

        console.log(`[admin.releaseResults] 结果已释放，周期ID: ${input.cycleId}`);

        return {
          success: true,
          releasedAt: new Date().toISOString(),
          totalMatches: existingResults.length,
        };
      }),
  }),

  // ── Announcements (通知公告) ─────────────────────────────────────────────────
  announcement: router({
    // Admin: 创建通知
    create: protectedProcedure
      .input(
        z.object({
          title: z.string().min(1).max(128),
          content: z.string().min(1),
          type: z.enum(["info", "warning", "success"]).optional(),
          expireAt: z.date().nullable().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "admin") {
          throw new TRPCError({ code: "FORBIDDEN" });
        }

        if (SHOWCASE_MODE) {
          return { success: true, announcement: SHOWCASE_ADMIN_ANNOUNCEMENTS[0] };
        }

        // 处理 expireAt: 空字符串或 undefined 转为 null
        let expireAt: Date | null | undefined = input.expireAt;
        if (expireAt === undefined || (typeof expireAt === 'string' && !expireAt)) {
          expireAt = null;
        }

        const announcement = await createAnnouncement({
          title: input.title,
          content: input.content,
          type: input.type,
          expireAt: expireAt,
          createdBy: ctx.user.id,
        });

        return { success: true, announcement };
      }),

    // Admin: 获取所有通知
    list: protectedProcedure.query(async ({ ctx }) => {
      if (ctx.user.role !== "admin") {
        throw new TRPCError({ code: "FORBIDDEN" });
      }

      if (SHOWCASE_MODE) return SHOWCASE_ADMIN_ANNOUNCEMENTS;

      const announcements = await getAllAnnouncements();
      return announcements;
    }),

    // Admin: 停用通知
    deactivate: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "admin") {
          throw new TRPCError({ code: "FORBIDDEN" });
        }

        if (SHOWCASE_MODE) return { success: true };

        await deactivateAnnouncement(input.id);
        return { success: true };
      }),

    // Admin: 删除通知
    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "admin") {
          throw new TRPCError({ code: "FORBIDDEN" });
        }

        if (SHOWCASE_MODE) return { success: true };

        await deleteAnnouncement(input.id);
        return { success: true };
      }),

    // Admin: 更新通知
    update: protectedProcedure
      .input(
        z.object({
          id: z.number(),
          title: z.string().min(1).max(128).optional(),
          content: z.string().min(1).optional(),
          type: z.enum(["info", "warning", "success"]).optional(),
          expireAt: z.date().nullable().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "admin") {
          throw new TRPCError({ code: "FORBIDDEN" });
        }

        if (SHOWCASE_MODE) return { success: true };

        const { id, ...updateData } = input;
        await updateAnnouncement(id, updateData);
        return { success: true };
      }),

    // 用户: 获取未读通知
    getUnread: protectedProcedure.query(async ({ ctx }) => {
      const announcements = await getUnreadAnnouncements(ctx.user.id);
      return announcements;
    }),

    // 用户: 标记已读
    markRead: protectedProcedure
      .input(z.object({ announcementId: z.number() }))
      .mutation(async ({ input, ctx }) => {
        await markAnnouncementRead(ctx.user.id, input.announcementId);
        return { success: true };
      }),

    // 用户: 获取通知历史
    getHistory: protectedProcedure.query(async ({ ctx }) => {
      const history = await getUserAnnouncementHistory(ctx.user.id);
      return history;
    }),
  }),
});

// ═══════════════════════════════════════════════════════════════════════════════
// 量表问卷相似度计算函数
// ═══════════════════════════════════════════════════════════════════════════════

// 计算各维度得分
function calculateDimensionScores(
  scales: Record<string, number>,
  interests: Record<string, string[]>
): { values: number; lifestyle: number; personality: number; interests: number } {
  // Likert 题归一化到 [0,1]: (x-1)/6
  const normalize = (score: number) => (score - 1) / 6;

  // 价值观维度 (Q1-Q5)
  const valuesScores = ['q1', 'q2', 'q3', 'q4', 'q5'].map(id => normalize(scales[id] || 4));
  const valuesScore = valuesScores.reduce((a, b) => a + b, 0) / valuesScores.length;

  // 生活方式维度 (Q6-Q9)
  const lifestyleScores = ['q6', 'q7', 'q8', 'q9'].map(id => normalize(scales[id] || 4));
  const lifestyleScore = lifestyleScores.reduce((a, b) => a + b, 0) / lifestyleScores.length;

  // 人格特征维度 (Q10-Q15)
  const personalityScores = ['q10', 'q11', 'q12', 'q13', 'q14', 'q15'].map(id => normalize(scales[id] || 4));
  const personalityScore = personalityScores.reduce((a, b) => a + b, 0) / personalityScores.length;

  // 兴趣维度（多选题数量归一化）
  const totalInterests = Object.values(interests).flat().length;
  const maxPossibleInterests = 9; // 3组 x 3个选项
  const interestsScore = Math.min(totalInterests / maxPossibleInterests, 1);

  return {
    values: Math.round(valuesScore * 100) / 100,
    lifestyle: Math.round(lifestyleScore * 100) / 100,
    personality: Math.round(personalityScore * 100) / 100,
    interests: Math.round(interestsScore * 100) / 100,
  };
}

// 生成性格描述
function generatePersonalitySummary(
  dimensions: { values: number; lifestyle: number; personality: number; interests: number },
  interests: Record<string, string[]>
): string {
  const parts: string[] = [];

  // 价值观描述
  if (dimensions.values > 0.65) {
    parts.push("你重视长期稳定的关系，对感情认真投入");
  } else if (dimensions.values > 0.5) {
    parts.push("你希望在关系中找到平衡，既重视稳定也珍惜独立");
  } else {
    parts.push("你看重个人空间和自由，享受轻松自在的相处模式");
  }

  // 生活方式描述
  if (dimensions.lifestyle > 0.6) {
    parts.push("，生活节奏活跃，喜欢探索和尝试新事物");
  } else if (dimensions.lifestyle > 0.4) {
    parts.push("，生活规律有序，懂得平衡动静");
  } else {
    parts.push("，偏好安静舒适的生活节奏");
  }

  // 人格特征描述
  if (dimensions.personality > 0.6) {
    parts.push("，性格外向开朗，善于社交和领导");
  } else if (dimensions.personality > 0.4) {
    parts.push("，性格温和友善，能动能静");
  } else {
    parts.push("，性格内敛沉稳，善于思考");
  }

  // 兴趣描述
  const allInterests = Object.values(interests).flat();
  if (allInterests.length > 0) {
    parts.push("。兴趣爱好广泛" + (allInterests.length > 5 ? "，是个多才多艺的人" : "，在喜欢的领域有独特见解"));
  }

  parts.push("。系统将根据这些特征为你匹配契合的伙伴。");

  return parts.join("");
}

// 计算两个用户的兼容性得分
function calculateCompatibilityScore(
  userA: { scales: Record<string, number>; interests: Record<string, string[]> },
  userB: { scales: Record<string, number>; interests: Record<string, string[]> }
): number {
  // 1. 计算各维度相似度 (1 - 平均绝对差/6)
  const valuesSim = 1 - meanAbsDiff(getDimensionScores(userA.scales, 'values'), getDimensionScores(userB.scales, 'values'));
  const lifestyleSim = 1 - meanAbsDiff(getDimensionScores(userA.scales, 'lifestyle'), getDimensionScores(userB.scales, 'lifestyle'));
  const personalitySim = 1 - meanAbsDiff(getDimensionScores(userA.scales, 'personality'), getDimensionScores(userB.scales, 'personality'));

  // 2. 兴趣重合度 (Jaccard Similarity)
  const interestsA = Object.values(userA.interests).flat();
  const interestsB = Object.values(userB.interests).flat();
  const interestsSim = jaccardSimilarity(interestsA, interestsB);

  // 3. 加权计算总分
  const compatibility = 
    0.35 * valuesSim +
    0.25 * lifestyleSim +
    0.25 * personalitySim +
    0.15 * interestsSim;

  return Math.round(compatibility * 100);
}

// 获取某一维度的所有分数
function getDimensionScores(scales: Record<string, number>, dimension: 'values' | 'lifestyle' | 'personality'): number[] {
  const dimensionMap = {
    values: ['q1', 'q2', 'q3', 'q4', 'q5'],
    lifestyle: ['q6', 'q7', 'q8', 'q9'],
    personality: ['q10', 'q11', 'q12', 'q13', 'q14', 'q15'],
  };
  return dimensionMap[dimension].map(id => scales[id] || 4);
}

// 计算平均绝对差（已归一化）
function meanAbsDiff(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length === 0) return 1;
  const sum = a.reduce((acc, val, i) => acc + Math.abs(val - b[i]), 0);
  return (sum / a.length) / 6; // 最大差值为6，归一化到[0,1]
}

// Jaccard 相似度
function jaccardSimilarity(a: string[], b: string[]): number {
  if (a.length === 0 && b.length === 0) return 1;
  const setA = new Set(a);
  const setB = new Set(b);
  const intersection = new Set(Array.from(setA).filter(x => setB.has(x)));
  const union = new Set([...Array.from(setA), ...Array.from(setB)]);
  return intersection.size / union.size;
}

export type AppRouter = typeof appRouter;
