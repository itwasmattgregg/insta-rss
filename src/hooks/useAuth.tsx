import { createContext, useContext, useState, useEffect } from 'react';
import type { ReactNode } from 'react';
import type { AuthState } from '../types';
import { initializeGitHub, getAuthenticatedUser, getOrCreateRepo, initializeRepo } from '../services/github';

interface AuthContextType extends AuthState {
  login: (token: string) => Promise<void>;
  logout: () => void;
  setupRepo: (repoName: string) => Promise<void>;
  refreshUser: () => Promise<void>;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

const AUTH_TOKEN_KEY = 'insta-rss-github-token';
const REPO_KEY = 'insta-rss-repo';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [authState, setAuthState] = useState<AuthState>({
    isAuthenticated: false,
    user: null,
    token: null,
    repo: null,
  });
  const [isLoading, setIsLoading] = useState(true);

  // Load auth state from localStorage on mount
  useEffect(() => {
    const token = localStorage.getItem(AUTH_TOKEN_KEY);
    const repoStr = localStorage.getItem(REPO_KEY);
    
    if (token) {
      initializeGitHub(token);
      getAuthenticatedUser()
        .then((user) => {
          const repo = repoStr ? JSON.parse(repoStr) : null;
          setAuthState({
            isAuthenticated: true,
            user,
            token,
            repo,
          });
          setIsLoading(false);
        })
        .catch((error) => {
          console.error('Error loading auth state:', error);
          // Token might be invalid, clear it
          localStorage.removeItem(AUTH_TOKEN_KEY);
          localStorage.removeItem(REPO_KEY);
          setIsLoading(false);
        });
    } else {
      setIsLoading(false);
    }
  }, []);

  const login = async (token: string) => {
    initializeGitHub(token);
    const user = await getAuthenticatedUser();
    localStorage.setItem(AUTH_TOKEN_KEY, token);
    setAuthState({
      isAuthenticated: true,
      user,
      token,
      repo: null,
    });
  };

  const logout = () => {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.removeItem(REPO_KEY);
    setAuthState({
      isAuthenticated: false,
      user: null,
      token: null,
      repo: null,
    });
  };

  const setupRepo = async (repoName: string) => {
    if (!authState.token) {
      throw new Error('Not authenticated');
    }

    const repo = await getOrCreateRepo(repoName);
    await initializeRepo(repo);
    
    localStorage.setItem(REPO_KEY, JSON.stringify(repo));
    setAuthState((prev) => ({
      ...prev,
      repo,
    }));
  };

  const refreshUser = async () => {
    if (!authState.token) {
      return;
    }
    const user = await getAuthenticatedUser();
    setAuthState((prev) => ({
      ...prev,
      user,
    }));
  };

  return (
    <AuthContext.Provider
      value={{
        ...authState,
        login,
        logout,
        setupRepo,
        refreshUser,
        isLoading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (context === null) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}