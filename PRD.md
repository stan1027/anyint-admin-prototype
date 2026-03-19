# anyint Admin 后台管理系统 — 产品需求文档 (PRD)

> 版本: v1.0
> 日期: 2026-03-19
> 作者: Stan
> 目标读者: 后端开发工程师
> 原型地址: `http://localhost:5173/` (admin / admin)

---

## 1. 项目概述

### 1.1 背景

anyint 是一个 AI 模型 API 转发平台，分为**国内站**（人民币计价）和**海外站**（美元计价）。本系统为 anyint 的管理后台，用于模型配置、定价管理、用户运营、系统监控等。

### 1.2 核心设计原则

- **双站双币种**: 每个模型有一个原始计价货币（`originalCurrency: USD | CNY`），原始价格始终保留，汇率换算在展示/导入时按需执行
- **汇率可编辑**: 管理员可手动调整 USD/CNY 汇率（默认 7.25），换算只影响展示和导入，不修改原始价格
- **导入导出闭环**: 海外站配置 USD 模型 → 导出 → 导入国内站（自动转换 USD→CNY） → 国内站配置 CNY 模型 → 导出 → 导入海外站（自动转换 CNY→USD）
- **只转换外币**: 导入时只对与当前站点不同货币的模型做汇率转换，同币种模型原样导入

---

## 2. 系统架构

### 2.1 用户认证

| 接口 | 方法 | 说明 |
|------|------|------|
| `/api/auth/login` | POST | 登录，参数: `{ username, password }`，返回 token |
| `/api/auth/check` | GET | 验证 token 有效性，Header: `Authorization: Bearer {token}` |
| `/api/auth/change-password` | POST | 修改密码，参数: `{ currentPassword, newPassword }` |

**密码强度要求**:
- 至少 8 个字符
- 包含大写字母
- 包含小写字母
- 包含数字
- 强度评分 ≥ 3（Good）才可提交

### 2.2 全局状态

| 字段 | 类型 | 说明 | 持久化 |
|------|------|------|--------|
| `siteType` | `'domestic' \| 'overseas'` | 当前操作的站点 | localStorage |
| `exchangeRate` | `number` | USD/CNY 汇率，默认 7.25 | localStorage + 数据库 |
| `localCurrency` | `'USD' \| 'CNY'` | 由 siteType 派生 | — |

**汇率转换公式**:
- USD → CNY: `price * exchangeRate`
- CNY → USD: `price / exchangeRate`

---

## 3. 数据模型

### 3.1 Model（AI 模型）

```typescript
interface Model {
  id: string;                           // 唯一标识
  modelName: string;                    // 模型 ID（如 "gpt-4o"）
  displayName: string;                  // 显示名称（如 "GPT-4o"）
  description: string;                  // 英文描述
  descriptionZh: string;               // 中文描述
  provider: string;                     // 提供商（如 "OpenAI"）
  category: string;                     // 分类: Text | Image | Audio | Embedding
  tier: string;                         // 层级: Premium | Standard | Economy
  mode: string;                         // 模式: chat | completion | embedding | image | audio
  contextWindow: number;                // 上下文窗口（tokens）
  maxOutput: number;                    // 最大输出（tokens）
  modelSeries: string;                  // 模型系列（如 "GPT", "Claude"）
  originalCurrency: 'USD' | 'CNY';      // 原始计价货币（核心字段）

  // === 基础定价（每 1M tokens） ===
  inputPrice: number;                   // 输入价格
  outputPrice: number;                  // 输出价格
  cachedReadPrice: number;              // 缓存读取价格
  cachedWritePrice: number;             // 缓存写入价格
  imageOutputPrice: number;             // 图片输出价格
  audioInputPrice: number;              // 音频输入价格
  audioOutputPrice: number;             // 音频输出价格
  audioCachedReadPrice: number;         // 音频缓存读取价格

  // === 梯度定价（可选，按阈值升序排列） ===
  inputPriceTiers: PriceTier[];         // 输入梯度定价
  outputPriceTiers: PriceTier[];        // 输出梯度定价
  cachedReadPriceTiers: PriceTier[];    // 缓存读取梯度定价
  cachedWritePriceTiers: PriceTier[];   // 缓存写入梯度定价

  // === 计费模式 ===
  billingMode: 'token_based' | 'per_request' | 'duration_based';
  costPerRequest: number;               // 按次计费时的单次费用

  // === 状态标记 ===
  isActive: boolean;                    // 是否启用
  isFree: boolean;                      // 是否免费
  isPublic: boolean;                    // 是否公开可见

  // === 能力与标签 ===
  tags: string[];                       // 标签（预设: hot/recommended/new/deprecated + 自定义）
  capabilityCategories: string[];       // 能力（预设: function_calling/vision/json_mode/streaming/embeddings/fine_tuning/code_interpreter/file_search/image_generation/audio/video + 自定义）
  inputModalities: string[];            // 输入模态: text | image | audio | video
  outputModalities: string[];           // 输出模态: text | image | audio | video

  createdAt: string;                    // 创建时间 (ISO 8601)
  updatedAt: string;                    // 更新时间 (ISO 8601)
}
```

