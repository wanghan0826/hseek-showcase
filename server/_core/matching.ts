/**
 * AI Matching Engine - 智能匹配引擎
 * 
 * 核心功能：
 * 1. 多维度相似度计算（性格向量、兴趣标签、MBTI）
 * 2. 用户偏好排序生成
 * 3. 契合度综合评分
 * 4. AI匹配理由生成
 */


import type { UserProfile, Questionnaire } from "../../drizzle/schema";
import { getRecentMatchPartners, getRecentMatchPartnersForUsers } from "../db";
import { callLLM, sanitizeAIReason } from "./llm";

// ═══════════════════════════════════════════════════════════════════════════════
// 类型定义
// ═══════════════════════════════════════════════════════════════════════════════

export interface UserMatchData {
  userId: number;
  profile: UserProfile;
  questionnaire: Questionnaire | null;
}

export interface MatchScore {
  userAId: number;
  userBId: number;
  overallScore: number; // 0-100
  personalityScore: number; // 性格向量相似度 0-100
  interestScore: number; // 兴趣匹配度 0-100
  mbtiScore: number; // MBTI兼容度 0-100
  sharedInterests: string[];
  matchReason: string;
}

export interface PreferenceList {
  userId: number;
  preferences: number[]; // 按优先级排序的用户ID列表
  scores: Map<number, number>; // 用户ID -> 得分
}

// ═══════════════════════════════════════════════════════════════════════════════
// 相似度计算工具函数
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * 计算余弦相似度 - 用于性格向量
 * Cosine Similarity = (A·B) / (||A|| * ||B||)
 */
function cosineSimilarity(vecA: number[], vecB: number[]): number {
  if (vecA.length !== vecB.length || vecA.length === 0) {
    return 0;
  }

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i]! * vecB[i]!;
    normA += vecA[i]! * vecA[i]!;
    normB += vecB[i]! * vecB[i]!;
  }

  if (normA === 0 || normB === 0) return 0;

  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

/**
 * 计算Jaccard相似度 - 用于兴趣标签
 * Jaccard = |A ∩ B| / |A ∪ B|
 */
function jaccardSimilarity(setA: string[], setB: string[]): number {
  if (setA.length === 0 || setB.length === 0) return 0;

  const intersection = new Set(setA.filter((x) => setB.includes(x)));
  const union = new Set([...setA, ...setB]);

  return intersection.size / union.size;
}

/**
 * MBTI兼容性矩阵
 * 基于心理学研究的MBTI类型兼容度
 */
const MBTI_COMPATIBILITY: Record<string, Record<string, number>> = {
  // 分析家 (NT)
  INTJ: { INTP: 0.9, ENTJ: 0.85, ENTP: 0.8, INFJ: 0.75, INFP: 0.7, ENFJ: 0.65, ENFP: 0.6, ISTJ: 0.7, ISFJ: 0.6, ESTJ: 0.75, ESFJ: 0.55, ISTP: 0.8, ISFP: 0.65, ESTP: 0.75, ESFP: 0.6 },
  INTP: { INTJ: 0.9, ENTJ: 0.8, ENTP: 0.9, INFJ: 0.7, INFP: 0.75, ENFJ: 0.6, ENFP: 0.65, ISTJ: 0.75, ISFJ: 0.55, ESTJ: 0.7, ESFJ: 0.5, ISTP: 0.85, ISFP: 0.6, ESTP: 0.8, ESFP: 0.65 },
  ENTJ: { INTJ: 0.85, INTP: 0.8, ENTP: 0.85, INFJ: 0.8, INFP: 0.65, ENFJ: 0.75, ENFP: 0.7, ISTJ: 0.8, ISFJ: 0.65, ESTJ: 0.85, ESFJ: 0.7, ISTP: 0.75, ISFP: 0.6, ESTP: 0.8, ESFP: 0.65 },
  ENTP: { INTJ: 0.8, INTP: 0.9, ENTJ: 0.85, INFJ: 0.7, INFP: 0.7, ENFJ: 0.7, ENFP: 0.75, ISTJ: 0.7, ISFJ: 0.55, ESTJ: 0.75, ESFJ: 0.6, ISTP: 0.8, ISFP: 0.65, ESTP: 0.85, ESFP: 0.75 },
  
  // 外交家 (NF)
  INFJ: { INTJ: 0.75, INTP: 0.7, ENTJ: 0.8, ENTP: 0.7, INFP: 0.9, ENFJ: 0.85, ENFP: 0.8, ISTJ: 0.6, ISFJ: 0.75, ESTJ: 0.65, ESFJ: 0.7, ISTP: 0.65, ISFP: 0.8, ESTP: 0.6, ESFP: 0.7 },
  INFP: { INTJ: 0.7, INTP: 0.75, ENTJ: 0.65, ENTP: 0.7, INFJ: 0.9, ENFJ: 0.75, ENFP: 0.85, ISTJ: 0.55, ISFJ: 0.8, ESTJ: 0.5, ESFJ: 0.65, ISTP: 0.6, ISFP: 0.9, ESTP: 0.55, ESFP: 0.8 },
  ENFJ: { INTJ: 0.65, INTP: 0.6, ENTJ: 0.75, ENTP: 0.7, INFJ: 0.85, INFP: 0.75, ENFP: 0.8, ISTJ: 0.65, ISFJ: 0.8, ESTJ: 0.7, ESFJ: 0.85, ISTP: 0.55, ISFP: 0.7, ESTP: 0.65, ESFP: 0.75 },
  ENFP: { INTJ: 0.6, INTP: 0.65, ENTJ: 0.7, ENTP: 0.75, INFJ: 0.8, INFP: 0.85, ENFJ: 0.8, ISTJ: 0.55, ISFJ: 0.7, ESTJ: 0.6, ESFJ: 0.75, ISTP: 0.6, ISFP: 0.75, ESTP: 0.7, ESFP: 0.85 },
  
  // 守护者 (SJ)
  ISTJ: { INTJ: 0.7, INTP: 0.75, ENTJ: 0.8, ENTP: 0.7, INFJ: 0.6, INFP: 0.55, ENFJ: 0.65, ENFP: 0.55, ISFJ: 0.85, ESTJ: 0.9, ESFJ: 0.8, ISTP: 0.75, ISFP: 0.7, ESTP: 0.8, ESFP: 0.65 },
  ISFJ: { INTJ: 0.6, INTP: 0.55, ENTJ: 0.65, ENTP: 0.55, INFJ: 0.75, INFP: 0.8, ENFJ: 0.8, ENFP: 0.7, ISTJ: 0.85, ESTJ: 0.8, ESFJ: 0.9, ISTP: 0.65, ISFP: 0.85, ESTP: 0.65, ESFP: 0.8 },
  ESTJ: { INTJ: 0.75, INTP: 0.7, ENTJ: 0.85, ENTP: 0.75, INFJ: 0.65, INFP: 0.5, ENFJ: 0.7, ENFP: 0.6, ISTJ: 0.9, ISFJ: 0.8, ESFJ: 0.85, ISTP: 0.75, ISFP: 0.65, ESTP: 0.85, ESFP: 0.7 },
  ESFJ: { INTJ: 0.55, INTP: 0.5, ENTJ: 0.7, ENTP: 0.6, INFJ: 0.7, INFP: 0.65, ENFJ: 0.85, ENFP: 0.75, ISTJ: 0.8, ISFJ: 0.9, ESTJ: 0.85, ISTP: 0.6, ISFP: 0.75, ESTP: 0.7, ESFP: 0.85 },
  
  // 探险家 (SP)
  ISTP: { INTJ: 0.8, INTP: 0.85, ENTJ: 0.75, ENTP: 0.8, INFJ: 0.65, INFP: 0.6, ENFJ: 0.55, ENFP: 0.6, ISTJ: 0.75, ISFJ: 0.65, ESTJ: 0.75, ESFJ: 0.6, ISFP: 0.75, ESTP: 0.9, ESFP: 0.8 },
  ISFP: { INTJ: 0.65, INTP: 0.6, ENTJ: 0.6, ENTP: 0.65, INFJ: 0.8, INFP: 0.9, ENFJ: 0.7, ENFP: 0.75, ISTJ: 0.7, ISFJ: 0.85, ESTJ: 0.65, ESFJ: 0.75, ISTP: 0.75, ESTP: 0.8, ESFP: 0.9 },
  ESTP: { INTJ: 0.75, INTP: 0.8, ENTJ: 0.8, ENTP: 0.85, INFJ: 0.6, INFP: 0.55, ENFJ: 0.65, ENFP: 0.7, ISTJ: 0.8, ISFJ: 0.65, ESTJ: 0.85, ESFJ: 0.7, ISTP: 0.9, ISFP: 0.8, ESFP: 0.85 },
  ESFP: { INTJ: 0.6, INTP: 0.65, ENTJ: 0.65, ENTP: 0.75, INFJ: 0.7, INFP: 0.8, ENFJ: 0.75, ENFP: 0.85, ISTJ: 0.65, ISFJ: 0.8, ESTJ: 0.7, ESFJ: 0.85, ISTP: 0.8, ISFP: 0.9, ESTP: 0.85 },
};

