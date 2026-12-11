#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJECT_DIR"

# Finder 双击 .command 时 PATH 可能不包含 Homebrew。
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"

if ! command -v pnpm >/dev/null 2>&1; then
  echo "未检测到 pnpm。请先安装 Node.js 20+，再运行: corepack enable"
  exit 1
fi

if [[ ! -f .env ]]; then
  cp .env.example .env
  echo "已从 .env.example 创建安全的本地 .env"
fi

if [[ ! -d node_modules ]]; then
  echo "首次启动，正在安装依赖……"
  pnpm install --frozen-lockfile
fi

SHOWCASE_PORT="${PORT:-3000}"
SHOWCASE_URL="http://localhost:${SHOWCASE_PORT}"

echo "启动 Hseek 本地展示版：$SHOWCASE_URL"
echo "展示模式已启用：可使用自动填充的测试账号进入虚构数据演示，不会发送邮件。"

# 服务就绪后自动打开默认浏览器；终端窗口需保持开启。
(
  for _attempt in {1..60}; do
    if /usr/bin/curl --silent --fail "$SHOWCASE_URL/api/health" >/dev/null 2>&1; then
      if [[ "${HSEEK_NO_OPEN:-0}" != "1" ]] && command -v open >/dev/null 2>&1; then
        open "$SHOWCASE_URL"
      fi
      exit 0
    fi
    sleep 1
  done
  echo "等待服务启动超时，请查看上方错误信息。"
) &

exec pnpm dev
