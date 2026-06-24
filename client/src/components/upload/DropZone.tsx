import { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { parseFiles } from '../../services/fileParser';
import { useTrackContext } from '../../contexts/TrackContext';
import UploadProgress from './UploadProgress';
import { Upload, FileText } from 'lucide-react';

interface DropZoneProps {
  onComplete?: () => void;
}

export default function DropZone({ onComplete }: DropZoneProps) {
  const { addTracks } = useTrackContext();
  const [isParsing, setIsParsing] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0, fileName: '' });
  const [errors, setErrors] = useState<{ fileName: string; error: string }[]>([]);
  const [completed, setCompleted] = useState(0);

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    const validFiles = acceptedFiles.filter(f => {
      const ext = f.name.split('.').pop()?.toLowerCase();
      return ['gpx', 'tcx', 'fit'].includes(ext || '');
    });

    if (validFiles.length === 0) return;

    setIsParsing(true);
    setErrors([]);
    setCompleted(0);

    const result = await parseFiles(validFiles, (current, total, fileName) => {
      setProgress({ current, total, fileName });
    });

    if (result.tracks.length > 0) {
      await addTracks(result.tracks);
    }

    setErrors(result.errors);
    setCompleted(result.tracks.length);
    setIsParsing(false);
    onComplete?.();
  }, [addTracks, onComplete]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/gpx+xml': ['.gpx'],
      'application/vnd.garmin.tcx+xml': ['.tcx'],
      'application/octet-stream': ['.fit'],
    },
    maxSize: 50 * 1024 * 1024,
    multiple: true,
  });

  return (
    <div className="space-y-4">
      <div
        {...getRootProps()}
        className={`relative border-2 border-dashed rounded-2xl p-12 flex flex-col items-center justify-center cursor-pointer transition-all duration-300 ${
          isDragActive
            ? 'border-primary-teal bg-primary-teal/5 dropzone-active'
            : 'border-white/10 bg-surface-darker/50 hover:border-white/20 hover:bg-surface-darker'
        }`}
      >
        <input {...getInputProps()} />
        <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-4 transition-all duration-300 ${
          isDragActive ? 'bg-primary-teal/20 text-primary-teal scale-110' : 'bg-surface-dark text-text-muted'
        }`}>
          {isDragActive
            ? <FileText size={32} className="animate-bounce" />
            : <Upload size={32} />
          }
        </div>
        <p className="text-lg font-semibold text-white mb-2">
          {isDragActive ? '释放文件开始导入' : '拖拽运动轨迹文件到这里'}
        </p>
        <p className="text-sm text-text-muted mb-4">
          支持 GPX、TCX、FIT 格式 · 单文件最大 50MB
        </p>
        <span className="px-5 py-2.5 bg-primary-teal/15 text-primary-teal rounded-xl text-sm font-medium hover:bg-primary-teal/25 transition-colors">
          或点击选择文件
        </span>
      </div>

      {isParsing && (
        <UploadProgress
          current={progress.current}
          total={progress.total}
          fileName={progress.fileName}
        />
      )}

      {completed > 0 && !isParsing && (
        <div className="animate-fade-in p-4 rounded-xl bg-functional-success/10 border border-functional-success/20">
          <p className="text-functional-success text-sm font-medium">
            成功导入 {completed} 条轨迹
          </p>
        </div>
      )}

      {errors.length > 0 && (
        <div className="animate-fade-in p-4 rounded-xl bg-functional-error/10 border border-functional-error/20 space-y-2">
          <p className="text-functional-error text-sm font-medium">部分文件解析失败：</p>
          {errors.map((err, i) => (
            <p key={i} className="text-xs text-text-muted">
              {err.fileName}: {err.error}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