/**
 * 计算MBTI兼容性分数
 */
function calculateMBTICompatibility(mbtiA: string | null, mbtiB: string | null): number {
  if (!mbtiA || !mbtiB) return 50; // 默认中等分数
  
  // 如果任一方选择"不清楚"，返回默认中等分数
  if (mbtiA === "unknown" || mbtiB === "unknown" || mbtiA === "不清楚" || mbtiB === "不清楚") {
    return 50;
  }
  
  const score = MBTI_COMPATIBILITY[mbtiA]?.[mbtiB];
  return score ? Math.round(score * 100) : 50;
}

// ═══════════════════════════════════════════════════════════════════════════════
// 核心匹配计算
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * 计算量表相似度（新18题量表）
 * Compatibility = 0.35×价值观 + 0.25×生活方式 + 0.25×人格 + 0.15×兴趣
 */
function calculateScalesCompatibility(
  scalesA: Record<string, number>,
  scalesB: Record<string, number>,
  interestsA: Record<string, string[]>,
  interestsB: Record<string, string[]>
): { overall: number; values: number; lifestyle: number; personality: number; interests: number } {
  // 计算各维度相似度 (1 - mean(|A-B|)/6)
  const valuesDiff = ['q1', 'q2', 'q3', 'q4', 'q5'].reduce((sum, q) => {
    return sum + Math.abs((scalesA[q] || 4) - (scalesB[q] || 4));
  }, 0) / 5;
  const valuesSim = Math.max(0, 1 - valuesDiff / 6);

  const lifestyleDiff = ['q6', 'q7', 'q8', 'q9'].reduce((sum, q) => {
    return sum + Math.abs((scalesA[q] || 4) - (scalesB[q] || 4));
  }, 0) / 4;
  const lifestyleSim = Math.max(0, 1 - lifestyleDiff / 6);

  const personalityDiff = ['q10', 'q11', 'q12', 'q13', 'q14', 'q15'].reduce((sum, q) => {
    return sum + Math.abs((scalesA[q] || 4) - (scalesB[q] || 4));
  }, 0) / 6;
  const personalitySim = Math.max(0, 1 - personalityDiff / 6);

  // 兴趣Jaccard相似度
  const allInterestsA = Object.values(interestsA || {}).flat();
  const allInterestsB = Object.values(interestsB || {}).flat();
  const interestSim = jaccardSimilarity(allInterestsA, allInterestsB);

  // 加权总分
  const overall = Math.round(
    (0.35 * valuesSim + 0.25 * lifestyleSim + 0.25 * personalitySim + 0.15 * interestSim) * 100
  );

  return {
    overall,
    values: Math.round(valuesSim * 100),
    lifestyle: Math.round(lifestyleSim * 100),
    personality: Math.round(personalitySim * 100),
    interests: Math.round(interestSim * 100),
  };
}

/**
 * 计算两个用户之间的多维度匹配分数（适配新量表）
 */
