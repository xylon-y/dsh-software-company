# dsh-software-company · DeepSeek Harness 软件开发团队插件

> 中文文档（即本文件，GitHub 首页默认展示）。English version: [README.en.md](README.en.md)

把 WorkBuddy `software-company` 专家团（1 主理人 + 4 成员）适配为 **DeepSeek Harness（DSH）0.3.0-rc.1** 可安装的**纯配置 Bundle**（宿主门控为 `>=0.3.0-rc.1`；rc.3 / rc.4 / rc.5 / alpha.3 / alpha.4 不在兼容声明内）。安装后宿主会多出 5 个 Agent Preset：1 个主理人 + 4 个成员，主理人通过 4 个具名委派工具按 SOP 编排交付。

本包**零 JS 入口**：不提供运行时代码、不声明任何 `dependencies` / `peerDependencies`、没有构建脚本；能力全部来自宿主自带的 `@deepseek-ai/dsh-*` 包。所有角色提示词以 `@deepseek-ai/dsh-persona` 的 `prefix` 内联进各自的 preset，并同时以 `agents/*.md` 提供可读副本（两者由静态自检保证逐字一致）。

> 正式花名（以原 `plugin.json` 为准）：齐活林（Qi，交付总监 / 主理人）、许清楚（Xu，产品经理）、高见远（Gao，架构师）、寇豆码（Kou，工程师）、严过关（Yan，QA 工程师）。

---

## 兼容性矩阵

| 项目 | 值 |
|------|-----|
| 目标宿主 | DeepSeek Harness（DSH） |
| 目标宿主版本 | `0.3.0-rc.1` |
| 官方 tag | `dsh-v0.3.0-rc.1` |
| Node 要求 | `^24.22.3 \|\| >=26.13.1`（`engines.node`） |
| 宿主门控 | `engines.dsh: ">=0.3.0-rc.1"` |
| 插件版本 | `0.7.0` |
| Bundle 类型 | 纯配置（patch 层：`./cordis.patch.yml`） |
| 适用 profile | `web`（桌面端 / headless 均自带 `@deepseek-ai/dsh-*` 包） |
| License | MIT |

---

### rc.5 网页搜索默认行为（按路由选择）

自 DSH `0.2.2-rc.5` 起，网页搜索默认按**模型请求的路由**选择提供方：DeepSeek 模型走 **Messages 服务端搜索**（搜索不按次收费）；其他路由以及模型请求之外的场景走 **DeepSeek Search API**。宿主侧 `WebSearchRequest` 新增可选字段 `llmProvider`，`web_search` 工具从 `agent.session.requestContext()` 读取当前路由；`dsh-base` 的 patch 不再固定 `web.searchProvider`。

本 bundle **不自设** `web.searchProvider`，`tool-web` 参数仍与官方 `standard` preset 对齐（`fetch: true`、`searchTimeoutMs: 60000`）。提供方由宿主设置决定：进入 **设置 → 插件 → 网页搜索与获取**，选择「自动」（按上述路由规则）或固定某一 provider。

---

## 0.7.0 / rc.1 增量适配说明

本次从 `0.6.0` / `dsh-v0.2.3-alpha.4` 升级到 `0.7.0` / `dsh-v0.3.0-rc.1`（`0.6.0` 已被远端占用，故插件版本跳到 `0.7.0` 避免冲突）：

