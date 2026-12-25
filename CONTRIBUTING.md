# 参与贡献

感谢你考虑为 BestNav 做贡献！这是一个自托管的 NAS 导航与系统监控面板，基于 React + TypeScript + Vite（前端）与 Node.js + Express（后端）。

## 开发环境

```bash
npm install            # 前端依赖
cd server && npm install   # 后端依赖
npm run dev            # 前端开发 (:3000，代理 /api 到 :3001)
cd server && npm run dev   # 后端开发 (:3001)
```

## 提交前检查

```bash
npm run lint           # ESLint，要求 0 error
npm test               # Vitest 单测
npm run build          # 类型检查 + 前端构建
```

## 提交规范

- 提交信息使用约定式前缀，如 `feat:`、`fix:`、`docs:`、`chore:`。
- 保持中文 / 英文文案同步（`src/i18n/`）。
- **不要提交任何运行时数据或凭据**：`data/`、`server/data/`、`.jwt_secret`、`auth.json`、`userdata.json`、`visitors.json`、`.env`、`*.key`、`*.pem` 等均已被 `.gitignore` 排除；`src/data/` 是图标数据源码，属于例外需正常入库。

## 拉取请求

1. 从 `main` 创建分支，改动尽量聚焦单一主题。
2. 描述改动的动机、影响范围与验证方式。
3. 涉及界面时附上截图，并说明桌面 / 移动端的表现。

## 报告问题

请通过 Issue 提供：复现步骤、预期与实际行为、运行环境（NAS 型号 / Docker 版本 / 浏览器）、以及脱敏后的日志。请勿在 Issue 中粘贴密码、JWT 或真实书签数据。
