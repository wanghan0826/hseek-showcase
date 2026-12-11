/**
 * 阿里云验证码2.0 服务端校验
 * 文档: https://help.aliyun.com/document_detail/2360571.html
 */

import { ENV } from "./env";

// 阿里云验证码配置
const ALIYUN_ACCESS_KEY_ID = ENV.aliyunAccessKeyId || process.env.ALIYUN_ACCESS_KEY_ID || "";
const ALIYUN_ACCESS_KEY_SECRET = ENV.aliyunAccessKeySecret || process.env.ALIYUN_ACCESS_KEY_SECRET || "";

/**
 * 校验阿里云验证码
 * @param captchaVerifyParam 前端传来的验证参数（包含 token、sig 等）
 * @returns 是否验证通过
 */
export async function verifyAliyunCaptcha(captchaVerifyParam: string): Promise<boolean> {
  try {
    // 如果没有配置阿里云密钥，跳过验证（开发环境）
    if (!ALIYUN_ACCESS_KEY_ID || !ALIYUN_ACCESS_KEY_SECRET) {
      console.warn("[Captcha] Aliyun captcha not configured, skipping verification");
      return true;
    }

    // 解析前端传来的验证参数
    let verifyParams: Record<string, string>;
    try {
      verifyParams = JSON.parse(captchaVerifyParam);
    } catch {
      console.error("[Captcha] Invalid captchaVerifyParam format");
      return false;
    }

    const { token, sig } = verifyParams;
    if (!token || !sig) {
      console.error("[Captcha] Missing token or sig");
      return false;
    }

    // 调用阿里云验证码校验 API
    // 使用阿里云的 OpenAPI 方式调用
    const endpoint = "https://captcha.cn-shanghai.aliyuncs.com";
    const apiPath = "/";
    
    // 构造请求参数
    const params = {
      Action: "VerifyCaptcha",
      Version: "2023-03-05",
      Format: "JSON",
      Token: token,
      Sig: sig,
      AccessKeyId: ALIYUN_ACCESS_KEY_ID,
      SignatureMethod: "HMAC-SHA1",
      Timestamp: new Date().toISOString(),
      SignatureVersion: "1.0",
      SignatureNonce: generateNonce(),
    };

    // 计算签名
    const signature = calculateSignature(params, ALIYUN_ACCESS_KEY_SECRET, apiPath);
    
    // 发送请求
    const response = await fetch(`${endpoint}${apiPath}?${new URLSearchParams({ ...params, Signature: signature })}`, {
      method: "GET",
      headers: {
        "Accept": "application/json",
      },
    });

    if (!response.ok) {
      console.error("[Captcha] HTTP error:", response.status);
      return false;
    }

    const result = await response.json() as { Code?: string; Message?: string; RiskLevel?: string };
    
    if (result.Code !== "Success") {
      console.error("[Captcha] Verification failed:", result.Message);
      return false;
    }

    // RiskLevel: "PASS" 表示验证通过
    const passed = result.RiskLevel === "PASS";
    console.log(`[Captcha] Verification result: ${result.RiskLevel}`);
    
    return passed;
  } catch (error) {
    console.error("[Captcha] Error verifying captcha:", error);
    return false;
  }
}

/**
 * 生成随机 nonce
 */
function generateNonce(): string {
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
}

/**
 * 计算阿里云 API 签名
 * 参考: https://help.aliyun.com/document_detail/2361014.html
 */
function calculateSignature(
  params: Record<string, string>,
  accessKeySecret: string,
  apiPath: string
): string {
  // 1. 参数排序
  const sortedKeys = Object.keys(params).sort();
  
  // 2. 构造规范化查询字符串
  const canonicalQueryString = sortedKeys
    .map(key => `${encodeURIComponent(key)}=${encodeURIComponent(params[key])}`)
    .join("&");
  
  // 3. 构造待签名字符串
  const stringToSign = `GET&${encodeURIComponent(apiPath)}&${encodeURIComponent(canonicalQueryString)}`;
  
  // 4. 计算签名
  const key = `${accessKeySecret}&`;
  const signature = hmacSHA1(key, stringToSign);
  
  return signature;
}

/**
 * HMAC-SHA1 计算
 */
function hmacSHA1(key: string, message: string): string {
  // 使用 Web Crypto API 或 Node.js crypto
  const crypto = require("crypto");
  return crypto.createHmac("sha1", key).update(message).digest("base64");
}