function calculateMatchScore(userA: UserMatchData, userB: UserMatchData): MatchScore {
  // 获取量表数据
  const scalesA = (userA.questionnaire?.scales as Record<string, number>) || {};
  const scalesB = (userB.questionnaire?.scales as Record<string, number>) || {};
  const interestsA = (userA.questionnaire?.interests as Record<string, string[]>) || {};
  const interestsB = (userB.questionnaire?.interests as Record<string, string[]>) || {};

  let overallScore: number;
  let personalityScore: number;
  let interestScore: number;
  let mbtiScore: number;
  let sharedInterests: string[];

  // 如果有新的量表数据，使用新算法
  if (Object.keys(scalesA).length > 0 && Object.keys(scalesB).length > 0) {
    const compat = calculateScalesCompatibility(scalesA, scalesB, interestsA, interestsB);
    overallScore = compat.overall;
    personalityScore = compat.personality;
    interestScore = compat.interests;
    mbtiScore = calculateMBTICompatibility(userA.profile.mbti, userB.profile.mbti);
    
    const allInterestsA = Object.values(interestsA).flat();
    const allInterestsB = Object.values(interestsB).flat();
    sharedInterests = allInterestsA.filter((tag) => allInterestsB.includes(tag));
  } else {
    // 回退到旧算法（兼容旧数据）
    const vecA = userA.questionnaire?.personalityVector;
    const vecB = userB.questionnaire?.personalityVector;
    
    if (vecA && vecB && vecA.length === vecB.length && vecA.length > 0) {
      const similarity = cosineSimilarity(vecA, vecB);
      personalityScore = Math.round((similarity + 1) * 50);
    } else {
      personalityScore = 50;
    }

    const interestsA_old = (userA.profile.interestTags as string[]) || [];
    const interestsB_old = (userB.profile.interestTags as string[]) || [];
    const interestJaccard = jaccardSimilarity(interestsA_old, interestsB_old);
    interestScore = Math.round(interestJaccard * 100);
    sharedInterests = interestsA_old.filter((tag) => interestsB_old.includes(tag));

    mbtiScore = calculateMBTICompatibility(userA.profile.mbti, userB.profile.mbti);

    overallScore = Math.round(personalityScore * 0.4 + interestScore * 0.35 + mbtiScore * 0.25);
  }

  return {
    userAId: userA.userId,
    userBId: userB.userId,
    overallScore,
    personalityScore,
    interestScore,
    mbtiScore,
    sharedInterests,
    matchReason: "",
  };
}

/**
 * 检查双向性别偏好是否匹配
 * @returns true 如果双方满足对方的匹配偏好
 */
function isGenderPreferenceMatched(
  userA: UserMatchData,
  userB: UserMatchData
): boolean {
  const preferA = userA.profile.preferGender || "any";
  const preferB = userB.profile.preferGender || "any";
  const genderA = userA.profile.gender;
  const genderB = userB.profile.gender;

  // A 的偏好是否满足 B 的性别
  const aPrefersB = preferA === "any" || preferA === genderB;
  
  // B 的偏好是否满足 A 的性别
  const bPrefersA = preferB === "any" || preferB === genderA;

  return aPrefersB && bPrefersA;
}

/**
 * 检查身高偏好是否匹配
 * @returns true 如果双方身高在对方的偏好范围内
 */
function isHeightPreferenceMatched(
  userA: UserMatchData,
  userB: UserMatchData
): boolean {
  const heightA = userA.profile.height;
  const heightB = userB.profile.height;
  
  // 如果任一方没有填写身高，不允许匹配
  if (heightA === null || heightA === undefined || heightB === null || heightB === undefined) {
    return false;
  }
  
  // A 对 B 的身高要求
  const preferHeightMinA = userA.profile.preferHeightMin ?? 150;
  const preferHeightMaxA = userA.profile.preferHeightMax ?? 210;
  const aPrefersB = heightB >= preferHeightMinA && heightB <= preferHeightMaxA;
  
  // B 对 A 的身高要求
  const preferHeightMinB = userB.profile.preferHeightMin ?? 150;
  const preferHeightMaxB = userB.profile.preferHeightMax ?? 210;
  const bPrefersA = heightA >= preferHeightMinB && heightA <= preferHeightMaxB;
  
  return aPrefersB && bPrefersA;
}

/**
 * 检查年龄偏好是否匹配
 * @returns true 如果双方年龄在对方的偏好范围内
 */
function isAgePreferenceMatched(
  userA: UserMatchData,
  userB: UserMatchData
): boolean {
  const ageA = userA.profile.age;
  const ageB = userB.profile.age;
  
  // 如果任一方没有填写年龄，不允许匹配
  if (ageA === null || ageA === undefined || ageB === null || ageB === undefined) {
    return false;
  }
  
  // A 对 B 的年龄要求
  const preferAgeMinA = userA.profile.preferAgeMin ?? 18;
  const preferAgeMaxA = userA.profile.preferAgeMax ?? 99;
  const aPrefersB = ageB >= preferAgeMinA && ageB <= preferAgeMaxA;
  
  // B 对 A 的年龄要求
  const preferAgeMinB = userB.profile.preferAgeMin ?? 18;
  const preferAgeMaxB = userB.profile.preferAgeMax ?? 99;
  const bPrefersA = ageA >= preferAgeMinB && ageA <= preferAgeMaxB;
  
  return aPrefersB && bPrefersA;
}

/**
 * 检查学校匹配偏好是否匹配
 * @returns true 如果双方满足学校匹配偏好
 */
function isSchoolPreferenceMatched(
  userA: UserMatchData,
  userB: UserMatchData
): boolean {
  const schoolA = userA.profile.school;
  const schoolB = userB.profile.school;
  const preferSchoolA = userA.profile.preferSchool ?? "any";
  const preferSchoolB = userB.profile.preferSchool ?? "any";
  
  // 如果任一方没有填写学校，不允许匹配
  if (!schoolA || !schoolB) {
    return false;
  }
  
  const isSameSchool = schoolA === schoolB;
  
  // A 的学校偏好
  if (preferSchoolA === "same_school" && !isSameSchool) return false;
  if (preferSchoolA === "other_school" && isSameSchool) return false;
  
  // B 的学校偏好
  if (preferSchoolB === "same_school" && !isSameSchool) return false;
  if (preferSchoolB === "other_school" && isSameSchool) return false;
  
  return true;
}

/**
 * 检查体重偏好是否匹配
 * @returns true 如果双方体重在对方的偏好范围内
 */
function isWeightPreferenceMatched(
  userA: UserMatchData,
  userB: UserMatchData
): boolean {
  const weightA = userA.profile.weight;
  const weightB = userB.profile.weight;
  
  // 如果任一方没有填写体重，不检查体重偏好（默认通过）
  if (weightA === null || weightA === undefined || weightB === null || weightB === undefined) {
    return true;
  }
  
  // A 对 B 的体重要求
  const preferWeightMinA = userA.profile.preferWeightMin ?? 0;
  const preferWeightMaxA = userA.profile.preferWeightMax ?? 200;
  const aPrefersB = weightB >= preferWeightMinA && weightB <= preferWeightMaxA;
  
  // B 对 A 的体重要求
  const preferWeightMinB = userB.profile.preferWeightMin ?? 0;
  const preferWeightMaxB = userB.profile.preferWeightMax ?? 200;
  const bPrefersA = weightA >= preferWeightMinB && weightA <= preferWeightMaxB;
  
  return aPrefersB && bPrefersA;
}

