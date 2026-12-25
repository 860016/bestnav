#!/bin/sh
# BestNav 多架构 Docker 镜像构建脚本
# 构建 linux/amd64 + linux/arm64，支持群晖/威联通/绿联等 ARM NAS
#
# 前置：
#   docker buildx create --use --name bestnav-builder   # 仅首次
#   docker login                                          # 推送需登录镜像仓库
#
# 用法：
#   ./scripts/build-multiarch.sh                         # 默认 bestnav/bestnav:latest
#   IMAGE=registry.example.com/bestnav TAG=v1.5.0 ./scripts/build-multiarch.sh
set -e

IMAGE="${IMAGE:-bestnav/bestnav}"
TAG="${TAG:-latest}"
PLATFORMS="${PLATFORMS:-linux/amd64,linux/arm64}"

echo "=== 构建多架构镜像 ${IMAGE}:${TAG} (${PLATFORMS}) ==="

# 附加 git 短哈希标签（便于版本追溯）
GIT_SHA="$(git rev-parse --short HEAD 2>/dev/null || echo dev)"

docker buildx build \
  --platform "$PLATFORMS" \
  -t "${IMAGE}:${TAG}" \
  -t "${IMAGE}:${TAG}-${GIT_SHA}" \
  --push \
  .

echo "=== 构建并推送完成：${IMAGE}:${TAG} ==="
echo "拉取：docker pull ${IMAGE}:${TAG}"
