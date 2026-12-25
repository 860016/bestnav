# BestNav 导航仪表盘

现代化 NAS 导航与系统监控面板。React + Node.js 构建，通过 Docker 部署，支持主流 NAS 与软路由。

[English](README.en.md) | 简体中文

## 功能特性

- **系统监控**：CPU / 内存 / 负载 / 运行时间 / 温度 / 网络流量
- **Docker 容器管理**：查看状态、资源占用，启动 / 停止 / 重启
- **服务监控**：健康检测、SSL 证书到期提醒、端口扫描、WOL 远程唤醒
- **存储空间**：磁盘占用一览
- **网络信息**：公网 / 内网 IP、运营商、地理位置
- **天气**：实时天气 + 三日预报（支持和风天气 API）
- **访客统计**：访问记录与趋势
- **书签 / 倒计时 / 笔记 / Token 用量 / 股票** 等扩展卡片
- **个性化**：渐变背景 + 自定义图片上传 + 图片轮播、暗色 / 亮色主题、中英双语

## 快速开始（Docker）

```bash
docker compose up -d
```

访问 `http://NAS的IP:8080`，默认账号 `admin`，密码 `admin123`（**请立即修改**）。

> 自定义端口：`PORT=9000 docker compose up -d`

## 为什么需要 Docker

BestNav 的 Docker 容器管理功能依赖 `docker.sock`，且系统监控需读取宿主机 `/proc`、磁盘信息。因此 **Docker 是运行前提**，各 NAS 平台均通过 Docker 部署，不提供原生非 Docker 包。

## 各 NAS 平台部署

通用 [`docker-compose.yml`](docker-compose.yml) 适用于所有平台。下面列出各平台的数据目录约定，复制对应配置文件到 NAS 上执行即可。

### 飞牛 fnOS

飞牛已内置 [`fpk-project/`](fpk-project/best-nav) 打包结构，通过飞牛应用中心安装；也可直接用通用 Docker 方式部署。

### 群晖 Synology（DSM 7+ Container Manager）

使用 [`deploy/synology/docker-compose.yml`](deploy/synology/docker-compose.yml)，数据存于 `/volume1/docker/bestnav/data`：

```bash
# SSH 登录群晖后
sudo mkdir -p /volume1/docker/bestnav
cd /volume1/docker/bestnav
# 上传 deploy/synology/docker-compose.yml 到此目录
sudo docker compose up -d
```

也可在「Container Manager → 项目」中粘贴 compose 内容创建。

### 威联通 QNAP（Container Station）

使用 [`deploy/qnap/docker-compose.yml`](deploy/qnap/docker-compose.yml)，数据存于 `/share/Container/bestnav/data`。在 Container Station「应用程序」中创建，或 SSH 执行：

```bash
mkdir -p /share/Container/bestnav
cd /share/Container/bestnav
# 上传 deploy/qnap/docker-compose.yml
docker compose up -d
```

### 绿联 UGOS Pro（Docker 管理）

使用 [`deploy/ugreen/docker-compose.yml`](deploy/ugreen/docker-compose.yml)，数据存于 `/ugreen/docker/bestnav/data`：

```bash
mkdir -p /ugreen/docker/bestnav
cd /ugreen/docker/bestnav
# 上传 deploy/ugreen/docker-compose.yml
docker compose up -d
```

### 软路由（OpenWrt / iStoreOS，arm64 / x86_64）

使用 [`deploy/router/docker-compose.yml`](deploy/router/docker-compose.yml)。要求设备内存 ≥ 512MB（推荐 1GB+），ARMv7 及以下小内存路由不支持。

```bash
mkdir -p /mnt/sata1/bestnav   # 持久化目录，按实际存储调整
cd /mnt/sata1/bestnav
docker compose up -d
```

> 路由器若无 Docker，先安装：iStoreOS 应用商店搜「Docker」；OpenWrt 安装 `dockerd` 与 `docker-compose`。

## 环境变量

| 变量 | 默认值 | 说明 |
|---|---|---|
| `PORT` | `8080` | 外部 HTTP 端口（compose 映射） |
| `ENABLE_HTTPS` | `false` | 设为 `true` 启用 HTTPS（需挂载证书） |
| `CORS_ORIGINS` | 空 | 公网部署时配置允许的来源，逗号分隔 |
| `QWEATHER_KEY` | 空 | 和风天气 API Key（免费 1000 次/天） |
| `TZ` | `Asia/Shanghai` | 时区 |
| `DATA_DIR` | `/app/data` | 数据目录（容器内） |

## 启用 HTTPS