### 3.2 PriceTier（梯度定价）

```typescript
interface PriceTier {
  threshold: number;        // 阈值（tokens），如 0、128000、200000
  pricePerMillion: number;  // 该阈值以上的每 1M tokens 价格
}
```

**梯度定价说明**:
- 数组按 `threshold` 升序排列
- 第一项 threshold 通常为 0，表示基础价格
- 例: `[{ threshold: 0, price: 2.50 }, { threshold: 128000, price: 1.25 }]` 表示 0-128K tokens 按 $2.50/M，128K 以上按 $1.25/M
- 如果数组为空，则使用基础定价（`inputPrice` 等字段）

### 3.3 PriceTemplate（价格模板）

```typescript
interface PriceTemplate {
  id: string;
  name: string;
  description: string;
  inputPrice: number;
  outputPrice: number;
  cachedReadPrice: number;
  cachedWritePrice: number;
  createdAt: string;
}
```

### 3.4 ModelQuota（模型配额）

```typescript
interface ModelQuota {
  id: string;
  modelName: string;         // 关联的模型名称
  dailyLimit: number;         // 每日限额（请求次数）
  currentUsage: number;       // 当前已用量
  isActive: boolean;
  description: string;
}
```

### 3.5 Operation（运营操作项）

```typescript
interface Operation {
  id: string;
  operationName: string;      // 操作 ID（如 "web_search"）
  displayName: string;        // 显示名称
  provider: string;
  category: string;           // chat | image_processing | audio_processing | video_generation | embedding | query | vision
  billingMode: 'token_based' | 'per_request' | 'duration_based';
  costPerRequest: number;
  isActive: boolean;
  isFree: boolean;
}
```

### 3.6 Notification（通知）

```typescript
interface Notification {
  id: string;
  title: string;
  content: string;
  type: 'activity_promotion' | 'system_announcement';
  target: 'all' | 'specific';
  targetUserIds?: string[];    // target='specific' 时的用户 ID 列表
  status: 'draft' | 'scheduled' | 'sent' | 'cancelled';
  scheduledAt?: string;
  sentAt?: string;
  recipientCount: number;
  createdAt: string;
}
```

### 3.7 BugFeedback（Bug 反馈）

```typescript
interface BugFeedback {
  id: string;
  bugType: string;
  description: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  contactInfo: string;
  createdAt: string;
}
```

### 3.8 Campaign（批量活动）

```typescript
interface Campaign {
  id: string;
  campaignCode: string;        // 活动代码（如 "WELCOME2026"）
  campaignName: string;
  userCount: number;            // 目标用户数
  actualUserCount: number;      // 实际处理用户数
  amountPerUser: number;        // 每人金额
  totalAmount: number;          // 总金额 = userCount * amountPerUser
  status: 'pending' | 'processing' | 'completed' | 'failed';
  description: string;
  createdAt: string;
  users?: CampaignUser[];
}

interface CampaignUser {
  userId: string;
  username: string;
  email: string;
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
}
```

### 3.9 AuditLogEntry（审计日志）

```typescript
interface AuditLogEntry {
  id: string;
  timestamp: string;
  user: string;                 // 操作人
  action: string;               // 动作类型（见下方枚举）
  entityType: string;           // 实体类型（model, template, notification 等）
  entityId: string;
  details: string;              // 操作描述
  changes?: Record<string, { old: any; new: any }>;  // 字段变更详情
}
```

**action 枚举值**: `create`, `update`, `delete`, `batch_edit`, `apply_template`, `update_tags`, `batch_import`, `export`, `toggle_active`, `send_notification`, `add_balance`, `snapshot`

### 3.10 ConfigSnapshot（配置快照）

```typescript
interface ConfigSnapshot {
  id: string;
  timestamp: string;
  user: string;
  description: string;
  modelCount: number;
}
```

---

## 4. 页面功能详细说明

### 4.1 登录页 (`/login`)

**功能**: 管理员登录认证

**表单字段**:
| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| username | text | ✅ | 用户名 |
| password | password | ✅ | 密码 |

**交互**:
- 提交后显示 loading 状态
- 登录成功：存储 token 到 localStorage，跳转到 `/`
- 登录失败：显示红色错误横幅

**API**: `POST /api/auth/login`

---

### 4.2 全局布局

#### 4.2.1 侧边栏导航

5 个导航分组:

| 分组 | 菜单项 | 路径 |
|------|--------|------|
| Main | Dashboard | `/` |
| Model Management | Models | `/models` |
| | Model Quotas | `/model-quotas` |
| | Price Templates | `/price-templates` |
| Operations | Operations | `/operations` |
| | Campaigns | `/batch-campaigns` |
| Users | User Balance | `/user-balance` |
| | Notifications | `/notifications` |
| | Feedback | `/bug-feedbacks` |
| System | Audit Logs | `/audit-logs` |
| | Settings | `/settings` |

