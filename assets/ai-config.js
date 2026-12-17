/* AI 接入配置（拍照识题 / 实时问答）
 *
 * 安全边界：这是 GitHub Pages 静态站，写进前端的 API key 会被任何访客看到，
 * 因此这里只预留“服务端代理 endpoint”接入位，不存放 key。
 * 拿到 DeepSeek（或多模态模型）key 后，把 key 放到服务端代理的环境变量里，
 * 再把代理地址填到 endpoint；前端会自动改走新 endpoint，并带上 provider/model。
 * endpoint 留空时，继续使用现有云函数服务，拍照识题入口照常可用。
 */
window.AI_CONFIG = {
  provider: 'deepseek',
  endpoint: '',                 // ← 服务端代理地址（key 只放服务端）
  model: 'deepseek-chat',       // 文本解题模型（服务端可覆盖）
  visionModel: '',              // 拍照识题需多模态模型，接入时在服务端配置
  timeoutMs: 60000
};
