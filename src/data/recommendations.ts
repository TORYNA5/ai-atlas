import type { Recommendation } from '../types'

// 首页“按用途推荐”使用的版本快照，实际可用版本与价格以各产品官网为准。
export const recommendations: Recommendation[] = [
  {
    scenario: '写作',
    resourceId: 'r_claude',
    version: 'Claude Opus 5.6',
    reason: '长文改写、审稿更稳。',
  },
  {
    scenario: '写作',
    resourceId: 'r_kimi',
    version: 'Kimi K3.2 Flash',
    reason: '长文档阅读与资料整理。',
  },
  {
    scenario: '写作',
    resourceId: 'r_chatgpt',
    version: 'GPT-6.3 Astra',
    reason: '通用写作与资料整合。',
  },
  {
    scenario: '编程',
    resourceId: 'r_claude',
    version: 'Claude Opus 5.6',
    reason: '复杂代码与跨文件修改。',
  },
  {
    scenario: '编程',
    resourceId: 'r_chatgpt',
    version: 'GPT-6.3 Astra',
    reason: '多步骤调试与 Agent 编程。',
  },
  {
    scenario: '编程',
    resourceId: 'r_deepseek',
    version: 'DeepSeek V4.1 Flash 1214',
    reason: '轻量代码、低成本辅助。',
  },
  {
    scenario: '图像',
    resourceId: 'r_jimeng',
    version: 'Seedream 5.0 Pro',
    reason: '中文海报与概念图。',
  },
  {
    scenario: '视频',
    resourceId: 'r_jimeng',
    version: 'Seedance 2.6',
    reason: '分镜演示与短视频片段。',
  },
  {
    scenario: '学习',
    resourceId: 'r_kimi',
    version: 'Kimi K3.2 Flash',
    reason: '长文档与中文资料整理。',
  },
  {
    scenario: '学习',
    resourceId: 'r_gemini',
    version: 'Gemini 4 Neon',
    reason: '长资料与多模态理解。',
  },
  {
    scenario: '自动化',
    resourceId: 'r_claude',
    version: 'Claude Opus 5.6',
    reason: 'Agent 规划与长链路执行。',
  },
  {
    scenario: '自动化',
    resourceId: 'r_chatgpt',
    version: 'GPT-6.3 Astra',
    reason: '多步骤拆解与跨工具执行。',
  },
]
