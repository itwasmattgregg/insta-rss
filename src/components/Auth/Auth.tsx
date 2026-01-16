import { useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import './Auth.css';

export function Auth() {
  const { isAuthenticated, user, login, logout } = useAuth();
  const [token, setToken] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      await login(token);
      setToken('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to authenticate with GitHub');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
  };

  const GITHUB_CLIENT_ID = import.meta.env.VITE_GITHUB_CLIENT_ID;
  const githubOAuthUrl = GITHUB_CLIENT_ID
    ? `https://github.com/login/oauth/authorize?client_id=${GITHUB_CLIENT_ID}&scope=repo`
    : null;

  if (isAuthenticated && user) {
    return (
      <div className="auth-container">
        <div className="auth-card">
          <div className="auth-header">
            <img src={user.avatar_url} alt={user.login} className="avatar" />
            <div>
              <h2>Welcome, {user.name || user.login}!</h2>
              <p className="username">@{user.login}</p>
            </div>
          </div>
          <button onClick={handleLogout} className="btn btn-secondary">
            Logout
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h1>Instagram RSS</h1>
        <p className="subtitle">Authenticate with GitHub to get started</p>

        {error && <div className="error-message">{error}</div>}

        {githubOAuthUrl ? (
          <div className="oauth-section">
            <a href={githubOAuthUrl} className="btn btn-primary">
              Login with GitHub OAuth
            </a>
            <div className="divider">or</div>
          </div>
        ) : null}

        <form onSubmit={handleLogin} className="auth-form">
          <div className="form-group">
            <label htmlFor="token">GitHub Personal Access Token</label>
            <input
              id="token"
              type="password"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="ghp_..."
              required
              disabled={isLoading}
            />
            <small>
              Create a token at{' '}
              <a
                href="https://github.com/settings/tokens"
                target="_blank"
                rel="noopener noreferrer"
              >
                github.com/settings/tokens
              </a>
              {' '}with <code>repo</code> scope
            </small>
            <small className="token-note">
              <strong>Security Note:</strong> Your token is stored locally in your browser's storage. This means:
              <ul>
                <li>✅ It's only accessible on your device and browser</li>
                <li>⚠️ Any script on this page could potentially access it (XSS risk)</li>
                <li>✅ We recommend using a fine-grained token with minimal permissions</li>
                <li>✅ You can revoke your token anytime at{' '}
                  <a
                    href="https://github.com/settings/tokens"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    github.com/settings/tokens
                  </a>
                </li>
                <li>💡 If you've already set up a repository, you can reuse the same token. If your browser cache is cleared, you may need to regenerate a new token (or find your old one if you saved it).</li>
              </ul>
            </small>
          </div>
          <button type="submit" className="btn btn-primary" disabled={isLoading}>
            {isLoading ? 'Authenticating...' : 'Login'}
          </button>
        </form>
      </div>
    </div>
  );
}