/**
 * 为单个用户生成偏好排序列表
 * 按照与所有潜在匹配对象的overallScore降序排列
 * @param recentMatchPartners 最近N个周期内匹配过的用户ID集合（冷却期排除）
 */
function generatePreferenceList(
  user: UserMatchData,
  candidates: UserMatchData[],
  recentMatchPartners: Set<number> = new Set()
): PreferenceList {
  const scores = new Map<number, number>();
  const scoredCandidates: { userId: number; score: number }[] = [];

  for (const candidate of candidates) {
    // 跳过自己
    if (candidate.userId === user.userId) continue;
    
    // 冷却期检查：最近N个周期内匹配过则跳过
    if (recentMatchPartners.has(candidate.userId)) continue;
    
    // 双向性别偏好检查：双方必须都满足对方的匹配偏好
    if (!isGenderPreferenceMatched(user, candidate)) continue;
    
    // 身高偏好检查：双方必须都满足对方的身高偏好
    if (!isHeightPreferenceMatched(user, candidate)) continue;
    
    // 年龄偏好检查：双方必须都满足对方的年龄偏好
    if (!isAgePreferenceMatched(user, candidate)) continue;
    
    // 学校偏好检查：双方必须都满足学校匹配偏好
    if (!isSchoolPreferenceMatched(user, candidate)) continue;
    
    // 体重偏好检查：双方必须都满足对方的体重偏好
    if (!isWeightPreferenceMatched(user, candidate)) continue;

    const score = calculateMatchScore(user, candidate);
    scores.set(candidate.userId, score.overallScore);
    scoredCandidates.push({ userId: candidate.userId, score: score.overallScore });
  }

  // 按得分降序排序
  scoredCandidates.sort((a, b) => b.score - a.score);

  return {
    userId: user.userId,
    preferences: scoredCandidates.map((c) => c.userId),
    scores,
  };
}

/**
 * 批量生成所有用户的偏好列表
 * @param recentMatchesMap 每个用户最近N个周期匹配过的对象 Map<userId, Set<partnerId>>
 */
function generateAllPreferenceLists(
  users: UserMatchData[],
  recentMatchesMap: Map<number, Set<number>> = new Map()
): Map<number, PreferenceList> {
  const preferenceLists = new Map<number, PreferenceList>();

  for (const user of users) {
    const recentMatches = recentMatchesMap.get(user.userId) || new Set();
    const prefList = generatePreferenceList(user, users, recentMatches);
    preferenceLists.set(user.userId, prefList);
  }

  return preferenceLists;
}

// ═══════════════════════════════════════════════════════════════════════════════
// AI匹配理由生成
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * 构建 LLM Prompt
 */
function buildMatchReasonPrompt(
  userA: UserMatchData,
  userB: UserMatchData,
  matchScore: MatchScore
): string {
  const gradeMap: Record<string, string> = {
    freshman: "大一",
    sophomore: "大二",
    junior: "大三",
    senior: "大四",
    graduate: "研究生",
    phd: "博士",
  };

  return `你是一位专业的婚恋匹配顾问。请根据以下两位用户的信息，生成一段个性化的匹配推荐理由（100-150字），让用户感受到这份匹配的独特性。

【用户A资料】
- 昵称：${userA.profile.displayName || "未填写"}
- 性别：${userA.profile.gender === "male" ? "男" : "女"}
- 学校：${userA.profile.school || "未填写"}
- 年级：${gradeMap[userA.profile.grade || ""] || userA.profile.grade || "未填写"}
- 专业：${userA.profile.major || "未填写"}
- MBTI：${userA.profile.mbti || "未填写"}
- 兴趣标签：${(userA.profile.interestTags as string[] || []).join("、") || "未填写"}
- 个人简介：${(userA.profile.bio || "").slice(0, 100) || "未填写"}

【用户B资料】
- 昵称：${userB.profile.displayName || "未填写"}
- 性别：${userB.profile.gender === "male" ? "男" : "女"}
- 学校：${userB.profile.school || "未填写"}
- 年级：${gradeMap[userB.profile.grade || ""] || userB.profile.grade || "未填写"}
- 专业：${userB.profile.major || "未填写"}
- MBTI：${userB.profile.mbti || "未填写"}
- 兴趣标签：${(userB.profile.interestTags as string[] || []).join("、") || "未填写"}
- 个人简介：${(userB.profile.bio || "").slice(0, 100) || "未填写"}

【匹配数据】
- 契合度总分：${matchScore.overallScore}/100
- 性格相似度：${matchScore.personalityScore}/100
- 兴趣匹配度：${matchScore.interestScore}/100
- MBTI兼容度：${matchScore.mbtiScore}/100
- 共同兴趣：${matchScore.sharedInterests.join("、") || "无"}

【要求】
1. 语气温馨、真诚，像朋友推荐一样
2. 突出1-2个双方的共同点（兴趣、性格、学校等）
3. 提及具体的契合度分数，增加说服力
4. 结尾给予积极的期待
5. 控制在100-150字以内
6. 不要出现"用户A"、"用户B"这样的称呼，用"你们"、"两位"

请直接返回推荐理由文本，不需要任何解释。`;
}

/**
 * 使用 AI 生成匹配理由
 * 失败时返回 null，调用方应降级到模板
 */
async function generateMatchReasonWithAI(
  userA: UserMatchData,
  userB: UserMatchData,
  matchScore: MatchScore
): Promise<string | null> {
  const prompt = buildMatchReasonPrompt(userA, userB, matchScore);
  
  // 调用 LLM，超时 30 秒
  const result = await callLLM(prompt, 30000);
  
  if (result) {
    return sanitizeAIReason(result);
  }
  
  return null;
}

/**
 * 生成匹配理由（使用固定模板，不调用 AI 以提高性能）
 */
async function generateMatchReason(
  userA: UserMatchData,
  userB: UserMatchData,
  matchScore: MatchScore
): Promise<string> {
  // 直接使用模板生成，不调用 AI
  return generateDefaultMatchReason(matchScore);
}

/**
 * 兴趣标签英文到中文映射
 */
const INTEREST_LABEL_MAP: Record<string, string> = {
  music: "音乐/演出",
  movies: "电影/剧集",
  reading: "阅读",
  sports: "运动/健身",
  gaming: "游戏",
  tech: "科技",
  art: "艺术/创作",
  startup: "创业",
  travel: "旅行/志愿活动",
};

/**
 * 将英文兴趣标签转换为中文
 */
