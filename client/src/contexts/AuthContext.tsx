import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import type { User, AuthState, LoginRequest, LoginResponse, RegisterRequest, ChangePasswordRequest } from '../types/user';

const TOKEN_KEY = 'track-studio-token';
const USER_KEY = 'track-studio-user';

// 使用 sessionStorage 替代 localStorage，关闭浏览器后自动清除登录状态
const storage = sessionStorage;

interface AuthContextType {
  state: AuthState;
  login: (data: LoginRequest) => Promise<{ error?: string }>;
  register: (data: RegisterRequest) => Promise<{ error?: string; message?: string }>;
  logout: () => void;
  changePassword: (data: ChangePasswordRequest) => Promise<{ error?: string; message?: string }>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

function getStoredToken(): string | null {
  return storage.getItem(TOKEN_KEY);
}

function getStoredUser(): User | null {
  try {
    const raw = storage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

async function apiCall(path: string, options: RequestInit = {}) {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  const res = await fetch(`/api${path}`, { ...options, headers });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || '请求失败');
  }
  return data;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: getStoredUser(),
    token: getStoredToken(),
    isAuthenticated: !!getStoredToken(),
    isLoading: !!getStoredToken(), // 有 token 时先 loading，等验证
  });

  // 启动时验证 token 有效性
  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setState(s => ({ ...s, isLoading: false }));
      return;
    }
    apiCall('/users/me')
      .then((user: User) => {
        storage.setItem(USER_KEY, JSON.stringify(user));
        setState({ user, token, isAuthenticated: true, isLoading: false });
      })
      .catch(() => {
        storage.removeItem(TOKEN_KEY);
        storage.removeItem(USER_KEY);
        setState({ user: null, token: null, isAuthenticated: false, isLoading: false });
      });
  }, []);

  const login = useCallback(async (data: LoginRequest) => {
    try {
      const result: LoginResponse = await apiCall('/users/login', {
        method: 'POST',
        body: JSON.stringify(data),
      });
      storage.setItem(TOKEN_KEY, result.token);
      storage.setItem(USER_KEY, JSON.stringify(result.user));
      setState({ user: result.user, token: result.token, isAuthenticated: true, isLoading: false });
      return {};
    } catch (err: any) {
      return { error: err.message };
    }
  }, []);

  const register = useCallback(async (data: RegisterRequest) => {
    try {
      const result = await apiCall('/users/register', {
        method: 'POST',
        body: JSON.stringify(data),
      });
      return { message: result.message };
    } catch (err: any) {
      return { error: err.message };
    }
  }, []);

  const logout = useCallback(() => {
    // 退出登录清除 sessionStorage 中的认证信息
    // 轨迹数据保存在服务器端，重新登录后自动从服务器加载
    storage.removeItem(TOKEN_KEY);
    storage.removeItem(USER_KEY);
    setState({ user: null, token: null, isAuthenticated: false, isLoading: false });
  }, []);

  const changePassword = useCallback(async (data: ChangePasswordRequest) => {
    try {
      const result = await apiCall('/users/change-password', {
        method: 'POST',
        body: JSON.stringify(data),
      });
      // 更新本地 user 状态
      if (state.user) {
        const updatedUser = { ...state.user, mustChangePassword: false };
        storage.setItem(USER_KEY, JSON.stringify(updatedUser));
        setState(s => ({ ...s, user: updatedUser }));
      }
      return { message: result.message };
    } catch (err: any) {
      return { error: err.message };
    }
  }, [state.user]);

  const refreshUser = useCallback(async () => {
    try {
      const user: User = await apiCall('/users/me');
      storage.setItem(USER_KEY, JSON.stringify(user));
      setState(s => ({ ...s, user }));
    } catch {
      // ignore
    }
  }, []);

  return (
    <AuthContext.Provider value={{ state, login, register, logout, changePassword, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
