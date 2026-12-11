import type {
  Announcement,
  CampusCard,
  MatchCycle,
  MatchOptIn,
  MatchResult,
  Questionnaire,
  Report,
  User,
  UserProfile,
} from "../../drizzle/schema";

export const SHOWCASE_MODE = process.env.SHOWCASE_MODE === "true";
export const SHOWCASE_DEMO_COOKIE = "hseek-showcase-demo-v1";
export const SHOWCASE_ADMIN_COOKIE = "hseek-showcase-admin-v1";
export const SHOWCASE_DEMO_EMAIL = "demo@example.com";
export const SHOWCASE_ADMIN_EMAIL = "admin.demo@example.com";

const createdAt = new Date("2026-03-01T08:00:00+08:00");
const updatedAt = new Date("2026-04-12T20:00:00+08:00");

export const SHOWCASE_DEMO_USER: User = {
  id: 2724,
  openId: `showcase:${SHOWCASE_DEMO_EMAIL}`,
  name: "简历演示访客",
  email: SHOWCASE_DEMO_EMAIL,
  loginMethod: "showcase",
  role: "user",
  accountStatus: "active",
  location: "shenzhen",
  createdAt,
  updatedAt,
  lastSignedIn: updatedAt,
  password: null,
  emailVerified: true,
};

export const SHOWCASE_DEMO_ADMIN: User = {
  id: 9000,
  openId: `showcase:${SHOWCASE_ADMIN_EMAIL}`,
  name: "后台演示管理员",
  email: SHOWCASE_ADMIN_EMAIL,
  loginMethod: "showcase",
  role: "admin",
  accountStatus: "active",
  location: "shenzhen",
  createdAt,
  updatedAt,
  lastSignedIn: updatedAt,
  password: null,
  emailVerified: true,
};

export const SHOWCASE_DEMO_PROFILE: UserProfile = {
  id: 2724,
  userId: SHOWCASE_DEMO_USER.id,
  displayName: "演示访客",
  avatarUrl: null,
  avatarKey: null,
  gender: "male",
  school: "哈尔滨工业大学（深圳）",
  grade: "junior",
  major: "计算机科学与技术",
  mbti: "ENFP",
  valueTags: ["creativity", "growth", "empathy"],
  interestTags: ["music", "movies", "travel", "tech"],
  bio: "这是为简历展示准备的虚构资料，用于体验 Hseek 的完整产品流程。",
  wechatId: "hseek_demo_user",
  preferGender: "any",
  isProfileComplete: true,
  height: 175,
  weight: 65,
  age: 21,
  willingToMeet: "yes",
  preferSchool: "any",
  preferHeightMin: 155,
  preferHeightMax: 190,
  preferWeightMin: 45,
  preferWeightMax: 85,
  preferAgeMin: 19,
  preferAgeMax: 25,
  preferDegree: "any",
  hometown: "广东",
  preferHometown: "no_preference",
  createdAt,
  updatedAt,
};

export const SHOWCASE_DEMO_QUESTIONNAIRE: Questionnaire = {
  id: 2724,
  userId: SHOWCASE_DEMO_USER.id,
  answers: [],
  scales: { q1: 6, q2: 5, q3: 6, q4: 4, q5: 6 },
  interests: {
    activities: ["music", "movies", "travel", "tech"],
    social: ["small_group", "deep_conversation"],
  },
  dimensions: { values: 0.88, lifestyle: 0.82, personality: 0.9, interests: 0.86 },
  personalitySummary: "重视真诚交流，愿意探索新事物，也享受稳定而深入的关系。",
  personalityVector: [0.88, 0.82, 0.9, 0.86],
  completedAt: updatedAt,
  createdAt,
  updatedAt,
};

export const SHOWCASE_DEMO_CYCLE: MatchCycle = {
  id: 101,
  weekLabel: "2026-W14",
  location: "shenzhen",
  optInStartAt: new Date("2026-04-01T00:00:00+08:00"),
  optInEndAt: new Date("2026-04-05T23:59:59+08:00"),
  dropAt: new Date("2026-04-07T21:00:00+08:00"),
  status: "completed",
  createdAt: new Date("2026-04-01T00:00:00+08:00"),
};

export const SHOWCASE_DEMO_OPT_IN: MatchOptIn = {
  id: 2724,
  cycleId: SHOWCASE_DEMO_CYCLE.id,
  userId: SHOWCASE_DEMO_USER.id,
  createdAt: new Date("2026-04-02T19:30:00+08:00"),
};

