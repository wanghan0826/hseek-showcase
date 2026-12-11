import nodemailer from "nodemailer";
import { ENV } from "./env";

// SMTP credentials must be supplied through local environment variables.
const { host: SMTP_HOST, port: SMTP_PORT, user: SMTP_USER, pass: SMTP_PASS } = ENV.smtp;
const FROM_EMAIL = ENV.smtp.fromEmail || SMTP_USER;
const FROM_NAME = ENV.smtp.fromName;

// 创建邮件发送器
function createTransporter() {
  if (!SMTP_USER || !SMTP_PASS) {
    throw new Error("SMTP credentials not configured");
  }

  return nodemailer.createTransport({
    host: SMTP_HOST,
    port: SMTP_PORT,
    secure: true, // 使用 SSL
    auth: {
      user: SMTP_USER,
      pass: SMTP_PASS,
    },
  });
}

/**
 * 发送邮件
 * @param to 收件人邮箱
 * @param subject 邮件主题
 * @param html HTML 内容
 */
export async function sendEmail(
  to: string,
  subject: string,
  html: string
): Promise<boolean> {
  try {
    const transporter = createTransporter();

    const result = await transporter.sendMail({
      from: `"${FROM_NAME}" <${FROM_EMAIL}>`,
      to,
      subject,
      html,
    });

    console.log(`[Email] Sent to ${to}, messageId: ${result.messageId}`);
    return true;
  } catch (error) {
    console.error("[Email] Failed to send:", error);
    return false;
  }
}

/**
 * 发送 Magic Link 登录邮件
 */
export async function sendMagicLinkEmail(
  to: string,
  magicUrl: string
): Promise<boolean> {
  const subject = "【哈机觅】登录验证链接";
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #005BAC;">哈机觅 校园匹配平台</h2>
      <p>您好！</p>
      <p>您请求了登录链接，请复制以下链接到浏览器打开：</p>
      <p style="color: #666; font-size: 14px; margin-bottom: 8px;">您的登录链接：</p>
      <p style="background: #f5f5f5; padding: 10px; border-radius: 5px; word-break: break-all; color: #333; font-family: monospace;">
        ${magicUrl}
      </p>
      <p style="color: #999; font-size: 12px; margin-top: 20px;">
        此链接 7 天内有效，包含您的账号登录密钥信息，分享他人会导致账号信息外泄。<br>
        如非本人操作，请忽略此邮件。
      </p>
    </div>
  `;

  return sendEmail(to, subject, html);
}

/**
 * 发送审核通知邮件给管理员
 */
export async function sendAdminNotificationEmail(
  adminEmail: string,
  title: string,
  content: string
): Promise<boolean> {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #005BAC;">Hseek 审核通知</h2>
      <p><strong>${title}</strong></p>
      <p>${content.replace(/\n/g, "<br>")}</p>
      <div style="text-align: center; margin: 30px 0;">
        <a href="${ENV.appUrl}/admin/cards" 
           style="background: #005BAC; color: white; padding: 12px 30px; 
                  text-decoration: none; border-radius: 25px; display: inline-block;">
          前往管理后台
        </a>
      </div>
      <p style="color: #999; font-size: 12px;">
        此邮件由系统自动发送，请勿回复。
      </p>
    </div>
  `;

  return sendEmail(adminEmail, `【Hseek审核】${title}`, html);
}

/**
 * 发送暗恋通知邮件（ShootYourShot）
 * 当用户被其他人选为心仪对象时触发
 * @param to 被暗恋者的邮箱
 * @param senderId 发送者用户ID
 */
