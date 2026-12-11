export const ENV = {
  // 应用配置
  appId: process.env.VITE_APP_ID ?? "",
  cookieSecret: process.env.JWT_SECRET ?? "",
  // 数据库配置
  databaseUrl: process.env.DATABASE_URL ?? "",
  oAuthServerUrl: process.env.OAUTH_SERVER_URL ?? "",
  ownerOpenId: process.env.OWNER_OPEN_ID ?? "",
  isProduction: process.env.NODE_ENV === "production",
  
  // 保留旧配置（用于兼容其他模块）
  forgeApiUrl: process.env.BUILT_IN_FORGE_API_URL ?? "",
  forgeApiKey: process.env.BUILT_IN_FORGE_API_KEY ?? "",
  
  // LLM 配置
  llm: {
    // 选择提供商: dashscope | deepseek | siliconflow | openrouter | custom
    provider: (process.env.LLM_PROVIDER as "dashscope" | "deepseek" | "siliconflow" | "openrouter" | "custom") || "dashscope",
    
    // 阿里云百炼
    dashscopeApiKey: process.env.DASHSCOPE_API_KEY || process.env.BAILIAN_API_KEY || "",
    
    // DeepSeek
    deepseekApiKey: process.env.DEEPSEEK_API_KEY || "",
    
    // 硅基流动
    siliconflowApiKey: process.env.SILICONFLOW_API_KEY || "",
    
    // OpenRouter
    openrouterApiKey: process.env.OPENROUTER_API_KEY || "",
    
    // 自定义/兼容OpenAI API
    customApiUrl: process.env.CUSTOM_LLM_API_URL || "",
    customApiKey: process.env.CUSTOM_LLM_API_KEY || "",
    customModel: process.env.CUSTOM_LLM_MODEL || "",
  },
  
  // 阿里云 OSS 配置
  oss: {
    region: process.env.OSS_REGION ?? "",
    bucket: process.env.OSS_BUCKET ?? "",
    accessKeyId: process.env.OSS_ACCESS_KEY_ID ?? "",
    accessKeySecret: process.env.OSS_ACCESS_KEY_SECRET ?? "",
    // OSS 自定义域名（可选，用于 CDN 加速）
    customDomain: process.env.OSS_CUSTOM_DOMAIN ?? "",
  },
  
  // 可选：阿里云 RDS 配置（如果使用阿里云数据库代理）
  rdsProxy: process.env.RDS_PROXY_ENDPOINT ?? "",
  
  // 可选：阿里云短信服务（如需短信通知）
  sms: {
    accessKeyId: process.env.SMS_ACCESS_KEY_ID ?? "",
    accessKeySecret: process.env.SMS_ACCESS_KEY_SECRET ?? "",
    signName: process.env.SMS_SIGN_NAME ?? "",
  },
  
  // 阿里云验证码2.0配置
  aliyunAccessKeyId: process.env.ALIYUN_ACCESS_KEY_ID ?? "",
  aliyunAccessKeySecret: process.env.ALIYUN_ACCESS_KEY_SECRET ?? "",
  aliyunCaptchaAppKey: process.env.ALIYUN_CAPTCHA_APP_KEY ?? "",
  
  // 飞书机器人配置（用于审核通知）
  feishuWebhookUrl: process.env.FEISHU_WEBHOOK_URL ?? "",

  // 邮件服务与公开联系地址
  smtp: {
    host: process.env.SMTP_HOST ?? "",
    port: Number(process.env.SMTP_PORT ?? "465"),
    user: process.env.SMTP_USER ?? "",
    pass: process.env.SMTP_PASS ?? "",
    fromEmail: process.env.FROM_EMAIL ?? "",
    fromName: process.env.FROM_NAME ?? "Hseek Showcase",
  },
  supportEmail: process.env.SUPPORT_EMAIL ?? "contact@example.com",
  
  // 应用域名（用于生成链接）
  appUrl: process.env.APP_URL ?? process.env.VITE_APP_URL ?? "http://localhost:3000",
};
