import type { Post } from './posts';

export const TOPICS = [
  { id: 'violet', label: '深度学习', description: '线性回归、卷积网络及其代码实现。', shortDescription: '模型原理与实现' },
  { id: 'blue', label: '网络安全', description: '智能体安全、Web 安全与实验分析。', shortDescription: '论文研读与实验' },
  { id: 'mint', label: '工具与实践', description: '开发工具的安装、配置与使用。', shortDescription: '配置与使用' },
] as const;

export function getTopic(post: Post): { label: string; tone: string } {
  if (post.data.series === 'd2l' || post.data.tags.includes('Deep Learning')) return { label: '深度学习', tone: 'violet' };
  if (post.data.tags.some((tag) => /AI|Tools|Hermes/i.test(tag))) return { label: '工具与实践', tone: 'mint' };
  return { label: '网络安全', tone: 'blue' };
}