1. **版本标识与门控**：插件 `0.6.0` → `0.7.0`；目标宿主与 tag → `0.3.0-rc.1` / `dsh-v0.3.0-rc.1`；`engines.dsh` → `>=0.3.0-rc.1`；`engines.node` 不变（`^24.22.3 || >=26.13.1`）。rc.1 的 prerelease 门控在宿主 `plugin-compatibility.ts:52` 仍以 `includePrerelease: true` 判定，`>=0.3.0-rc.1` 对 rc.1 成立、对 alpha.4 不成立。
2. **远端 `0.6.0` 成果全部保留**：alpha.4 桌面端真机验证事实在 `runtimeVerification` 逐字保留（rc.3 与 alpha.4 均已实测，rc.5 与 rc.1 为静态-only 四态）；5 个 preset 的 `excludedSkills` 矩阵与 `n12` 断言零改动；自检 PASS / SKIP / FAIL 三态机制与 `previousChangeSummary` 结构不变。
3. **能力零降级**：23 个 `@deepseek-ai/dsh-*` 包、5 个 preset（`order: 10–14`）、单 `- insert:`、`sc-` 行 id 前缀、lead 4 个委派实例、成员 0 spawn、`interrupt` 分布、`applyPatch: false` ×5、B3 表述全部保持；rc.1 官方 standard preset 与 alpha.4 逐字相同。
4. **破坏性变更防护**：rc.1 的 `tool-subagent` 移除 `persona` / `toolFilter` 字段；本 bundle 从未使用，新增 `n13` 负向断言（YAML 键精确正则，含行内值形态）防止回潮。
5. **静态自检**：新增 `n13` / `n14` / `n15` / `n16` 四项断言；`n9` 保持「alpha.4 已真机 / rc.5 仅静态」双向诚实，不推翻远端结论；总计 **55 项检查**。
6. **如实标注**：`runtimeVerification` 在 alpha.4 已实测之后追加 rc.1「仅静态自检 + 包级权威比对、无 0.3.0-rc.1 真机、PENDING」；已知限制 #1 同步声明；全文不出现任何 rc.1 运行时结论。
7. **文档修复**：双语首行链接改为行内链接；版本建议补 `npm i -g @deepseek-ai/dsh@0.3.0-rc.1`（因 npm `latest` 仍为 0.2.2-rc.5）；`since rc.1` 改为 `since 0.2.2-rc.1` 消除歧义；速查卡补交叉引用。

---

## 0.6.0 增量说明（真机验证 + 自检健壮性）

本次在 `0.5.0` 基础上做三件事，**目标宿主与 `engines` 门控不变**（仍为 `0.2.3-alpha.4` / `dsh-v0.2.3-alpha.4`）：

1. **补齐 alpha.4 真机证据**：已在 DSH NEXT 桌面端（内核 `0.2.3-alpha.4`、Node `v24.22.3`）实测——5 个 preset 全部加载，主理人 4 个 `delegate_to_*` 全部可用，成员正确自报身份，能力矩阵逐条为真（成员 0 个委派工具、无 `create_goal` / `update_goal` / `ask_user_question` / `interrupt_agent`；`document_*` 仅 PM 与工程师）。`runtimeVerification` 与已知限制 #1 同步更新为「alpha.4 已真机实测」。宿主日志中无任何 `software-company` 相关 patch 告警。
2. **修复自检脚本在安装目录的假失败**：`.github/` 与 `.gitignore` 是仓库专属脚手架，按 `package.json` 的 `files` 清单**不会**随包发布，因此 `0.5.0` 的 `l1` / `l2` / `n10` 在真实安装路径（`<profile>/node_modules/dsh-software-company`）必然 FAIL（46/49、退出码 1）。`scripts/verify.mjs` 改为 PASS / SKIP / FAIL 三态：仓库专属文件缺失时输出 SKIP 并给出依据（同时断言该路径确实不在 `files` 里，意外缺失仍然 FAIL），退出码 0。仓库内运行结果不变。新增 `n11`（engines 与 README 过期兼容声明，与 CI 解耦）与 `n12`（技能目录收窄矩阵），共 **51 项检查**（安装目录中 3 项显示 SKIP）。
3. **按 preset 收窄技能目录（消除真实能力降级）**：`@deepseek-ai/dsh-tool-skill` 的技能目录按 agent 作用域注入，`0.5.0` 起为 5 个 preset 的 `tool-skill` 行显式配置 `excludedSkills`——主理人排除 `office`（无 `tool-document`），架构师与 QA 排除 `office` + `software-company-sop`，产品经理与工程师排除 `software-company-sop`。此前成员能看到并加载自己**没有对应工具**的技能（如架构师加载 `office` 后调用 `document_*` 必然报 `unknown tool`）。`office` 的排除与 `tool-document` 的分布严格对齐，由 `n12` 断言。

---

## 0.5.0 / alpha.4 增量适配说明

本次从 `0.4.0` / `dsh-v0.2.2-rc.5` 升级到 `0.5.0` / `dsh-v0.2.3-alpha.4`，改动如下：