底部功能: 主题切换（明/暗）、侧边栏折叠、退出登录

#### 4.2.2 顶部栏

| 元素 | 功能 |
|------|------|
| 站点切换按钮 | 切换国内站（红色标记，CNY）/ 海外站（蓝色标记，USD） |
| 汇率编辑器 | 显示 `USD/CNY: 7.25`，点击进入编辑模式，回车/失焦保存 |
| 当前货币显示 | 显示 USD 或 CNY |
| 用户头像 | 显示管理员标识 |

---

### 4.3 Dashboard (`/`)

**功能**: 平台数据概览

#### 统计卡片（5 个）

| 卡片 | 数据 | 趋势 |
|------|------|------|
| 总用户数 | 用户总数 | 环比百分比 |
| 活跃用户 | 当月活跃用户 | 环比百分比 |
| Token 总用量 | Token 消耗总量 | 环比百分比 |
| 收入 | 总收入（按当前站点货币显示） | 环比百分比 |
| 请求总数 | API 请求总数 | 环比百分比 |

**API**:
- `GET /api/dashboard/stats` — 返回 5 个统计指标及环比趋势

#### 收入分布图（按提供商）

横向柱状图，显示各 Provider 收入金额。

**API**: `GET /api/dashboard/revenue-by-provider`

#### 最近活动

时间线列表，显示最近 5 条操作记录。

**API**: `GET /api/dashboard/recent-activity?limit=5`

#### 热门模型排行

| 列 | 说明 |
|----|------|
| 排名 | 1-5，前 3 名有颜色标记 |
| 模型名 | 模型显示名 |
| 请求数 | 格式化数字 |
| Token 用量 | 格式化数字 |
| 占比 | 相对于第 1 名的进度条 |

**API**: `GET /api/dashboard/top-models?limit=5`

---

### 4.4 Models 页面 (`/models`) — 核心页面

**功能**: 模型的完整生命周期管理，包括 CRUD、导入导出、批量编辑、定价配置、能力配置。

#### 4.4.1 列表页

##### 筛选器

| 筛选项 | 类型 | 可选值 |
|--------|------|--------|
| 搜索 | 文本 | 搜索 modelName、displayName、provider |
| 提供商 | 下拉 | 动态生成（从现有模型的 provider 去重） |
| 分类 | 下拉 | Text / Image / Audio / Embedding |
| 层级 | 下拉 | Premium / Standard / Economy |
| 货币 | 下拉 | USD / CNY |
| 状态 | 下拉 | Active / Inactive |
| 标签 | 切换按钮 | hot / recommended / new / deprecated（可多选） |
| 重置 | 按钮 | 清除所有筛选条件 |

**API**: `GET /api/models?search=&provider=&category=&tier=&currency=&status=&tags=&page=1&pageSize=15`

##### 表格列

| 列 | 内容 |
|----|------|
| 勾选框 | 单选/全选（仅当前页） |
| Model | 显示名（粗体）、模型名（小字）、上下文窗口 badge、原始货币 badge（USD 蓝色 / CNY 红色） |
| Provider | 提供商名称 |
| Category | 彩色标签 |
| Pricing (per 1M tokens) | 多行紧凑展示（见下方详细说明） |
| Capabilities | 前 3 个能力标签 + "+N" 溢出 |
| Tags | 彩色标签（带 emoji） |
| Status | Active（绿色）/ Inactive（灰色） |
| Actions | 操作下拉菜单 |

**价格列展示逻辑**:
- **Input**: 有梯度时显示 `$2.50 → $1.25`（首级→末级），无梯度时显示 `$2.50`
- **Output**: 同上
- **Cache R**: 缓存读取价，有值才显示，支持梯度展示
- **Cache W**: 缓存写入价，有值才显示，支持梯度展示
- **Audio In**: 音频输入价，有值才显示
- **Audio Cache**: 音频缓存价，有值才显示
- **Audio Out**: 音频输出价，有值才显示
- **Image Out**: 图片输出价，有值才显示
- **汇率换算行**: 仅当模型原始货币 ≠ 当前站点货币时显示（如国内站看 USD 模型），显示 `≈ In:` 和 `≈ Out:` 的换算价

##### 操作下拉菜单（每行）

| 操作 | 说明 |
|------|------|
| Edit | 打开编辑弹窗，加载当前模型数据 |
| Clone | 打开创建弹窗，预填当前模型数据（modelName 加 `-copy` 后缀） |
| Copy JSON | 将完整模型 JSON 复制到剪贴板 |
| API Example | 打开 API 示例弹窗 |
| Calculator | 打开定价计算器弹窗 |
| Enable/Disable | 切换 isActive 状态 |
| Delete | 打开删除确认弹窗 |

##### 批量操作（选中模型后顶部显示）

