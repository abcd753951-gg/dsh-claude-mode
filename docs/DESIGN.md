# 设计说明

本插件是 DeepSeek Harness 的浏览器端交互层，目标是提供一套克制、键盘优先、与宿主原生能力不冲突的界面增强。所有能力都建立在宿主公开的插槽（Slot）和服务（Service）之上，不修改宿主文件，也不替换应用根节点。

## 设计原则

1. **只在官方座位渲染**：主题走 `theme.overrideTokens` 令牌层；运行条、面板、朗读、页脚、设置分别注册到 `conversation.input.dock`、`shell.overlay`、`conversation.chat.assistant-actions`、`conversation.chat.turnTail`、`settings.section` 等公开插槽。对话流、工具卡、审批、输入框和队列仍由宿主拥有。
2. **可逆**：主题是覆盖层，关闭开关即移除；所有组件随插件上下文销毁；卸载后不留下全局样式或定时器。
3. **降级而不是崩溃**：缺服务、缺槽位、缺浏览器能力时，对应控件隐藏或退化为无操作，其余功能不受影响。
4. **键盘优先，但不抢宿主键位**：只接管空输入框里的 `↑/↓`、`?`，以及明确的 `Alt+B`、`Alt+N`、`Ctrl+K`；`Tab`/`Esc` 只在存在可见 ghost 建议时生效，所有监听都先检查 `defaultPrevented`、输入法、运行态与弹层状态。
5. **无外部品牌资产**：状态星是 Unicode 字符 `✻`（U+273B），按钮图标为内联 SVG，不包含第三方图标、字体或截图。

## Prompt Pilot 的边界

- **完整草稿优先，AI 是增强不是前提**：读取当前 Chat 快照中的最新助手回复、最近工具结果、上一条用户提示词和会话标题，先在本地生成一条包含目标、已知上下文、范围、约束、执行方式、验收/验证的完整草稿，用多行卡片完整显示；开启 AI 完善后，再把同一份受限上下文交给当前模型改写。关闭开关或模型不可用时，完整草稿仍然可用。
- **AI 只为同一上下文调用一次**：客户端按上下文 hash 缓存；Host 路由再按上下文 + 会话模型选择缓存 10 分钟，并在缓存命中时跳过限流。失败（网络、鉴权、无模型、空输出、`SKIP`）在客户端有 60 秒失败冷却，避免反复消耗 token。调用跟随当前会话模型（没有 live 会话或未记录选择时回落部署默认模型），输出预算 1600 tokens、推理强度取该模型支持的最低档；思考占满预算且无可见文本时翻倍重试一次（上限 4096），输入上下文在 Host 侧再次裁剪。
- **可撤销、可冷却**：空输入框先经过 350ms 聚焦停留；`Tab` 接受、`Esc` 收起；收起按建议 key 冷却，避免同一条建议立刻重现；接受只计入统计，不冷却——用户删掉刚接受的草稿后，建议应能从缓存再次出现且不重复请求模型。
- **只存聚合统计**：localStorage 只记录建议类别、出现/接受/收起次数和 key 时间戳，不保存提示词正文，也不跨设备同步。
- **完整显示**：完整草稿不再塞进单行 ghost，而是固定定位的多行卡片；正文 15px、可换行、卡片内可滚动，移动端不横向溢出。

## 参考与取舍