function mapInterestToLabel(interest: string): string {
  return INTEREST_LABEL_MAP[interest] || interest;
}

/**
 * 生成默认匹配理由（当AI生成失败时）
 */
function generateDefaultMatchReason(matchScore: MatchScore): string {
  const reasons: string[] = [];

  if (matchScore.sharedInterests.length > 0) {
    const chineseInterests = matchScore.sharedInterests.slice(0, 2).map(mapInterestToLabel);
    reasons.push(`你们都对${chineseInterests.join("、")}充满热情。`);
  }

  if (matchScore.personalityScore > 75) {
    reasons.push("你们的性格非常契合，思维方式相似。");
  } else if (matchScore.personalityScore > 60) {
    reasons.push("你们的性格互补，可以互相学习成长。");
  }

  if (matchScore.mbtiScore > 75) {
    reasons.push("从心理学角度看，你们是天生一对。");
  }

  if (reasons.length === 0) {
    reasons.push("缘分让你们相遇，探索彼此的可能性吧！");
  }

  return reasons.join("");
}

// ═══════════════════════════════════════════════════════════════════════════════
// 批量匹配处理
// ═══════════════════════════════════════════════════════════════════════════════

export interface BatchMatchResult {
  matches: MatchScore[];
  unmatched: number[];
  stats: {
    totalUsers: number;
    matchCount: number;
    averageScore: number;
    highScoreCount: number; // >= 80分
  };
  // 新增：所有用户的分数矩阵，用于潜在匹配计算（避免重复计算）
  scoreMatrix?: Map<number, Map<number, number>>;
  // 新增：用户的偏好列表
  preferenceLists?: Map<number, PreferenceList>;
}

/**
 * Gale-Shapley 稳定匹配算法
 * 
 * @param men 男性用户ID列表
 * @param women 女性用户ID列表  
 * @param menPrefs 男性偏好列表 Map<manId, [womanId, ...]>
 * @param womenPrefs 女性偏好列表 Map<womanId, [manId, ...]>
 * @returns Map<manId, womanId> 匹配结果
 */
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

/**
 * 执行完整的AI匹配流程
 * @param userDataList 用户数据列表
 * @param currentCycleId 当前周期ID（用于计算冷却期）
 * @param cupidPairs Cupid 推荐的用户对（格式: "userAId-userBId"，已排序）
 * @param cooldownCycles 冷却周期数（默认4个周期）
 * @param isPreview 是否为预览模式（预览时跳过AI生成，使用模板）
 */