| 操作 | 说明 |
|------|------|
| Batch Edit | 打开批量编辑弹窗 |
| Enable | 批量启用选中模型 |
| Disable | 批量禁用选中模型 |

##### 分页

- 每页 15 条
- 显示 "Showing X-Y of Z"
- 页码按钮（最多 7 页 + 省略号 + 尾页）

#### 4.4.2 创建/编辑模型弹窗

分 4 个 Tab 页，底部有 Back / Next / Cancel / Create(Update) 按钮。

**特殊功能**: 创建新模型时，标题栏有 **"Load from JSON"** 按钮，可上传 `.json` 文件自动预填表单（支持单个模型对象或数组取第一个）。

##### Tab 1: Basic Info（基本信息）

| 字段 | 类型 | 必填 | 默认值 | 说明 |
|------|------|------|--------|------|
| modelName | text | ✅ | — | 模型标识，如 "gpt-4o" |
| displayName | text | | — | 显示名称 |
| provider | text | | — | 提供商 |
| modelSeries | text | | — | 模型系列 |
| category | select | | Text | Text / Image / Audio / Embedding |
| tier | select | | Standard | Premium / Standard / Economy |
| mode | select | | chat | chat / completion / embedding / image / audio |
| contextWindow | number | | 128000 | 上下文窗口大小 |
| maxOutput | number | | 4096 | 最大输出长度 |
| description | textarea | | — | 英文描述 |
| descriptionZh | textarea | | — | 中文描述 |

##### Tab 2: Pricing（定价）

**基础设置**:

| 字段 | 类型 | 说明 |
|------|------|------|
| originalCurrency | select | USD / CNY — 原始计价货币 |
| billingMode | select | token_based / per_request / duration_based |

**文本定价（每 1M tokens）**:

| 字段 | 说明 |
|------|------|
| inputPrice | 输入价格 |
| outputPrice | 输出价格 |
| cachedReadPrice | 缓存读取价格 |
| cachedWritePrice | 缓存写入价格 |

**多模态定价（每 1M tokens）**:

| 字段 | 说明 |
|------|------|
| imageOutputPrice | 图片输出价格 |
| audioInputPrice | 音频输入价格 |
| audioOutputPrice | 音频输出价格 |
| audioCachedReadPrice | 音频缓存读取价格 |

**按次计费**（仅 billingMode = per_request 时显示）:

| 字段 | 说明 |
|------|------|
| costPerRequest | 每次请求费用 |

**梯度定价（Tiered Pricing）**:

4 种价格类型各自可配置梯度：
- Input (Prompt) Tiers
- Output (Completion) Tiers
- Cached Read Tiers
- Cached Write Tiers

每种类型:
- **"+ Add Tier"** 按钮添加新层级
- 每层有两个字段: `threshold`（阈值，tokens）和 `pricePerMillion`（该级价格）
- 可删除单层
- 新增层的默认阈值 = 上一层阈值 + 128000
- 空数组 = 使用上面的基础定价

**API**:
- `POST /api/models` — 创建
- `PUT /api/models/{id}` — 更新

##### Tab 3: Capabilities（能力配置）

**模型能力（多选 + 自定义）**:

预设选项（11 个）:
`function_calling`, `vision`, `json_mode`, `streaming`, `embeddings`, `fine_tuning`, `code_interpreter`, `file_search`, `image_generation`, `audio`, `video`

- 可通过输入框自定义添加新能力
- 输入自动转为小写、空格替换为下划线
- 已选能力显示为可删除的 chip 标签

**输入模态（多选）**: `text`, `image`, `audio`, `video`

**输出模态（多选）**: `text`, `image`, `audio`, `video`

##### Tab 4: Settings & Tags（设置与标签）

**设置开关**:

| 字段 | 说明 |
|------|------|
| isActive | 模型是否可用于 API 调用 |
| isFree | 是否免费使用 |
| isPublic | 是否在模型列表中公开可见 |

**标签（多选 + 自定义）**:

预设选项: `hot`（🔥）、`recommended`（⭐）、`new`（✨）、`deprecated`（⚠️）

- 可通过输入框自定义添加新标签
- 已选标签显示为可删除的 chip 标签

#### 4.4.3 导入模型弹窗

**目的**: 从 JSON 文件或粘贴文本导入模型到当前站点

**界面元素**:

| 元素 | 说明 |
|------|------|
| 当前站点提示 | 显示当前是国内站还是海外站 |
| 汇率提示 | 显示当前汇率值 |
| 文件上传区域 | 拖拽/选择 `.json` 文件 |
| JSON 粘贴框 | 多行文本框，手动粘贴 JSON |
| 货币转换开关 | 勾选后，外币模型自动按汇率转换 |
| "Parse & Preview" 按钮 | 解析 JSON 并预览 |
| 预览表格 | 最多显示 10 行 |
| 导入按钮 | 执行导入 |

**预览表格列**:

