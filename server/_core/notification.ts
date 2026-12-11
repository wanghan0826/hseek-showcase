import { TRPCError } from "@trpc/server";
import { ENV } from "./env";
import { sendFeishuNotification, sendFeishuRichNotification } from "./feishu";

export type NotificationPayload = {
  title: string;
  content: string;
};

const TITLE_MAX_LENGTH = 1200;
const CONTENT_MAX_LENGTH = 20000;

const trimValue = (value: string): string => value.trim();
const isNonEmptyString = (value: unknown): value is string =>
  typeof value === "string" && value.trim().length > 0;

const buildEndpointUrl = (baseUrl: string): string => {
  const normalizedBase = baseUrl.endsWith("/")
    ? baseUrl
    : `${baseUrl}/`;
  return new URL(
    "webdevtoken.v1.WebDevService/SendNotification",
    normalizedBase
  ).toString();
};

const validatePayload = (input: NotificationPayload): NotificationPayload => {
  if (!isNonEmptyString(input.title)) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Notification title is required.",
    });
  }
  if (!isNonEmptyString(input.content)) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Notification content is required.",
    });
  }

  const title = trimValue(input.title);
  const content = trimValue(input.content);

  if (title.length > TITLE_MAX_LENGTH) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: `Notification title must be at most ${TITLE_MAX_LENGTH} characters.`,
    });
  }

  if (content.length > CONTENT_MAX_LENGTH) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: `Notification content must be at most ${CONTENT_MAX_LENGTH} characters.`,
    });
  }

  return { title, content };
};

/**
 * Dispatches a project-owner notification through multiple channels:
 * 1. 飞书机器人 (Feishu)
 * 2. Manus Notification Service (如果配置了)
 * 
 * 注意：在阿里云部署环境中，如果服务未配置，会静默记录日志而不抛出错误。
 */
export async function notifyOwner(
  payload: NotificationPayload
): Promise<boolean> {
  const { title, content } = validatePayload(payload);

  console.log(`[Notification] ${title}: ${content.substring(0, 100)}...`);

  let success = false;

  // 1. 尝试发送飞书通知
  try {
    const feishuResult = await sendFeishuNotification({ title, content });
    if (feishuResult) {
      console.log("[Notification] Sent via Feishu");
      success = true;
    }
  } catch (error) {
    console.warn("[Notification] Feishu failed:", error);
  }

  // 2. 尝试发送 Manus 通知（如果配置了）
  if (ENV.forgeApiUrl && ENV.forgeApiKey) {
    try {
      const endpoint = buildEndpointUrl(ENV.forgeApiUrl);
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          accept: "application/json",
          authorization: `Bearer ${ENV.forgeApiKey}`,
          "content-type": "application/json",
          "connect-protocol-version": "1",
        },
        body: JSON.stringify({ title, content }),
      });

      if (response.ok) {
        console.log("[Notification] Sent via Manus service");
        success = true;
      } else {
        const detail = await response.text().catch(() => "");
        console.warn(
          `[Notification] Manus service failed (${response.status} ${response.statusText})${
            detail ? `: ${detail}` : ""
          }`
        );
      }
    } catch (error) {
      console.warn("[Notification] Manus service error:", error);
    }
  }

  // 至少有一个渠道成功就算成功
  return success;
}

/**
 * 发送富文本格式通知（带按钮等）
 * 优先使用飞书富文本格式
 */
export async function notifyOwnerRich(
  params: {
    title: string;
    content: string;
    titleColor?: "blue" | "wathet" | "turquoise" | "green" | "yellow" | "orange" | "red" | "carmine" | "violet" | "purple" | "indigo" | "grey";
    buttons?: { text: string; url: string }[];
  }
): Promise<boolean> {
  const { title, content, titleColor, buttons } = params;
  console.log(`[Notification] Sending rich notification: ${title}`);
  console.log(`[Notification] FEISHU_WEBHOOK_URL: ${process.env.FEISHU_WEBHOOK_URL ? "已设置" : "未设置"}`);
  
  // 优先使用飞书富文本通知
  const result = await sendFeishuRichNotification(title, content, {
    titleColor,
    buttons,
  });

  if (result) {
    console.log("[Notification] Rich notification sent via Feishu successfully");
  } else {
    console.warn("[Notification] Failed to send rich notification via Feishu");
  }

  return result;
}
