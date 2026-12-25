# ──────────────────────────────────────────────────────────
# BestNav 多阶段 Dockerfile（开源通用版）
# 支持 linux/amd64 + linux/arm64 多架构
# HTTP 默认，HTTPS 可选（挂载证书 + ENABLE_HTTPS=true）
# ──────────────────────────────────────────────────────────

# ── Stage 1: 构建前端（在构建机原生架构上运行，加速编译）──
FROM --platform=$BUILDPLATFORM node:20-alpine AS frontend-builder
WORKDIR /app
COPY package.json package-lock.json ./
COPY tsconfig.json tsconfig.node.json vite.config.ts index.html ./
COPY src ./src
COPY public ./public
RUN npm ci
RUN npm run build

# ── Stage 2: 运行时 ────────────────────────────────────────
FROM node:20-alpine AS runtime

# nginx: 反代静态资源 + API；tini: PID 1 正确处理信号/僵尸进程
# docker-cli: 容器管理（start/stop/restart）；curl: 健康检查
RUN apk add --no-cache nginx tini docker-cli curl

WORKDIR /app

# 安装后端生产依赖
COPY server/package.json server/package-lock.json ./server/
RUN cd server && npm ci --omit=dev

# 后端源码
COPY server ./server

# 前端构建产物
COPY --from=frontend-builder /app/dist ./dist

# nginx 配置 + 启动脚本
COPY nginx ./nginx
COPY scripts/start.sh /start.sh
RUN chmod +x /start.sh

# 环境变量默认值
ENV NODE_ENV=production \
    API_PORT=3001 \
    DATA_DIR=/app/data \
    UPLOAD_DIR=/app/data/uploads/backgrounds \
    ENABLE_HTTPS=false \
    TZ=Asia/Shanghai

RUN mkdir -p /app/data /app/data/uploads/backgrounds

# 80=HTTP 443=HTTPS（内部端口，外部由 compose 映射）
EXPOSE 80 443

HEALTHCHECK --interval=30s --timeout=10s --start-period=25s --retries=3 \
  CMD curl -sf http://127.0.0.1/api/health || exit 1

ENTRYPOINT ["/sbin/tini", "--"]
CMD ["/start.sh"]