| 列 | 说明 |
|----|------|
| Model | 模型名 |
| Currency | 原始货币（蓝色=USD，红色=CNY） |
| Input | 输入价格 |
| Output | 输出价格 |
| Convert? | 是否需要转换（显示 "→ CNY" 或 "No"） |

**导入业务逻辑**:
1. 解析 JSON（数组格式）
2. 如果开启货币转换:
   - 模型原始货币 = 站点货币 → 原样导入
   - 模型原始货币 ≠ 站点货币 → 转换以下字段: `inputPrice`, `outputPrice`, `cachedReadPrice`, `cachedWritePrice`, `imageOutputPrice`, `audioInputPrice`, `audioOutputPrice`，并将 `originalCurrency` 改为站点货币
3. 如果关闭货币转换: 全部原样导入
4. 导入策略: modelName 已存在 → 更新；不存在 → 新增

**API**: `POST /api/models/import` — 参数: `{ models: Model[], convertCurrency: boolean, targetCurrency: 'USD' | 'CNY', exchangeRate: number }`

#### 4.4.4 导出模型弹窗

**导出范围选项**（单选）:

| 选项 | 说明 |
|------|------|
| All models | 导出所有模型（显示总数） |
| USD models only | 仅导出 originalCurrency=USD 的模型（显示数量） |
| CNY models only | 仅导出 originalCurrency=CNY 的模型（显示数量） |
| Selected models | 仅导出勾选的模型（显示选中数量，未选中时禁用） |

**导出格式**: JSON 文件，保留原始货币和价格不做转换

**API**: `GET /api/models/export?scope=all|usd|cny&ids=id1,id2`

#### 4.4.5 批量编辑弹窗

**操作类型**（下拉选择）:

| 操作 | 参数 | 说明 |
|------|------|------|
| Price Multiplier | 倍率数值（如 1.1） | 对选中模型的 inputPrice、outputPrice、cachedReadPrice 乘以倍率。1.1 = 加价 10%，0.9 = 降价 10% |
| Set Category | 分类选择 | 批量设置分类 |
| Set Tier | 层级选择 | 批量设置层级 |

**API**: `PUT /api/models/batch` — 参数: `{ ids: string[], operation: string, value: any }`

#### 4.4.6 API 示例弹窗

**功能**: 为选定模型生成 API 调用示例代码

3 个 Tab：
- **cURL**: 命令行示例
- **Python**: Python SDK 示例
- **Node.js**: JavaScript SDK 示例

每个 Tab 有独立的 **Copy** 按钮

#### 4.4.7 定价计算器弹窗

**功能**: 根据输入/输出 Token 数量计算费用

| 字段 | 说明 |
|------|------|
| Input Tokens | 输入 token 数（默认 1000） |
| Output Tokens | 输出 token 数（默认 1000） |

**计算结果显示**:
- Input cost: 单价 × tokens / 1M
- Output cost: 单价 × tokens / 1M
- **Total（原始货币）**: inputCost + outputCost
- **Converted（目标货币）**: 按汇率换算后的总价

#### 4.4.8 删除确认弹窗

- 警告图标
- 确认文案: "Are you sure you want to delete "{modelName}"?"
- Cancel + Delete 按钮

**API**: `DELETE /api/models/{id}`

---

### 4.5 Model Quotas（模型配额）(`/model-quotas`)

**功能**: 配置模型的每日免费调用限额

#### 统计卡片（3 个）

| 卡片 | 说明 |
|------|------|
| Total Quotas | 配额总数 |
| Active | 启用的配额数 |
| Inactive | 禁用的配额数 |

#### 表格

| 列 | 说明 |
|----|------|
| Model Name | 模型名称 |
| Daily Limit | 每日限额 |
| Current Usage | 进度条 + 数字（绿色 <70%、黄色 70-90%、红色 >90%） |
| Status | Active / Inactive 标签 |
| Actions | Edit / Delete |

#### 创建/编辑弹窗

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| modelName | select | ✅ | 从已有模型列表选择 |
| dailyLimit | number | ✅ | 每日限额，最小值 1 |
| isActive | toggle | | 是否启用 |
| description | text | | 描述 |

**API**:
- `GET /api/model-quotas`
- `POST /api/model-quotas`
- `PUT /api/model-quotas/{id}`
- `DELETE /api/model-quotas/{id}`

---

### 4.6 Price Templates（价格模板）(`/price-templates`)

**功能**: 预定义价格模板，可快速应用到多个模型

#### 展示方式

卡片网格（非表格），每张卡片显示:
- 模板名称和描述
- 4 个价格: Input / Output / Cached Read / Cached Write（按当前站点货币显示，每 M tokens）
- Edit（编辑）和 Delete（删除）按钮
- **"Apply to Models"** 按钮

#### 创建/编辑弹窗

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| name | text | ✅ | 模板名称 |
| description | text | | 描述 |
| inputPrice | number | | 输入价格 /M tokens |
| outputPrice | number | | 输出价格 /M tokens |
| cachedReadPrice | number | | 缓存读取价格 |
| cachedWritePrice | number | | 缓存写入价格 |

