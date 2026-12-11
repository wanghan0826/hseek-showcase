// 阿里云 OSS 存储服务
import OSS from "ali-oss";
import { nanoid } from "nanoid";

// 从环境变量获取 OSS 配置
const OSS_REGION = process.env.ALIYUN_OSS_REGION || process.env.OSS_REGION || "";
const OSS_BUCKET = process.env.ALIYUN_OSS_BUCKET || process.env.OSS_BUCKET || "";
const OSS_ACCESS_KEY_ID = process.env.ALIYUN_OSS_ACCESS_KEY_ID || process.env.OSS_ACCESS_KEY_ID || "";
const OSS_ACCESS_KEY_SECRET = process.env.ALIYUN_OSS_ACCESS_KEY_SECRET || process.env.OSS_ACCESS_KEY_SECRET || "";

// 创建 OSS 客户端
function createOSSClient(): OSS {
  if (!OSS_REGION || !OSS_BUCKET || !OSS_ACCESS_KEY_ID || !OSS_ACCESS_KEY_SECRET) {
    throw new Error(
      "OSS credentials missing: set ALIYUN_OSS_ACCESS_KEY_ID and ALIYUN_OSS_ACCESS_KEY_SECRET"
    );
  }

  return new OSS({
    region: OSS_REGION,
    bucket: OSS_BUCKET,
    accessKeyId: OSS_ACCESS_KEY_ID,
    accessKeySecret: OSS_ACCESS_KEY_SECRET,
    secure: true, // 使用 HTTPS
    timeout: 60000, // 60秒超时
  });
}

// 生成文件在 OSS 上的存储路径
function generateObjectKey(relKey: string): string {
  // 确保 key 不以 / 开头
  return relKey.replace(/^\/+/, "");
}

/**
 * 上传文件到阿里云 OSS
 * @param relKey 相对路径，如 "campus-cards/123-xxx.jpg"
 * @param data 文件数据（Buffer, Uint8Array 或 string）
 * @param contentType 文件类型
 * @returns 包含 key 和 url 的对象
 */
export async function storagePut(
  relKey: string,
  data: Buffer | Uint8Array | string,
  contentType = "application/octet-stream"
): Promise<{ key: string; url: string }> {
  const client = createOSSClient();
  const key = generateObjectKey(relKey);

  // 转换数据为 Buffer
  const buffer =
    typeof data === "string" ? Buffer.from(data, "utf-8") : Buffer.from(data);

  try {
    const result = await client.put(key, buffer, {
      headers: {
        "Content-Type": contentType,
      },
    });

    console.log(`[OSS] File uploaded: ${key}, URL: ${result.url}`);

    return {
      key,
      url: result.url,
    };
  } catch (error) {
    console.error("[OSS] Upload failed:", error);
    throw new Error(
      `Storage upload failed: ${error instanceof Error ? error.message : String(error)}`
    );
  }
}

/**
 * 获取 OSS 文件的临时访问 URL
 * @param relKey 文件路径
 * @returns 包含 key 和 url 的对象
 */
export async function storageGet(relKey: string): Promise<{ key: string; url: string }> {
  const client = createOSSClient();
  const key = generateObjectKey(relKey);

  try {
    // 生成带签名的临时 URL（有效期 1 小时）
    const url = client.signatureUrl(key, {
      expires: 3600,
      method: "GET",
    });

    return { key, url };
  } catch (error) {
    console.error("[OSS] Get URL failed:", error);
    throw new Error(
      `Storage get URL failed: ${error instanceof Error ? error.message : String(error)}`
    );
  }
}

/**
 * 删除 OSS 文件
 * @param relKey 文件路径
 */
export async function storageDelete(relKey: string): Promise<void> {
  const client = createOSSClient();
  const key = generateObjectKey(relKey);

  try {
    await client.delete(key);
    console.log(`[OSS] File deleted: ${key}`);
  } catch (error) {
    console.error("[OSS] Delete failed:", error);
    throw new Error(
      `Storage delete failed: ${error instanceof Error ? error.message : String(error)}`
    );
  }
}
