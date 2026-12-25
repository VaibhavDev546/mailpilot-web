import { useEffect, useState } from 'react';
import { Navigate, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ArrowLeft, Home, LogOut, Menu, Repeat, Send, Users } from 'lucide-react';
import { colors } from '@/constants';
import { initNotifications } from '@/utils/notifications';
import { AUTH_CHANGED_EVENT, tokenStore } from '@/services/http';
import './app.css';

const pages = import.meta.glob('../app/**/*.tsx', { eager: true });
const toPath = (file) => '/' + file.replace('../app/', '').replace('.tsx', '')
  .replace('(tabs)/', '').replace(/\[(\w+)\]/g, ':$1').replace(/(^|\/)index$/, '');

const tabs = [['/', 'Home', Home], ['/leads', 'Leads', Users], ['/campaigns', 'Campaigns', Send],
  ['/sequences', 'Sequences', Repeat], ['/more', 'More', Menu]];
const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 15000 } } });

export default function App() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const isTab = tabs.some(([to]) => to === pathname);
  const [auth, setAuth] = useState({ ready: false, signedIn: false });
  const isLogin = pathname === '/login';
  useEffect(() => { initNotifications(); }, []);
  useEffect(() => { document.title = 'MailPilot'; }, [pathname]);
  useEffect(() => {
    let alive = true;
    const sync = () => tokenStore.get().then((token) => { if (alive) setAuth({ ready: true, signedIn: !!token }); });
    void sync();
    window.addEventListener(AUTH_CHANGED_EVENT, sync);
    return () => { alive = false; window.removeEventListener(AUTH_CHANGED_EVENT, sync); };
  }, []);
  const vars = Object.fromEntries(Object.entries(colors).map(([k, v]) => [`--${k}`, v]));
  const logout = async () => {
    await tokenStore.clear();
    window.dispatchEvent(new Event(AUTH_CHANGED_EVENT));
    navigate('/login', { replace: true });
  };

  if (!auth.ready) return <div className="auth-loading">Loading MailPilot…</div>;
  if (!auth.signedIn && !isLogin) return <Navigate to="/login" replace />;
  if (auth.signedIn && isLogin) return <Navigate to="/" replace />;

  return (
    <QueryClientProvider client={queryClient}>
      <div className={isLogin ? 'login-shell' : 'shell'} style={vars}>
        {!isLogin && <nav>
          <strong>MailPilot</strong>
          {tabs.map(([to, label, Icon]) => (
            <NavLink key={to} to={to} end={to === '/'}><Icon size={20} />{label}</NavLink>
          ))}
          <button className="nav-logout" onClick={logout}><LogOut size={18} />Sign out</button>
        </nav>}
        <main className={isLogin ? 'login-main' : undefined}>
          {!isLogin && !isTab && (
            <button className="back" onClick={() => (window.history.state?.idx ? navigate(-1) : navigate('/'))}>
              <ArrowLeft size={18} />Back
            </button>
          )}
          <div className={isLogin ? 'login-page' : 'page'} key={pathname}>
            <Routes>
              {Object.entries(pages).map(([file, mod]) => (
                <Route key={file} path={toPath(file)} element={<mod.default />} />
              ))}
              <Route path="*" element={<Navigate to={auth.signedIn ? '/' : '/login'} replace />} />
            </Routes>
          </div>
        </main>
      </div>
    </QueryClientProvider>
  );
}