const partnerProfile: UserProfile = {
  ...SHOWCASE_DEMO_PROFILE,
  id: 2725,
  userId: 2725,
  displayName: "同频同学",
  gender: "female",
  school: "南方科技大学",
  major: "人工智能",
  mbti: "INFJ",
  age: 21,
  height: 165,
  weight: 50,
  hometown: "浙江",
  bio: "喜欢音乐、展览与城市漫步，也对技术如何改善生活充满好奇。",
  wechatId: "hseek_demo_partner",
};

const baseMatch: MatchResult = {
  id: 1001,
  cycleId: SHOWCASE_DEMO_CYCLE.id,
  userAId: SHOWCASE_DEMO_USER.id,
  userBId: partnerProfile.userId,
  matchType: "algorithm",
  matchReason: "你们都看重真诚交流，也共同喜欢音乐、电影和旅行；互补的表达方式让关系既有探索感，也有稳定感。",
  sharedInterests: ["music", "movies", "travel"],
  compatibilityScore: 92,
  userARevealed: true,
  userBRevealed: true,
  createdAt: SHOWCASE_DEMO_CYCLE.dropAt ?? updatedAt,
};

export const SHOWCASE_DEMO_MATCH_RESULT = {
  ...baseMatch,
  myRevealed: true,
  partnerRevealed: true,
  partnerId: partnerProfile.userId,
  partnerProfile,
  commonInterests: baseMatch.sharedInterests,
};

export const SHOWCASE_DEMO_HISTORY = [
  {
    cycleId: SHOWCASE_DEMO_CYCLE.id,
    weekLabel: SHOWCASE_DEMO_CYCLE.weekLabel,
    status: SHOWCASE_DEMO_CYCLE.status,
    dropAt: SHOWCASE_DEMO_CYCLE.dropAt,
    optInAt: SHOWCASE_DEMO_OPT_IN.createdAt,
    hasMatch: true,
    match: SHOWCASE_DEMO_MATCH_RESULT,
    matches: [SHOWCASE_DEMO_MATCH_RESULT],
    matchCount: 1,
  },
];

function makeShowcaseUser(
  id: number,
  name: string,
  accountStatus: User["accountStatus"],
  location: User["location"] = "shenzhen"
): User {
  return {
    id,
    openId: `showcase:user-${id}`,
    name,
    email: `demo.user${id}@example.com`,
    loginMethod: "showcase",
    role: "user",
    accountStatus,
    location,
    createdAt: new Date(createdAt.getTime() + (id - 9100) * 60 * 60 * 1000),
    updatedAt,
    lastSignedIn: updatedAt,
    password: null,
    emailVerified: accountStatus !== "pending_email",
  };
}

const adminDemoUsers = [
  makeShowcaseUser(9101, "测试用户·星河", "active"),
  makeShowcaseUser(9102, "测试用户·山岚", "pending_card"),
  makeShowcaseUser(9103, "测试用户·晴川", "pending_profile"),
  makeShowcaseUser(9104, "测试用户·青禾", "active", "harbin"),
  makeShowcaseUser(9105, "测试用户·云帆", "banned"),
  makeShowcaseUser(9106, "测试用户·知夏", "pending_email", "harbin"),
];

export const SHOWCASE_ADMIN_USERS: User[] = [
  SHOWCASE_DEMO_ADMIN,
  ...adminDemoUsers,
];

export const SHOWCASE_ADMIN_STATS = {
  totalUsers: 2724,
  activeUsers: 2481,
  pendingCards: 3,
  pendingReports: 2,
  totalMatches: 913,
};

export const SHOWCASE_ADMIN_CYCLES: MatchCycle[] = [
  {
    id: 203,
    weekLabel: "2026-W35",
    location: "shenzhen",
    optInStartAt: new Date("2026-08-26T00:00:00+08:00"),
    optInEndAt: new Date("2026-08-30T23:59:59+08:00"),
    dropAt: new Date("2026-09-01T21:00:00+08:00"),
    status: "open",
    createdAt: new Date("2026-08-25T20:00:00+08:00"),
  },
  {
    id: 202,
    weekLabel: "2026-W34",
    location: "harbin",
    optInStartAt: new Date("2026-08-19T00:00:00+08:00"),
    optInEndAt: new Date("2026-08-23T23:59:59+08:00"),
    dropAt: new Date("2026-08-25T21:00:00+08:00"),
    status: "ready",
    createdAt: new Date("2026-08-18T20:00:00+08:00"),
  },
  {
    id: 201,
    weekLabel: "2026-W33",
    location: "shenzhen",
    optInStartAt: new Date("2026-08-12T00:00:00+08:00"),
    optInEndAt: new Date("2026-08-16T23:59:59+08:00"),
    dropAt: new Date("2026-08-18T21:00:00+08:00"),
    status: "completed",
    createdAt: new Date("2026-08-11T20:00:00+08:00"),
  },
];

