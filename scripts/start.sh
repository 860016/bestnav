#!/bin/sh
# BestNav 统一启动脚本
# 职责：启动 Node 后端 → 等待就绪 → 选择 HTTP/HTTPS 配置 → 启动 nginx（前台）
set -e

API_PORT="${API_PORT:-3001}"
DATA_DIR="${DATA_DIR:-/app/data}"
UPLOAD_DIR="${UPLOAD_DIR:-${DATA_DIR}/uploads/backgrounds}"

echo "=== BestNav 启动中 ==="

# ── Docker socket 检测（仅提示，不阻断）──────────────────
if [ -S /var/run/docker.sock ]; then
  echo ">>> 已检测到 Docker socket"
else
  echo ">>> 未检测到 /var/run/docker.sock，Docker 容器管理功能将不可用"
  echo ">>> 如需启用：在容器设置中挂载 /var/run/docker.sock:/var/run/docker.sock"
fi

# 确保目录存在
mkdir -p "${UPLOAD_DIR}"

# ── 启动 Node 后端 ────────────────────────────────────────
echo ">>> 启动 API 服务（端口 ${API_PORT}）..."
cd /app/server
API_PORT="${API_PORT}" DATA_DIR="${DATA_DIR}" UPLOAD_DIR="${UPLOAD_DIR}" \
  node server.js &
SERVER_PID=$!

# 等待后端就绪（最多 30 秒）
for i in $(seq 1 30); do
  if curl -sf "http://127.0.0.1:${API_PORT}/api/health" >/dev/null 2>&1; then
    echo ">>> API 服务已就绪"
    break
  fi
  if [ "$i" = "30" ]; then
    echo ">>> 警告：API 服务 30 秒内未就绪，nginx 将照常启动"
  fi
  sleep 1
done

# ── 选择 nginx 配置 ───────────────────────────────────────
# HTTPS 启用条件：ENABLE_HTTPS=true 且证书文件存在
if [ "${ENABLE_HTTPS}" = "true" ] && \
   [ -f /etc/nginx/ssl/cert.pem ] && [ -f /etc/nginx/ssl/key.pem ]; then
  cp /app/nginx/nginx-https.conf /etc/nginx/nginx.conf
  echo ">>> HTTPS 已启用（HTTP 自动跳转 HTTPS）"
else
  if [ "${ENABLE_HTTPS}" = "true" ]; then
    echo ">>> 警告：ENABLE_HTTPS=true 但未找到证书（/etc/nginx/ssl/cert.pem 或 key.pem），回退到 HTTP"
  fi
  cp /app/nginx/nginx.conf /etc/nginx/nginx.conf
  echo ">>> HTTP 模式（如需 HTTPS：挂载证书目录并设置 ENABLE_HTTPS=true）"
fi

# ── 启动 nginx（前台，由 tini 托管）──────────────────────
echo ">>> 启动 nginx..."
nginx -c /etc/nginx/nginx.conf -g 'daemon off;'