1. **版本标识与门控**：插件升为 `0.5.0`，目标宿主与 tag 对齐 `0.2.3-alpha.4` / `dsh-v0.2.3-alpha.4`；`engines.node` 改为 `^24.22.3 || >=26.13.1`，`engines.dsh` 改为 `>=0.2.3-alpha.4`（撤销 rc.3 / rc.4 / rc.5 / alpha.3 兼容声明，因 `tool-document` 在这些宿主上未声明验证；alpha.4 官方 standard preset 与 alpha.3 逐字相同）。
2. **包迁移（alpha.2 破坏性变更）**：PM 与 engineer preset 的行 id `tool-office` → `tool-document`、包名 → `@deepseek-ai/dsh-tool-document`；工具名 `office_*` → `document_*`；激活技能名仍为 `office`，参数 / 结果 / 错误码不变；`dsh-tool-office` 最高仅 alpha.2。
3. **表述修正（既存事实错误，非 alpha.4 回归）**：`send_message` 作用域改为「成员之间不得互相直连（纪律约束）；宿主层面允许同一 subagent 树内任意成员互发，隔离靠 prompt 约束与 `maxDepth: 1`」，并修正「成员 preset 提供 `interrupt_agent`」的错误（成员 `interrupt: false`，不注册该工具）。
4. **兜底与语义补全**：`list_agents` 补 `{ running, limit, agents }` 容量语义；`wait_agent` 补 `timeout_ms` 合法区间 10000–3600000 与默认值 30000 及 `WAIT_INVALID_TIMEOUT`；错误分类追加 `INVALID_TOOL_ARGUMENTS`（默认可重试）。
5. **静态自检**：白名单移除 `tool-office`、加入 `tool-document` 与 `tool-cordis`（仅白名单不启用）；`k1` 按 `tool-document` 断言；新增 `n1`–`n10` 共十项断言，总计 **49 项检查**。
6. **如实标注**：`runtimeVerification` 保留 rc.3 实测与 rc.5 静态历史，当时把 alpha.4 记为「仅静态自检 + 包级权威比对」（该结论已由 `0.6.0` 的 alpha.4 真机实测取代）；本包零依赖，不受 alpha.2「bundle 行包选择规则」影响；`/office-docx` 等命令已不存在，统一 `/office`。

---

## 0.4.0 / rc.5 增量适配说明

本次从 `0.3.1` / `dsh-v0.2.2-rc.3` 升级到 `0.4.0` / `dsh-v0.2.2-rc.5`，改动如下：

1. **版本标识**：插件版本升为 `0.4.0`，目标宿主与目标 tag 对齐 `0.2.2-rc.5` / `dsh-v0.2.2-rc.5`；`engines.dsh` 下限为 `>=0.2.2-rc.3`（0.4.0 时声明兼容 rc.3 / rc.4 宿主 —— **该兼容声明自 0.5.0 起撤销**）。
2. **搜索路由说明**：新增上节「rc.5 网页搜索默认行为（按路由选择）」，说明 `llmProvider` / `requestContext()` 与 Messages / Search API 的分工；本包不自设 `web.searchProvider`，`tool-web` 参数不变。
3. **prompt 澄清、兜底与边界**：产品经理的 Open Questions 改为经 `send_message` 回传主理人、由主理人代做结构化澄清；主理人「失败与超时兜底」新增 `CONTENT_REFUSED` 内容策略拒答处置（rc.4 起）；架构师、工程师、QA 的团队协作节各加第 6 条能力边界。
4. **自检断言**：`scripts/verify.mjs` 新增 m1 / m2 / m3 三项断言（compatibility 版本字段、双态验证标注、两版 README 搜索路由术语），h1 / h2 同时校验 rc.5 目标与 rc.3 兼容线，总计 39 项检查。
5. **如实标注**：`runtimeVerification` 与下文「已知限制」#1 明确 rc.3 真机实测、rc.5 仅静态自检且真机验证待办，不宣称 rc.5 运行时结论。

---

## rc.3 增量适配说明

本次从 `0.1.0` / `dsh-v0.2.2-rc.1` 升级到 `0.2.0` / `dsh-v0.2.2-rc.3`，改动如下：

