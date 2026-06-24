import { ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';

interface CollapsibleSectionProps {
  title: string;
  icon: ReactNode;
  defaultOpen?: boolean;
  isOpen: boolean;
  onToggle: () => void;
  badge?: string | number;
  children: ReactNode;
}

export default function CollapsibleSection({
  title,
  icon,
  isOpen,
  onToggle,
  badge,
  children,
}: CollapsibleSectionProps) {
  return (
    <div className="border-b border-white/5 last:border-b-0">
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between py-2.5 px-1 text-text-secondary hover:text-white transition-colors group"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="flex-shrink-0">{icon}</span>
          <span className="text-xs font-medium truncate">{title}</span>
          {badge !== undefined && (
            <span className="text-[10px] text-text-muted bg-white/5 px-1.5 py-0.5 rounded-full flex-shrink-0">
              {badge}
            </span>
          )}
        </div>
        <ChevronDown
          size={14}
          className={`flex-shrink-0 transition-transform duration-200 ${
            isOpen ? 'rotate-0' : '-rotate-90'
          } group-hover:text-white`}
        />
      </button>
      <div
        className={`overflow-hidden transition-all duration-300 ease-in-out ${
          isOpen ? 'max-h-[600px] opacity-100 pb-3' : 'max-h-0 opacity-0 pb-0'
        }`}
      >
        {children}
      </div>
    </div>
  );
}