async function executeAIMatching(
  userDataList: UserMatchData[],
  currentCycleId: number,
  cupidPairs?: Set<string>,
  cooldownCycles: number = 4,
  isPreview: boolean = false
): Promise<BatchMatchResult> {
  const startTime = Date.now();
  console.log(`[executeAIMatching] 开始匹配，用户数: ${userDataList?.length || 0}, 当前周期: ${currentCycleId}, 冷却期: ${cooldownCycles}个周期, 预览模式: ${isPreview}`);
  
  // 边界情况：用户数量不足
  if (!userDataList || userDataList.length < 2) {
    return {
      matches: [],
      unmatched: userDataList?.map((u) => u.userId) ?? [],
      stats: {
        totalUsers: userDataList?.length ?? 0,
        matchCount: 0,
        averageScore: 0,
        highScoreCount: 0,
      },
    };
  }

  // 1. 分离男性和女性用户
  const men: number[] = [];
  const women: number[] = [];
  const userMap = new Map<number, UserMatchData>();

  for (const user of userDataList) {
    if (!user || !user.userId) continue;
    userMap.set(user.userId, user);
    
    if (user.profile?.gender === "male") {
      men.push(user.userId);
    } else if (user.profile?.gender === "female") {
      women.push(user.userId);
    } else {
      // 非二元性别或其他，根据偏好性别决定放在哪边
      // 这里简化处理：随机分配到两边
      if (Math.random() > 0.5) men.push(user.userId);
      else women.push(user.userId);
    }
  }
  
  console.log(`[executeAIMatching] 性别分布 - 男性: ${men.length}, 女性: ${women.length}`);

  // 边界情况：没有足够的人数进行匹配
  if (men.length === 0 || women.length === 0) {
    return {
      matches: [],
      unmatched: Array.from(userMap.keys()),
      stats: {
        totalUsers: userMap.size,
        matchCount: 0,
        averageScore: 0,
        highScoreCount: 0,
      },
    };
  }

  // 2. 批量查询所有用户最近N个周期内的匹配历史（冷却期）
  const cooldownStartTime = Date.now();
  const userIds = Array.from(userMap.keys());
  const recentMatchesMap = await getRecentMatchPartnersForUsers(userIds, currentCycleId, cooldownCycles);
  console.log(`[executeAIMatching] 批量冷却期查询完成，用户数: ${userIds.length}，耗时: ${Date.now() - cooldownStartTime}ms`);

  // 3. 生成所有用户的偏好列表（已包含双向性别偏好检查和冷却期排除）
  const prefStartTime = Date.now();
  const preferenceLists = generateAllPreferenceLists(
    Array.from(userMap.values()),
    recentMatchesMap
  );
  console.log(`[executeAIMatching] 偏好列表生成完成，耗时: ${Date.now() - prefStartTime}ms`);

  // 3. 构建Gale-Shapley输入（增加 Cupid 权重）
  const menPrefs = new Map<number, number[]>();
  const womenPrefs = new Map<number, number[]>();

  for (const manId of men) {
    const prefList = preferenceLists.get(manId);
    // 只包含女性候选者，并按得分排序
    let validPrefs = prefList?.preferences.filter((id) => women.includes(id)) ?? [];
    
    // 增加 Cupid 权重：如果该候选者是 Cupid 推荐的，提升排名
    if (cupidPairs && validPrefs.length > 0) {
      validPrefs = validPrefs.sort((a, b) => {
        const scoreA = prefList?.scores.get(a) ?? 0;
        const scoreB = prefList?.scores.get(b) ?? 0;
        const pairKeyA = [manId, a].sort().join("-");
        const pairKeyB = [manId, b].sort().join("-");
        const isCupidA = cupidPairs.has(pairKeyA);
        const isCupidB = cupidPairs.has(pairKeyB);
        // Cupid 推荐的用户 +20 分权重
        const weightedA = scoreA + (isCupidA ? 20 : 0);
        const weightedB = scoreB + (isCupidB ? 20 : 0);
        return weightedB - weightedA;
      });
    }
    
    menPrefs.set(manId, validPrefs);
  }

  for (const womanId of women) {
    const prefList = preferenceLists.get(womanId);
    // 只包含男性候选者，并按得分排序
    let validPrefs = prefList?.preferences.filter((id) => men.includes(id)) ?? [];
    
    // 增加 Cupid 权重
    if (cupidPairs && validPrefs.length > 0) {
      validPrefs = validPrefs.sort((a, b) => {
        const scoreA = prefList?.scores.get(a) ?? 0;
        const scoreB = prefList?.scores.get(b) ?? 0;
        const pairKeyA = [womanId, a].sort().join("-");
        const pairKeyB = [womanId, b].sort().join("-");
        const isCupidA = cupidPairs.has(pairKeyA);
        const isCupidB = cupidPairs.has(pairKeyB);
        const weightedA = scoreA + (isCupidA ? 20 : 0);
        const weightedB = scoreB + (isCupidB ? 20 : 0);
        return weightedB - weightedA;
      });
    }
    
    womenPrefs.set(womanId, validPrefs);
  }

  // 4. 执行Gale-Shapley算法
  const gsStartTime = Date.now();
  const matches = galeShapley(men, women, menPrefs, womenPrefs);
  console.log(`[executeAIMatching] Gale-Shapley算法完成，匹配对数: ${matches.size}，耗时: ${Date.now() - gsStartTime}ms`);

  // 5. 计算详细的匹配分数（先生成分数，再批量生成AI理由）
  const matchCandidates: { 
    score: MatchScore; 
    userA: UserMatchData; 
    userB: UserMatchData;
    pairKey: string;
    isCupid: boolean;
  }[] = [];
  
  for (const [manId, womanId] of Array.from(matches.entries())) {
    const userA = userMap.get(manId);
    const userB = userMap.get(womanId);
    
    // 安全检查：确保两个用户都存在
    if (!userA || !userB) {
      console.warn(`[executeAIMatching] Missing user data for match: ${manId} <-> ${womanId}`);
      continue;
    }

    const score = calculateMatchScore(userA, userB);
    const pairKey = [manId, womanId].sort().join("-");
    const isCupid = cupidPairs?.has(pairKey) || false;
    
    // 如果是 Cupid 推荐的对，增加分数
    if (isCupid) {
      score.overallScore = Math.min(100, score.overallScore + 20);
    }
    
    matchCandidates.push({ score, userA, userB, pairKey, isCupid });
  }
  
  // 6. 批量生成匹配理由（预览模式使用模板，正式匹配使用AI）
  console.log(`[executeAIMatching] 开始生成 ${matchCandidates.length} 对匹配的推荐理由...`);
  const reasonStartTime = Date.now();
  
  if (isPreview) {
    // 预览模式：快速使用模板生成
    for (const { score, userA, userB, isCupid } of matchCandidates) {
      if (isCupid) {
        score.matchReason = "你们的朋友觉得你们很合适！" + generateDefaultMatchReason(score);
      } else {
        // 预览时使用模板，不调用AI
        score.matchReason = generateDefaultMatchReason(score);
      }
    }
    console.log(`[executeAIMatching] 预览模式：使用模板快速生成 ${matchCandidates.length} 个理由，耗时: ${Date.now() - reasonStartTime}ms`);
  } else {
    // 正式匹配：使用AI生成（分批并行处理）
    const BATCH_SIZE = 5;
    for (let i = 0; i < matchCandidates.length; i += BATCH_SIZE) {
      const batch = matchCandidates.slice(i, i + BATCH_SIZE);
      
      await Promise.all(
        batch.map(async ({ score, userA, userB, isCupid }) => {
          if (isCupid) {
            // Cupid 推荐使用固定文案
            score.matchReason = "你们的朋友觉得你们很合适！" + generateDefaultMatchReason(score);
          } else {
            // 普通匹配使用 AI 生成
            score.matchReason = await generateMatchReason(userA, userB, score);
          }
        })
      );
      
      console.log(`[executeAIMatching] 已生成 ${Math.min(i + BATCH_SIZE, matchCandidates.length)}/${matchCandidates.length} 个理由`);
    }
    console.log(`[executeAIMatching] 推荐理由生成完成，耗时: ${Date.now() - reasonStartTime}ms`);
  }
  
  // 7. 筛选有效匹配（分数 >= 70）
  const matchResults: MatchScore[] = [];
  const matchedUserIds = new Set<number>();
  const MIN_MATCH_SCORE = 70; // 最低有效匹配分数线
  
  for (const { score, userA, userB } of matchCandidates) {
    if (score.overallScore >= MIN_MATCH_SCORE) {
      matchResults.push(score);
      matchedUserIds.add(userA.userId);
      matchedUserIds.add(userB.userId);
    }
    // 分数 < 70 的不加入匹配结果，这两个用户将进入未匹配列表
  }

  // 8. 找出未匹配的用户
  const allUserIds = userDataList.map((u) => u.userId);
  const unmatched = allUserIds.filter((id) => !matchedUserIds.has(id));

  // 9. 计算统计信息
  const totalScore = matchResults.reduce((sum, m) => sum + m.overallScore, 0);
  const averageScore = matchResults.length > 0 ? Math.round(totalScore / matchResults.length) : 0;
  const highScoreCount = matchResults.filter((m) => m.overallScore >= 80).length;
  
  // 10. 构建分数矩阵（供潜在匹配计算复用，避免重复计算）
  const scoreMatrix = new Map<number, Map<number, number>>();
  for (const user of userDataList) {
    const prefList = preferenceLists.get(user.userId);
    if (prefList) {
      scoreMatrix.set(user.userId, prefList.scores);
    }
  }
  
  const totalTime = Date.now() - startTime;
  console.log(`[executeAIMatching] 匹配完成！有效匹配: ${matchResults.length}/${matches.size}，平均分: ${averageScore}，总耗时: ${totalTime}ms`);

  return {
    matches: matchResults,
    unmatched,
    stats: {
      totalUsers: userDataList.length,
      matchCount: matchResults.length,
      averageScore,
      highScoreCount,
    },
    scoreMatrix,  // 返回分数矩阵，供潜在匹配计算复用
    preferenceLists,  // 返回偏好列表
  };
}

// ═══════════════════════════════════════════════════════════════════════════════
// 匹配预览功能
// ═══════════════════════════════════════════════════════════════════════════════

export interface MatchPreview {
  matches: MatchScore[];
  unmatched: number[];
  stats: BatchMatchResult["stats"];
  potentialMatches: PotentialMatch[];
}

