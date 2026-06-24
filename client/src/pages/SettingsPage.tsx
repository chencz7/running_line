import { useState, useEffect } from 'react';
import Sidebar from '../components/layout/Sidebar';
import { useNavigate } from 'react-router-dom';
import { useTrackContext } from '../contexts/TrackContext';
import { useAuth } from '../contexts/AuthContext';
import { checkAuthStatus, fetchStravaActivities, fetchGarminActivities } from '../services/apiClient';
import { ACTIVITY_COLORS, ActivityType } from '../types/track';
import { v4 as uuidv4 } from 'uuid';
import { ArrowLeft, Link, Unlink, Shield, Trash2, AlertTriangle, CheckCircle2, Loader2, Lock, Eye, EyeOff, Check, X } from 'lucide-react';

function getPasswordStrength(pwd: string): { score: number; label: string; color: string } {
  let categories = 0;
  if (/[a-z]/.test(pwd)) categories++;
  if (/[A-Z]/.test(pwd)) categories++;
  if (/[0-9]/.test(pwd)) categories++;
  if (/[^a-zA-Z0-9]/.test(pwd)) categories++;

  if (pwd.length < 8) return { score: 1, label: '长度不足', color: 'text-red-400' };
  if (categories < 2) return { score: 2, label: '较弱', color: 'text-red-400' };
  if (categories === 2) return { score: 3, label: '中等', color: 'text-primary-gold' };
  if (categories === 3) return { score: 4, label: '较强', color: 'text-primary-teal' };
  return { score: 5, label: '很强', color: 'text-green-400' };
}

function detectActivityTypeFromApi(type: string): ActivityType {
  const t = type.toLowerCase();
  if (t.includes('swim')) return 'swimming';
  if (t.includes('walk') || t.includes('hike') || t.includes('徒步') || t.includes('步行')) return 'hiking';
  if (t.includes('run')) return 'running';
  if (t.includes('ride') || t.includes('bike') || t.includes('cycle')) return 'cycling';
  return 'running'; // 兜底
}

