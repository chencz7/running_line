import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { MapPin, Copy, Check } from 'lucide-react';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess(null);

    if (!username.trim()) {
      setError('请输入用户名');
      return;
    }

    if (username.trim().length < 3) {
      setError('用户名至少 3 个字符');
      return;
    }

    setLoading(true);
    const result = await register({ username: username.trim() });
    setLoading(false);

    if (result.error) {
      setError(result.error);
      return;
    }

    setSuccess(result.message || '账号创建成功');
  };

  const copyPassword = () => {
    navigator.clipboard.writeText('abcd1234');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-surface-darkest flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-primary-teal to-primary-red mb-4">
            <MapPin size={32} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold text-white">TrackStudio</h1>
          <p className="text-text-muted text-sm mt-2">创建新账号</p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="glass rounded-2xl p-8 space-y-6">
          <h2 className="text-lg font-semibold text-white text-center">注册</h2>

          {error && (
            <div className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 text-red-400 text-sm">
              {error}
            </div>
          )}

          {success ? (
            <div className="space-y-4">
              <div className="bg-primary-teal/10 border border-primary-teal/20 rounded-xl p-4 text-sm text-primary-teal">
                {success}
              </div>

              <div className="bg-surface-dark border border-white/10 rounded-xl p-4 space-y-3">
                <p className="text-sm text-text-secondary">默认密码：</p>
                <div className="flex items-center justify-between bg-black/30 rounded-lg px-4 py-3">
                  <code className="text-primary-gold font-mono text-lg tracking-wider">abcd1234</code>
                  <button
                    type="button"
                    onClick={copyPassword}
                    className="text-text-muted hover:text-primary-teal transition-colors"
                  >
                    {copied ? <Check size={18} /> : <Copy size={18} />}
                  </button>
                </div>
                <p className="text-xs text-text-muted">
                  首次登录后需要修改密码
                </p>
              </div>

              <button
                type="button"
                onClick={() => navigate('/login')}
                className="w-full py-3 bg-gradient-to-r from-primary-teal to-primary-red rounded-xl text-white font-semibold hover:opacity-90 transition-opacity"
              >
                前往登录
              </button>
            </div>
          ) : (
            <>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm text-text-secondary mb-2">用户名</label>
                  <input
                    type="text"
                    value={username}
                    onChange={e => setUsername(e.target.value)}
                    placeholder="3-30 个字符"
                    className="w-full bg-surface-dark border border-white/10 rounded-xl px-4 py-3 text-white placeholder-text-muted focus:outline-none focus:border-primary-teal/50 transition-colors"
                    autoFocus
                  />
                </div>
              </div>

              <div className="bg-surface-dark border border-white/5 rounded-xl p-4 text-xs text-text-muted space-y-1">
                <p>• 默认密码为 <code className="text-primary-gold">abcd1234</code></p>
                <p>• 首次登录后需要修改密码</p>
                <p>• 新密码需 8 位以上，包含大小写字母、数字、特殊符号中至少三种</p>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-gradient-to-r from-primary-teal to-primary-red rounded-xl text-white font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? '创建中...' : '创建账号'}
              </button>
            </>
          )}

          {!success && (
            <p className="text-center text-sm text-text-muted">
              已有账号？{' '}
              <Link to="/login" className="text-primary-teal hover:underline">
                去登录
              </Link>
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
