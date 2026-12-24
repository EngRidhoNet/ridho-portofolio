import { Code2, Server, Smartphone, Brain, Bot, Wrench } from 'lucide-react';
import type { SkillCategory } from '../types';

export const skillCategories: SkillCategory[] = [
  {
    category: 'AI',
    icon: Bot,
    color: 'from-cyan-500 to-blue-500',
    skills: ['LLM integration', 'RAG', 'AI agents', 'Claude', 'Workflow automation', 'WhatsApp automation']
  },
  {
    category: 'Backend',
    icon: Server,
    color: 'from-purple-500 to-pink-500',
    skills: ['Node.js', 'NestJS', 'Fastify', 'REST APIs', 'PostgreSQL', 'Redis', 'Golang', 'Laravel', 'FastAPI']
  },
  {
    category: 'Frontend',
    icon: Code2,
    color: 'from-blue-500 to-cyan-500',
    skills: ['React', 'TypeScript', 'Next.js', 'Tailwind CSS']
  },
  {
    category: 'Mobile',
    icon: Smartphone,
    color: 'from-pink-500 to-rose-500',
    skills: ['Swift', 'Flutter', 'App Store release', 'Google Play release']
  },
  {
    category: 'Infrastructure',
    icon: Wrench,
    color: 'from-orange-500 to-yellow-500',
    skills: ['Docker', 'Production deployment', 'JWT', 'RBAC', 'CI/CD']
  },
  {
    category: 'Machine learning',
    icon: Brain,
    color: 'from-rose-500 to-orange-500',
    skills: ['TensorFlow', 'PyTorch', 'Computer vision', 'CNN', 'Transformers']
  }
];
