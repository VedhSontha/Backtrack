import { Atom, BookOpen, Calculator, Code, Dna, FlaskConical, Globe, PenLine, type LucideIcon } from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  book: BookOpen,
  calculator: Calculator,
  flask: FlaskConical,
  atom: Atom,
  globe: Globe,
  dna: Dna,
  pen: PenLine,
  code: Code,
};

export function SubjectIcon({ icon, size = 20, className }: { icon: string; size?: number; className?: string }) {
  const Icon = ICONS[icon] ?? BookOpen;
  return <Icon size={size} className={className} aria-hidden />;
}