export interface PotentialMatch {
  userAId: number;
  userBId: number;
  userAName: string;
  userBName: string;
  overallScore: number;
  isMutualHighInterest: boolean; // 双方都把对方排在前30%
}

/**
 * 生成匹配预览（不保存结果）
 * 用于管理员在正式匹配前查看预期效果
 * @param userDataList 用户数据列表
 * @param currentCycleId 当前周期ID（用于计算冷却期）
 * @param cupidPairs Cupid 推荐的用户对
 */
async function generateMatchPreview(
  userDataList: UserMatchData[],
  currentCycleId: number,
  cupidPairs?: Set<string>
): Promise<MatchPreview> {
  const startTime = Date.now();
  console.log(`[generateMatchPreview] 开始生成预览，用户数: ${userDataList?.length || 0}, 当前周期: ${currentCycleId}`);
  
  // 边界情况：用户数量不足
  if (!userDataList || userDataList.length < 2) {
    return {
      matches: [],
      unmatched: userDataList?.map((u) => u.userId) ?? [],
      stats: {
        totalUsers: userDataList?.length ?? 0,
        matchCount: 0,
        averageScore: 0,
        highScoreCount: 0,
      },
      potentialMatches: [],
    };
  }

  // 预览模式：传入 isPreview=true，跳过AI生成以提高速度
  const result = await executeAIMatching(userDataList, currentCycleId, cupidPairs, 4, true);
  
  // 计算潜在匹配（高分但未匹配的对）
  // 优化：复用 executeAIMatching 中已经计算好的分数矩阵，避免 O(n²) 重复计算
  const potentialStartTime = Date.now();
  console.log(`[generateMatchPreview] 开始计算潜在匹配...`);
  const potentialMatches: PotentialMatch[] = [];
  const addedPairs = new Set<string>(); // 优化：使用 Set 而不是数组 some() 检查
  const userMap = new Map(userDataList.map((u) => [u.userId, u]));
  const matchedPairs = new Set(
    result.matches.map((m) => [m.userAId, m.userBId].sort().join("-"))
  );
  
  // 直接使用 executeAIMatching 返回的分数矩阵（避免重复计算）
  const scoreMatrix = result.scoreMatrix || new Map<number, Map<number, number>>();
  
  // 找出高分潜在匹配（分数>=75且双方互相排名靠前）
  for (const userA of userDataList) {
    const scoresA = scoreMatrix.get(userA.userId);
    if (!scoresA) continue;
    
    // 获取A的高分候选者（>=75分）
    const highScoresA = Array.from(scoresA.entries())
      .filter(([_, score]) => score >= 75)
      .sort((a, b) => b[1] - a[1]);
    
    for (const [userBId, scoreAB] of highScoresA) {
      // 跳过已匹配的用户对
      const pairKey = [userA.userId, userBId].sort().join("-");
      if (matchedPairs.has(pairKey)) continue;
      
      // 检查B是否也把A排得靠前
      const scoresB = scoreMatrix.get(userBId);
      if (!scoresB) continue;
      
      const scoreBA = scoresB.get(userA.userId);
      if (!scoreBA || scoreBA < 70) continue;
      
      // 检查是否已经是潜在匹配（优化：使用 Set O(1) 而不是数组 some() O(n)）
      if (addedPairs.has(pairKey)) continue;
      addedPairs.add(pairKey);
      
      const userB = userMap.get(userBId);
      if (!userB) continue;
      
      // 计算排名百分比
      const allScoresA = Array.from(scoresA.values()).sort((a, b) => b - a);
      const rankA = allScoresA.indexOf(scoreAB) + 1;
      const top30PercentA = rankA <= Math.ceil(allScoresA.length * 0.3);
      
      const allScoresB = Array.from(scoresB.values()).sort((a, b) => b - a);
      const rankB = allScoresB.indexOf(scoreBA) + 1;
      const top30PercentB = rankB <= Math.ceil(allScoresB.length * 0.3);
      
      const avgScore = Math.round(((scoreAB || 0) + (scoreBA || 0)) / 2);
      potentialMatches.push({
        userAId: userA.userId,
        userBId,
        userAName: userA.profile.displayName || `用户${userA.userId}`,
        userBName: userB.profile.displayName || `用户${userBId}`,
        overallScore: avgScore,
        isMutualHighInterest: top30PercentA && top30PercentB,
      });
    }
  }
  
  // 按分数排序
  potentialMatches.sort((a, b) => b.overallScore - a.overallScore);
  
  const potentialTime = Date.now() - potentialStartTime;
  const totalTime = Date.now() - startTime;
  console.log(`[generateMatchPreview] 潜在匹配计算完成，找到${potentialMatches.length}个，耗时: ${potentialTime}ms`);
  console.log(`[generateMatchPreview] 预览生成完成！总耗时: ${totalTime}ms`);
  
  return {
    ...result,
    potentialMatches: potentialMatches.slice(0, 10), // 只返回前10个
  };
}

// ═══════════════════════════════════════════════════════════════════════════════
// 匹配质量分析
// ═══════════════════════════════════════════════════════════════════════════════

export interface MatchQualityAnalysis {
  overall: {
    totalMatches: number;
    averageScore: number;
    medianScore: number;
    stdDeviation: number;
    highQualityRate: number; // >=80分的比例
  };
  distribution: {
    ranges: string[];
    counts: number[];
  };
  dimensionAnalysis: {
    personality: { average: number; correlation: number };
    interest: { average: number; correlation: number };
    mbti: { average: number; correlation: number };
  };
  insights: string[];
}

/**
 * 分析匹配质量
 */