1. **版本门控对齐**：`engines.dsh` 由 `>=0.2.2-rc.1` 提到 `>=0.2.2-rc.3`，插件版本提到 `0.2.0`，目标宿主 tag 对齐 `dsh-v0.2.2-rc.3`。
2. **主理人新增 `ask_user_question`**：lead preset 挂上 `@deepseek-ai/dsh-tool-ask-user`（无额外 config），需求不明确时用 `ask_user_question` 做结构化澄清。4 个成员 preset **刻意不挂**该工具 —— 成员直接问用户会破坏「所有信息流经主理人中转」的铁律。
3. **`tool-subagent-control` 的 `interrupt` 显式化**：5 个 preset 全部显式声明 `config.interrupt` —— 主理人为 `true`（可中止跑偏成员），成员为 `false`（成员 `maxDepth: 1` 没有下级，该能力本不可用，与官方 standard 一致）。
4. **静态自检白名单对齐 rc.3**：`scripts/verify.mjs` 的 `AUTHORITATIVE_PACKAGES` 更新为 rc.3 官方 standard preset 的完整包集合（含 `tool-ask-user`、`tool-office`（alpha.2 起改名为 `tool-document`）、`plan-mode`、`command-goal`、`tool-goal`、`workflow-ptc`、`tool-workflow` 等），并新增 `tool-ask-user` 分布与 `interrupt` 分布的专项检查。
5. **工具矩阵保持精简**：白名单只是「允许集合」，`0.2.0` 时本 bundle **未引入**任何 goal / plan / schedule / office 宿主可选能力。`0.3.0` 按已批准矩阵补挂了 `command-goal` / `tool-goal`（仅主理人）与 `tool-office`（alpha.2 起改名为 `tool-document`，仅产品经理与工程师），编排类能力依然全部关闭（见下文「能力启用矩阵（0.3.0）」）。

---

## 0.3.1 增量说明

1. **CI 门禁**：新增 `.github/workflows/verify.yml`，push/PR 时自动跑 `node scripts/verify.mjs`，并对 `agents/`、`skills/`、`cordis.patch.yml` 做模板变量起始符（`{{`）扫描（显式区分退出码：发现匹配或扫描失败均判失败）。e2e 冒烟 job 保持注释态（公开 CI 无 LLM 凭据）。
2. **主理人兜底**：lead persona 新增「失败与超时兜底（CRITICAL）」与「横向协商绕行（peer-consult via lead）」两节（completion notice 缺失时的等待 / 查状态 / 分级处置，重派时保留中断点），`agents/software-team-lead.md` 与 prefix 逐字一致。
3. **README 基线工具面说明**：能力启用矩阵表后注明该表只列 0.3.0 新增包，并补充 5 个 preset 共享的基线工具面（`tool-web` 参数、`tool-bash` / `tool-pwsh` 平台互斥等）。
4. **跨平台命令指引**：工程师与 QA 的 prompt 各加一句构建/测试命令的宿主 shell 书写指引（Windows 宿主仅 pwsh、Linux/macOS 宿主用 bash）。
5. **`.gitignore`**：新增忽略 `.tmp/`（本地开发残留，其中宿主 dump 可能含字面 `{{`，避免误入版本库）。

---

## 能力启用矩阵（0.3.0）

| preset | 新增包行 | config | 说明 |
|--------|---------|--------|------|
| `software-company-lead`（`sc-preset-lead`） | `@deepseek-ai/dsh-command-goal`（`command-goal`）+ `@deepseek-ai/dsh-tool-goal`（`tool-goal`） | 均无 config（字段全部有默认值） | 主理人管理跨阶段交付目标 |
| `software-company-product-manager` | `@deepseek-ai/dsh-tool-document`（`tool-document`） | 无 config（`activationSkills` 默认 `['office']`） | 可产出文档交付物（Word / Excel / PPT） |
| `software-company-engineer` | `@deepseek-ai/dsh-tool-document`（`tool-document`） | 同上 | 同上 |
| `software-company-architect` | 不挂任何新包 | — | 零扩展 |
| `software-company-qa-engineer` | 不挂任何新包 | — | 验收报告默认走对话内交付，不默认开 office |

> 说明：上表只列 **0.3.0 新增包**。5 个 preset 还共享同一**基线工具面**：`tool-web`（`fetch: true`、`searchTimeoutMs: 60000`，参数细节见「已知限制」#6）、`tool-bash` / `tool-pwsh` 按宿主平台互斥启用（win32 用 pwsh、非 win32 用 bash，`disabled` 用 `!!js` 平台表达式）、`tool-fs` / `tool-fs-search` / `tool-jobs` / `tool-skill` / `tool-todo` / `tool-present`、`agent-instructions`、`time-context` 与 compaction 组等。

