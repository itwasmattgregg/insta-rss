import { useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import './Onboarding.css';

interface OnboardingProps {
  onComplete: () => void;
}

export function Onboarding({ onComplete }: OnboardingProps) {
  const { user, setupRepo } = useAuth();
  const [repoName, setRepoName] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState(1);

  const defaultRepoName = user ? `instagram-rss-${user.login}` : 'instagram-rss';

  const handleSetupRepo = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const finalRepoName = repoName || defaultRepoName;
      await setupRepo(finalRepoName);
      setStep(2);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to set up repository');
    } finally {
      setIsLoading(false);
    }
  };

  if (step === 1) {
    return (
      <div className="onboarding-container">
        <div className="onboarding-card">
          <h1>Welcome to Instagram RSS!</h1>
          <p className="intro">
            Let's set up your repository to store your posts and RSS feed.
          </p>

          {error && <div className="error-message">{error}</div>}

          <form onSubmit={handleSetupRepo} className="onboarding-form">
            <div className="form-group">
              <label htmlFor="repo-name">Repository Name</label>
              <input
                id="repo-name"
                type="text"
                value={repoName}
                onChange={(e) => setRepoName(e.target.value)}
                placeholder={defaultRepoName}
                disabled={isLoading}
                pattern="[a-zA-Z0-9._-]+"
                title="Repository name can only contain letters, numbers, dots, underscores, and hyphens"
              />
              <small>
                This will be the name of your GitHub repository. If a repo with this name
                doesn't exist, we'll create it for you.
              </small>
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={isLoading || !user}
            >
              {isLoading ? 'Setting up...' : 'Set Up Repository'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (step === 2) {
    return (
      <div className="onboarding-container">
        <div className="onboarding-card">
          <h1>🎉 All Set!</h1>
          <p className="intro">
            Your repository has been set up successfully. GitHub Pages has been enabled automatically,
            so your RSS feed and posts will be accessible via your GitHub Pages site. You're ready to start posting!
          </p>

          <div className="onboarding-steps">
            <div className="step-item">
              <div className="step-number">1</div>
              <div className="step-content">
                <h3>Create Posts</h3>
                <p>Use the "Create Post" section to upload photos and add captions.</p>
              </div>
            </div>
            <div className="step-item">
              <div className="step-number">2</div>
              <div className="step-content">
                <h3>Follow Feeds</h3>
                <p>Add RSS feed URLs in the "Following" section to see posts from others.</p>
              </div>
            </div>
            <div className="step-item">
              <div className="step-number">3</div>
              <div className="step-content">
                <h3>View Your Feed</h3>
                <p>Check the "Feed" section to see posts from all the feeds you follow.</p>
              </div>
            </div>
          </div>

          <button onClick={onComplete} className="btn btn-primary">
            Get Started
          </button>
        </div>
      </div>
    );
  }

  return null;
}