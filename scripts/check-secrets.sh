#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJECT_DIR"

if ! command -v rg >/dev/null 2>&1; then
  echo "需要 ripgrep (rg) 执行敏感信息检查。"
  exit 2
fi

PATTERN='BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY|mysql://[^[:space:]]+:[^[:space:]@]+@[^[:space:]]+|sk-[A-Za-z0-9_-]{16,}|LTAI[A-Za-z0-9]{12,}|open-apis/bot/v2/hook/[A-Za-z0-9-]{16,}|AKIA[0-9A-Z]{16}'

if rg -n -i "$PATTERN" . \
  --glob '!pnpm-lock.yaml' \
  --glob '!.env.example' \
  --glob '!scripts/check-secrets.sh' \
  --glob '!node_modules/**' \
  --glob '!dist/**'; then
  echo "发现疑似敏感信息，请人工确认后再公开。"
  exit 1
fi

echo "未发现常见私钥、带口令数据库 URL、API Key 或机器人 Webhook。"