设计原则：**编排类能力不开放给成员，产物类能力按角色需要挂载** —— `plan-mode`、`tool-schedule`、`workflow-ptc`、`tool-workflow` 刻意保持零启用，成员依旧不得委派下级、不得绕过主理人直达用户。

---

## 安装

### CLI

```
dsh plugin --profile web add github:xylon-y/dsh-software-company
```

该命令会把本仓库加入所选 profile 的 `dsh.profile.bundles`。

### 桌面端

打开 **Plugins → Add plugin**，粘贴仓库 URL：

```
https://github.com/xylon-y/dsh-software-company
```

> **版本建议**：0.3.0-rc.1 宿主为推荐目标（官方 standard preset 与 alpha.4 逐字相同；注意 npm `latest` 仍指向 0.2.2-rc.5，请用 `npm i -g @deepseek-ai/dsh@0.3.0-rc.1` 显式安装）；rc.3 / rc.4 / rc.5 / alpha.3 / alpha.4 不在兼容声明内。升级前建议备份 `~/.dsh` 配置目录。

### 安装后

**重启对应 profile**（或重启桌面端），让 patch 层参与配置组装。建议随后用 `dsh --dump-config` 做一次组合配置自检（见下文）。

---

## 使用

新建会话时，在 **Agent Preset** 下拉中选择 **「软件开发团队 · 交付总监（齐活林 Qi）」**（`software-company-lead`）；也可在设置里把它设为默认 preset。随后直接描述需求，主理人齐活林会先判定工作流类型（快速模式 / BugFix / 标准 SOP / 部分工作流），再分派给成员。

> 只有主理人 preset 持有 4 个委派工具。4 个成员 preset 只挂 `@deepseek-ai/dsh-tool-subagent-control`（`interrupt: false`，因此只注册 `send_message` / `list_agents`，不注册 `interrupt_agent`），不能再委派下级代理；成员之间不得互相直连是 prompt 纪律约束，不是宿主强制（宿主 `send_message` 允许同一 subagent 树内任意成员互发）。子代理完成通知（completion notice）会自动回到主理人，无需轮询或 sleep。

---

## 5 个 Agent Preset 与 4 个委派工具

| 角色 | 花名 | `config.id` | `order` | 主理人委派工具 |
|------|------|-------------|---------|----------------|
| 主理人 / 交付总监 | 齐活林（Qi） | `software-company-lead` | 10 | 持有下列全部 4 个 |
| 产品经理 | 许清楚（Xu） | `software-company-product-manager` | 11 | `delegate_to_pm` |
| 架构师 | 高见远（Gao） | `software-company-architect` | 12 | `delegate_to_architect` |
| 工程师 | 寇豆码（Kou） | `software-company-engineer` | 13 | `delegate_to_engineer` |
| QA 工程师 | 严过关（Yan） | `software-company-qa-engineer` | 14 | `delegate_to_qa` |

`order` 使用 10-14，避开官方 `standard` preset 的 1。每个委派工具都是 `@deepseek-ai/dsh-tool-subagent` 的一个独立实例：`provider: spawn`、`maxDepth: 1`、显式 `agentPreset`，`toolName` 全局唯一。这些实例包在 `delegation` 的 `cordis:group` 里，并保留 `isolate: { workflowEngine: true }`。

---

## 四种工作流

| 工作流 | 判定条件 | 阶段顺序 |
|--------|---------|---------|
| ⚡ 快速模式 | 单页面应用 / 小游戏 / 工具脚本 / ≤ 10 个源文件 | 用户需求 → `delegate_to_engineer`（一次性写完全部代码）→ `delegate_to_qa` → 交付 |
| 🔧 BugFix | 用户报告明确 Bug、非新功能 | Bug 报告 → `delegate_to_engineer`（定位 + 修复）→ `delegate_to_qa`（仅回归） |
| 🏗️ 标准 SOP | 中大型 / 多模块 / 涉及前后端 / > 10 个源文件 | PRD → 系统设计 + 任务分解 → 编码 + 全局一致性审查 → 测试 + 智能路由 |
| 📋 部分工作流 | 仅需分析 | 只分派单个成员：仅 PRD / 架构评审 / 代码实现 / 仅测试 / 市场调研 |

