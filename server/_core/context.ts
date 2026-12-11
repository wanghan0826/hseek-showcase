import type { CreateExpressContextOptions } from "@trpc/server/adapters/express";
import { parse as parseCookieHeader } from "cookie";
import type { User } from "../../drizzle/schema";
import { COOKIE_NAME } from "../../shared/const";
import { sdk } from "./sdk";
import {
  SHOWCASE_ADMIN_COOKIE,
  SHOWCASE_DEMO_ADMIN,
  SHOWCASE_DEMO_COOKIE,
  SHOWCASE_DEMO_USER,
  SHOWCASE_MODE,
} from "./showcase";

export type TrpcContext = {
  req: CreateExpressContextOptions["req"];
  res: CreateExpressContextOptions["res"];
  user: User | null;
  ip: string; // 客户端 IP 地址
};

export async function createContext(
  opts: CreateExpressContextOptions
): Promise<TrpcContext> {
  let user: User | null = null;

  const cookies = parseCookieHeader(opts.req.headers.cookie ?? "");
  const showcaseCookie = cookies[COOKIE_NAME];
  if (SHOWCASE_MODE && showcaseCookie === SHOWCASE_ADMIN_COOKIE) {
    user = SHOWCASE_DEMO_ADMIN;
  } else if (SHOWCASE_MODE && showcaseCookie === SHOWCASE_DEMO_COOKIE) {
    user = SHOWCASE_DEMO_USER;
  } else {
    try {
      user = await sdk.authenticateRequest(opts.req);
    } catch (error) {
      // Authentication is optional for public procedures.
      user = null;
    }
  }

  // 获取客户端真实 IP（考虑反向代理）
  const ip = getClientIp(opts.req);

  return {
    req: opts.req,
    res: opts.res,
    user,
    ip,
  };
}

// 获取客户端 IP 地址
function getClientIp(req: CreateExpressContextOptions["req"]): string {
  // 优先从 X-Forwarded-For 获取（反向代理场景）
  const forwarded = req.headers['x-forwarded-for'];
  if (forwarded) {
    return forwarded.toString().split(',')[0].trim();
  }

  // 其次从 X-Real-IP 获取
  const realIp = req.headers['x-real-ip'];
  if (realIp) {
    return realIp.toString();
  }

  // 最后使用 socket 连接地址
  return req.socket.remoteAddress || 'unknown';
}
