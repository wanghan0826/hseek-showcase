# Hseek 校园匹配平台（面试展示版）

Hseek 是一个面向高校场景的校园交友与匹配平台。项目包含邮箱登录、学生身份审核、个人资料与问卷、周期匹配、心仪对象、朋友牵线、通知和管理后台等完整业务链路。

本目录是从历史项目中整理出的独立展示副本：保留可运行源码与技术设计，移除了线上部署残留、真实用户数据、构建备份和全部真实凭据。原始历史目录未被修改。

## 一键启动

环境要求：Node.js 20+、pnpm 10+。

macOS 可直接双击根目录中的 `启动Hseek.command`。终端窗口需要保持开启，服务就绪后会自动打开浏览器。

也可以在终端运行：

```bash
cd /Users/yuanxiaokai/Downloads/hseek_share
./scripts/start-local.sh
```

也可以运行：

```bash
pnpm showcase
```

脚本会在首次运行时安装依赖、从 `.env.example` 创建本地 `.env`，然后启动开发服务器。浏览器打开：

- `http://localhost:3000/`：产品首页
- `http://localhost:3000/memorial`：项目纪念页
- `http://localhost:3000/admin`：管理后台（先从首页点击“后台管理演示”）
- `http://localhost:3000/api/health`：运行状态

默认是无数据库的安全展示模式，适合直接演示 UI、普通用户流程和管理后台。只有需要持久化真实业务数据时，才需要另行配置本机 MySQL 并执行迁移。

展示模式的登录页会自动填入唯一测试账号 `demo@example.com`。点击“发送登录链接（演示直达）”后会直接进入带虚构资料和匹配记录的仪表盘，不会发送邮件，也不会连接历史数据库。首页注册人数固定展示为 2724 人。

首页的“后台管理演示”按钮会建立本地管理员演示会话并进入 `/admin`。后台预置虚构的用户、校园卡审核、举报、匹配周期、质量分析和公告数据；审核、封禁、运行匹配、发布结果及公告编辑等按钮只显示成功反馈，不写数据库，也不会发送邮件或通知。

## 技术栈

- 前端：React 19、TypeScript、Vite、Tailwind CSS、shadcn/ui、TanStack Query
- 后端：Node.js、Express、tRPC、Zod
- 数据层：MySQL、Drizzle ORM、SQL migrations
- 外部能力：SMTP、对象存储、LLM、机器人通知与验证码，均通过环境变量选配
- 质量工具：TypeScript、Vitest、Prettier、自带敏感信息扫描脚本

## 目录结构

```text
hseek_share/
├── client/                 # React 前端与静态资源
│   ├── public/
│   └── src/
│       ├── components/     # 通用组件及 UI 基础组件
│       ├── contexts/       # 主题等全局状态
│       ├── hooks/          # 通用 Hooks
│       ├── lib/            # tRPC 客户端与工具函数
│       └── pages/          # 用户端和管理端页面
├── server/                 # Express + tRPC 服务端
│   ├── _core/              # 鉴权、邮件、LLM、通知等基础能力
│   ├── db.ts               # 数据访问函数
│   └── routers.ts          # 业务 API 路由
├── shared/                 # 前后端共享类型、常量与错误定义
├── drizzle/                # 数据库 schema 与迁移
├── scripts/                # 本地启动和安全检查入口
├── docs/                   # 架构、结构、安全与整理记录
└── *.config.ts             # Vite、TypeScript、Vitest、Drizzle 配置
```

详细模块说明见 [docs/STRUCTURE.md](docs/STRUCTURE.md)，安全处理见 [docs/SECURITY.md](docs/SECURITY.md)。

## 常用命令

```bash
pnpm showcase       # 安全展示模式启动
pnpm dev            # 开发服务器
pnpm build          # 生产构建
pnpm check          # TypeScript 检查
pnpm test           # 单元测试
pnpm security:scan  # 扫描常见凭据与私钥模式
pnpm db:migrate     # 配置本机 DATABASE_URL 后执行迁移
```

## 完整数据模式

1. 在本机创建 MySQL 数据库，不要连接历史生产库。
2. 复制 `.env.example` 为 `.env`。
3. 把 `DATABASE_URL` 设置为本机数据库地址。
4. 运行 `pnpm db:migrate`，再运行 `pnpm dev`。
5. SMTP、OSS、LLM 等第三方能力按需填写；留空时不会调用对应线上服务。

## 适合面试介绍的重点

- 用 tRPC 共享端到端类型，减少接口字段漂移。
- 用 Drizzle schema 和迁移管理 14 个核心业务表。
- 把身份审核、周期匹配、暗恋与牵线设计为独立但可组合的业务链路。
- 将邮件、对象存储、LLM、通知和验证码封装在服务端基础能力层。
- 整理版把“线上运维资产”和“可公开源码”分离，并建立配置模板与敏感信息扫描门禁。

## 当前边界

这是历史项目的面试展示版，不再代表线上服务状态。展示模式覆盖公开页、普通用户登录与匹配详情、管理后台和后台测试数据；真实邮件、上传、数据持久化或第三方服务不在默认演示范围内。若要恢复这些能力，应仅使用全新的本地/测试凭据与测试数据。