质量关卡：工程师完成全部文件后做 `IS_PASS` 全局一致性审查（最多 2 轮）；QA 每轮做智能路由判定 `Engineer / QA / NoOne`，最多 2 轮测试。其余铁律：顺序流转、信息传递含前序完整上下文、反馈回路、语言一致性、文档化、结构化输出、增量开发支持、成员结论为准而主理人只做编排。最终交付总结必含 **TL;DR / 交付概览 / 文件清单 / 用户下一步建议**。

---

## 可选 Skill 安装

主理人的完整 SOP 已内联在 persona `prefix` 中，**默认即可工作**。仓库自带的 `skills/software-company-sop/SKILL.md` 是可选的**项目级增强**速查卡（路由判定表、角色与委派映射、四种工作流阶段、质量关卡、交付规范、消息中转铁律）。

插件包内的 `skills/` **不会**被 DSH 自动发现。`@deepseek-ai/dsh-skill-filesystem` 只扫描 `<project>/.dsh/skills`、`<project>/.agents/skills`、`customSkillDirs` 与用户目录，且只扫一层 `<name>/SKILL.md`。因此需要手动复制：

```
mkdir -p <project>/.dsh/skills
cp -r skills/software-company-sop <project>/.dsh/skills/
```

复制后应存在 `<project>/.dsh/skills/software-company-sop/SKILL.md`，模型即可通过 `skill` 工具按需加载。不要用 `!!js` 之类手段去猜插件包路径（脆弱且可能被执行策略拦截）。
用户级 `$DSH_HOME/skills` 与项目级 `.dsh/skills` **等价有效**：复制到用户级目录一次即对全局所有项目生效（当前部署即用用户级）。本 bundle 不提供安装脚本（与零 `scripts` 契约一致）。

自 `0.6.0` 起，这张速查卡**只对主理人可见**：4 个成员 preset 的 `tool-skill` 行都用 `excludedSkills` 排除了 `software-company-sop`，因此成员的技能目录里不会出现它、`skill` 工具加载它会返回 `SKILL_NOT_FOUND`、`/software-company-sop` 手势同样被宿主忽略。这是刻意设计——SOP 编排属于主理人职责，成员只需自己的角色提示词。若你希望某个成员也能加载它，删除该 preset `tool-skill` 行 `excludedSkills` 里的对应条目即可（`scripts/verify.mjs` 的 `n12` 会随之失败，需同步更新期望矩阵）。

---

## 验证

零第三方依赖，Node 原生即可运行：

```
node scripts/verify.mjs
```

会逐项输出 PASS / SKIP / FAIL 并汇总；任一项 FAIL 则退出码为 1。`.github/` 与 `.gitignore` 属于仓库专属脚手架、不随包发布，因此这三项（`l1` / `l2` / `n10`）在安装目录（`<profile>/node_modules/dsh-software-company`）会显示 SKIP 而非 FAIL。覆盖：`package.json` 字段与版本门控、`files` 清单、`cordis.patch.yml` 结构（单个 `- insert:`、5 个 `sc-` 行、行 id / `config.id` 唯一、`agentPreset` / `toolName` 合法、成员无委派实例）、`prefix` 与 `agents/*.md` 逐字一致、prompt 插值安全、Skill frontmatter 与长度、`tool-skill` 的 `excludedSkills` 矩阵、两份 README 的安装命令等。

### 组合配置自检（建议真机执行）

```
dsh --dump-config
```

核对：5 个 `software-company-*` preset 出现在组合后的配置树中；每个 preset 的 `plugins[0]` 是 `@deepseek-ai/dsh-persona`；只有主理人 preset 含 4 个 `tool-subagent` 实例；没有任何宿主已有的顶层行 id 被覆盖。因为 patch 层的 `config` 是**整段替换**而非深合并，本 bundle 只 `insert` 全新的 `sc-` 前缀行。

---

## 已知限制（如实标注）

