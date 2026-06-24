import { useState } from 'react';
import Sidebar from '../components/layout/Sidebar';
import DropZone from '../components/upload/DropZone';
import TrackList from '../components/track/TrackList';
import TrackDetail from '../components/track/TrackDetail';
import { useTrackContext } from '../contexts/TrackContext';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export default function UploadPage() {
  const [collapsed, setCollapsed] = useState(false);
  const { dispatch } = useTrackContext();
  const navigate = useNavigate();

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-surface-darkest">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed(!collapsed)} />

      <div className={`flex-1 flex flex-col items-center justify-center p-8 overflow-y-auto transition-all duration-300 ${collapsed ? 'ml-16' : 'ml-60'}`}>
        <div className="w-full max-w-2xl space-y-6">
          <button
            onClick={() => navigate('/')}
            className="flex items-center gap-2 text-text-muted hover:text-white transition-colors text-sm"
          >
            <ArrowLeft size={16} />
            返回仪表盘
          </button>

          <div>
            <h1 className="text-2xl font-bold text-white mb-1">导入运动轨迹</h1>
            <p className="text-text-muted text-sm">
              从佳明、高驰等手表导出 GPX、TCX、FIT 文件，拖拽到这里即可导入
            </p>
          </div>

          <DropZone onComplete={() => {}} />

          <div className="grid grid-cols-1 gap-6">
            <div>
              <h3 className="text-sm font-medium text-text-secondary mb-4">
                已导入的轨迹
              </h3>
              <TrackList
                onHover={(trackId) => dispatch({ type: 'SELECT_TRACK', payload: trackId })}
              />
            </div>

            <TrackDetail />
          </div>
        </div>
      </div>
    </div>
  );
}
