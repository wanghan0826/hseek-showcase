export const COOKIE_NAME = "app_session_id";
export const ONE_YEAR_MS = 1000 * 60 * 60 * 24 * 365;
export const AXIOS_TIMEOUT_MS = 30_000;
export const UNAUTHED_ERR_MSG = 'Please login (10001)';
export const NOT_ADMIN_ERR_MSG = 'You do not have required permission (10002)';

// 支持的校园邮箱后缀列表
export const CAMPUS_EMAIL_DOMAINS = [
  "@stu.hit.edu.cn",          // 哈尔滨工业大学
  "@mails.tsinghua.edu.cn",   // 清华大学
  "@stu.pku.edu.cn",          // 北京大学
  "@mail.sustech.edu.cn",     // 南方科技大学
  "@mails.szu.edu.cn",        // 深圳大学（2024级及以后）
  "@email.szu.edu.cn",        // 深圳大学（2023级及以前）
] as const;

// 检查邮箱是否为校园邮箱
export function isCampusEmail(email: string): boolean {
  return CAMPUS_EMAIL_DOMAINS.some(domain => email.endsWith(domain));
}

// 根据邮箱获取学校名称
export function getSchoolFromEmail(email: string): string | null {
  if (email.endsWith("@stu.hit.edu.cn")) return "哈尔滨工业大学";
  if (email.endsWith("@mails.tsinghua.edu.cn")) return "清华大学";
  if (email.endsWith("@stu.pku.edu.cn")) return "北京大学";
  if (email.endsWith("@mail.sustech.edu.cn")) return "南方科技大学";
  if (email.endsWith("@mails.szu.edu.cn")) return "深圳大学";
  if (email.endsWith("@email.szu.edu.cn")) return "深圳大学";
  return null;
}

// 根据邮箱获取城市（用于双数据库路由）
export function getLocationFromEmail(email: string): 'shenzhen' | 'harbin' {
  if (email.endsWith("@stu.hit.edu.cn")) return 'harbin';
  return 'shenzhen';
}