#### 应用到模型弹窗

- 显示模板名称
- 可滚动的模型复选列表（显示模型名 + 提供商）
- 底部显示选中数量
- **Apply** 按钮: 将模板的 4 个价格字段批量更新到选中的模型

**API**:
- `GET /api/price-templates`
- `POST /api/price-templates`
- `PUT /api/price-templates/{id}`
- `DELETE /api/price-templates/{id}`
- `POST /api/price-templates/{id}/apply` — 参数: `{ modelIds: string[] }`

---

### 4.7 Operations（运营操作项）(`/operations`)

**功能**: 配置非模型类的计费操作（如网络搜索、图片处理）

#### 统计卡片（3 个）

Total Operations / Active / Free

#### 表格

| 列 | 说明 |
|----|------|
| Operation Name | 操作 ID（等宽字体） |
| Display Name | 显示名称 |
| Provider | 提供商 |
| Category | 分类标签 |
| Billing Mode | 计费模式 |
| Cost | "Free" 或格式化价格 |
| Status | **可直接切换**的开关 |
| Actions | Edit / Delete |

#### 创建/编辑弹窗

| 字段 | 类型 | 必填 | 默认值 | 说明 |
|------|------|------|--------|------|
| operationName | text | ✅ | — | 如 "web_search" |
| displayName | text | ✅ | — | 显示名称 |
| provider | text | | — | 提供商 |
| category | select | | chat | chat / image_processing / audio_processing / video_generation / embedding / query / vision |
| billingMode | select | | per_request | 计费模式 |
| costPerRequest | number | | 0 | 每次费用 |
| isActive | toggle | | true | 是否启用 |
| isFree | toggle | | false | 是否免费 |

**API**:
- `GET /api/operations`
- `POST /api/operations`
- `PUT /api/operations/{id}`
- `DELETE /api/operations/{id}`

---

### 4.8 Batch Campaigns（批量活动）(`/batch-campaigns`)

**功能**: 批量发放活动积分/余额

#### 统计卡片（3 个）

Total Campaigns / Completed / Total Credits Distributed

#### 表格

| 列 | 说明 |
|----|------|
| Code | 活动代码（等宽字体，主色调） |
| Name | 活动名称 |
| Target Users | 目标用户数 |
| Actual Users | 实际用户数 |
| Amount/User | 每人金额 |
| Total | 总金额（粗体） |
| Status | 状态标签（pending=黄、processing=蓝、completed=绿、failed=红） |
| Actions | "View Users" 链接 |

**点击行** → 跳转到 `/batch-campaigns/{id}/users`

#### 创建活动弹窗

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| campaignCode | text | ✅ | 自动转大写 |
| campaignName | text | ✅ | 活动名称 |
| userCount | number | ✅ | 目标用户数，min=1 |
| amountPerUser | number | ✅ | 每人金额，min=0.01 |
| description | textarea | | 描述 |

**实时计算**: `预估总金额 = userCount × amountPerUser`

**API**:
- `GET /api/campaigns`
- `POST /api/campaigns`

---

### 4.9 Campaign Users（活动用户详情）(`/batch-campaigns/{id}/users`)

**功能**: 查看某个活动的用户发放详情

#### 页面头部

- 返回按钮（→ `/batch-campaigns`）
- 活动名称、活动代码、状态标签

#### 统计卡片（3 个）

Total Users / Total Amount / Average Amount

#### 表格

| 列 | 说明 |
|----|------|
| User ID | 用户 ID（等宽字体） |
| Username | 用户名 |
| Email | 邮箱 |
| Amount | 发放金额（绿色，带 "+" 前缀） |
| Balance Before | 发放前余额 |
| Balance After | 发放后余额（粗体） |

**API**: `GET /api/campaigns/{id}/users`

---

### 4.10 User Balance（用户余额）(`/user-balance`)

**功能**: 手动为用户充值余额

#### 充值表单

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| 钱包地址/邮箱 | text | ✅ | 用户标识 |
| 金额 | number | ✅ | 充值金额（按当前站点货币），min=0.01 |
| 原因 | textarea | | 充值原因 |

#### 充值结果

成功后显示:
- 用户 ID
- 充值前余额
- 充值后余额

#### 最近交易列表（最近 10 条）

| 列 | 说明 |
|----|------|
| User ID | 用户 ID |
| Address/Email | 截断显示 |
| Amount | 绿色 "+" 金额 |
| Reason | 截断显示 |
| Before | 充值前余额 |
| After | 充值后余额（粗体） |
| Time | 时间 |

**API**: `POST /api/user-balance/add` — 参数: `{ address: string, amount: number, reason: string }`

---

### 4.11 Notifications（通知管理）(`/notifications`)

**功能**: 创建和发送系统通知/活动通知

#### 统计卡片（4 个）

Total / Sent / Scheduled / Draft

