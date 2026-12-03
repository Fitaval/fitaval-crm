import React, { createContext, useState, useContext, useEffect } from 'react';
import { client } from '@/api/client';
import { getSession } from '../../portal/session';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const initialSession = getSession();
  const hasToken = Boolean(initialSession?.token);

  const [user, setUser] = useState(initialSession?.user || (hasToken ? initialSession : null));
  const [isAuthenticated, setIsAuthenticated] = useState(hasToken);
  const [isLoadingAuth, setIsLoadingAuth] = useState(!hasToken);
  const [isLoadingPublicSettings, setIsLoadingPublicSettings] = useState(false);
  const [authError, setAuthError] = useState(null);
  const [authChecked, setAuthChecked] = useState(hasToken);
  const [appPublicSettings, setAppPublicSettings] = useState(null);

  useEffect(() => {
    checkAppState();
  }, []);

  const checkAppState = async () => {
    try {
      setAuthError(null);
      const [publicSettings] = await Promise.all([
        client.app.getPublicSettings().catch(() => null),
        checkUserAuth(),
      ]);
      if (publicSettings) {
        setAppPublicSettings(publicSettings);
      }
    } catch (error) {
      console.error('App state check failed:', error);
      setIsLoadingPublicSettings(false);
      setIsLoadingAuth(false);
    }
  };

  const checkUserAuth = async () => {
    try {
      if (!getSession()?.token) {
        setIsLoadingAuth(true);
      }
      const currentUser = await client.auth.me();
      setUser(currentUser);
      setIsAuthenticated(true);
      setIsLoadingAuth(false);
      setAuthChecked(true);
    } catch (error) {
      console.warn('User auth check failed:', error);
      setIsLoadingAuth(false);
      setIsAuthenticated(false);
      setAuthChecked(true);
    }
  };

  const logout = (shouldRedirect = true) => {
    setUser(null);
    setIsAuthenticated(false);

    if (shouldRedirect) {
      client.auth.logout('/login');
    } else {
      client.auth.logout();
    }
  };

  const navigateToLogin = () => {
    client.auth.redirectToLogin(window.location.pathname);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated,
        isLoadingAuth,
        isLoadingPublicSettings,
        authError,
        appPublicSettings,
        authChecked,
        logout,
        navigateToLogin,
        checkUserAuth,
        checkAppState,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
