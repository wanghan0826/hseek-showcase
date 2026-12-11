/**
 * LLM 服务模块 - 封装各大模型 API 调用
 * 用于生成个性化匹配推荐理由
 */

import { ENV } from "./env";

export interface LLMResponse {
  content: string;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

/**
 * 生成匹配推荐理由（AI 个性化生成）
 * @param prompt 构造好的提示词
 * @param timeoutMs 超时时间（毫秒）
 * @returns 生成的文案，失败返回 null
 */
export async function callLLM(prompt: string, timeoutMs: number = 30000): Promise<string | null> {
  const provider = ENV.llm.provider;
  console.log(`[LLM] Provider: ${provider}, timeout: ${timeoutMs}ms`);
  
  // 创建 AbortController 用于超时控制
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  
  try {
    let result: string | null = null;
    
    switch (provider) {
      case "dashscope":
        result = await callDashscope(prompt, controller.signal);
        break;
      case "deepseek":
        result = await callDeepSeek(prompt);
        break;
      case "siliconflow":
        result = await callSiliconFlow(prompt);
        break;
      case "openrouter":
        result = await callOpenRouter(prompt);
        break;
      case "custom":
        result = await callCustom(prompt);
        break;
      default:
        console.warn(`[LLM] Unknown provider: ${provider}`);
    }
    
    clearTimeout(timeoutId);
    return result;
  } catch (error) {
    clearTimeout(timeoutId);
    console.error(`[LLM] ${provider} call failed:`, error);
    return null;
  }
}

/**
 * 阿里云百炼 (DashScope) - OpenAI 兼容模式
 * 模型：qwen-turbo
 */
async function callDashscope(prompt: string, signal?: AbortSignal): Promise<string | null> {
  const apiKey = ENV.llm.dashscopeApiKey;
  
  if (!apiKey) {
    console.warn("[LLM] DashScope API key not configured");
    return null;
  }

  const startTime = Date.now();
  console.log(`[LLM] Calling DashScope API with model: qwen-turbo`);

  try {
    const response = await fetch("https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "qwen-turbo",
        messages: [
          { role: "system", content: "你是一位专业的婚恋匹配顾问，擅长根据用户资料生成温馨真诚的匹配推荐理由。" },
          { role: "user", content: prompt },
        ],
        max_tokens: 300,
        temperature: 0.7,
      }),
      signal, // 用于超时取消
    });

    console.log(`[LLM] DashScope response status: ${response.status}, time: ${Date.now() - startTime}ms`);

    if (!response.ok) {
      const errorText = await response.text().catch(() => "");
      console.error(`[LLM] DashScope error: ${response.status}`, errorText.slice(0, 200));
      return null;
    }

    const data = await response.json();
    console.log(`[LLM] DashScope success, time: ${Date.now() - startTime}ms`);
    return data.choices?.[0]?.message?.content || null;
  } catch (error: any) {
    if (error.name === "AbortError") {
      console.log(`[LLM] DashScope request aborted (timeout)`);
    } else {
      console.error(`[LLM] DashScope error:`, error.message);
    }
    return null;
  }
}

/**
 * DeepSeek API
 */
async function callDeepSeek(prompt: string): Promise<string | null> {
  const apiKey = ENV.llm.deepseekApiKey;
  if (!apiKey) {
    console.warn("[LLM] DeepSeek API key not configured");
    return null;
  }

  const response = await fetch("https://api.deepseek.com/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: "deepseek-chat",
      messages: [
        { role: "system", content: "你是一位专业的婚恋匹配顾问，擅长根据用户资料生成温馨真诚的匹配推荐理由。" },
        { role: "user", content: prompt },
      ],
      max_tokens: 300,
      temperature: 0.7,
    }),
  });

  if (!response.ok) {
    console.error(`[LLM] DeepSeek error: ${response.status} ${response.statusText}`);
    return null;
  }

  const data = await response.json();
  return data.choices?.[0]?.message?.content || null;
}

/**
 * 硅基流动 (SiliconFlow)
 */
async function callSiliconFlow(prompt: string): Promise<string | null> {
  const apiKey = ENV.llm.siliconflowApiKey;
  if (!apiKey) {
    console.warn("[LLM] SiliconFlow API key not configured");
    return null;
  }

  const response = await fetch("https://api.siliconflow.cn/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: "deepseek-ai/DeepSeek-V3", // 或其他可用模型
      messages: [
        { role: "system", content: "你是一位专业的婚恋匹配顾问，擅长根据用户资料生成温馨真诚的匹配推荐理由。" },
        { role: "user", content: prompt },
      ],
      max_tokens: 300,
      temperature: 0.7,
    }),
  });

  if (!response.ok) {
    console.error(`[LLM] SiliconFlow error: ${response.status} ${response.statusText}`);
    return null;
  }

  const data = await response.json();
  return data.choices?.[0]?.message?.content || null;
}

/**
 * OpenRouter
 */
async function callOpenRouter(prompt: string): Promise<string | null> {
  const apiKey = ENV.llm.openrouterApiKey;
  if (!apiKey) {
    console.warn("[LLM] OpenRouter API key not configured");
    return null;
  }

  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${apiKey}`,
      "HTTP-Referer": ENV.appUrl,
      "X-Title": "Hseek Matching",
    },
    body: JSON.stringify({
      model: "anthropic/claude-3-haiku", // 或其他可用模型
      messages: [
        { role: "system", content: "你是一位专业的婚恋匹配顾问，擅长根据用户资料生成温馨真诚的匹配推荐理由。" },
        { role: "user", content: prompt },
      ],
      max_tokens: 300,
      temperature: 0.7,
    }),
  });

  if (!response.ok) {
    console.error(`[LLM] OpenRouter error: ${response.status} ${response.statusText}`);
    return null;
  }

  const data = await response.json();
  return data.choices?.[0]?.message?.content || null;
}

/**
 * 自定义兼容 OpenAI API
 */
async function callCustom(prompt: string): Promise<string | null> {
  const apiUrl = ENV.llm.customApiUrl;
  const apiKey = ENV.llm.customApiKey;
  const model = ENV.llm.customModel;
  
  if (!apiUrl || !apiKey || !model) {
    console.warn("[LLM] Custom API not fully configured");
    return null;
  }

  const response = await fetch(`${apiUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: "你是一位专业的婚恋匹配顾问，擅长根据用户资料生成温馨真诚的匹配推荐理由。" },
        { role: "user", content: prompt },
      ],
      max_tokens: 300,
      temperature: 0.7,
    }),
  });

  if (!response.ok) {
    console.error(`[LLM] Custom API error: ${response.status} ${response.statusText}`);
    return null;
  }

  const data = await response.json();
  return data.choices?.[0]?.message?.content || null;
}

/**
 * 清理 AI 生成的文案
 * - 去除多余空格
 * - 限制长度
 */
export function sanitizeAIReason(reason: string): string {
  return reason
    .trim()
    .replace(/\n+/g, " ") // 换行转空格
    .replace(/\s+/g, " ") // 多个空格合并
    .slice(0, 200); // 限制200字
}
