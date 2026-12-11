/**
 * 飞书机器人通知服务
 */

import { ENV } from "./env";

export type FeishuPayload = {
  title: string;
  content: string;
};

// 动态获取 Webhook URL，确保环境变量已加载
function getWebhookUrl(): string {
  const url = ENV.feishuWebhookUrl || process.env.FEISHU_WEBHOOK_URL || "";
  console.log(`[Feishu] Webhook URL: ${url ? "已配置" : "未配置"}`);
  return url;
}

/**
 * 发送飞书机器人通知
 * @returns true 发送成功, false 发送失败或未配置
 */
export async function sendFeishuNotification(
  payload: FeishuPayload
): Promise<boolean> {
  const webhookUrl = getWebhookUrl();
  if (!webhookUrl) {
    console.log("[Feishu] Webhook URL not configured, skipping notification");
    return false;
  }

  try {
    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        msg_type: "text",
        content: {
          text: `${payload.title}\n\n${payload.content}`,
        },
      }),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => "");
      console.warn(`[Feishu] Failed to send notification: ${response.status} ${errorText}`);
      return false;
    }

    const result = await response.json();
    if (result.code !== 0) {
      console.warn(`[Feishu] API error: ${result.msg || "Unknown error"}`);
      return false;
    }

    console.log(`[Feishu] Notification sent successfully`);
    return true;
  } catch (error) {
    console.warn("[Feishu] Error sending notification:", error);
    return false;
  }
}

/**
 * 发送富文本格式通知（带颜色）
 */
export async function sendFeishuRichNotification(
  title: string,
  content: string,
  options: {
    titleColor?: string;
    buttons?: { text: string; url: string }[];
  } = {}
): Promise<boolean> {
  const webhookUrl = getWebhookUrl();
  if (!webhookUrl) {
    console.log("[Feishu] Webhook URL not configured, skipping notification");
    return false;
  }

  try {
    // 构建文本内容（包含按钮链接）
    let fullContent = content;
    if (options.buttons && options.buttons.length > 0) {
      fullContent += "\n\n" + options.buttons.map(btn => `👉 ${btn.text}: ${btn.url}`).join("\n");
    }

    // 使用简单文本格式（更可靠）
    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        msg_type: "text",
        content: {
          text: `${title}\n\n${fullContent}`,
        },
      }),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => "");
      console.warn(`[Feishu] Failed to send notification: ${response.status} ${errorText}`);
      return false;
    }

    const result = await response.json();
    if (result.code !== 0) {
      console.warn(`[Feishu] API error: ${result.msg || "Unknown error"}`);
      return false;
    }

    console.log(`[Feishu] Notification sent successfully`);
    return true;
  } catch (error) {
    console.warn("[Feishu] Error sending notification:", error);
    return false;
  }
}
