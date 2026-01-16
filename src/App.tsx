import { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { Landing } from './components/Landing';
import { Auth } from './components/Auth';
import { Onboarding } from './components/Onboarding';
import { PostCreator } from './components/PostCreator';
import { Feed } from './components/Feed';
import { Following } from './components/Following';
import { Profile } from './components/Profile';
import { ErrorBoundary } from './components/ErrorBoundary';
import './App.css';

type Tab = 'feed' | 'create' | 'following' | 'profile';

function AppContent() {
  const { isAuthenticated, repo, isLoading } = useAuth();
  const [activeTab, setActiveTab] = useState<Tab>('feed');
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [showLanding, setShowLanding] = useState(true);

  useEffect(() => {
    // Show onboarding if authenticated but no repo set up
    if (isAuthenticated && !repo) {
      setShowOnboarding(true);
      setShowLanding(false);
    } else if (isAuthenticated) {
      setShowLanding(false);
    } else {
      setShowLanding(true);
    }
  }, [isAuthenticated, repo]);

  // Handle OAuth callback (if token is in URL)
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const code = urlParams.get('code');
    // Note: OAuth callback would typically be handled by a backend
    // For now, users will use personal access tokens
    if (code) {
      urlParams.delete('code');
      const newUrl = window.location.pathname + (urlParams.toString() ? '?' + urlParams.toString() : '');
      window.history.replaceState({}, '', newUrl);
    }
  }, []);

  // Show landing page while loading or if not authenticated and showing landing
  if (isLoading || (showLanding && !isAuthenticated)) {
    return (
      <Landing 
        onGetStarted={() => {
          setShowLanding(false);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }} 
      />
    );
  }

  if (!isAuthenticated) {
    return <Auth />;
  }

  if (showOnboarding) {
    return (
      <Onboarding
        onComplete={() => {
          setShowOnboarding(false);
          setActiveTab('feed');
        }}
      />
    );
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>Instagram RSS</h1>
        {repo && (
          <div className="repo-info">
            <small>{repo.full_name}</small>
          </div>
        )}
      </header>

      <main className="app-main">
        {activeTab === 'feed' && <Feed />}
        {activeTab === 'create' && <PostCreator />}
        {activeTab === 'following' && <Following />}
        {activeTab === 'profile' && <Profile />}
      </main>

      <nav className="app-nav">
        <button
          className={`nav-button ${activeTab === 'feed' ? 'active' : ''}`}
          onClick={() => setActiveTab('feed')}
          aria-label="Feed"
        >
          📱 Feed
        </button>
        <button
          className={`nav-button ${activeTab === 'create' ? 'active' : ''}`}
          onClick={() => setActiveTab('create')}
          aria-label="Create Post"
        >
          ➕ Create
        </button>
        <button
          className={`nav-button ${activeTab === 'following' ? 'active' : ''}`}
          onClick={() => setActiveTab('following')}
          aria-label="Following"
        >
          👥 Following
        </button>
        <button
          className={`nav-button ${activeTab === 'profile' ? 'active' : ''}`}
          onClick={() => setActiveTab('profile')}
          aria-label="Profile"
        >
          👤 Profile
        </button>
      </nav>
    </div>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;