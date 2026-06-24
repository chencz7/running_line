import { Loader2 } from 'lucide-react';

interface UploadProgressProps {
  current: number;
  total: number;
  fileName: string;
}

export default function UploadProgress({ current, total, fileName }: UploadProgressProps) {
  const percent = total > 0 ? Math.round((current / total) * 100) : 0;

  return (
    <div className="p-4 rounded-xl bg-surface-dark border border-white/10 animate-fade-in">
      <div className="flex items-center gap-3 mb-2">
        <Loader2 size={18} className="text-primary-teal animate-spin" />
        <div className="flex-1">
          <p className="text-sm text-white font-medium truncate">{fileName}</p>
          <p className="text-xs text-text-muted">{current} / {total} 个文件</p>
        </div>
        <span className="text-sm font-semibold text-primary-teal">{percent}%</span>
      </div>
      <div className="h-1.5 bg-surface-darker rounded-full overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-primary-teal to-primary-red rounded-full transition-all duration-300 ease-out"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
