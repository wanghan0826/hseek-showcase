import type { CookieOptions, Request } from "express";

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1"]);

function isIpAddress(host: string) {
  // Basic IPv4 check and IPv6 presence detection.
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) return true;
  return host.includes(":");
}

function isSecureRequest(req: Request) {
  if (req.protocol === "https") return true;

  const forwardedProto = req.headers["x-forwarded-proto"];
  if (!forwardedProto) return false;

  const protoList = Array.isArray(forwardedProto)
    ? forwardedProto
    : forwardedProto.split(",");

  return protoList.some(proto => proto.trim().toLowerCase() === "https");
}

export function getSessionCookieOptions(
  req: Request
): Pick<CookieOptions, "domain" | "httpOnly" | "path" | "sameSite" | "secure"> {
  // 检测是否为安全请求（HTTPS）
  const secure = isSecureRequest(req);
  
  // 获取主机名
  const host = req.headers.host || "";
  const isIpAddress = /^\d{1,3}(\.\d{1,3}){3}$/.test(host.split(":")[0] || "");
  
  // 如果是 IP 地址（测试环境），使用宽松的 cookie 设置
  if (isIpAddress) {
    return {
      httpOnly: true,
      path: "/",
      sameSite: "lax",
      secure: false,
    };
  }
  
  // sameSite: "none" 必须配合 secure: true
  // 如果不是安全请求，使用 "lax" 模式
  const sameSite: CookieOptions["sameSite"] = secure ? "none" : "lax";

  return {
    httpOnly: true,
    path: "/",
    sameSite,
    secure,
  };
}
