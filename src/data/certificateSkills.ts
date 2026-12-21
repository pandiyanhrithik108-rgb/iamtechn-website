import {
  Activity,
  BarChart3,
  Bot,
  Box,
  Boxes,
  Cloud,
  Code2,
  Container,
  Cpu,
  Database,
  FileCode2,
  GitBranch,
  Globe,
  HardDrive,
  Layers,
  Lock,
  Network,
  Server,
  Settings,
  ShieldCheck,
  Sparkles,
  Terminal,
  Workflow,
  Wrench,
  type LucideIcon,
} from 'lucide-react';

export const SIGNATURE_URL =
  '/assets/aistudio/Gemini_Generated_Image_u6nrceu6nrceu6nr_c3808001.png';

export interface CertificateSkillConfig {
  name: string;
  icon: LucideIcon;
  bgColor: string;
  iconColor: string;
  useBrandGradient?: boolean;
}

export const CERTIFICATE_SKILLS: CertificateSkillConfig[] = [
  { name: 'Kubernetes', icon: Boxes, bgColor: '#326CE5', iconColor: '#FFFFFF' },
  { name: 'Linux', icon: Terminal, bgColor: '#1E293B', iconColor: '#FFFFFF' },
  { name: 'Docker', icon: Container, bgColor: '#0DB7ED', iconColor: '#FFFFFF' },
  { name: 'MySQL', icon: Database, bgColor: '#00758F', iconColor: '#FFFFFF' },
  { name: 'Jenkins', icon: Workflow, bgColor: '#D33833', iconColor: '#FFFFFF' },
  { name: 'Ansible', icon: Settings, bgColor: '#1A1918', iconColor: '#FFFFFF' },
  { name: 'Puppet', icon: Wrench, bgColor: '#FFAE1A', iconColor: '#14205A' },
  { name: 'Terraform', icon: Layers, bgColor: '#7B42BC', iconColor: '#FFFFFF' },
  { name: 'AWS', icon: Cloud, bgColor: '#232F3E', iconColor: '#FF9900' },
  { name: 'Azure', icon: Server, bgColor: '#0078D4', iconColor: '#FFFFFF' },
  { name: 'CI/CD', icon: GitBranch, bgColor: '#1C35EA', iconColor: '#FFFFFF', useBrandGradient: true },
  { name: 'Git & GitHub', icon: GitBranch, bgColor: '#24292E', iconColor: '#FFFFFF' },
  { name: 'Python', icon: Code2, bgColor: '#3776AB', iconColor: '#FFFFFF' },
  { name: 'React', icon: Cpu, bgColor: '#0284C7', iconColor: '#FFFFFF' },
  { name: 'TypeScript', icon: FileCode2, bgColor: '#3178C6', iconColor: '#FFFFFF' },
  { name: 'Node.js', icon: Server, bgColor: '#339933', iconColor: '#FFFFFF' },
  { name: 'Next.js', icon: Globe, bgColor: '#0F172A', iconColor: '#FFFFFF' },
  { name: 'PostgreSQL', icon: Database, bgColor: '#336791', iconColor: '#FFFFFF' },
  { name: 'MongoDB', icon: HardDrive, bgColor: '#47A248', iconColor: '#FFFFFF' },
  { name: 'SQL', icon: Database, bgColor: '#0369A1', iconColor: '#FFFFFF' },
  { name: 'Power BI', icon: BarChart3, bgColor: '#F2C811', iconColor: '#14205A' },
  { name: 'Tableau', icon: Activity, bgColor: '#E97627', iconColor: '#FFFFFF' },
  { name: 'Excel', icon: BarChart3, bgColor: '#217346', iconColor: '#FFFFFF' },
  { name: 'Machine Learning', icon: Bot, bgColor: '#4F46E5', iconColor: '#FFFFFF' },
  { name: 'Generative AI', icon: Sparkles, bgColor: '#1C35EA', iconColor: '#FFFFFF', useBrandGradient: true },
  { name: 'Cybersecurity', icon: ShieldCheck, bgColor: '#0F766E', iconColor: '#FFFFFF' },
  { name: 'Networking', icon: Network, bgColor: '#1D4ED8', iconColor: '#FFFFFF' },
  { name: 'REST APIs', icon: Box, bgColor: '#0284C7', iconColor: '#FFFFFF' },
  { name: 'Security', icon: Lock, bgColor: '#B91C1C', iconColor: '#FFFFFF' },
];