const campusCardImage = "/showcase-campus-card.svg";
const pendingCardUsers = adminDemoUsers.slice(0, 3);

export const SHOWCASE_ADMIN_PENDING_CARDS: Array<
  CampusCard & { user: User; freshImageUrl: string }
> = pendingCardUsers.map((user, index) => ({
  id: 7001 + index,
  userId: user.id,
  imageUrl: campusCardImage,
  imageKey: `showcase/campus-card-${index + 1}.svg`,
  status: "pending",
  reviewNote: null,
  reviewedBy: null,
  reviewedAt: null,
  submittedAt: new Date(`2026-08-${String(27 - index).padStart(2, "0")}T1${index}:30:00+08:00`),
  user,
  freshImageUrl: campusCardImage,
}));

export const SHOWCASE_ADMIN_REJECTED_CARDS: Array<
  CampusCard & { user: User; freshImageUrl: string }
> = [
  {
    id: 7091,
    userId: adminDemoUsers[5].id,
    imageUrl: campusCardImage,
    imageKey: "showcase/rejected-card.svg",
    status: "rejected",
    reviewNote: "演示数据：图片边缘不完整，请重新上传。",
    reviewedBy: SHOWCASE_DEMO_ADMIN.id,
    reviewedAt: new Date("2026-08-26T14:20:00+08:00"),
    submittedAt: new Date("2026-08-26T12:10:00+08:00"),
    user: adminDemoUsers[5],
    freshImageUrl: campusCardImage,
  },
];

const reports: Report[] = [
  {
    id: 8101,
    reporterUserId: adminDemoUsers[0].id,
    reportedUserId: adminDemoUsers[4].id,
    reason: "spam",
    description: "演示数据：收到多条重复的联系方式请求。",
    status: "pending",
    adminNote: null,
    reviewedBy: null,
    reviewedAt: null,
    createdAt: new Date("2026-08-28T19:10:00+08:00"),
  },
  {
    id: 8102,
    reporterUserId: adminDemoUsers[3].id,
    reportedUserId: adminDemoUsers[1].id,
    reason: "fake_profile",
    description: "演示数据：头像与个人介绍疑似不一致。",
    status: "pending",
    adminNote: null,
    reviewedBy: null,
    reviewedAt: null,
    createdAt: new Date("2026-08-28T16:45:00+08:00"),
  },
  {
    id: 8103,
    reporterUserId: adminDemoUsers[2].id,
    reportedUserId: adminDemoUsers[4].id,
    reason: "other",
    description: "演示数据：误操作提交，已由管理员关闭。",
    status: "resolved",
    adminNote: "已核实，无需进一步处理。",
    reviewedBy: SHOWCASE_DEMO_ADMIN.id,
    reviewedAt: new Date("2026-08-27T11:00:00+08:00"),
    createdAt: new Date("2026-08-27T09:40:00+08:00"),
  },
];

export const SHOWCASE_ADMIN_REPORTS = reports.map((report) => ({
  ...report,
  reporter: adminDemoUsers.find((user) => user.id === report.reporterUserId) ?? null,
  reported: adminDemoUsers.find((user) => user.id === report.reportedUserId) ?? null,
}));

