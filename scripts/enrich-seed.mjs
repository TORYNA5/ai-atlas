import fs from 'node:fs'
import { fileURLToPath } from 'node:url'

const seedPath = fileURLToPath(new URL('../server/seed.json', import.meta.url))
const state = JSON.parse(fs.readFileSync(seedPath, 'utf8'))
const CHECKED = '2026-12-28'
const source = {
  sourceName: 'Intrascope 价格汇总（2026-12）',
  sourceUrl: 'https://intrascope.app/models',
  sourceDate: CHECKED,
}

const v = (name, price, billing = 'token', note = '') => ({
  name,
  note: note || '版本与价格以官网为准',
  billing,
  price,
})

const model = (data) => ({
  kind: 'model',
  status: '正常',
  lastChecked: CHECKED,
  priceNote: '价格与可用性以官方页面为准。',
  platforms: ['Web', 'API'],
  ...source,
  ...data,
})

const tool = (data) => ({
  kind: 'tool',
  status: '正常',
  lastChecked: CHECKED,
  priceNote: '套餐、额度与价格以官网为准。',
  ...data,
})

const extraResources = [
  model({
    id: 'r_glm',
    name: '智谱 GLM',
    provider: '智谱 AI',
    category: '文本对话',
    summary: '国产通用模型系列，覆盖写作、编程和 Agent 工作流。',
    description: 'GLM 系列提供网页端与开放平台 API，适合中文任务、代码生成与工具调用。',
    tags: ['国产', 'API', '编程', 'Agent'],
    scenarios: ['写作', '编程', '办公'],
    officialUrl: 'https://chatglm.cn/',
    docsUrl: 'https://open.bigmodel.cn/dev/api',
    pricing: '网页端可用；API 按 token 计费',
    versions: [
      v('GLM 5.4', '输入 $1.40 / 输出 $4.40 每百万 token', 'token', '旗舰通用模型'),
      v('GLM 5.3 Flash', '输入 $0.075 / 输出 $0.25 每百万 token', 'token', '轻量低成本版本'),
      v('GLM 5.3 Prime', '输入 $1.68 / 输出 $5.28 每百万 token', 'token', '高配版本'),
    ],
  }),
  model({
    id: 'r_minimax',
    name: 'MiniMax',
    provider: 'MiniMax',
    category: '文本对话',
    summary: 'M 系列文本模型，另有海螺视频等产品。',
    description: 'MiniMax 提供 M 系列文本模型与多模态产品，API 与海螺视频分开计费。',
    tags: ['国产', 'API', '编程', '视频'],
    scenarios: ['写作', '编程', '视频'],
    officialUrl: 'https://www.minimax.cn/',
    docsUrl: 'https://platform.minimaxi.com/',
    pricing: '网页产品与 API 分别计费',
    versions: [
      v('MiniMax M4', '输入 $0.80 / 输出 $3.10 每百万 token', 'token', '旗舰文本模型'),
      v('MiniMax M3.1 Flash', '输入 $0.15 / 输出 $0.60 每百万 token', 'token', '轻量模型'),
    ],
  }),
  model({
    id: 'r_hunyuan',
    name: '腾讯混元',
    provider: '腾讯',
    category: '文本对话',
    summary: '腾讯自研大模型，接入腾讯云生态。',
    description: '混元系列覆盖文本与多模态任务，可在腾讯云及腾讯元宝等产品中使用。',
    tags: ['国产', 'API', '多模态'],
    scenarios: ['写作', '办公', '学习'],
    officialUrl: 'https://hunyuan.tencent.com/',
    docsUrl: 'https://cloud.tencent.com/document/product/1729',
    pricing: '网页与 API 分别计费',
    versions: [
      v('混元 Hy4', '输入 $0.83 / 输出 $2.50 每百万 token', 'token', '旗舰版本'),
      v('混元 Hy4 Flash', '输入 $0.07 / 输出 $0.28 每百万 token', 'token', '轻量版本'),
    ],
  }),
  model({
    id: 'r_step',
    name: '阶跃星辰 Step',
    provider: '阶跃星辰',
    category: '文本对话',
    summary: 'Step 系列模型，侧重多模态与终端场景。',
    description: '阶跃星辰提供 Step 系列模型与开放平台 API，版本和价格以官方页面为准。',
    tags: ['国产', 'API', '多模态'],
    scenarios: ['写作', '编程', '学习'],
    officialUrl: 'https://platform.stepfun.com/',
    docsUrl: 'https://platform.stepfun.com/docs/overview',
    pricing: '网页产品与 API 分别计费',
    versions: [v('Step 5', 'API 按量计费，价格以官网为准', 'token', '最新旗舰')],
  }),
  model({
    id: 'r_grok',
    name: 'Grok',
    provider: 'xAI',
    category: '文本对话',
    summary: 'xAI 的 Grok 系列，支持长上下文与联网场景。',
    description: 'Grok 可在网页、App 与 API 中使用，部分功能依赖 X 平台账号。',
    tags: ['海外', 'API', '推理', '联网'],
    scenarios: ['写作', '编程', '检索'],
    officialUrl: 'https://grok.x.ai/',
    docsUrl: 'https://docs.x.ai/',
    pricing: '订阅与 API 按量分别计费',
    versions: [v('Grok 4.7', '输入 $2 / 输出 $6 每百万 token；上下文 500K', 'token')],
    sourceName: 'xAI 官方与第三方价格汇总',
    sourceUrl: 'https://docs.x.ai/docs/models',
  }),
  model({
    id: 'r_mistral',
    name: 'Mistral',
    provider: 'Mistral AI',
    category: '文本对话',
    summary: '欧洲大模型厂商，覆盖轻量到旗舰的开放与商用模型。',
    description: 'Mistral 提供多个尺寸的通用模型，可通过官方 API 或云平台调用。',
    tags: ['海外', 'API', '开源'],
    scenarios: ['写作', '编程'],
    officialUrl: 'https://mistral.ai/',
    docsUrl: 'https://docs.mistral.ai/',
    pricing: 'API 按 token 计费',
    versions: [
      v('Mistral Large 4', '输入 $0.70 / 输出 $2.10 每百万 token'),
      v('Mistral 5 Flash', '输入 $0.084 / 输出 $0.24 每百万 token'),
      v('Mistral 5 Nano', '输入 $0.042 / 输出 $0.12 每百万 token'),
    ],
  }),
  model({
    id: 'r_meta',
    name: 'Meta Muse',
    provider: 'Meta',
    category: '多模态',
    summary: 'Meta 的 Muse 系列，包含通用与轻量多模态模型。',
    description: 'Muse 系列覆盖旗舰与轻量档位，API 与开源发布情况以 Meta 官方为准。',
    tags: ['海外', 'API', '多模态'],
    scenarios: ['写作', '图像', '学习'],
    officialUrl: 'https://ai.meta.com/',
    pricing: 'API 按 token 计费',
    versions: [
      v('Muse Wonder', '输入 $4 / 输出 $20 每百万 token'),
      v('Muse Glimmer 1.5', '输入 $0.30 / 输出 $1.20 每百万 token'),
      v('Muse Ember 1.1', '输入 $0.07 / 输出 $0.35 每百万 token'),
    ],
    sourceName: 'Meta 官方与第三方价格汇总',
    sourceUrl: 'https://intrascope.app/models',
  }),
  model({
    id: 'r_cohere',
    name: 'Cohere Command',
    provider: 'Cohere',
    category: '文本对话',
    summary: '面向企业的 Command 系列，偏检索、RAG 与工具调用。',
    description: 'Cohere 的 Command 模型面向企业应用，可通过官方 API 或云市场使用。',
    tags: ['海外', '企业', 'RAG'],
    scenarios: ['办公', '检索', '写作'],
    officialUrl: 'https://cohere.com/',
    docsUrl: 'https://docs.cohere.com/',
    pricing: 'API 按 token 计费',
    versions: [v('Command A+', '输入 $0.30 / 输出 $1.50 每百万 token；上下文 192K')],
  }),
  model({
    id: 'r_amazon',
    name: 'Amazon Ergo',
    provider: 'Amazon',
    category: '文本对话',
    summary: 'Amazon 的 Ergo 系列模型，通过 Bedrock 等云服务提供。',
    description: 'Amazon 自研模型可在 AWS Bedrock 中调用，区域可用性与价格以控制台为准。',
    tags: ['海外', '云服务', 'API'],
    scenarios: ['办公', '编程'],
    officialUrl: 'https://aws.amazon.com/bedrock/',
    docsUrl: 'https://docs.aws.amazon.com/bedrock/',
    pricing: '通过 AWS 按量计费',
    versions: [v('Amazon Ergo', '输入 $1 / 输出 $3 每百万 token')],
  }),
  tool({
    id: 'r_claude_code',
    name: 'Claude Code',
    provider: 'Anthropic',
    category: '编程工具',
    summary: '在终端和 IDE 中工作的 Claude 编程代理。',
    description: 'Claude Code 可以读取项目、修改代码并运行命令，适合多文件任务。',
    tags: ['编程', 'Agent', '终端'],
    scenarios: ['编程', '自动化'],
    officialUrl: 'https://www.anthropic.com/claude-code',
    docsUrl: 'https://docs.anthropic.com/en/docs/claude-code/overview',
    pricing: '订阅或 API 按量计费',
    platforms: ['终端', 'IDE'],
    versions: [
      v(
        'Claude Code',
        'Claude Pro $20/月 起；API 用量另计',
        'subscription',
        '套餐与额度以官网为准',
      ),
    ],
    sourceName: 'Anthropic 官网',
    sourceUrl: 'https://claude.com/pricing',
    sourceDate: CHECKED,
  }),
  tool({
    id: 'r_codex',
    name: 'OpenAI Codex',
    provider: 'OpenAI',
    category: '编程工具',
    summary: 'OpenAI 的编程代理，支持本地项目与代码任务。',
    description: 'Codex 可在 ChatGPT 与开发工具中使用，套餐包含的额度随档位变化。',
    tags: ['编程', 'Agent'],
    scenarios: ['编程', '自动化'],
    officialUrl: 'https://openai.com/codex/',
    pricing: '订阅或 API 按量计费',
    platforms: ['Web', '终端', 'IDE'],
    versions: [v('Codex', 'ChatGPT Go $8/月 起；更高档位见官网', 'subscription')],
    sourceName: 'OpenAI 官网',
    sourceUrl: 'https://openai.com/codex/',
    sourceDate: CHECKED,
  }),
  tool({
    id: 'r_copilot',
    name: 'GitHub Copilot',
    provider: 'GitHub',
    category: '编程工具',
    summary: '代码补全与聊天助手，深度集成 GitHub 与主流 IDE。',
    description: 'Copilot 覆盖补全、聊天与代码审查，适合日常开发中的辅助场景。',
    tags: ['编程', '补全', 'IDE'],
    scenarios: ['编程'],
    officialUrl: 'https://github.com/features/copilot',
    docsUrl: 'https://docs.github.com/copilot',
    pricing: '个人与企业套餐分别计费',
    platforms: ['IDE', 'GitHub', '终端'],
    versions: [
      v('Copilot Free', '每月免费额度', 'free'),
      v('Copilot Pro', '$10/月；Pro+ $39/月；Max $100/月', 'subscription'),
    ],
    sourceName: 'GitHub Copilot 官网',
    sourceUrl: 'https://github.com/features/copilot',
    sourceDate: CHECKED,
  }),
  tool({
    id: 'r_windsurf',
    name: 'Windsurf',
    provider: 'Windsurf',
    category: '编程工具',
    summary: 'AI 原生代码编辑器，支持对话式修改与项目级理解。',
    description: 'Windsurf 提供编辑器与 Agent 功能，套餐额度以官网为准。',
    tags: ['编程', 'IDE', 'Agent'],
    scenarios: ['编程'],
    officialUrl: 'https://windsurf.com/',
    pricing: '提供免费档位；付费套餐见官网',
    platforms: ['桌面端'],
    versions: [v('Windsurf 编辑器', '免费档可用；付费约 $20/月 起', 'subscription')],
    sourceName: 'Windsurf 官网',
    sourceUrl: 'https://windsurf.com/',
    sourceDate: CHECKED,
  }),
  tool({
    id: 'r_kling',
    name: '可灵 AI',
    provider: '快手',
    category: '图像与视频',
    summary: '图像与视频生成工具，视频模型在多个榜单中靠前。',
    description: '可灵提供文生视频、图生视频与图片生成，生成额度和水印规则按套餐区分。',
    tags: ['视频', '图像', '国产'],
    scenarios: ['视频', '图像'],
    officialUrl: 'https://klingai.kuaishou.com/',
    pricing: '订阅 / 积分计费',
    platforms: ['Web', 'App'],
    versions: [
      v('Kling 4.5 Preview', '以官网套餐与积分为准', 'subscription', '视频生成'),
      v('Kling 4.0', '以官网套餐与积分为准', 'subscription', '视频生成'),
    ],
    sourceName: '可灵 AI 官网',
    sourceUrl: 'https://klingai.kuaishou.com/',
    sourceDate: CHECKED,
  }),
  tool({
    id: 'r_runway',
    name: 'Runway',
    provider: 'Runway',
    category: '图像与视频',
    summary: '面向视频创作的生成工具，覆盖生成与编辑。',
    description: 'Runway 提供视频生成、编辑和视觉效果工具，套餐与项目额度见官网。',
    tags: ['视频', '编辑', '海外'],
    scenarios: ['视频'],
    officialUrl: 'https://runwayml.com/',
    pricing: '订阅 / 额度计费',
    platforms: ['Web'],
    versions: [v('Runway Gen-4.5', '订阅 / 额度计费', 'subscription')],
    sourceName: 'Runway 官网',
    sourceUrl: 'https://runwayml.com/',
    sourceDate: CHECKED,
  }),
  tool({
    id: 'r_hailuo',
    name: '海螺 AI',
    provider: 'MiniMax',
    category: '图像与视频',
    summary: 'MiniMax 的视频生成产品，支持图生视频与文生视频。',
    description: '海螺 AI 提供视频生成与创作工具，生成耗时和额度以官网为准。',
    tags: ['视频', '国产', 'MiniMax'],
    scenarios: ['视频'],
    officialUrl: 'https://hailuoai.video/',
    pricing: '订阅 / 积分计费',
    platforms: ['Web'],
    versions: [
      v('海螺 Hailuo 2.3', '订阅 / 积分计费', 'subscription'),
      v('海螺 H3 Max', '订阅 / 积分计费', 'subscription'),
    ],
    sourceName: '海螺 AI 官网',
    sourceUrl: 'https://hailuoai.video/',
    sourceDate: CHECKED,
  }),
  tool({
    id: 'r_pixverse',
    name: 'PixVerse',
    provider: '爱诗科技',
    category: '图像与视频',
    summary: '短视频生成工具，强调快速出片与模板化创作。',
    description: 'PixVerse 提供文生视频、图生视频与视频编辑能力，套餐以官网为准。',
    tags: ['视频', '国产'],
    scenarios: ['视频'],
    officialUrl: 'https://pixverse.ai/',
    pricing: '订阅 / 积分计费',
    platforms: ['Web', 'App'],
    versions: [v('PixVerse V7', '订阅 / 积分计费', 'subscription')],
    sourceName: 'PixVerse 官网',
    sourceUrl: 'https://pixverse.ai/',
    sourceDate: CHECKED,
  }),
  tool({
    id: 'r_udio',
    name: 'Udio',
    provider: 'Udio',
    category: '音乐',
    summary: '文本生成歌曲与音乐的创作工具。',
    description: 'Udio 可根据描述生成歌曲或纯音乐，版权与商业使用条款以官网为准。',
    tags: ['音乐', '生成', '创作'],
    scenarios: ['音乐'],
    officialUrl: 'https://www.udio.com/',
    pricing: '提供免费额度；付费订阅见官网',
    platforms: ['Web'],
    versions: [v('Udio', '免费额度；付费订阅见官网', 'subscription')],
    sourceName: 'Udio 官网',
    sourceUrl: 'https://www.udio.com/',
    sourceDate: CHECKED,
  }),
  tool({
    id: 'r_devin',
    name: 'Devin',
    provider: 'Cognition',
    category: '编程工具',
    summary: '可独立执行开发任务的编程 Agent。',
    description: 'Devin 面向多步骤软件任务，可读取代码库并执行实现与测试。',
    tags: ['编程', 'Agent', '自动化'],
    scenarios: ['编程', '自动化'],
    officialUrl: 'https://devin.ai/',
    pricing: '订阅 / 额度计费',
    platforms: ['Web'],
    versions: [v('Devin', '付费约 $20/月 起，团队另计', 'subscription')],
    sourceName: 'Devin 官网',
    sourceUrl: 'https://devin.ai/',
    sourceDate: CHECKED,
  }),
  tool({
    id: 'r_genspark',
    name: 'Genspark',
    provider: 'MainFunc',
    category: '通用 Agent',
    summary: '搜索、办公与内容生成的通用 Agent 产品。',
    description: 'Genspark 通过多个 Agent 完成搜索、幻灯片和文档等任务，额度以官网为准。',
    tags: ['Agent', '搜索', '办公'],
    scenarios: ['办公', '检索', '自动化'],
    officialUrl: 'https://www.genspark.ai/',
    pricing: '订阅 / 额度计费',
    platforms: ['Web'],
    versions: [v('Genspark', '免费额度；付费订阅见官网', 'subscription')],
    sourceName: 'Genspark 官网',
    sourceUrl: 'https://www.genspark.ai/',
    sourceDate: CHECKED,
  }),
]