export async function sendSecretAdmirerEmail(to: string, senderId: number): Promise<boolean> {
  const subject = "【哈机觅】💌 您被一位神秘同学暗恋啦～";
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="text-align: center; margin-bottom: 30px;">
        <div style="font-size: 48px; margin-bottom: 10px;">💌</div>
        <h2 style="color: #005375; margin: 0;">有人在默默关注着你</h2>
      </div>
      
      <div style="background: linear-gradient(135deg, #F0F6FA 0%, #E8F4F8 100%); border-radius: 16px; padding: 30px; margin-bottom: 30px; text-align: center;">
        <p style="font-size: 18px; color: #333; line-height: 1.8; margin: 0 0 20px 0;">
          有人在校园里默默关注着你...
        </p>
        <p style="font-size: 16px; color: #666; line-height: 1.6; margin: 0 0 25px 0;">
          一位神秘的同学在 <strong>添加心仪对象</strong> 功能选择了你作为心仪对象。<br>
          如果你也有默默喜欢的TA，不妨大胆地把TA也添加为你的心仪对象，说不定你们会互相喜欢哦！
        </p>
        <div style="margin: 30px 0;">
          <a href="${ENV.appUrl}" 
             style="background: linear-gradient(135deg, #005375 0%, #003D5C 100%); 
                    color: white; padding: 14px 40px; text-decoration: none; 
                    border-radius: 25px; display: inline-block; font-size: 16px; font-weight: bold;">
            点击前往哈机觅参与本周匹配 💕
          </a>
        </div>
        <p style="font-size: 14px; color: #999; margin: 0;">
          我们不透露TA的身份，让缘分自然揭晓～
        </p>
      </div>
      
      <p style="font-size: 14px; color: #999; margin: 20px 0; text-align: center;">
        感到被骚扰了？请您向 <a href="mailto:${ENV.supportEmail}" style="color: #999; text-decoration: underline;">${ENV.supportEmail}</a> 邮箱反馈问题<br>
        <span style="font-size: 11px; color: #bbb;">发送者ID: ${senderId}</span>
      </p>
      
      <div style="text-align: center; color: #999; font-size: 12px;">
        <p>此邮件由 Hseek 哈机觅校园匹配平台自动发送，请勿回复。</p>
      </div>
    </div>
  `;

  return sendEmail(to, subject, html);
}

/**
 * 发送牵线通知邮件（PlayCupid）
 * 当用户被朋友牵线推荐时触发
 * @param to 被牵线者的邮箱
 * @param senderId 发送者用户ID
 */
export async function sendCupidMatchEmail(to: string, senderId: number): Promise<boolean> {
  const subject = "【哈机觅】🎯 您的朋友为您牵线了一位有缘人";
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="text-align: center; margin-bottom: 30px;">
        <div style="font-size: 48px; margin-bottom: 10px;">🎯</div>
        <h2 style="color: #005375; margin: 0;">您的朋友为您牵线啦</h2>
      </div>
      
      <div style="background: linear-gradient(135deg, #F0F6FA 0%, #E8F4F8 100%); border-radius: 16px; padding: 30px; margin-bottom: 30px; text-align: center;">
        <p style="font-size: 18px; color: #333; line-height: 1.8; margin: 0 0 20px 0;">
          您的朋友认为您与某位同学很合适...
        </p>
        <p style="font-size: 16px; color: #666; line-height: 1.6; margin: 0 0 25px 0;">
          一位关心你的朋友在 <strong>为朋友牵线</strong> 功能上为你推荐了一位有缘人。<br>
          TA 可能就是你一直在等的人哦！
        </p>
        <div style="margin: 30px 0;">
          <a href="${ENV.appUrl}" 
             style="background: linear-gradient(135deg, #005375 0%, #003D5C 100%); 
                    color: white; padding: 14px 40px; text-decoration: none; 
                    border-radius: 25px; display: inline-block; font-size: 16px; font-weight: bold;">
            点击前往哈机觅参与本周匹配 🎯
          </a>
        </div>
        <p style="font-size: 14px; color: #999; margin: 0;">
          朋友的推荐，或许是命中注定的开始～
        </p>
      </div>
      
      <p style="font-size: 14px; color: #999; margin: 20px 0; text-align: center;">
        感到被骚扰了？请您向 <a href="mailto:${ENV.supportEmail}" style="color: #999; text-decoration: underline;">${ENV.supportEmail}</a> 邮箱反馈问题<br>
        <span style="font-size: 11px; color: #bbb;">发送者ID: ${senderId}</span>
      </p>
      
      <div style="text-align: center; color: #999; font-size: 12px;">
        <p>此邮件由 哈机觅 校园匹配平台自动发送，请勿回复。</p>
      </div>
    </div>
  `;

  return sendEmail(to, subject, html);
}