function analyzeMatchQuality(matches: MatchScore[]): MatchQualityAnalysis {
  // 确保 matches 是数组
  if (!matches || matches.length === 0) {
    return {
      overall: {
        totalMatches: 0,
        averageScore: 0,
        medianScore: 0,
        stdDeviation: 0,
        highQualityRate: 0,
      },
      distribution: { ranges: ["0-59", "60-69", "70-79", "80-89", "90-100"], counts: [0, 0, 0, 0, 0] },
      dimensionAnalysis: {
        personality: { average: 0, correlation: 0 },
        interest: { average: 0, correlation: 0 },
        mbti: { average: 0, correlation: 0 },
      },
      insights: ["暂无匹配数据"],
    };
  }
  
  const scores = matches.map((m) => m.overallScore || 0);
  const personalityScores = matches.map((m) => m.personalityScore || 0);
  const interestScores = matches.map((m) => m.interestScore || 0);
  const mbtiScores = matches.map((m) => m.mbtiScore || 0);
  
  // 基础统计
  const averageScore = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
  const sortedScores = [...scores].sort((a, b) => a - b);
  const medianScore = sortedScores[Math.floor(sortedScores.length / 2)] || 0;
  
  // 标准差
  const variance = scores.reduce((sum, s) => sum + Math.pow(s - averageScore, 2), 0) / scores.length;
  const stdDeviation = Math.round(Math.sqrt(variance));
  
  // 高质量匹配率
  const highQualityCount = scores.filter((s) => s >= 80).length;
  const highQualityRate = Math.round((highQualityCount / scores.length) * 100);
  
  // 分布统计
  const ranges = ["0-59", "60-69", "70-79", "80-89", "90-100"];
  const counts = [
    scores.filter((s) => s < 60).length,
    scores.filter((s) => s >= 60 && s < 70).length,
    scores.filter((s) => s >= 70 && s < 80).length,
    scores.filter((s) => s >= 80 && s < 90).length,
    scores.filter((s) => s >= 90).length,
  ];
  
  // 维度分析
  const avgPersonality = Math.round(personalityScores.reduce((a, b) => a + b, 0) / personalityScores.length);
  const avgInterest = Math.round(interestScores.reduce((a, b) => a + b, 0) / interestScores.length);
  const avgMbti = Math.round(mbtiScores.reduce((a, b) => a + b, 0) / mbtiScores.length);
  
  // 计算各维度与总分的相关性（简化版）
  const calcCorrelation = (x: number[], y: number[]): number => {
    const n = x.length;
    const sumX = x.reduce((a, b) => a + b, 0);
    const sumY = y.reduce((a, b) => a + b, 0);
    const sumXY = x.reduce((sum, xi, i) => sum + xi * y[i]!, 0);
    const sumX2 = x.reduce((sum, xi) => sum + xi * xi, 0);
    const sumY2 = y.reduce((sum, yi) => sum + yi * yi, 0);
    
    const numerator = n * sumXY - sumX * sumY;
    const denominator = Math.sqrt((n * sumX2 - sumX * sumX) * (n * sumY2 - sumY * sumY));
    
    return denominator === 0 ? 0 : Math.round((numerator / denominator) * 100) / 100;
  };
  
  // 生成洞察
  const insights: string[] = [];
  
  if (highQualityRate >= 50) {
    insights.push(`🌟 高质量匹配率 ${highQualityRate}%，整体匹配效果优秀`);
  } else if (highQualityRate >= 30) {
    insights.push(`✅ 高质量匹配率 ${highQualityRate}%，匹配效果良好`);
  } else {
    insights.push(`⚠️ 高质量匹配率仅 ${highQualityRate}%，建议检查用户资料完整度`);
  }
  
  // 找出最强维度
  const dimensions = [
    { name: "性格向量", score: avgPersonality },
    { name: "兴趣标签", score: avgInterest },
    { name: "MBTI", score: avgMbti },
  ];
  dimensions.sort((a, b) => b.score - a.score);
  insights.push(`📊 ${dimensions[0]!.name}是主要匹配驱动力（平均${dimensions[0]!.score}分）`);
  
  // 分布分析
  const lowQualityCount = counts[0]! + counts[1]!;
  if (lowQualityCount > 0) {
    insights.push(`⚡ 有 ${lowQualityCount} 对匹配分数低于70分，可能需要人工复核`);
  }
  
  // 共同兴趣分析
  const avgSharedInterests = matches.reduce((sum, m) => sum + m.sharedInterests.length, 0) / matches.length;
  if (avgSharedInterests >= 2) {
    insights.push(`🎯 平均每对匹配有 ${avgSharedInterests.toFixed(1)} 个共同兴趣`);
  }
  
  return {
    overall: {
      totalMatches: matches.length,
      averageScore,
      medianScore,
      stdDeviation,
      highQualityRate,
    },
    distribution: { ranges, counts },
    dimensionAnalysis: {
      personality: {
        average: avgPersonality,
        correlation: calcCorrelation(personalityScores, scores),
      },
      interest: {
        average: avgInterest,
        correlation: calcCorrelation(interestScores, scores),
      },
      mbti: {
        average: avgMbti,
        correlation: calcCorrelation(mbtiScores, scores),
      },
    },
    insights,
  };
}

/**
 * 生成匹配报告（Markdown格式）
 */
function generateMatchReport(analysis: MatchQualityAnalysis): string {
  const { overall, distribution, dimensionAnalysis, insights } = analysis;
  
  return `# AI匹配质量报告

## 📈 总体概况

| 指标 | 数值 |
|------|------|
| 总匹配数 | ${overall.totalMatches} |
| 平均契合度 | ${overall.averageScore}% |
| 中位数 | ${overall.medianScore}% |
| 标准差 | ${overall.stdDeviation} |
| 高质量匹配率 | ${overall.highQualityRate}% |

## 📊 分数分布

| 分数段 | 数量 |
|--------|------|
${distribution.ranges.map((r, i) => `| ${r} | ${distribution.counts[i]} |`).join("\n")}

## 🔍 维度分析

| 维度 | 平均分 | 与总分相关性 |
|------|--------|-------------|
| 性格向量 | ${dimensionAnalysis.personality.average}% | ${dimensionAnalysis.personality.correlation} |
| 兴趣标签 | ${dimensionAnalysis.interest.average}% | ${dimensionAnalysis.interest.correlation} |
| MBTI兼容 | ${dimensionAnalysis.mbti.average}% | ${dimensionAnalysis.mbti.correlation} |

## 💡 关键洞察

${insights.map((insight) => `- ${insight}`).join("\n")}

---
*报告生成时间: ${new Date().toLocaleString("zh-CN")}*
`;
}

// ═══════════════════════════════════════════════════════════════════════════════
// 导出工具函数
// ═══════════════════════════════════════════════════════════════════════════════

export {
  // 相似度计算
  cosineSimilarity,
  jaccardSimilarity,
  calculateMBTICompatibility,
  
  // 匹配计算
  calculateMatchScore,
  generatePreferenceList,
  generateAllPreferenceLists,
  
  // 匹配理由生成
  generateDefaultMatchReason,
  
  // 算法
  galeShapley,
  executeAIMatching,
  
  // 预览和分析
  generateMatchPreview,
  analyzeMatchQuality,
  generateMatchReport,
};

export default {
  executeAIMatching,
  calculateMatchScore,
  generateMatchPreview,
  analyzeMatchQuality,
};