// Update current resources with more versions and remove sample wording.
const byId = new Map(state.resources.map((r) => [r.id, r]))
const update = (id, patch) => Object.assign(byId.get(id), patch)
update('r_deepseek', {
  summary: '国产通用大模型，提供网页对话与 API。',
  description: 'DeepSeek 的 Flash 与 Pro 系列覆盖日常问答、写作与代码任务，API 价格与时段见官网。',
  versions: [
    v(
      'DeepSeek V4.1 Flash 1214',
      '输入 ¥2 / 输出 ¥8 每百万 token；闲时更低',
      'token',
      '通用问答与轻量代码',
    ),
    v('DeepSeek V4.1 Flash 1017', '输入 ¥2 / 输出 ¥8 每百万 token', 'token', '上一版 Flash'),
    v('DeepSeek V4 Pro', 'API 按量计费，价格以官网为准', 'token', '复杂推理与编程'),
  ],
})
update('r_claude', {
  versions: [
    v('Claude Opus 5.6', '输入 $4 / 输出 $20 每百万 token', 'token'),
    v('Claude Sonnet 5.6', '输入 $2 / 输出 $10 每百万 token', 'token'),
    v('Claude Haiku 5.5', '输入 $0.10 / 输出 $0.50 每百万 token', 'token'),
    v('Claude Fable 5.2', '输入 $8 / 输出 $40 每百万 token', 'token'),
    v('Claude Pro', '$20/月 起；含网页版与更高用量', 'subscription'),
  ],
})
update('r_chatgpt', {
  versions: [
    v('GPT-6.3 Astra', '输入 $8 / 输出 $40 每百万 token', 'token'),
    v('GPT-6.2 Sol', '输入 $2 / 输出 $10 每百万 token', 'token'),
    v('GPT-6 Luna', '输入 $0.10 / 输出 $0.50 每百万 token', 'token'),
    v('ChatGPT Plus', '$20/月；具体额度见官网', 'subscription'),
  ],
})
update('r_gemini', {
  versions: [
    v('Gemini 4 Neon', '输入 $3 / 输出 $15 每百万 token', 'token'),
    v('Gemini 4 Carbon', '输入 $4 / 输出 $20 每百万 token', 'token'),
    v('Gemini 4 Argon', '输入 $4 / 输出 $20 每百万 token', 'token'),
    v('Gemini Helium', '输入 $1.50 / 输出 $7.50 每百万 token', 'token'),
  ],
})
update('r_tongyi', {
  versions: [
    v('Qwen4 Max', '输入 $1.43 / 输出 $4.28 每百万 token', 'token'),
    v('Qwen4 35B A3B', '输入 $0.02 / 输出 $0.15 每百万 token', 'token'),
    v('Qwen3.8 Flash', '输入 $0.15 / 输出 $0.47 每百万 token', 'token'),
  ],
})
update('r_kimi', {
  versions: [
    v('Kimi K3.2 Flash', 'API 按量计费，价格以官网为准', 'token'),
    v('Kimi K3.1 Pro', '输入 $0.30 / 输出 $8 每百万 token', 'token'),
  ],
})
update('r_jimeng', {
  versions: [
    v('Seedream 5.0 Pro', '图片生成；套餐与积分见官网', 'subscription', '图像生成'),
    v('Seedance 2.5', '视频生成；套餐与积分见官网', 'subscription', '视频生成'),
    v('Seedance 2.6', '视频生成；套餐与积分见官网', 'subscription', '视频生成'),
  ],
})
update('r_cursor', {
  versions: [v('Cursor 编辑器', '免费档可用；付费套餐以官网为准', 'subscription')],
})
update('r_perplexity', {
  versions: [v('Perplexity', '免费档可用；Pro $20/月（以官网为准）', 'subscription')],
})
update('r_suno', {
  versions: [v('Suno v6.1', '免费额度；Pro $10/月 起（以官网为准）', 'subscription')],
})
update('r_manus', {
  versions: [v('Manus', '订阅 / 额度包，$19/月 起（以官网为准）', 'subscription')],
})
update('r_doubao', {
  versions: [v('豆包 App / 网页版', '网页与 App 可免费使用；高级功能按官网计费', 'free')],
})