1. 准备证书文件 `cert.pem` 与 `key.pem`
2. 编辑 `docker-compose.yml`：
   - 放开 `443` 端口映射
   - 放开证书目录挂载 `- ./ssl:/etc/nginx/ssl:ro`
   - 设 `ENABLE_HTTPS=true`
3. `docker compose up -d`

HTTP 将自动 301 跳转到 HTTPS。

## 挂载卷说明

| 宿主机路径 | 容器路径 | 用途 |
|---|---|---|
| （命名卷）`best-nav-data` | `/app/data` | 持久化数据：账号、配置、上传图片、日志、备份 |
| `/var/run/docker.sock` | 同名 | Docker 容器管理（**需要读写**） |
| `/proc` | `/host-proc` (ro) | 读取宿主机 CPU / 内存 / 网络 / 温度 |
| `/` | `/host-disk` (ro) | 读取磁盘占用、主机名 |

> 不挂载 `/proc` 与 `/` 时系统监控会降级（显示容器自身数据），不影响其他功能。

## 密码重置

```bash
docker exec -it best-nav node /app/server/reset-password.js
```

## 目录结构

```
bestnav/
├── src/                 # 前端源码（React + TypeScript + Vite）
├── server/              # 后端源码（Node.js + Express）权威版本
├── public/              # 前端静态资源
├── nginx/               # nginx 配置（HTTP 默认 / HTTPS 可选）
│   ├── nginx.conf
│   ├── nginx-https.conf
│   └── locations.conf
├── scripts/
│   ├── start.sh         # 容器启动入口
│   └── build-multiarch.sh  # 多架构镜像构建
├── deploy/              # 各 NAS 平台部署配置
├── fpk-project/         # 飞牛 fnOS 打包结构
├── .github/             # CI 与 Issue / PR 模板
├── Dockerfile           # 多阶段构建
├── docker-compose.yml   # 通用部署
├── eslint.config.js     # ESLint 配置
├── CONTRIBUTING.md      # 贡献指南
├── CHANGELOG.md         # 更新日志
├── README.en.md         # English documentation
└── package.json         # 前端依赖
```

## 开发

```bash
npm install            # 前端依赖
cd server && npm install  # 后端依赖
npm run dev            # 前端开发（:3000，代理 /api 到 :3001）
cd server && npm run dev  # 后端开发（:3001）

npm run lint           # ESLint 检查（要求 0 error）
npm test               # 前端单测（Vitest）
npm run build          # 类型检查 + 前端构建
```

## 构建多架构镜像

```bash
scripts/build-multiarch.sh
```

构建 `linux/amd64` + `linux/arm64` 镜像并推送（需先 `docker buildx create --use`）。

## Pro 版本

本仓库是 BestNav 的开源版本（Node.js 实现，MIT 协议），适合轻量自托管场景。官方另提供功能更完整的 **BestNav Pro**（Go 后端 + React 前端，单镜像部署，面向重度用户与团队）。

### 开源版与 Pro 版

| 能力 | 开源版（本仓库） | Pro 版 |
|---|---|---|
| 界面模板 | 经典风格 | 七套模板：经典 / 杂志流 / 极简薄雾（免费），控制台 / 桌面 / 组件风 / 琉璃（Pro） |
| 导航与搜索 | 书签、搜索 | 导航包 NavPack（15 个官方精选包、527 站）一键导入，12 大类聚合搜索，自定义 API 源（Pro） |
| Docker 管理 | 容器启停与状态 | 容器监控（15 秒刷新）、批量启停、滚动日志、Web 终端 |
| 系统监控 | 基础监控 | 实时图表与历史趋势、阈值告警多通道推送 |
| 效率工具箱 | — | 8 大模块 50+ 引擎（PDF / 图片 / OCR / 文档转换 / AI 修图）+ 开放 API |
| 多用户 | 单管理员 | 管理员 / 成员 / 访客三档角色 RBAC、登录设备管理、配置实时同步 |
| 备份与集成 | 本地备份 | WebDAV 远程备份、17 项第三方服务原生集成（Jellyfin / Emby / Immich / qBittorrent / Transmission / Aria2 / Home Assistant 等） |

官方完整版还内置 AI 中转站（多供应商账号聚合为 OpenAI 兼容入口、自动降级、Token 用量看板，基础版即含）等能力。

### 获取 Pro

- 官网：<https://nav.bestu.top>
- Pro 指南：<https://nav.bestu.top/pro/>
- 部署文档：<https://nav.bestu.top/docs/install>

> Pro 为商业闭源组件，订阅后获得授权码，填入面板即可解锁，原有数据不受影响；授权与设备硬件指纹绑定。本仓库的开源版本可独立部署与修改，不依赖 Pro 授权服务。

## 开源协议

[MIT License](LICENSE)