#### 表格

| 列 | 说明 |
|----|------|
| Title | 通知标题（截断） |
| Type | system_announcement（蓝色）/ activity_promotion（紫色） |
| Target | "All Users" 或 "Specific" |
| Status | sent（绿）/ scheduled（黄）/ draft（灰）/ cancelled（红） |
| Recipients | 接收人数 |
| Created | 创建时间 |
| Actions | Edit / Send（仅 draft）/ Schedule（仅 draft）/ Delete |

#### 创建/编辑弹窗

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| title | text | ✅ | 通知标题 |
| content | textarea | ✅ | 通知内容 |
| type | select | | System Announcement / Activity Promotion |
| target | select | | All Users / Specific Users |
| targetUserIds | text | | 逗号分隔的用户 ID（仅 target=specific 时显示） |

#### 定时发送弹窗

| 字段 | 类型 | 说明 |
|------|------|------|
| scheduledAt | datetime-local | 定时发送时间 |

**发送逻辑**:
- 设置 status = "sent"
- 设置 sentAt = 当前时间
- recipientCount: target=all 时为全部用户数，target=specific 时为 targetUserIds 数量

**API**:
- `GET /api/notifications`
- `POST /api/notifications`
- `PUT /api/notifications/{id}`
- `POST /api/notifications/{id}/send`
- `POST /api/notifications/{id}/schedule` — 参数: `{ scheduledAt: string }`
- `DELETE /api/notifications/{id}`

---

### 4.12 Bug Feedbacks（Bug 反馈）(`/bug-feedbacks`)

**功能**: 查看和处理用户提交的 Bug 反馈

#### 统计卡片（4 个）

Total / Open / In Progress / Resolved

#### 筛选器

| 筛选项 | 可选值 |
|--------|--------|
| Severity | All / Low / Medium / High / Critical |
| Status | All / Open / In Progress / Resolved / Closed |

#### 表格

| 列 | 说明 |
|----|------|
| 展开箭头 | 点击展开/收起详情 |
| Type | bug 类型标签 |
| Description | 截断显示 |
| Severity | low（灰）/ medium（黄）/ high（橙）/ critical（红） |
| Status | **可内联修改**的下拉选择（open / in_progress / resolved / closed） |
| Contact | 联系方式 |
| Created | 创建时间 |

**展开行**: 显示完整描述

**API**:
- `GET /api/bug-feedbacks?severity=&status=`
- `PUT /api/bug-feedbacks/{id}/status` — 参数: `{ status: string }`

---

### 4.13 Audit Logs（审计日志）(`/audit-logs`)

**功能**: 查看所有管理员操作的审计记录（只读）

#### 筛选器

| 筛选项 | 类型 | 说明 |
|--------|------|------|
| 起始日期 | date | 筛选时间范围 |
| 结束日期 | date | 筛选时间范围 |
| 动作类型 | select | 动态生成（create / update / delete / batch_edit / apply_template / update_tags / batch_import / export / toggle_active / send_notification / add_balance / snapshot） |
| 实体类型 | select | 动态生成 |
| 搜索 | text | 搜索 details、user、entityId |

#### 表格

| 列 | 说明 |
|----|------|
| 展开箭头 | 有 changes 时显示 |
| Timestamp | 时间 |
| User | 操作人 |
| Action | 彩色标签（create=绿、update=蓝、delete=红、import=紫...） |
| Entity Type | 实体类型 |
| Entity ID | 实体 ID（等宽字体） |
| Details | 操作描述（截断） |

**展开行**（有 changes 时）:
- 标题 "Change Details"
- 每个变更字段: 字段名 + 旧值（红色删除线）→ 新值（绿色）

**API**: `GET /api/audit-logs?from=&to=&action=&entityType=&search=`

---

### 4.14 Settings（系统设置）(`/settings`)

**功能**: 全局配置和配置快照管理

#### 站点配置区域

只读展示当前站点信息:
- 当前站点（国内/海外）
- 当前货币（USD/CNY）
- 站点模式

#### 汇率编辑

| 字段 | 说明 |
|------|------|
| 汇率输入框 | 编辑 USD/CNY 汇率 |
| "Save" 按钮 | 保存汇率 |
| "Recalculate All Prices" 按钮 | 按新汇率重新计算（预留功能） |

**验证**: 汇率必须为正数

#### 配置快照管理

**创建快照**:
| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| description | text | ✅ | 快照描述 |

**快照历史表格**:

| 列 | 说明 |
|----|------|
| Timestamp | 创建时间 |
| User | 操作人 |
| Description | 描述 |
| Models | 模型数量 |
| Actions | "Rollback" 链接 |

**回滚确认弹窗**:
- 显示快照描述、时间、模型数量
- 警告: "This will revert all model configurations to this snapshot. This action cannot be undone."
- Cancel + Rollback 按钮