for (const resource of extraResources) {
  if (!byId.has(resource.id)) state.resources.push(resource)
}

// Community notice: remove the last demo-flavoured posts and labels.
const notice = state.posts.find((p) => p.title.includes('管理员发布的重大提醒'))
if (notice) {
  notice.title = '社区发帖与处理规则'
  notice.content =
    '发帖请使用独立发帖页，支持图片和表情；涉及资源或帖子的举报会由管理员核验后再处理。'
}
const samplePost = state.posts.find((p) => p.title.includes('示例帖'))
if (samplePost) samplePost.title = samplePost.title.replace('（示例帖）', '')
const submission = state.submissions[0]
if (submission) submission.priceNote = '以官网为准；等待管理员核验。'

// Leaderboards from public snapshots (source URL kept for each board).
const score = (rank, modelName, maker, value) => ({
  rank,
  model: modelName,
  maker,
  score: String(value),
})
const addBoard = (board) => {
  if (!state.leaderboards.some((b) => b.id === board.id)) state.leaderboards.push(board)
}
addBoard({
  id: 'lb_lmarena_webdev',
  name: 'LMArena WebDev 编程榜',
  metric: 'WebDev Arena 评分',
  sourceName: 'BenchLeader（LMArena WebDev）',
  url: 'https://www.benchleader.com/benchmarks/lmarena_webdev',
  note: '网页开发任务上的匿名对战榜单，和文本榜口径不同。',
  snapshotDate: '2026-12-23',
  delayNote: '站内为第三方汇总快照，可能延迟；实时排名以 LMArena 原站为准。',
  entries: [
    score(1, 'GPT-6.3 Astra', 'OpenAI', 1938),
    score(2, 'Claude Opus 5.6', 'Anthropic', 1853),
    score(3, 'Claude Opus 5.5', 'Anthropic', 1820),
    score(4, 'Claude Fable 5.2', 'Anthropic', 1815),
    score(5, 'Kimi K3.2 Flash', 'Moonshot AI', 1780),
  ],
})
addBoard({
  id: 'lb_openrouter_tokens',
  name: 'OpenRouter 周榜（按 token 使用量）',
  metric: '周 token 使用量',
  sourceName: 'OpenRouter Rankings',
  url: 'https://openrouter.ai/rankings',
  note: '第三方按调用量统计的榜，反映使用热度，不是能力排名。',
  snapshotDate: '2026-12-14',
  delayNote: '站内为 12 月 8–14 日周榜的转写，周维度更新；实时数据以 OpenRouter 为准。',
  entries: [
    score(1, 'DeepSeek V4.1 Flash 1017', 'DeepSeek', '86.1T tokens'),
    score(2, 'Muse Ember 1.1 (free)', 'Meta', '18.2T tokens'),
    score(3, 'GLM-5.3-Flash', 'Z.ai', '14.3T tokens'),
    score(4, 'DeepSeek V4.1 Flash', 'DeepSeek', '12.4T tokens'),
    score(5, 'Claude Opus 5.5', 'Anthropic', '11.2T tokens'),
    score(6, 'GPT-6 Luna', 'OpenAI', '8.63T tokens'),
    score(7, 'Kimi K3.1 Pro', 'Moonshot AI', '8.31T tokens'),
    score(8, 'Tencent Hy4 Flash', 'Tencent', '7.1T tokens'),
    score(9, 'MiniMax M3.1 Flash', 'MiniMax', '4.14T tokens'),
    score(10, 'Amazon Ergo', 'Amazon', '3.66T tokens'),
  ],
})
addBoard({
  id: 'lb_aa_video_t2v',
  name: 'AA 视频榜（文生视频）',
  metric: 'Arena 评分',
  sourceName: 'Artificial Analysis',
  url: 'https://artificialanalysis.ai/video/leaderboard/text-to-video',
  note: '文本生成视频的偏好评测，含音频/时长设置差异，不能完全等同实际制作效果。',
  snapshotDate: '2026-12-27',
  delayNote: '站内转写快照，视频模型更新很快，请以来源站实时页面为准。',
  entries: [
    score(1, 'Kling 4.5 Preview', 'Kuaishou', 1269),
    score(2, 'Muse Video 2', 'Meta', 1262),
    score(3, 'Dreamina Seedance 2.6', 'ByteDance', 1238),
    score(4, 'PixVerse V7', 'PixVerse', 1208),
    score(5, 'FLUX 3.1', 'Black Forest Labs', 1097),
  ],
})
addBoard({
  id: 'lb_aa_video_i2v',
  name: 'AA 视频榜（图生视频）',
  metric: 'Arena 评分',
  sourceName: 'Artificial Analysis',
  url: 'https://artificialanalysis.ai/video/leaderboard/image-to-video',
  note: '给定首帧图片生成视频的偏好评测，和文生视频评测口径不同。',
  snapshotDate: '2026-12-27',
  delayNote: '站内转写快照，以来源站实时页面为准。',
  entries: [
    score(1, 'Kling 4.5', 'Kuaishou', 1246),
    score(2, 'Dreamina Seedance 2.6', 'ByteDance', 1217),
    score(3, 'PixVerse V7', 'PixVerse', 1186),
    score(4, 'Muse Video 2', 'Meta', 1185),
  ],
})
addBoard({
  id: 'lb_haryai_cn',
  name: '国产大模型任务得分榜',
  metric: 'HaryAI 任务得分',
  sourceName: 'HaryAI',
  url: 'https://haryai.com/zh/blog/guochan-damoxing-paiming',
  note: '第三方按任务完成情况给出的国产模型对比，适合参考总成本，不是官方评测。',
  snapshotDate: '2026-12-27',
  delayNote: '站内为文章数据快照；模型和价格更新后可能变化。',
  entries: [
    score(1, 'MiniMax M4', 'MiniMax', 43),
    score(2, 'Kimi K3.1 Pro', 'Moonshot AI', 43),
    score(3, 'DeepSeek V4.1 Flash', 'DeepSeek', 40),
    score(4, 'Qwen4 Max', 'Alibaba Qwen', 39),
    score(5, 'GLM-5.4', 'Z.ai', 37),
  ],
})