1. **验证状态（如实标注）**：`0.2.2-rc.3` 与 `0.2.3-alpha.4` 桌面端均已实测（5 个 preset 全部加载、4 个 `delegate_to_*` 工具可用、4 名成员正确自报身份；alpha.4 另核对能力矩阵逐条为真，宿主日志无本插件 patch 告警）；**`0.2.2-rc.5` 仅完成静态自检，未真机验证**（该版本已被 alpha.4 取代）。`0.3.0-rc.1` 亦仅完成静态自检 + 包级权威比对，**本机无 rc.1 真机验证**，请勿据本包推断 rc.1 运行时结论。仍建议在自有宿主上跑一次 `dsh --dump-config` 复核组合配置。`compatibility.json` 的 `runtimeVerification` 同步记录该状态。
2. **纯配置 Bundle**：不提供自定义运行时工具、UI 或 JS 入口；所有能力依赖宿主 profile 自带的 `@deepseek-ai/dsh-*` 包。
3. **token 开销**：完整 SOP 作为 persona `prefix` 注入系统提示，每轮对话都会携带，会增加每轮 token 消耗。
4. **消息拓扑**：`send_message` 在宿主层面允许同一 subagent 树内的任意成员互发（`list_agents` 的工具描述明写 "You can message any other agent in the subagent tree"），**成员之间不得互相直连是本 bundle 的 prompt 纪律约束，不是宿主强制** —— 隔离靠 prompt 约束与 `maxDepth: 1` 保证。因此「所有跨成员信息流经主理人中转」依赖成员遵守纪律；需要横向协商时走「横向协商绕行（peer-consult via lead）」由主理人中转。
5. **不要覆盖官方 `standard` preset**：本 bundle 只 `insert` 全新的 `sc-` 前缀行，不改动 `agent-preset-registry` / `system-prompt` / `skill-filesystem` / `tool-skill` / `agent-loop` 等宿主顶层行；请勿手工把它改成 `replace`。
6. **已启用工具的参数与官方 standard 对齐（工具面是刻意收窄的子集）**：本包启用核心编码工具；`plan` / `schedule` / `workflow` 刻意未启用，`goal` 仅主理人、`document`（`document_*` 工具，激活技能名 `office`）仅产品经理与工程师（见上文「能力启用矩阵（0.3.0）」）。对已启用的工具，参数与官方 standard 保持一致：shell 工具按宿主平台条件禁用 —— `@deepseek-ai/dsh-tool-bash` 在 win32 禁用、`@deepseek-ai/dsh-tool-pwsh` 在非 win32 禁用（`disabled` 使用 `!!js` 表达式在 patch 层求值）；`tool-fs` 关闭 `applyPatch`（alpha.4 起该键不再冗余，删除即等于开启 `apply_patch`，故刻意保留）、`tool-fs-search` 关闭 `sampleOverCapGlobResults`、`tool-todo` 开启 `allowParallelInProgress`、`tool-web` 开启 `fetch` 并设 `searchTimeoutMs: 60000`、`compaction-tool-result-pruner` 设 `thresholdChars: 8192` / `headChars: 4096` / `tailChars: 1024`。本包**不自设** `web.searchProvider`：rc.5 起搜索提供方按模型请求路由由宿主选择（见上节「rc.5 网页搜索默认行为（按路由选择）」），属于宿主行为而非本包参数。
7. **prompt 变量插值**：DSH 会对 persona `prefix` 做变量插值，未注册变量会导致 prompt 组装失败；本包所有 `prefix` 与 `agents/*.md` 正文均已确保不含模板变量起始符（两个连续的左花括号），自定义修改时请勿引入。
8. **Node 门控**：`engines.node: "^24.22.3 || >=26.13.1"` 是 DSH 0.2.3-alpha.4 的要求（alpha.1 起）；`scripts/verify.mjs` 本身只用 Node 原生 API，但请在满足门控的环境运行。

---

## 目录结构

```
dsh-software-company/
├── package.json                 # 纯配置 bundle 声明 + engines 门控 + dsh.bundle.patch
├── cordis.patch.yml             # 单个 - insert: 内含 5 个 Agent Preset
├── agents/                      # DSH 版角色提示词（可读源，prefix 由此逐字注入）
│   ├── software-team-lead.md
│   ├── software-product-manager.md
│   ├── software-architect.md
│   ├── software-engineer.md
│   └── software-qa-engineer.md
├── skills/software-company-sop/SKILL.md   # 可选项目级增强
├── scripts/verify.mjs          # 零依赖静态自检
├── README.md（中文，默认首页）/ README.en.md（English）
├── compatibility.json
├── LICENSE
└── .gitignore
```

## License

MIT © 2026 xylon-y
