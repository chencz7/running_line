import { NavLink, useNavigate } from 'react-router-dom';
import { Home, Upload, Settings, ChevronLeft, ChevronRight, LogOut, User, Lock } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';

const navItems = [
  { to: '/', icon: Home, label: '仪表盘' },
  { to: '/upload', icon: Upload, label: '导入轨迹' },
  { to: '/settings', icon: Settings, label: '设置' },
];

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

export default function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const [hoveredNav, setHoveredNav] = useState<string | null>(null);
  const { state, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className={`${collapsed ? 'w-16' : 'w-60'} glass border-r border-white/5 flex flex-col transition-all duration-300 ease-in-out relative z-10`}>
      <div className="flex items-center justify-between p-4 border-b border-white/5">
        {!collapsed && (
          <div className="flex items-center gap-2 animate-fade-in">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-teal to-primary-red flex items-center justify-center">
              <span className="text-white font-bold text-xs">TS</span>
            </div>
            <span className="font-bold text-white text-base tracking-tight">TrackStudio</span>
          </div>
        )}
        <button
          onClick={onToggle}
          className="p-1.5 rounded-lg text-text-muted hover:text-white hover:bg-white/10 transition-all duration-200"
        >
          {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
        </button>
      </div>

      <nav className="flex-1 p-3 space-y-1">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            onMouseEnter={() => setHoveredNav(item.to)}
            onMouseLeave={() => setHoveredNav(null)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group ${
                isActive
                  ? 'bg-primary-teal/15 text-primary-teal'
                  : 'text-text-secondary hover:text-white hover:bg-white/5'
              }`
            }
          >
            <item.icon size={20} className="flex-shrink-0" />
            {!collapsed && (
              <span className="text-sm font-medium animate-fade-in">{item.label}</span>
            )}
            {collapsed && hoveredNav === item.to && (
              <div className="absolute left-16 ml-1 px-3 py-1.5 glass rounded-lg text-sm text-white whitespace-nowrap z-50 shadow-xl">
                {item.label}
              </div>
            )}
          </NavLink>
        ))}
      </nav>

      {/* 用户信息区 */}
      <div className="p-3 border-t border-white/5">
        {collapsed ? (
          <div className="space-y-1">
            <button
              onClick={() => navigate('/settings')}
              className="w-full flex items-center justify-center p-2 rounded-xl text-text-muted hover:text-white hover:bg-white/5 transition-all duration-200"
              title="修改密码"
            >
              <Lock size={18} />
            </button>
            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-center p-2 rounded-xl text-text-muted hover:text-red-400 hover:bg-red-400/10 transition-all duration-200"
              title="退出登录"
            >
              <LogOut size={18} />
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex items-center gap-3 px-2 py-2 rounded-xl bg-white/[0.02]">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-teal to-primary-red flex items-center justify-center flex-shrink-0">
                <User size={14} className="text-white" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm text-white font-medium truncate">
                  {state.user?.username || '用户'}
                </p>
                {state.user?.mustChangePassword && (
                  <button
                    onClick={() => navigate('/change-password')}
                    className="text-xs text-primary-gold hover:underline"
                  >
                    需修改密码
                  </button>
                )}
              </div>
            </div>
            <button
              onClick={() => navigate('/settings')}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-text-muted hover:text-white hover:bg-white/5 transition-all duration-200 text-sm"
            >
              <Lock size={16} />
              <span>修改密码</span>
            </button>
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-text-muted hover:text-red-400 hover:bg-red-400/10 transition-all duration-200 text-sm"
            >
              <LogOut size={16} />
              <span>退出登录</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