for (const src of [
  {
    id: 'src_benchleader',
    name: 'BenchLeader（LMArena WebDev）',
    url: 'https://www.benchleader.com/benchmarks/lmarena_webdev',
    note: '第三方整理的 LMArena WebDev 快照，实时数据请回到 LMArena。',
  },
  {
    id: 'src_aa_video',
    name: 'Artificial Analysis Video',
    url: 'https://artificialanalysis.ai/video/leaderboard/text-to-video',
    note: '视频模型的匿名偏好榜与示例生成对比。',
  },
  {
    id: 'src_haryai',
    name: 'HaryAI',
    url: 'https://haryai.com/zh/blog/guochan-damoxing-paiming',
    note: '国产模型的任务完成度与成本对比文章。',
  },
]) {
  if (!state.leaderboardSources.some((s) => s.id === src.id)) state.leaderboardSources.push(src)
}

// Remove the demo account and clean sample labels.
state.users = state.users.filter((u) => u.id !== 'u_demo' && u.name !== '林同学')
const clean = (value) =>
  value
    .replace(/（示例）|（示例参考）/g, '')
    .replace(/示例报告：/g, '')
    .replace(/示例举报：/g, '')
    .replace(/示例反馈：/g, '')
    .replace(/演示数据/g, '初始化数据')
    .replace(/课程汇报/g, '项目汇报')
const walk = (value) => {
  if (typeof value === 'string') return clean(value)
  if (Array.isArray(value)) return value.map(walk)
  if (value && typeof value === 'object') {
    for (const key of Object.keys(value)) value[key] = walk(value[key])
    return value
  }
  return value
}
walk(state)
state.submissions[0] && (state.submissions[0].priceNote = '以官网为准；等待管理员核验。')

fs.writeFileSync(seedPath, `${JSON.stringify(state, null, 2)}\n`, 'utf8')
console.log(
  JSON.stringify(
    {
      users: state.users.length,
      resources: state.resources.length,
      leaderboards: state.leaderboards.length,
      leaderboardSources: state.leaderboardSources.length,
      posts: state.posts.length,
    },
    null,
    2,
  ),
)