export default function SettingsPage() {
  const [collapsed, setCollapsed] = useState(false);
  const [syncing, setSyncing] = useState<string | null>(null);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [authStatus, setAuthStatus] = useState({ garmin: false, strava: false });
  const { addTracks, clearAll, state } = useTrackContext();
  const { changePassword } = useAuth();
  const navigate = useNavigate();

  // 修改密码表单状态
  const [showPwdSection, setShowPwdSection] = useState(false);
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showOld, setShowOld] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [pwdError, setPwdError] = useState('');
  const [pwdSuccess, setPwdSuccess] = useState(false);
  const [pwdLoading, setPwdLoading] = useState(false);

  const strength = getPasswordStrength(newPassword);

  const checks = [
    { label: '至少 8 个字符', pass: newPassword.length >= 8 },
    { label: '包含小写字母', pass: /[a-z]/.test(newPassword) },
    { label: '包含大写字母', pass: /[A-Z]/.test(newPassword) },
    { label: '包含数字', pass: /[0-9]/.test(newPassword) },
    { label: '包含特殊符号', pass: /[^a-zA-Z0-9]/.test(newPassword) },
  ];

  const passCount = checks.filter(c => c.pass).length;
  const canSubmit = passCount >= 3 && newPassword.length >= 8 && newPassword === confirmPassword && oldPassword;

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdError('');
    setPwdSuccess(false);

    if (newPassword !== confirmPassword) {
      setPwdError('两次输入的新密码不一致');
      return;
    }

    setPwdLoading(true);
    const result = await changePassword({ oldPassword, newPassword });
    setPwdLoading(false);

    if (result.error) {
      setPwdError(result.error);
      return;
    }

    setPwdSuccess(true);
    setOldPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setTimeout(() => setPwdSuccess(false), 3000);
  };

  useEffect(() => {
    checkAuthStatus().then(setAuthStatus).catch(() => {});
  }, []);

  const handleConnectGarmin = () => {
    const width = 600, height = 700;
    const left = window.screen.width / 2 - width / 2;
    const top = window.screen.height / 2 - height / 2;
    const popup = window.open('/api/auth/garmin', 'garmin_auth', `width=${width},height=${height},left=${left},top=${top}`);
    if (!popup) {
      alert('弹窗被浏览器拦截，请允许弹窗后重试');
      return;
    }
    const checkClosed = setInterval(() => {
      if (popup.closed) {
        clearInterval(checkClosed);
        checkAuthStatus().then(setAuthStatus).catch(() => {});
      }
    }, 1000);
    setTimeout(() => { clearInterval(checkClosed); if (!popup.closed) popup.close(); }, 120000);
  };

  const handleConnectStrava = () => {
    const width = 600, height = 700;
    const left = window.screen.width / 2 - width / 2;
    const top = window.screen.height / 2 - height / 2;
    const popup = window.open('/api/auth/strava', 'strava_auth', `width=${width},height=${height},left=${left},top=${top}`);
    if (!popup) {
      alert('弹窗被浏览器拦截，请允许弹窗后重试');
      return;
    }
    const checkClosed = setInterval(() => {
      if (popup.closed) {
        clearInterval(checkClosed);
        checkAuthStatus().then(setAuthStatus).catch(() => {});
      }
    }, 1000);
    setTimeout(() => { clearInterval(checkClosed); if (!popup.closed) popup.close(); }, 120000);
  };

  const handleSyncStrava = async () => {
    setSyncing('strava');
    try {
      const activities: any[] = await fetchStravaActivities(1);
      if (activities && activities.length > 0) {
        const tracks = activities.map((a: any) => ({
          id: uuidv4(),
          name: a.name || 'Strava Activity',
          activityType: detectActivityTypeFromApi(a.type),
          startTime: a.start_date || new Date().toISOString(),
          totalDistance: Math.round(a.distance || 0),
          totalDuration: Math.round(a.moving_time || 0),
          avgSpeed: a.average_speed || 0,
          elevationGain: a.total_elevation_gain ? Math.round(a.total_elevation_gain) : undefined,
          avgHeartRate: a.average_heartrate ? Math.round(a.average_heartrate) : undefined,
          maxHeartRate: a.max_heartrate ? Math.round(a.max_heartrate) : undefined,
          points: [],
          source: 'strava',
          color: ACTIVITY_COLORS[detectActivityTypeFromApi(a.type)],
        }));
        await addTracks(tracks);
      }
    } catch (err) {
      console.error('Strava sync failed:', err);
    }
    setSyncing(null);
  };

  const handleSyncGarmin = async () => {
    setSyncing('garmin');
    try {
      const activities: any[] = await fetchGarminActivities(1);
      if (activities && activities.length > 0) {
        const tracks = activities.map((a: any) => ({
          id: uuidv4(),
          name: a.activityName || a.name || 'Garmin Activity',
          activityType: detectActivityTypeFromApi(a.activityType || a.type),
          startTime: a.startTimeInSeconds
            ? new Date(a.startTimeInSeconds * 1000).toISOString()
            : new Date().toISOString(),
          totalDistance: Math.round((a.distance || 0) * 1000),
          totalDuration: Math.round(a.duration || 0),
          avgSpeed: a.averageSpeed || 0,
          elevationGain: a.elevationGain ? Math.round(a.elevationGain) : undefined,
          avgHeartRate: a.averageHeartRate ? Math.round(a.averageHeartRate) : undefined,
          points: [],
          source: 'garmin',
          color: ACTIVITY_COLORS[detectActivityTypeFromApi(a.activityType || '')],
        }));
        await addTracks(tracks);
      }
    } catch (err) {
      console.error('Garmin sync failed:', err);
    }
    setSyncing(null);
  };

  const handleClearAll = async () => {
    await clearAll();
    setShowClearConfirm(false);
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-surface-darkest">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed(!collapsed)} />

      <div className={`flex-1 flex flex-col items-center p-8 overflow-y-auto transition-all duration-300 ${collapsed ? 'ml-16' : 'ml-60'}`}>
        <div className="w-full max-w-2xl space-y-8">
          <button
            onClick={() => navigate('/')}
            className="flex items-center gap-2 text-text-muted hover:text-white transition-colors text-sm"
          >
            <ArrowLeft size={16} />
            返回仪表盘
          </button>

          <div>
            <h1 className="text-2xl font-bold text-white mb-1">设置</h1>
            <p className="text-text-muted text-sm">连接运动平台账号，同步历史数据</p>
          </div>

          {/* Garmin Card */}
          <div className="glass rounded-2xl p-6 border border-white/5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-[#0082C9]/20 flex items-center justify-center text-2xl font-bold text-[#0082C9]">
                  G
                </div>
                <div>
                  <h3 className="font-semibold text-white">Garmin Connect</h3>
                  <p className="text-sm text-text-muted">佳明手表数据同步</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {authStatus.garmin ? (
                  <>
                    <span className="flex items-center gap-1 text-xs text-functional-success">
                      <CheckCircle2 size={14} /> 已连接
                    </span>
                    <button
                      onClick={handleSyncGarmin}
                      disabled={syncing === 'garmin'}
                      className="px-4 py-2 bg-primary-teal/15 text-primary-teal rounded-xl text-sm font-medium hover:bg-primary-teal/25 transition-colors disabled:opacity-50 flex items-center gap-2"
                    >
                      {syncing === 'garmin' && <Loader2 size={14} className="animate-spin" />}
                      同步数据
                    </button>
                  </>
                ) : (
                  <button
                    onClick={handleConnectGarmin}
                    className="flex items-center gap-2 px-4 py-2 bg-[#0082C9]/15 text-[#0082C9] rounded-xl text-sm font-medium hover:bg-[#0082C9]/25 transition-colors"
                  >
                    <Link size={14} />
                    连接账号
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Strava Card */}
          <div className="glass rounded-2xl p-6 border border-white/5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-[#FC4C02]/20 flex items-center justify-center text-2xl font-bold text-[#FC4C02]">
                  S
                </div>
                <div>
                  <h3 className="font-semibold text-white">Strava</h3>
                  <p className="text-sm text-text-muted">Strava 运动数据同步</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {authStatus.strava ? (
                  <>
                    <span className="flex items-center gap-1 text-xs text-functional-success">
                      <CheckCircle2 size={14} /> 已连接
                    </span>
                    <button
                      onClick={handleSyncStrava}
                      disabled={syncing === 'strava'}
                      className="px-4 py-2 bg-primary-teal/15 text-primary-teal rounded-xl text-sm font-medium hover:bg-primary-teal/25 transition-colors disabled:opacity-50 flex items-center gap-2"
                    >
                      {syncing === 'strava' && <Loader2 size={14} className="animate-spin" />}
                      同步数据
                    </button>
                  </>
                ) : (
                  <button
                    onClick={handleConnectStrava}
                    className="flex items-center gap-2 px-4 py-2 bg-[#FC4C02]/15 text-[#FC4C02] rounded-xl text-sm font-medium hover:bg-[#FC4C02]/25 transition-colors"
                  >
                    <Link size={14} />
                    连接账号
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Account Security / Change Password */}
          <div className="glass rounded-2xl p-6 border border-white/5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Lock size={20} className="text-text-muted" />
                <div>
                  <h3 className="font-semibold text-white">账户安全</h3>
                  <p className="text-sm text-text-muted">修改您的登录密码</p>
                </div>
              </div>
              {!showPwdSection && (
                <button
                  onClick={() => setShowPwdSection(true)}
                  className="px-4 py-2 bg-primary-teal/15 text-primary-teal rounded-xl text-sm font-medium hover:bg-primary-teal/25 transition-colors"
                >
                  修改密码
                </button>
              )}
            </div>

            {showPwdSection && (
              <form onSubmit={handleChangePassword} className="space-y-4 pt-2 border-t border-white/5">
                {pwdError && (
                  <div className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 text-red-400 text-sm">
                    {pwdError}
                  </div>
                )}
                {pwdSuccess && (
                  <div className="bg-green-500/10 border border-green-500/20 rounded-xl px-4 py-3 text-green-400 text-sm flex items-center gap-2">
                    <CheckCircle2 size={16} />
                    密码修改成功！
                  </div>
                )}

                <div>
                  <label className="block text-sm text-text-secondary mb-2">当前密码</label>
                  <div className="relative">
                    <input
                      type={showOld ? 'text' : 'password'}
                      value={oldPassword}
                      onChange={e => setOldPassword(e.target.value)}
                      placeholder="输入当前密码"
                      className="w-full bg-surface-dark border border-white/10 rounded-xl px-4 py-3 pr-12 text-white placeholder-text-muted focus:outline-none focus:border-primary-teal/50 transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowOld(!showOld)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-white"
                    >
                      {showOld ? <EyeOff size={20} /> : <Eye size={20} />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm text-text-secondary mb-2">新密码</label>
                  <div className="relative">
                    <input
                      type={showNew ? 'text' : 'password'}
                      value={newPassword}
                      onChange={e => setNewPassword(e.target.value)}
                      placeholder="8 位以上，包含大小写字母、数字、特殊符号至少三种"
                      className="w-full bg-surface-dark border border-white/10 rounded-xl px-4 py-3 pr-12 text-white placeholder-text-muted focus:outline-none focus:border-primary-teal/50 transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNew(!showNew)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-white"
                    >
                      {showNew ? <EyeOff size={20} /> : <Eye size={20} />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm text-text-secondary mb-2">确认新密码</label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
                    placeholder="再次输入新密码"
                    className="w-full bg-surface-dark border border-white/10 rounded-xl px-4 py-3 text-white placeholder-text-muted focus:outline-none focus:border-primary-teal/50 transition-colors"
                  />
                  {confirmPassword && newPassword !== confirmPassword && (
                    <p className="text-red-400 text-xs mt-1">两次输入的密码不一致</p>
                  )}
                </div>

                {/* 密码强度指示器 */}
                {newPassword && (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-1.5 bg-surface-dark rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${(strength.score / 5) * 100}%`,
                            backgroundColor:
                              strength.score <= 2 ? '#EF4444' :
                              strength.score === 3 ? '#FFD93D' :
                              strength.score === 4 ? '#4ECDC4' : '#22C55E',
                          }}
                        />
                      </div>
                      <span className={`text-xs ${strength.color}`}>{strength.label}</span>
                    </div>

                    <div className="space-y-1.5">
                      {checks.map((check, i) => (
                        <div key={i} className="flex items-center gap-2 text-xs">
                          {check.pass ? (
                            <Check size={12} className="text-green-400" />
                          ) : (
                            <X size={12} className="text-text-muted" />
                          )}
                          <span className={check.pass ? 'text-green-400' : 'text-text-muted'}>
                            {check.label}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-3">
                  <button
                    type="submit"
                    disabled={!canSubmit || pwdLoading}
                    className="px-6 py-2.5 bg-primary-teal text-white rounded-xl text-sm font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {pwdLoading ? '修改中...' : '确认修改'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowPwdSection(false);
                      setPwdError('');
                      setPwdSuccess(false);
                      setOldPassword('');
                      setNewPassword('');
                      setConfirmPassword('');
                    }}
                    className="px-4 py-2.5 bg-white/5 text-text-secondary rounded-xl text-sm hover:bg-white/10 transition-colors"
                  >
                    取消
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Data Management */}
          <div className="glass rounded-2xl p-6 border border-white/5 space-y-4">
            <div className="flex items-center gap-3">
              <Shield size={20} className="text-text-muted" />
              <div>
                <h3 className="font-semibold text-white">数据管理</h3>
                <p className="text-sm text-text-muted">轨迹数据保存在服务器，同一账号多设备登录均可查看</p>
              </div>
            </div>

            <div className="flex items-center justify-between p-4 rounded-xl bg-functional-error/5 border border-functional-error/10">
              <div className="flex items-center gap-3">
                <AlertTriangle size={18} className="text-functional-error" />
                <div>
                  <p className="text-sm text-white font-medium">清除所有数据</p>
                  <p className="text-xs text-text-muted">已导入 {state.tracks.length} 条轨迹，将从服务器删除，此操作不可恢复</p>
                </div>
              </div>
              {showClearConfirm ? (
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleClearAll}
                    className="px-4 py-2 bg-functional-error text-white rounded-xl text-sm font-medium hover:opacity-90 transition-opacity"
                  >
                    确认清除
                  </button>
                  <button
                    onClick={() => setShowClearConfirm(false)}
                    className="px-4 py-2 bg-white/10 text-text-secondary rounded-xl text-sm hover:bg-white/15 transition-colors"
                  >
                    取消
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setShowClearConfirm(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-white/5 text-functional-error rounded-xl text-sm font-medium hover:bg-functional-error/10 transition-colors"
                >
                  <Trash2 size={14} />
                  清除数据
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
