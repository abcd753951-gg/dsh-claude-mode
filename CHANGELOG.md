# Changelog

All notable changes to `dsh-claude-mode` are documented here.
Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/); versions follow [SemVer](https://semver.org/).

## [1.4.2] — 2027-01-01

- 对齐 DeepSeek Harness 0.4.0-rc.2（Desktop，React 19 客户端）：`package.json` 的 `version` 升到 1.4.2、`engines.dsh` 由 `^0.3.0-rc.2` 升到 `^0.4.0-rc.2`，`src/client/04-components.js` 的 `VERSION` 与重新构建的 `client.js` 同步到 1.4.2。
- 迁移会话全文搜索到 DSH 0.4 的流式接口：`src/client/04-components.js` 不再调用已移除的 `sessions.search(...)`，改为 `sessions.searchStream({ query, archived: 'include' }, signal)` 并按帧消费。每个 `matches` 批次增量合并、去重并最多显示 8 行；`done` 帧报告 `available`，部署没有全文索引时清空结果并安静降级；结束、失败、卸载或新查询会经 `AbortController` 中止并关闭 Remote 流；保留 240ms 防抖与 12 秒加载态收起。缺少 `searchStream`、`AbortController` 或传输失败时只让「聊天记录」分组缺席，不影响本地动作与置顶会话。
- 补齐 0.4 键控 Chat 快照兼容：`ChatSnapshot.legacy` 已移除，新增 `chatSnapshotNodes` 优先按 `snapshot.order` + `snapshot.nodes.get()` 读取并保留旧 `legacy.nodes` 回退；提示词历史（运行条 ↑↓ 召回 / 命令面板历史分组）、Prompt Pilot 的助手/工具/用户上下文、运行条活动判定（运行中的 `tool-call` 根生命周期、流式 `assistant-step`）以及朗读按 `assistant-step.data.finalNode.messageId` 取正文均随之适配。
- 核对 0.4 其它表面：`WorkspaceView.title/sessionIds`、`WorkspaceSnapshot.pinnedSessionIds` 与 `SessionSummary.updatedAt` 仍存在（Workspace 新增 `defaultEnvironmentId`/环境表与 `path` 语义调整，不影响本插件读取）；官方插槽名、`sidebar.panellist.actions` 回调形状、`conversation.chat.turnTail` 的 `TurnLocation`、`uiWorkspace.startSession/openSession`、`layout.toggleSidebar`、`theme`、`locale`、Host `llm.prepareCall` / `agents.get` 与侧栏 DOM 锚点均核对可用。
- 验证：`npm run build:client`、`npm run check`、`npm test` **118/118** 通过（新增 9 项：searchStream 请求、批次合并与 `available: false` 清空、取消关闭迭代器、键控快照读取、键控活动判定、键控 Prompt Pilot 上下文、键控朗读正文查找、0.4 Workspace/Session 形状读取，以及构建产物使用 `searchStream` 且版本/engines 正确）；Chromium 夹具（临时端口 55317）`verifyTimeline()` pass、`verify()` **36/36**。本轮为源码对齐与夹具验证，未在 0.4.0-rc.2 桌面真机 GUI 中安装实测。

## [1.4.1] — 2026-12-15

- 对齐 DeepSeek Harness 0.3.0-rc.2（Desktop）：`engines.dsh` 由 `^0.3.0-rc.1` 升到 `^0.3.0-rc.2`，`src/client/04-components.js` 的 `VERSION` 与客户端产物同步到 1.4.1；0.3.0-rc.1 → 0.3.0-rc.2 的唯一升级项是自动电脑操作从可选组合包移入内置插件设置（cua-bundle-retired），本插件未使用该组合包或相关配置，公开插槽/服务接口无变化；0.3.0-rc.2 桌面运行时该插件行 active，本地回归 109/109 通过。
- 发布前复核修复：Windows 标题栏模式下收起侧栏时保留宿主对 `panelList` 的隐藏（不再被图标网格规则强制展开）；`railHiddenTitle` 接受本地化回调，英文「更多」提示正常；命令面板监听视图切换事件并在打开时刷新「已开启」状态。README 的单测数（109）、默认浏览器检查（36 项）和文件清单同步为当前值；验证记录中的真实会话标题已脱敏。

## [1.4.0] — 2026-12-14

### Added

- 会话列表按时间轴分段（设置 → Claude 模式 → 时间视图；命令面板新增「时间视图」分组；关闭 Claude 模式或卸载插件后自动还原宿主原样）：宿主左侧栏只有「按工作区」一种分组，长会话列表得靠「最近更新」自己数时间。开启后，在宿主的「单列表 + 最近更新」视图里给每个分段盖上小标题——`置顶` / `今天` / `昨天` / `过去 7 天` / `过去 30 天` / `YYYY 年 M 月` / `更早`。置顶块来自 `workspaces.list` 的 `pinnedSessionIds`，其余按 `sessions.list` 的 `updatedAt` 分桶：今天 = 同一日历日、昨天 = 前一自然日、过去 7 天 = 2–7 天、过去 30 天 = 8–30 天、更早按月。跨零点每 60 秒重算，宿主重渲染由 `MutationObserver` 跟随。
- 三个动作（命令面板分组「时间视图」）：`按时间组织会话`（单列表 + 最近更新）、`按工作区组织会话`（回到宿主默认）、`关闭时间分段标题` / `开启时间分段标题`（只关标题，不动视图）。视图切换不伪造状态：先读宿主视图状态（`localStorage` 的 `dsh.workspace.view.v5`，键 `groupBy` / `orderBy`，默认 `workspace` / `updated`），再驱动宿主自己的「视图选项」菜单（`aria-label="视图选项"` 的按钮 → `button[role="menuitem"]`，按 `data-icon` 里的 `flat-list` / `clock` 识别「单列表」与「最近更新」），只点真正需要的那一项；菜单缺席或状态读不到时才退回「写状态 + `location.reload()`」，且只在没有回合运行时执行，不打断正在跑的回合。
- 时间标题由 CSS `::before` 绘制。宿主继续管理行结构、`data-row-key` 和点击事件，关闭开关、切回工作区或卸载时会清除分段标记。

### Fixed

- 修复「今天」等时间标题挤进选中背景、首行文字向下越界的问题。插件通过 `parentElement` 识别独立容器，将标题放在会话行上方的 22px 间距中。共用容器的行也保持原高度。
- 重排、跨日和节点复用时清除旧标题。较早的记录按年月分别显示，手动排序时隐藏时间标题。
- 修复后通过 109 项单元测试。Chromium 使用示例会话和本机 DSH 样式复测，覆盖不同栏宽、浅色与深色、选中背景、点击区域和滚动。详见 [验证记录](docs/VERIFICATION.md#时间标题错位回归)。

### Verified

- 以下是本次对齐修复前的初验记录。初验时 `npm test` 通过 105 项，其中时间视图 16 项。
- `node ../../_tools/devkit/devkit.mjs verify` → boundary（11 个 client 文件无越界）/ version（`package.json` 与 2 处常量一致 = `1.4.0`）/ unit（105 tests，exit 0）三闸门 pass；`trend` → health **100 green**、pass rate 100%、change failure rate 0%、tests Δ+16。
- 真机（DSH 0.3.0-rc.1 Desktop，962×1040 逻辑窗口 / 1536×864 截图，devicePixelRatio 1.25）：`location.reload()` 后侧栏停在「单列表 + 最近更新」，分段依次为 `置顶`（约 1 个月）/ `今天`（24 分钟、4 小时）/ `昨天`（18–19 小时、1 天等三条）/ `过去 7 天` …（真实会话标题已省略）；每行右侧仍是宿主自己的相对时间，行结构与点击行为不变。
- 命令面板状态实时：`按时间组织会话 … 已开启` / `按工作区组织会话`（无状态）/ `关闭时间分段标题 … 已开启`；关掉后列表立刻只剩会话行、标题消失，同一行变成 `开启时间分段标题 … 已关闭`；再开回来 `今天` / `昨天` / `过去 7 天` 原样回来。
- 视图切换的真实返回（全程未重载）：`{"ok":true,"changed":true,"mode":"time","persisted":false,"steps":["dsw-icon-flat-list-outline-regular"],"trigger":true}` —— 读到宿主已是「最近更新」，只点了「单列表」一项，列表即时切换；`persisted:false` 说明没有写 `localStorage`、也没有 `reload()`。


## [1.3.0] — 2026-12-14

### Added

- 新增「面板全显示」两件套（设置 → Claude 模式 → 外壳去重，默认全开，各自可单独关掉；关闭 Claude 模式或卸载插件后自动还原宿主原样）：
  - `panelGrid` 面板图标网格：本机 21 个插件面板（插件 / 插件市场 / Superagent / 自动化任务 / 上下文管家 / 代码评审 / 记忆管家 / 工具按需加载 / 设计台 / 安全检测 / 动影 / 科研绘图 / 代码库情报 / 破甲中心 / 科研套件 / 开发规范 / 网站复刻 / REA / 插件管家 / 专家团 / 市场资讯）在宿主里是一列 32px 整行：实测 `.panelList` **746px 高 / 264px 宽**，「工作区」整块被挤到视口外，只能整列滚动才点得到面板。开启后宽侧栏改成 36px 图标网格（`grid-template-columns: repeat(auto-fill, 36px)`，一行 6 个），同一 rail 实测 **156px**，「工作区」顶边回到 314px 的视口内；每个图标写入 `title`（名称）以保留可识别性，56px 收起轨仍用宿主原样几何。
  - `panelBadge` 「更多」标出收起数量：面板被宿主收起后只是从侧栏消失，宿主不在「更多」上留任何痕迹，看起来就像插件没装上。开启后给「更多」按钮写 `data-ccm-rail-hidden="N"`（CSS `::after` 画 14px 角标），悬停提示为「更多 · 已收起 N 个面板」。
- 网格下每个面板行不再挂常驻「取消固定」按钮：36px 单元格里 28px 的悬浮按钮几乎覆盖整行，误点即让面板从侧栏消失。取消固定只剩「更多」菜单一个入口，与「取消固定按钮悬浮显示」的同一条原则一致。

### Verified

- `npm test` → **89/89**（新增 `test/unit/rail.test.mjs` 9 项：注册数与行数计数、提示模板、rail 行拆分、网格标记与还原、收起角标、主开关关闭不写入、无 slots / 无 nav 宿主、设置默认值与钳制）。
- 真机（DeepSeek Harness 0.3.0-rc.1 Desktop，1536×864，devicePixelRatio 1.25）：`location.reload()` 后 `<html>` 上 `data-ccm-rail-grid` / `data-ccm-rail-badge` 生效，`.panelList` 计算值 `display: grid`、`grid-template-columns: 36px ×6`、高 **156px**、行数 22（21 面板 + 更多）；点网格里的「代码评审」图标后 `panelEntryActive` 落到该行且主区出现评审内容；在「更多」里隐藏「代码评审」后 `data-ccm-rail-hidden="1"`、提示变「更多 · 已收起 1 个面板」，恢复后角标与提示一起消失。


## [1.2.1] — 2026-12-13

- 对齐 DeepSeek Harness 0.3.0-rc.1（Desktop，React 19 Client）：`package.json` 新增 `engines.dsh: "^0.3.0-rc.1"`（Host 侧本就不 import DSH 包），`src/client/04-components.js` 的 `VERSION` 与客户端产物同步到 1.2.1；slots / webServer / systemPrompt / locale 公开扩展点在 0.2.2-rc.5 → 0.3.0-rc.1 之间没有本插件依赖的破坏性变化，本地回归 80/80 通过。

## [1.2.0] — 2026-11-20

### Changed

- 对齐 DeepSeek Harness 0.2.2-rc.5：README 兼容性行改为 0.2.2-rc.5（2026-11-19 实测）；`engines.dsh` 仍不收紧，保留对 `dsh web` 0.1.2-rc.1 的兼容。slots / webServer / systemPrompt 公开扩展点与 0.2.2-rc.3 一致，无破坏性变化。

### Added

- 新增「外壳去重」四件套（设置面板独立分组 + 四个开关，默认全开，各自可单独关掉；关闭 Claude 模式或卸载插件后自动还原宿主原样）：
  - `dedupeBrand` 品牌行不再新建会话：侧边栏顶部的品牌行本身就是一个「新建会话」按钮，与下方的新建会话行重复（同一 `t('session.new.label')`、同一 `startSession`）。开启后品牌行只作展示，`tabindex` 置 -1、指针事件让出，新建会话只剩一个入口；品牌行里的版本号仍可点击复制（CSS 对 `[data-copy-version]` 单独恢复指针事件）。
  - `dedupeGlyphs` 右侧栏图标区分：右侧栏展开（`[data-sidebar-right-expand]`）与收起（`[data-sidebar-right-toggle]`）复用左侧栏折叠按钮的同一个字形，宿主只靠 `scaleX(-1)` 镜像。开启后改为 `rotate(180deg)`，与左侧栏折叠按钮一眼分开。
  - `dedupeUnpin` 取消固定按钮悬浮显示：每个面板图标行常驻一个「取消固定」按钮，与「更多」菜单里的固定开关重复。开启后只在悬停该行或键盘聚焦时出现（`opacity` 过渡，尊重「减少动态效果」）。
  - `stablePanels` 面板图标顺序稳定：宿主只按 `order` 排序，并列时用注册顺序，重启后可能换位（本轮实测并列组合 24/24、26/26、30/30）。开启后读 `ctx.slots.entriesOfSlot('sidebar.panellist')`，并列项按面板 id 二次排序，并用 `style.order` 落到 `.panelList` 这个 flex 列上；`MutationObserver` 跟随宿主重渲染，「更多」入口固定排在最后。

### Verified

- `npm test` → **80/80**。新增 `test/unit/dedupe.test.mjs`（12 项）：并列排序与注册顺序无关、id 兜底、脏 entries 跳过、品牌行让出但不影响折叠按钮与新建会话行、行尾「更多」排队、设置项即时生效与主开关回收、MutationObserver 跟随宿主重渲染、无 DOM/异常宿主的空实现。新增 `test/unit/bundle.test.mjs`（3 项）：在 `node:vm` 里执行**构建产物** `client.js`（宿主式 `window.__ModuleLoader__.load` + `require('react')`），跑完整个 `apply()`，断言四个 `<html>` 标记落到合成 DOM、8 个插槽席位全部登记、apply 期间零 warn/error、逐个 dispose 后宿主表面完全还原。测试共用的迷你 DOM 放在 `test/helpers/mini-dom.mjs`，只实现宿主真实标记用到的选择器词汇。
- `npm run check` → `index.js` / `client.js` 语法通过，`build:client --check` 确认 8 个 client 源文件与 bundle 一致。
- 真实浏览器验收（`test/browser/`，Playwright Chromium 1280×720，执行构建产物 `client.js`）：`await __ACC__.verify()` → **30/30 PASS**。浏览器自测的结论：品牌行 `pointer-events: none` 且命中测试落到容器、版本号仍命中 `#copyVersion`；行内 `order` `0/2/1/1000` 让视觉顺序变为 插件 → 设计台 → 安全检测 → 更多（夹具注册顺序与 id 顺序相反）；取消固定默认 `0 0 0`、悬停 `1 0 0`、聚焦 `1` 失焦 `0`；右栏图标 `matrix(-1,0,0,-1,0,0)` 盖掉宿主 `scaleX(-1)`；`prefers-reduced-motion: reduce` 下过渡为 `none / 0s`；`disposeShell()` 后全部还原；0 warn/error。夹具与运行方式见 `test/browser/README.md`，截图见 `docs/acceptance-shell-after.png` / `docs/acceptance-shell-before.png`。
- 宿主侧标记逐条回到源码核对：`[data-sidebar-toggle]` 与 `data-window-drag` 的 logo 行（`dsh-client-ui-sidebar/src/client/SidebarRoot.tsx`）、`[data-sidebar-right-expand]`（`ExpandButton.tsx`）与 `[data-sidebar-right-toggle]`（`SidebarRight.tsx`）、`.panelList` 的 `display:flex; flex-direction:column`（`SidebarRoot.module.css`）、`entriesOfSlot`（`dsh-client-ui-renderer/src/client/registry.ts`）。任一标记缺失时只对应那一条安静退回。

## [1.1.4] — 2026-11-15

### Changed

- 对齐 DeepSeek Harness 0.2.2-rc.3：`engines.dsh` 未收紧（保留对 `dsh web` 0.1.2-rc.1 的兼容），面板版本号同步为 `1.1.4`；slots / webServer / systemPrompt 公开扩展点与 0.2.2-rc.1 一致，无破坏性变化。

### Verified

- 桌面 DSH 0.2.2-rc.3 实机加载面板与工具正常；`npm test` 65/65 通过，`npm run check` 通过。

## [1.1.3] — 2026-11-12

### Changed

- AI 完善提示词的 Host 调用改为**跟随当前会话模型**：Client 请求体新增 `sessionId`（限长 128，缺省为空），Host 优先用 `ctx.get('agents').get(sessionId).model.current()` 路由，live 会话未命中时回落 `agentDefaultModel.currentSelection()`；Host 缓存 key 包含会话 id 与模型选择，切模型后不会复用旧路由结果。
- 输出预算 650 → **1600 tokens**（上限 4096）：`prepareCall(config, signal, configure)` 按 `modelInfo.reasoning.efforts[0]` 传入该模型支持的最低推理强度；没有 reasoning 元数据的模型不传 `reasoningEffort`；不带 `prepareCall` 的旧宿主回退 `llm.stream`。

### Fixed

- 思考模型把预算烧在思考上时：`finish.kind === 'max-tokens'` 且无可见文本会以最低 effort + 双倍预算重试一次（≤4096），仍为空才回退本地草稿，不再直接静默回退。
- provider 拒绝 `temperature`（错误信息含 `temperature` / `unsupported`）时自动去掉该参数重试一次；其它错误不再重试。
- `NO_ADAPTER` / `UNKNOWN_MODEL` / `UNSUPPORTED_REASONING_EFFORT` 映射为中文可操作 reason（分别提示检查 `cordis.patch.yml` 的 `llm-pi-ai models[]` / `llm-pi-ai providers` / 已回退默认推理强度），其它错误保留原文。

### Verified

- `npm test` → **65/65**（新增 14 项 Host 测试：最低 effort 选择、预算翻倍与上限、错误映射、会话模型优先级、max-tokens 重试、temperature 重试、无 prepareCall 回退、缓存 key 含 sessionId）。
- `npm run check` → `index.js` / `client.js` 语法通过，`build:client --check` 确认 7 个 client 源文件与 bundle 一致。
- `npm run eval:pilot` → **30/30** 本地完整草稿用例 + **18/18** Host AI 路由合约（输出预算断言更新为 1600，fake `llm` 按 `configure` 应用控制参数）。