- **Claude Code 的 prompt suggestion**：用灰色后续文本、`Tab` 接受（[说明](https://verboo.ai/en/blog/claude-code-prompt-suggestions)）。本插件保留单条、内联、显式接受的低摩擦形态，但把“短句”升级为完整提示词卡片。
- **ChatGPT 的 prompt starters / 提示词编辑**：空态给与情境相关的起始建议，并允许把一句话扩写成更完整的请求（[模式说明](https://aiuxplayground.com/pattern/prompt-starters)）。本插件用本地草稿保证即时性，再用当前模型做一次有上限的改写。
- **Copilot 式 inline ghost**：前缀补全仍是内联 ghost；空输入框的完整草稿不抢焦点、不自动发送。

### Prompt Pilot 的完整提示词规则

本地草稿必须以用户可直接发送的口吻写出完整任务，而不是产物名或短句：

- 目标：这一轮要达成什么；
- 已知上下文：最近结论、上一条提示词或会话标题中已经确认的事实；
- 范围与约束：改动边界、不能假设的文件/命令/数字；
- 执行方式：具体下一步或步骤；
- 验收/验证：完成后运行什么检查、比较什么结果、汇报哪些风险。

没有明确下一步的报错也会生成一条完整的诊断草稿（复现、根因假设、修复后同一验证与剩余风险），而不是静默消失；匹配用户最近使用的语言；不编造上下文中不存在的事实。模型改写只做“更完整、更可执行”的编辑，不新增未出现的文件、数字或结论。另加 350ms 心跳轮询，宿主弹层关闭、React 重渲染或事件顺序异常后仍能重新显示卡片。

## 数据与存储

DSH 的默认数据模型是单根：`configured > $DSH_HOME > ~/.dsh`。Windows 桌面版还会把 Electron userData、更新器缓存、pnpm/npm 缓存和临时目录写到用户目录；这些位置不都由 `DSH_HOME` 控制。插件不另造解析器，只按同一优先级展示逻辑路径与 `realpath` 后的物理路径。

- **只读审计**：Host 扫描 `harness-home`、`desktop-profile`、`updater-cache`、`pnpm-store`、`pnpm-cache`、`npm-cache`、当前 TEMP 与系统 TEMP。用 `lstat` 判断 reparse point，用 `realpath` 找物理目标；遍历时跳过子 junction，避免把链接目标重复计入。单次扫描有 120k 条目 / 4s 上限，触顶的数值标 `≥`，不伪装成精确值。
- **迁移是事务，不在插件里执行**：Host 只生成可审阅的 PowerShell。脚本先检查 DSH 进程，`robocopy /E /COPY:DAT` 复制，比较源/目标字节数，把原目录改名为 `*.data-keeper-<时间戳>`，再建 junction 并验证 `LinkType`；任何一步失败都把原目录改回。旧副本从不自动删除。源/目标重叠、目标是驱动器根、目标已存在都拒绝。
- **临时目录只清不搬**：系统 TEMP 建 junction 会影响其他程序，也可能被宿主更新覆盖。清理脚本只匹配 TEMP 下直接子项中名称以 `dsh-` / `dsh_` 开头的旧项，默认 dry-run，`-Apply` 才删；reparse point 和被占用项保留，且永不触碰 DSH 主目录。
- **与成熟范式对齐**：Claude Code 用默认 30 天的 cleanup 周期与白名单；VS Code/Electron 迁移要求先停写、`app.setPath` 在 ready 前、同一 user-data-dir 不能双开；Chromium 同样要求单实例。插件的“停 DSH → 复制 → 校验 → 切换 → 可回滚”就是这套事务顺序的保守实现。

## 视觉与主题

- 两套完整令牌：中性炭黑（暗）与中性浅灰（亮），由 `theme` 服务按当前亮暗偏好选择。
- 品牌色为陶土橙 `#d77757`，用户消息块、输入区、选中态、success/error/warning 与 diff 颜色都经过统一整理；只覆盖 `--dsw-*` 令牌，不写宿主选择器。
- 运行状态星的六帧脉冲、回合页脚的完成词、动词池都是插件自己的展示层设计。

## 交互层

| 能力 | 落点 | 说明 |
| --- | --- | --- |
| 运行状态条 | `conversation.input.dock` | 空闲提示发送/换行/历史/命令/文件/面板/快捷键；运行时显示动词、脉冲星、工具时长与中断入口。 |
| 提示词历史 | 运行条 keydown + 面板 | 空输入框 `↑` 召回、`↓` 回到更新/恢复草稿；面板提供「历史提示」分组并可回填。 |
| 输入提示补全 | `conversation.input.overlay` | Prompt Pilot：空输入框先在本机生成完整草稿（目标/上下文/范围/约束/执行/验收），用多行卡片显示；开启 AI 完善后由当前模型改写，同一上下文只请求一次并双侧缓存，失败走本地完整草稿。输入前缀时补全尾文；`Tab` 接受、`Esc` 收起；接受后删掉正文会重新出现。 |
| 快捷键一览 | `shell.overlay` | 空输入框按 `?` 打开，输入/导航/界面三组。 |
| 左侧边栏折叠 | `layout.toggleSidebar` | 运行条 `«`、`Alt+B` 与面板动作三个入口。 |
| 左侧边栏整体滚动 | 宿主侧栏结构覆盖 | 展开较多插件图标时整栏滚动而不是挤压工作区；普通状态保持原高度，工作区至少保留 280px。 |
| 插件图标折叠 | `sidebar.panellist.actions` | 在侧边栏「更多」菜单中逐项显示/隐藏、一键收起/展开插件图标。 |
| 命令面板 | `shell.overlay` | `Ctrl+K` 模糊搜索、分组、键盘导航；动作涵盖模式/主题/组件开关、侧边栏、插件图标、快捷键、中断与新建会话。 |
| 聊天记录搜索 | `sessions.searchStream` + 面板 | 输入两个以上字符时防抖搜索宿主流式全文索引：逐批合并 `matches`、按 `AbortSignal` 取消并关闭 Remote 流，最多 8 行进入「聊天记录」分组，回车打开对应会话；`done.available === false` 时安静缺席。 |
| 助手回复朗读 | `conversation.chat.assistant-actions` | 在已定稿助手消息的操作条中朗读正文，支持停止、语言跟随与长文分块。 |
| 完成提示音 | 运行态迁移 + 设置 | 回合结束时可选播放两声轻提示；默认关闭，可试听、可面板开关。 |
| 新建会话快捷键 | `uiWorkspace.startSession` | `Alt+N` 打开空白会话。 |
| 回合页脚 | `conversation.chat.turnTail` | 完成后显示完成词与用时，兼容 list 与旧版 chain 槽。 |
| 设置页 | `settings.section` | 总开关、主题、状态条/页脚/动效/提示音/输入补全/空输入框上下文推荐/AI 完善提示词、外壳去重四项、试听、快捷键、恢复默认、关于。 |
| 数据与存储 | `settings.section` + Host `/dsh-claude-mode/data` | 只读审计 + junction/物理路径/盘余量/`≥` 近似值；生成迁移 `.ps1` 与临时目录 dry-run 清理 `.ps1`；不自动执行、不自动删除。 |

## 外壳去重

宿主在侧边栏与右栏把四处控件画了两遍，插件各给一个开关（默认全开，设置 → Claude 模式 → 外壳去重）：

| 重复 | 宿主证据 | 处置 | 依赖标记 |
| --- | --- | --- | --- |
| 品牌行 = 新建会话 | `SidebarRoot.tsx` 品牌按钮与下方新建会话行同用 `t('session.new.label')` 与同一个 `startSession` | 品牌行退为展示：`tabindex=-1` + `pointer-events:none`，版本号 `[data-copy-version]` 单独恢复指针事件，新建会话只剩一个入口 | `[data-sidebar-toggle]` 的 `[data-window-drag]` 祖先行 |
| 右栏图标 = 左栏折叠图标 | `ExpandButton.tsx` / `SidebarRight.tsx` 复用 `IconPanelLeftOutlineRegular`，宿主只补 `scaleX(-1)` | `rotate(180deg)`：读作对侧边缘，与左侧栏折叠一眼分开 | `[data-sidebar-right-expand]`、`[data-sidebar-right-toggle]` |
| 行内取消固定 = 「更多」菜单固定开关 | `SidebarRoot.tsx` 的 `panelUnpin` 与 `sidebar.panellist.actions` 的 `setPinned` 是同一个写入口 | 行内按钮改为悬停/聚焦时淡入（`opacity` 过渡），每行只留一个常驻按钮 | `nav` 内带 `aria-haspopup="menu"` 的列表、行内两个按钮的形状 |
| 面板并列 `order` | 宿主只按 `order` 排序，并列按注册顺序；实测并列组合 24/24、26/26、30/30 | 读 `sidebar.panellist` 注册项，并列按面板 id 二次排序，用 `style.order` 落到 `.panelList`（flex 列），「更多」入口排最后 | `entriesOfSlot` + `.panelList` 的 flex 布局 |

只写 `data-ccm-*` 标记与内联 `order`：不动节点、不碰宿主 state，关闭开关或卸载时逐项还原。`MutationObserver` 跟随宿主重渲染，一帧合并一次。

## 时间视图

宿主左侧栏只有一种分组维度：按工作区。长会话列表要按时间读，只能自己看每行右边的「4 小时 / 1 天」。1.4.0 的做法不是另造一个列表，而是**沿用宿主列表，只补一层时间分段**：

| 决策 | 取舍 |
| --- | --- |
| 保留宿主列表 | 宿主管理选择、右键、拖拽与折叠。插件通过 `parentElement` 找到单行的 HoverCard 容器，在其上方预留 22px。标题用 `::before` 绘制并忽略指针事件。多行共用父级时，在首行外侧留出相同空间，保留 32px 行高和原有点击区域 |
| 跟随列表更新 | 监听子节点和 `data-row-key` 变化。每次同步对照新旧分段，在失去首行位置的元素上清除标题和间距。跨零点重新计算时也执行同样的清理 |
| 只在「单列表 + 最近更新」出现 | 分段标签描述的是时间顺序；工作区分组或手动排序里盖时间标题会自相矛盾。检测视图模式，不匹配就整层静默不生效 |
| 切换走宿主自己的菜单 | 视图状态存在 `localStorage` 的 `dsh.workspace.view.v5`，但直接写状态要重载才生效。插件先读状态，再驱动宿主的「视图选项」菜单（点 `menuitem`），只点真正需要的那项；只有菜单驱动失败时才退回「写状态 + 重载」，并且**只在没有回合运行时**重载，避免打断正在跑的回合 |
| 分桶按日历日 | `startOfDay` 用 `setDate` 而不是毫秒差，夏令时与跨月都按本地日历算：今天 / 昨天 / 过去 7 天 / 过去 30 天 / 更早按月 |
| 置顶单独成段 | 宿主的置顶来自 `workspaces.list` 的 `pinnedSessionIds`，与 `updatedAt` 排序无关；混进「今天」会让「置顶」这个状态消失 |

依赖：`[data-sidebar-workspace-header]` 里 `aria-label="视图选项"` 的按钮、菜单行 `button[role="menuitem"]` 的 `data-icon`（`flat-list` / `clock`）、视图状态键 `dsh.workspace.view.v5`、`sessions.list` 与 `workspaces.list` 快照。任一项缺失时：读不到状态只保留标题层，找不到菜单不切换也不重载。

## 动效与可访问性

状态星逐帧脉冲、面板入场和控件过渡都遵循 `prefers-reduced-motion` 与插件内的「动效」开关。面板使用 `role="dialog"`、`aria-modal`，开关使用 `role="switch"` 与 `aria-checked`，分段控件使用 `aria-pressed`，所有按钮保留可见焦点环和可读标签。
