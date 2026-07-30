# 有话可说

**英文面试表达练习**

> 从无话可说，到有话可说。

有话可说是一个本地优先的个人英文面试素材库与录音练习工具。它帮助求职者把真实经历整理成故事，为高频问题准备 30 / 60 / 90 秒回答，并通过逐步减少提示、录音回听和模拟面试，把真实经历练成能自然说出口的答案。

在线体验：[https://felicialul.github.io/speakbase/](https://felicialul.github.io/speakbase/)

> **重要的数据说明**
>
> - 数据默认只保存在当前设备的当前浏览器中。
> - 清理浏览器网站数据、使用隐私模式或卸载浏览器/PWA，可能导致内容永久丢失。
> - 请定期在「我的 → 备份与恢复」中导出 ZIP 备份。
> - 录音不会自动上传到远程服务器。
> - 更换设备或浏览器时，需要通过备份文件迁移数据。

## 已实现功能

- 首页：继续上一次练习、今日推荐、学习进度、最近练习和快速操作。
- 素材库：面试问题与个人故事双 Tab；旧问题/故事路由继续可用。
- 面试问题：紧凑列表与卡片视图、快捷筛选、收藏、增删改和准备/自由回答分流。
- 个人故事：STAR + Reflection 引导式表单、分类、关键词、敏感信息提醒、问题多对多关联。
- 回答编辑：基础/高级模式；每题独立保存 30 / 60 / 90 秒版本；800ms 自动草稿与恢复提示。
- 版本管理：主动保存时创建快照；查看、恢复旧版本；当前正式回答单独保存。
- 六级提示：完整英文、分段提纲、每段首句、英文关键词、中文结构、只展示问题。
- 开始练习：继续练习、今日推荐、收藏、未练熟、随机与自由选题入口。
- 录音练习：MediaRecorder 权限处理、开始/暂停/继续/结束、计时、音量反馈、回放、重录和保存。
- 录音历史：自评多选、播放、删除、同题唯一最佳录音、任意两条录音对比与复盘备注。
- 熟练度建议：结合有效时长、练习次数、提示等级、自评和自由回答状态，只建议、由用户确认。
- 模拟面试：按范围随机抽题，3 / 5 / 8 题，准备倒计时，30 / 60 / 90 秒回答限制，逐题录音和结果汇总。
- 本地数据：Dexie 管理 IndexedDB；刷新后问题、故事、回答、版本、录音和练习记录仍保留。
- PWA 安装：支持添加到手机主屏幕或电脑桌面、独立窗口启动、离线回退页和新版本刷新提醒。
- 数据安全：JSZip 导出 `data.json + audio/`；导入前校验和摘要；支持合并与清空后导入；ID 冲突自动重映射。
- 手动跨端迁移：页面内提供明确步骤，通过 ZIP 在手机和电脑之间完整迁移文字与录音。
- 设置：偏好、恢复/移除示例、清空录音、清空练习记录、清空全部数据，危险操作二次确认。
- 首次引导、示例标识、空状态、Toast、可理解错误提示、键盘焦点和移动端底部导航。
- 离线 AI 接口预留：`TemplateAIService` 不调用网络、不杜撰用户经历，核心功能不依赖 AI。

## 尚未实现

- 登录、账号体系、云同步和多人协作。
- 真实 AI 改写、语音转写、发音分析和自动评分。
- 远程音频存储、跨设备自动同步。
- 系统级通知和练习提醒。
- 模拟面试中的自动麦克风启动。移动浏览器通常要求用户手势，因此当前由用户点击开始录音。

## 技术栈

- Next.js App Router、React、TypeScript
- Tailwind CSS 4 + 自建轻量 UI 组件
- Dexie.js / IndexedDB
- Zustand
- MediaRecorder API / Web Audio API
- JSZip
- Lucide React
- ESLint

## 本地运行

建议使用 Node.js 22 和 npm。

```bash
npm install
npm run dev
```

浏览器打开 [http://localhost:3000](http://localhost:3000)。录音要求安全上下文：本机 `localhost` 可以使用；远程环境必须是 HTTPS。

完整检查：

```bash
npm run typecheck
npm run lint
npm run build
```

## 目录结构

```text
app/                         Next.js 页面与路由
  library/                   素材库（问题 / 故事 Tab）
  questions/                 问题库与回答编辑
  stories/                   故事库与故事表单
  practice/                  练习入口与单题录音（查询参数定位问题）
  mock-interview/            模拟设置、进行中和结果页
  me/                        我的：目标、计划、统计与数据管理
  settings/                  数据管理
components/
  answers/                   回答、关键词、故事关联
  dashboard/                 首页工作台
  layout/                    桌面/移动导航与首次引导
  mock/                      模拟面试组件
  practice/                  录音器、播放器、提示与历史
  pwa/                       安装提示、Service Worker 注册与更新提醒
  questions/                 问题卡片与表单
  settings/                  ZIP 导入导出
  stories/                   故事卡片与表单
  ui/                        基础组件
hooks/use-audio-recorder.ts  MediaRecorder 封装
lib/db.ts                    Dexie 数据库与维护操作
lib/backup.ts                ZIP 备份与恢复
lib/seed.ts                  预置题目和明确标记的示例
lib/ai-service.ts            离线 AI 服务接口预留
public/manifest.webmanifest  PWA 安装清单
public/sw.js                 离线缓存与版本更新
public/offline.html          无网络回退页
public/icons/                PWA 与 Apple 主屏幕图标
```

## 数据存储

为兼容已有浏览器数据，数据库名继续使用 `SpeakBaseDB`。当前 Schema 版本为 2，升级时只新增表和可选字段，不重建旧表。以下表全部位于 IndexedDB：

- `questions`
- `stories`
- `questionStoryRelations`
- `answers`
- `answerDrafts`
- `answerVersions`
- `practiceSessions`（包含录音 `Blob`）
- `mockInterviewSessions`
- `recordingComparisonReviews`
- `settings`

音频不会写入 `localStorage`，也不会在当前版本中发往服务器。对象 URL 只在播放时临时创建，并在组件更新或卸载时释放。

## 备份与恢复

导出文件结构：

```text
youhuakeshuo-backup-YYYY-MM-DD.zip
├── data.json
└── audio/
    ├── practice-....webm
    └── practice-....m4a
```

- `data.json` 保存所有文字、关系、设置和音频元数据。
- `audio/` 保存实际 Blob，扩展名根据浏览器的录音 MIME 类型选择。
- 合并导入会保留当前内容；遇到 ID 冲突时，为导入记录生成新 ID，并同步重映射关联。
- 清空后导入会先删除当前数据，再恢复备份；界面会要求再次确认。
- 导入会校验 ZIP、`data.json`、Schema 版本和音频文件完整性，失败时显示明确原因。
- 继续兼容旧版 `speakbase-backup-*.zip` 和其中的 Schema v1 数据。

### 手机与电脑之间手动迁移

1. 在内容最新的设备打开「我的 → 备份与恢复」，导出 ZIP。
2. 通过隔空投送、iCloud、网盘或文件工具把 ZIP 传到另一台设备。
3. 在另一台设备选择「清空后导入」，完整恢复文字、关系、设置和录音。
4. 再次换设备前，从当前内容最新的设备重新导出。

这不是自动同步。合并导入适合保留两份独立内容，但反复合并同一份备份可能出现重复记录；整机迁移推荐使用「清空后导入」。

## 安装为 PWA

- iPhone / iPad：打开浏览器分享菜单，选择「添加到主屏幕」。
- Android：使用地址栏安装图标，或浏览器菜单中的「安装应用 / 添加到主屏幕」。
- Chrome / Edge 桌面版：使用地址栏安装图标或浏览器菜单安装。
- macOS Safari：可使用「添加到程序坞」。

安装后应用会以独立窗口启动。PWA 不等于云同步：IndexedDB 仍属于当前设备和当前安装环境，卸载、清理站点数据或更换设备前必须导出备份。

Service Worker 会缓存应用外壳和访问过的静态资源。无网络时可以打开离线回退页，已缓存页面和IndexedDB中的本地内容仍可继续使用；首次从未访问过的页面不能保证离线打开。

## 浏览器兼容性

- 桌面：最新版 Chrome、Edge、Safari、Firefox。
- iPhone / iPad：建议最新版 Safari；Chrome iOS 使用相同的 WebKit 录音能力。
- Android：建议最新版 Chrome。
- PWA 安装：Android Chrome/Edge、iOS/iPadOS 16.4+及支持安装的桌面浏览器体验最佳。
- 浏览器必须支持 IndexedDB、MediaRecorder 和 `getUserMedia`。
- 不同浏览器录音格式可能为 WebM/Opus 或 MP4/M4A；应用会按支持情况自动选择。
- iOS 录音期间建议保持页面在前台。切到后台可能导致录音中断。
- 如果麦克风被拒绝，请在地址栏站点权限或系统设置中重新允许。

## GitHub Pages 部署

仓库已包含 `.github/workflows/deploy-pages.yml`。推送到 GitHub 的 `main` 分支后，工作流会自动导出静态站点并发布到 GitHub Pages：

1. 打开仓库的 **Settings → Pages**。
2. 将 **Source** 设为 **GitHub Actions**。
3. 打开 **Actions**，等待 `Deploy 有话可说 to GitHub Pages` 完成。
4. 访问 `https://<你的用户名>.github.io/<仓库名>/`。

工作流会自动处理仓库子路径，详情页使用查询参数，因此用户自己创建的问题、故事和模拟记录都能在静态站点中打开和刷新。

## Vercel 部署

1. 将仓库推送到 GitHub、GitLab 或 Bitbucket。
2. 在 Vercel 新建项目并导入仓库。
3. Framework Preset 选择 **Next.js**，构建命令保持 `npm run build`。
4. 可选设置 `NEXT_PUBLIC_SITE_URL=https://你的域名`，用于生成绝对分享链接；未设置时 Vercel 预览域名会自动生效。
5. 部署后必须使用 HTTPS，浏览器才会允许麦克风访问。

无需数据库、对象存储、AI 密钥或其他付费服务。请注意：部署不会让 IndexedDB 数据自动同步；每位访问者的数据仍只保存在自己的浏览器中。

## 关键技术决策

- **本地优先而非伪后端**：产品明确面向单用户 MVP，Dexie 能让结构化数据和 Blob 一起可靠持久化。
- **音频与文字统一备份**：使用 ZIP 而不是把 Base64 塞进 JSON，文件更小，也更容易验证和恢复。
- **保存即快照**：30 / 60 / 90 秒是并列正式版本；每次主动保存再进入各自的版本历史，避免混淆“长度”和“历史”。
- **熟练度由用户确认**：系统根据提示等级给建议，但不会仅凭一次录音自动判定“已脱稿”。
- **模拟录音手动启动**：这是对移动浏览器权限策略的兼容选择，避免自动录音在 Safari/Chrome 上静默失败。
- **AI 不阻塞核心闭环**：当前模板服务始终可用，不调用真实模型，不生成未经确认的用户事实。
- **静态托管可用**：详情页采用查询参数读取 IndexedDB 记录，使运行时生成的本地 ID 无需 Next.js 预渲染，也能部署到 GitHub Pages。
- **PWA 不改变数据归属**：Service Worker只缓存应用资源，不会读取或上传IndexedDB内容；跨设备仍使用用户主动导入导出的ZIP。
- **草稿与正式回答分离**：自动草稿写入 `answerDrafts`，不创建历史；只有主动保存才更新正式回答并创建快照。
- **兼容式 Schema 升级**：Dexie v2 保留原 v1 表和数据库名，只增加草稿、录音复盘及可选字段。

## 验证状态

项目已执行并通过：

- `npm run typecheck`
- `npm run lint`
- `npm run build`
- 桌面端核心路由与首次引导冒烟测试
- IndexedDB 刷新持久化验证
- 390px 宽度移动端布局与横向溢出检查

麦克风权限和实际录音质量与本机硬件、操作系统权限及浏览器有关，需要在目标设备上完成最后一次人工验收。
