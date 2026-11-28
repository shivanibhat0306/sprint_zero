// Holds the signed-in user and token. Local data layer: the FastAPI backend issues the JWT.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authApi, setUnauthorizedHandler } from '../api/client.js';

const TOKEN_KEY = 'mini_actual_token';
const SessionContext = createContext(null);

export function SessionProvider({ children }) {
  const navigate = useNavigate();
  const [accessToken, setAccessToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setAccessToken(null);
    setUser(null);
  }, []);

  const saveSession = useCallback(({ access_token, user: u }) => {
    localStorage.setItem(TOKEN_KEY, access_token);
    setAccessToken(access_token);
    setUser(u);
  }, []);

  // Restore the session on page load via GET /auth/me.
  useEffect(() => {
    const saved = localStorage.getItem(TOKEN_KEY);
    if (!saved) {
      setLoading(false);
      return;
    }
    authApi
      .me(saved)
      .then((u) => setUser(u))
      .catch((err) => {
        if (err.status === 401) clearSession();
      })
      .finally(() => setLoading(false));
  }, [clearSession]);

  // Any protected call that returns 401: drop the token and go to /login.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearSession();
      navigate('/login', { replace: true });
    });
  }, [clearSession, navigate]);

  const signIn = useCallback(
    async (email, password) => saveSession(await authApi.login(email, password)),
    [saveSession],
  );
  const signUp = useCallback(
    async (email, password) => saveSession(await authApi.signup(email, password)),
    [saveSession],
  );
  const signOut = useCallback(() => clearSession(), [clearSession]);

  const value = useMemo(
    () => ({
      session: user && accessToken ? { user, accessToken } : null,
      user,
      accessToken,
      loading,
      signIn,
      signUp,
      signOut,
    }),
    [user, accessToken, loading, signIn, signUp, signOut],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  return useContext(SessionContext);
}
