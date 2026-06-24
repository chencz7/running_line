import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Shield, Eye, EyeOff, Check, X } from 'lucide-react';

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

export default function ChangePasswordPage() {
  const { changePassword, logout } = useAuth();
  const navigate = useNavigate();
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showOld, setShowOld] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (newPassword !== confirmPassword) {
      setError('两次输入的新密码不一致');
      return;
    }

    setLoading(true);
    const result = await changePassword({ oldPassword, newPassword });
    setLoading(false);

    if (result.error) {
      setError(result.error);
      return;
    }

    setSuccess(true);
    setTimeout(() => navigate('/'), 1500);
  };

  if (success) {
    return (
      <div className="min-h-screen bg-surface-darkest flex items-center justify-center p-6">
        <div className="glass rounded-2xl p-10 text-center space-y-4 max-w-sm w-full">
          <div className="w-16 h-16 rounded-full bg-primary-teal/20 flex items-center justify-center mx-auto">
            <Check size={32} className="text-primary-teal" />
          </div>
          <h2 className="text-xl font-bold text-white">密码修改成功！</h2>
          <p className="text-text-muted text-sm">正在跳转到主页...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface-darkest flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-primary-teal to-primary-red mb-4">
            <Shield size={32} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold text-white">修改密码</h1>
          <p className="text-text-muted text-sm mt-2">首次登录需要设置新密码</p>
        </div>

        <form onSubmit={handleSubmit} className="glass rounded-2xl p-8 space-y-6">
          {error && (
            <div className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 text-red-400 text-sm">
              {error}
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label className="block text-sm text-text-secondary mb-2">旧密码（默认: abcd1234）</label>
              <div className="relative">
                <input
                  type={showOld ? 'text' : 'password'}
                  value={oldPassword}
                  onChange={e => setOldPassword(e.target.value)}
                  placeholder="输入默认密码"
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

          <button
            type="submit"
            disabled={!canSubmit || loading}
            className="w-full py-3 bg-gradient-to-r from-primary-teal to-primary-red rounded-xl text-white font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? '修改中...' : '确认修改'}
          </button>

          <button
            type="button"
            onClick={() => { logout(); navigate('/login'); }}
            className="w-full py-2.5 text-sm text-text-muted hover:text-white transition-colors"
          >
            退出登录
          </button>
        </form>
      </div>
    </div>
  );
}
