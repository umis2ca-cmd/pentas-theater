import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Cloud,
  Loader2,
  Lock,
  Mail,
  UserPlus,
  X,
} from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../services/supabase';

interface AuthModalProps {
  onClose: () => void;
  onSuccess?: () => void;
}

export function AuthModal({ onClose, onSuccess }: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');

    if (!isSupabaseConfigured || !supabase) {
      setErrorMsg(
        'Supabaseの環境変数が未設定のためログインできません。現在はローカルモードでご利用ください。'
      );
      return;
    }

    if (!email.trim() || password.length < 6) {
      setErrorMsg('メールアドレスと6文字以上のパスワードを入力してください。');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) {
          throw error;
        }
        onSuccess?.();
        onClose();
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
        });
        if (error) {
          throw error;
        }
        if (data.session) {
          onSuccess?.();
          onClose();
        } else {
          setInfoMsg(
            '確認メールを送信しました！メール内のリンクをクリックして認証を完了したあと、ログインしてください。'
          );
          setMode('login');
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : '認証エラーが発生しました。';
      if (msg.toLowerCase().includes('invalid login credentials')) {
        setErrorMsg('メールアドレスまたはパスワードが正しくありません。');
      } else if (msg.toLowerCase().includes('already registered')) {
        setErrorMsg('このメールアドレスはすでに登録されています。ログインをお試しください。');
      } else {
        setErrorMsg(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="glass-panel-strong rounded-3xl w-full max-w-md overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="px-5 py-4 flex items-center justify-between border-b"
          style={{ borderColor: 'var(--divider)' }}
        >
          <div className="flex items-center gap-2">
            <div
              className="w-8 h-8 rounded-xl flex items-center justify-center text-white"
              style={{ background: 'linear-gradient(135deg, var(--accent), #fb7185)' }}
            >
              <Cloud className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-display font-bold text-base">クラウド同期ログイン</h2>
              <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                PC・スマホ間でシアターデータを自動同期
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="閉じる"
            className="p-2 rounded-xl hover:bg-white/25 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Switch */}
        <div className="px-5 pt-4">
          <div className="glass-panel-subtle rounded-2xl p-1 grid grid-cols-2 gap-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrorMsg('');
              }}
              className="py-2 rounded-xl text-xs font-semibold transition cursor-pointer"
              style={
                mode === 'login'
                  ? { background: 'var(--accent)', color: '#fff' }
                  : { color: 'var(--text-secondary)' }
              }
            >
              ログイン
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setErrorMsg('');
              }}
              className="py-2 rounded-xl text-xs font-semibold transition cursor-pointer flex items-center justify-center gap-1"
              style={
                mode === 'signup'
                  ? { background: 'var(--accent)', color: '#fff' }
                  : { color: 'var(--text-secondary)' }
              }
            >
              <UserPlus className="w-3.5 h-3.5" />
              新規登録
            </button>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {!isSupabaseConfigured && (
            <div className="rounded-2xl p-3 text-xs bg-amber-500/15 border border-amber-400/35 text-amber-700 dark:text-amber-300">
              環境変数（<code>VITE_SUPABASE_URL</code> / <code>VITE_SUPABASE_ANON_KEY</code>）が未設定です。未ログインのローカルモードのまま全機能を利用できます。
            </div>
          )}

          {errorMsg && (
            <div className="rounded-2xl p-3 text-xs bg-rose-500/15 border border-rose-400/35 text-rose-700 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {infoMsg && (
            <div className="rounded-2xl p-3 text-xs bg-emerald-500/15 border border-emerald-400/35 text-emerald-700 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{infoMsg}</span>
            </div>
          )}

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold mb-1">メールアドレス</label>
              <div className="relative">
                <Mail
                  className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2"
                  style={{ color: 'var(--text-muted)' }}
                />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full glass-input rounded-xl pl-10 pr-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">パスワード（6文字以上）</label>
              <div className="relative">
                <Lock
                  className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2"
                  style={{ color: 'var(--text-muted)' }}
                />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full glass-input rounded-xl pl-10 pr-3.5 py-2.5 text-sm"
                />
              </div>
            </div>
          </div>

          <div className="glass-panel-subtle rounded-2xl p-3 text-[11px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            初回ログイン時、クラウド側にデータがまだない場合は、この端末のローカルデータを自動でクラウドへ移行します。
          </div>

          <button
            type="submit"
            disabled={loading || !isSupabaseConfigured}
            className="w-full py-2.5 rounded-xl text-sm font-semibold text-white shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-55"
            style={{ background: 'linear-gradient(135deg, var(--accent), #fb7185)' }}
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {mode === 'login' ? 'ログインして同期を開始' : 'アカウントを作成する'}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="w-full py-2 rounded-xl text-xs font-medium opacity-75 hover:opacity-100 cursor-pointer"
          >
            ローカルモードのまま続ける
          </button>
        </form>
      </div>
    </div>
  );
}