**API**:
- `GET /api/settings`
- `PUT /api/settings/exchange-rate` — 参数: `{ exchangeRate: number }`
- `GET /api/config-snapshots`
- `POST /api/config-snapshots` — 参数: `{ description: string }`
- `POST /api/config-snapshots/{id}/rollback`

---

### 4.15 Change Password（修改密码）(`/change-password`)

**功能**: 修改管理员密码

#### 表单

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| currentPassword | password | ✅ | 当前密码（带显示/隐藏切换） |
| newPassword | password | ✅ | 新密码（带显示/隐藏切换） |
| confirmPassword | password | ✅ | 确认新密码（带显示/隐藏切换） |

#### 密码强度指示器

4 级强度（弱/一般/良好/强），4 个检查项:
- ≥ 8 个字符
- 包含大写字母
- 包含小写字母
- 包含数字

**验证规则**:
- 当前密码必填
- 新密码必填
- 强度 ≥ 3 (Good)
- 新密码 = 确认密码
- 确认密码实时显示匹配/不匹配状态（边框颜色 + 文字提示）

**API**: `POST /api/auth/change-password` — 参数: `{ currentPassword, newPassword }`

---

## 5. API 接口汇总

### 5.1 认证

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/auth/login` | 登录 |
| GET | `/api/auth/check` | 验证 token |
| POST | `/api/auth/change-password` | 修改密码 |

### 5.2 Dashboard

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/dashboard/stats` | 统计数据 |
| GET | `/api/dashboard/revenue-by-provider` | 按提供商收入 |
| GET | `/api/dashboard/recent-activity` | 最近活动 |
| GET | `/api/dashboard/top-models` | 热门模型 |

### 5.3 Models

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/models` | 模型列表（支持筛选、分页） |
| POST | `/api/models` | 创建模型 |
| PUT | `/api/models/{id}` | 更新模型 |
| DELETE | `/api/models/{id}` | 删除模型 |
| PUT | `/api/models/{id}/toggle-active` | 切换启用状态 |
| PUT | `/api/models/batch` | 批量编辑 |
| PUT | `/api/models/batch-toggle` | 批量启用/禁用 |
| POST | `/api/models/import` | 导入模型 |
| GET | `/api/models/export` | 导出模型 |

### 5.4 Model Quotas

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/model-quotas` | 列表 |
| POST | `/api/model-quotas` | 创建 |
| PUT | `/api/model-quotas/{id}` | 更新 |
| DELETE | `/api/model-quotas/{id}` | 删除 |

### 5.5 Price Templates

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/price-templates` | 列表 |
| POST | `/api/price-templates` | 创建 |
| PUT | `/api/price-templates/{id}` | 更新 |
| DELETE | `/api/price-templates/{id}` | 删除 |
| POST | `/api/price-templates/{id}/apply` | 应用到模型 |

### 5.6 Operations

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/operations` | 列表 |
| POST | `/api/operations` | 创建 |
| PUT | `/api/operations/{id}` | 更新 |
| DELETE | `/api/operations/{id}` | 删除 |

### 5.7 Campaigns

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/campaigns` | 列表 |
| POST | `/api/campaigns` | 创建 |
| GET | `/api/campaigns/{id}/users` | 活动用户详情 |

### 5.8 User Balance

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/user-balance/add` | 添加余额 |

### 5.9 Notifications

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/notifications` | 列表 |
| POST | `/api/notifications` | 创建 |
| PUT | `/api/notifications/{id}` | 更新 |
| POST | `/api/notifications/{id}/send` | 立即发送 |
| POST | `/api/notifications/{id}/schedule` | 定时发送 |
| DELETE | `/api/notifications/{id}` | 删除 |

### 5.10 Bug Feedbacks

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/bug-feedbacks` | 列表（支持筛选） |
| PUT | `/api/bug-feedbacks/{id}/status` | 更新状态 |

### 5.11 Audit Logs

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/audit-logs` | 列表（支持筛选） |

### 5.12 Settings

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/settings` | 获取全局设置 |
| PUT | `/api/settings/exchange-rate` | 更新汇率 |
| GET | `/api/config-snapshots` | 快照列表 |
| POST | `/api/config-snapshots` | 创建快照 |
| POST | `/api/config-snapshots/{id}/rollback` | 回滚到快照 |

---

## 6. 备注

### 6.1 前端原型说明

当前原型使用 SvelteKit + Tailwind CSS 构建，所有数据均为前端 mock。后端实现时:
- 所有 mock 数据需替换为真实 API 调用
- 认证系统需实现 JWT 或 Session 机制
- 审计日志需在每个写操作时自动记录
- 配置快照需完整存储所有模型配置的副本

### 6.2 优先级建议

| 优先级 | 模块 |
|--------|------|
| P0 | 认证、Models CRUD、导入导出、定价体系 |
| P1 | Dashboard 统计、用户余额、审计日志 |
| P2 | 通知管理、批量活动、Bug 反馈 |
| P3 | 价格模板、Model Quotas、配置快照回滚 |
