import { useEffect, useMemo } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';

type Href = string | { pathname: string; params?: Record<string, unknown> };
function toUrl(href: Href) {
  const { pathname, params = {} } = typeof href === 'string' ? { pathname: href } : href;
  const rest = new URLSearchParams();
  let path = pathname.replace('/(tabs)', '') || '/';
  for (const [k, v] of Object.entries(params)) {
    if (v == null) continue;
    if (path.includes(`[${k}]`)) path = path.replace(`[${k}]`, encodeURIComponent(String(v)));
    else rest.set(k, String(v));
  }
  return rest.size ? `${path}${path.includes('?') ? '&' : '?'}${rest}` : path;
}
export function useRouter() {
  const nav = useNavigate();
  return useMemo(() => ({
    push: (h: Href) => nav(toUrl(h)),
    replace: (h: Href) => nav(toUrl(h), { replace: true }),
    back: () => (window.history.state?.idx ? nav(-1) : nav('/')),
  }), [nav]);
}
export function useLocalSearchParams<T = Record<string, string>>(): T {
  const params = useParams();
  const { search } = useLocation();
  return { ...Object.fromEntries(new URLSearchParams(search)), ...params } as T;
}
export const Stack = {
  Screen({ options }: { options?: { title?: string } }) {
    useEffect(() => { if (options?.title) document.title = `${options.title} · MailPilot`; }, [options?.title]);
    return null;
  },
};