export const SHOWCASE_ADMIN_ANNOUNCEMENTS: Announcement[] = [
  {
    id: 8201,
    title: "本周匹配报名已开启（演示）",
    content: "<p>这是用于简历展示的虚构公告。本周报名窗口已开启，欢迎体验完整流程。</p>",
    type: "success",
    isActive: true,
    expireAt: null,
    createdBy: SHOWCASE_DEMO_ADMIN.id,
    createdAt: new Date("2026-08-27T10:00:00+08:00"),
  },
  {
    id: 8202,
    title: "匹配结果将在周二晚展示（演示）",
    content: "<p>所有内容均为本地测试数据，不会向真实用户发送通知。</p>",
    type: "info",
    isActive: true,
    expireAt: new Date("2026-09-02T00:00:00+08:00"),
    createdBy: SHOWCASE_DEMO_ADMIN.id,
    createdAt: new Date("2026-08-26T18:30:00+08:00"),
  },
  {
    id: 8203,
    title: "资料审核规范更新（演示）",
    content: "<p>请确认校园卡信息清晰，且只保留审核所需内容。</p>",
    type: "warning",
    isActive: false,
    expireAt: null,
    createdBy: SHOWCASE_DEMO_ADMIN.id,
    createdAt: new Date("2026-08-20T09:15:00+08:00"),
  },
];

export const SHOWCASE_ADMIN_MATCHING_PREVIEW = {
  preview: {
    cycleId: 203,
    weekLabel: "2026-W35",
    totalUsers: 124,
    expectedMatches: 62,
    averageScore: 84,
    highScoreMatches: 38,
    potentialMatches: [
      { userAName: "测试用户·星河", userBName: "测试用户·晴川", overallScore: 94, isMutualHighInterest: true },
      { userAName: "测试用户·青禾", userBName: "测试用户·知夏", overallScore: 89, isMutualHighInterest: false },
    ],
    userStats: {
      maleCount: 61,
      femaleCount: 63,
      maleAvgHeight: 176,
      femaleAvgHeight: 164,
      maleAvgWeight: 67,
      femaleAvgWeight: 52,
      malePreferHeightMinAvg: 158,
      malePreferHeightMaxAvg: 174,
      femalePreferHeightMinAvg: 170,
      femalePreferHeightMaxAvg: 185,
    },
    schoolStats: {
      "哈尔滨工业大学（深圳）": { total: 48, male: 25, female: 23 },
      南方科技大学: { total: 41, male: 19, female: 22 },
      深圳大学: { total: 35, male: 17, female: 18 },
    },
  },
  analysis: {
    overall: { totalMatches: 62, averageScore: 84, medianScore: 85, stdDeviation: 7.4, highQualityRate: 61 },
    distribution: { ranges: ["0-59", "60-69", "70-79", "80-89", "90-100"], counts: [1, 3, 20, 24, 14] },
    dimensionAnalysis: {
      personality: { average: 86, correlation: 0.82 },
      interest: { average: 83, correlation: 0.78 },
      mbti: { average: 81, correlation: 0.74 },
    },
    insights: [
      "演示洞察：61% 的候选组合达到 80 分以上。",
      "共同兴趣对高质量匹配的贡献最明显。",
      "学校分布较均衡，跨校匹配占比约 58%。",
    ],
  },
  sampleMatches: [
    { score: 94, personalityScore: 93, interestScore: 96, mbtiScore: 88, sharedInterests: ["音乐", "旅行"], matchReason: "共同兴趣与沟通方式高度契合。" },
    { score: 91, personalityScore: 89, interestScore: 94, mbtiScore: 90, sharedInterests: ["电影", "技术"], matchReason: "价值观接近且生活节奏互补。" },
  ],
};

export const SHOWCASE_ADMIN_CYCLE_ANALYSIS = {
  analysis: SHOWCASE_ADMIN_MATCHING_PREVIEW.analysis,
  report: "# Hseek 演示匹配质量报告\n\n本报告只包含虚构测试数据，用于展示后台分析能力。",
  rawData: SHOWCASE_ADMIN_MATCHING_PREVIEW.sampleMatches,
};

export const SHOWCASE_ADMIN_USER_PREVIEW = {
  userId: 9101,
  displayName: "测试用户·星河",
  totalCandidates: 12,
  topMatches: [
    { userId: 9103, displayName: "测试用户·晴川", gender: "female", mbti: "INFJ", score: 94, personalityScore: 93, interestScore: 96, mbtiScore: 88, sharedInterests: ["音乐", "旅行"] },
    { userId: 9104, displayName: "测试用户·青禾", gender: "female", mbti: "INTJ", score: 89, personalityScore: 91, interestScore: 86, mbtiScore: 87, sharedInterests: ["阅读", "技术"] },
  ],
  scoreDistribution: { "90-100": 2, "80-89": 5, "70-79": 3, "60-69": 2, "<60": 0 },
};
