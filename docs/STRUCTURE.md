# 项目结构与调用关系

## 总体架构

```mermaid
flowchart LR
  UI["React 页面与组件"] --> Q["TanStack Query + tRPC Client"]
  Q --> API["Express + tRPC Router"]
  API --> AUTH["鉴权与上下文"]
  API --> DB["数据访问层"]
  DB --> ORM["Drizzle ORM"]
  ORM --> MYSQL["MySQL"]
  API --> EXT["邮件 / OSS / LLM / 通知"]
  SHARED["共享类型与常量"] --> UI
  SHARED --> API
```

## 各目录职责

### `client/`

- `src/pages/`：按路由组织页面，包括公开页、注册登录、资料问卷、匹配结果及后台管理。
- `src/components/`：业务组件；`components/ui/` 是可复用的 UI 基础组件。
- `src/_core/hooks/useAuth.ts`：统一获取登录态并处理未登录跳转。
- `src/lib/trpc.ts`：前端 API 客户端和缓存入口。
- `src/contexts/`、`src/hooks/`：跨页面状态及通用交互逻辑。

### `server/`

- `_core/index.ts`：应用入口，装配健康检查、OAuth、tRPC 与 Vite/静态资源。
- `routers.ts`：业务 API 聚合层，负责输入校验、权限和业务编排。
- `db.ts`：数据访问函数，集中封装查询和写入。
- `_core/context.ts`：为每次 tRPC 请求解析用户和请求来源。
- `_core/showcase.ts`：集中维护普通用户与管理员演示身份、虚构业务数据和后台统计。
- `_core/email.ts`、`storage.ts`、`_core/llm.ts`、`_core/notification.ts`：外部服务适配器。
- `_core/env.ts`：环境变量统一读取点，不在源码中保存凭据。

### `shared/`

前后端共同使用的常量、错误类型和业务类型，避免两端重复定义。

### `drizzle/`

- `schema.ts`：用户、资料、问卷、匹配周期、匹配结果、通知等表结构。
- `0000...0008_*.sql`：按时间保留的结构迁移。
- `meta/`：Drizzle 迁移元数据。

### `scripts/`

- `start-local.sh`：生成安全本地配置、安装依赖并启动展示版。
- `check-secrets.sh`：检查私钥、带口令数据库 URL、常见 API Key 和 Webhook。

## 业务模块映射

| 业务 | 前端入口 | 服务端入口 | 主要数据表 |
| --- | --- | --- | --- |
| 登录注册 | `Login*`、`Register*` | `auth` 路由、`email.ts` | `users`、`magic_links`、`campus_cards` |
| 资料问卷 | `Profile`、`Questionnaire` | profile/questionnaire 路由 | `user_profiles`、`questionnaires` |
| 周期匹配 | `Dashboard`、`Matches`、`MatchResult` | matching/admin 路由 | `match_cycles`、`match_opt_ins`、`match_results` |
| 心仪对象 | `ShootYourShot` | shoot 路由、邮件通知 | `shoot_your_shots` |
| 朋友牵线 | `PlayCupid` | cupid 路由、邮件通知 | `play_cupids` |
| 内容与治理 | `Notifications`、`admin/*` | announcement/report/admin 路由 | `announcements`、`reports`、`user_announcement_reads` |

## 一次典型请求

1. React 页面通过 tRPC Hook 发起请求。
2. Express 将 `/api/trpc` 请求交给 tRPC middleware。
3. `createContext` 解析 Cookie/JWT，生成当前用户和请求 IP。
4. Router 用 Zod 校验输入并检查 public/protected/admin 权限。
5. `db.ts` 通过 Drizzle 访问 MySQL；需要外部能力时调用对应 adapter。
6. 类型化响应回到 TanStack Query 缓存，再驱动页面更新。

展示模式下，`context.ts` 只识别本地演示 Cookie，`routers.ts` 会在数据库调用前返回 `showcase.ts` 中的虚构数据。后台写操作同样在业务入口短路为安全回执，因此不会触发数据库、邮件、对象存储或通知服务。

## 结构整理原则

- 运行源码与历史部署材料分离。
- 配置与代码分离，副本只提供空白示例配置。
- 数据层、业务编排层、基础服务层各自有明确边界。
- 面试展示所需文档放在 `docs/`，根目录只保留入口和构建配置。