const SKILL_LOOKUP = new Map<string, CertificateSkillConfig>(
  CERTIFICATE_SKILLS.map((item) => [item.name.toLowerCase(), item])
);

export function getCertificateSkillConfig(toolName: string): CertificateSkillConfig {
  const clean = toolName.trim();
  const exact = SKILL_LOOKUP.get(clean.toLowerCase());
  if (exact) return exact;

  const lower = clean.toLowerCase();
  if (lower.includes('kube') || lower.includes('k8s')) {
    return { name: clean, icon: Boxes, bgColor: '#326CE5', iconColor: '#FFFFFF' };
  }
  if (lower.includes('docker') || lower.includes('container')) {
    return { name: clean, icon: Container, bgColor: '#0DB7ED', iconColor: '#FFFFFF' };
  }
  if (lower.includes('linux') || lower.includes('bash') || lower.includes('shell')) {
    return { name: clean, icon: Terminal, bgColor: '#1E293B', iconColor: '#FFFFFF' };
  }
  if (lower.includes('sql') || lower.includes('db') || lower.includes('data')) {
    return { name: clean, icon: Database, bgColor: '#0369A1', iconColor: '#FFFFFF' };
  }
  if (lower.includes('aws') || lower.includes('cloud') || lower.includes('azure') || lower.includes('gcp')) {
    return { name: clean, icon: Cloud, bgColor: '#1E3A8A', iconColor: '#FFFFFF' };
  }
  if (lower.includes('ai') || lower.includes('llm') || lower.includes('rag') || lower.includes('ml')) {
    return { name: clean, icon: Sparkles, bgColor: '#1C35EA', iconColor: '#FFFFFF', useBrandGradient: true };
  }
  if (lower.includes('sec') || lower.includes('auth') || lower.includes('cyber')) {
    return { name: clean, icon: ShieldCheck, bgColor: '#0F766E', iconColor: '#FFFFFF' };
  }
  if (lower.includes('ci') || lower.includes('cd') || lower.includes('jenkins') || lower.includes('git')) {
    return { name: clean, icon: Workflow, bgColor: '#1C35EA', iconColor: '#FFFFFF', useBrandGradient: true };
  }

  return {
    name: clean,
    icon: Code2,
    bgColor: '#1C35EA',
    iconColor: '#FFFFFF',
    useBrandGradient: true,
  };
}

export function getDefaultSkillsForCourse(courseName: string): string[] {
  const lower = courseName.trim().toLowerCase();
  if (lower.includes('devops')) {
    return ['Kubernetes', 'Linux', 'Docker', 'MySQL', 'Jenkins', 'Ansible', 'Puppet'];
  }
  if (lower.includes('aws') || lower.includes('cloud')) {
    return ['AWS', 'Linux', 'Docker', 'Kubernetes', 'Terraform', 'CI/CD'];
  }
  if (lower.includes('azure')) {
    return ['Azure', 'Docker', 'Kubernetes', 'Terraform', 'Linux', 'CI/CD'];
  }
  if (lower.includes('data') || lower.includes('analytics')) {
    return ['Python', 'SQL', 'Power BI', 'Tableau', 'Excel', 'MySQL'];
  }
  if (lower.includes('ai') || lower.includes('machine learning') || lower.includes('generative')) {
    return ['Python', 'Machine Learning', 'Generative AI', 'REST APIs', 'Docker'];
  }
  if (lower.includes('full stack') || lower.includes('web') || lower.includes('react')) {
    return ['React', 'TypeScript', 'Node.js', 'PostgreSQL', 'Git & GitHub', 'Docker'];
  }
  if (lower.includes('python')) {
    return ['Python', 'PostgreSQL', 'REST APIs', 'Docker', 'Linux', 'Git & GitHub'];
  }
  if (lower.includes('cyber') || lower.includes('security')) {
    return ['Cybersecurity', 'Linux', 'Networking', 'Security', 'Docker'];
  }
  return ['Kubernetes', 'Linux', 'Docker', 'MySQL', 'Jenkins', 'Ansible', 'Puppet'];
}
