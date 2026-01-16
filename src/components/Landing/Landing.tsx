import { useState } from 'react';
import './Landing.css';

interface LandingProps {
  onGetStarted?: () => void;
}

export function Landing({ onGetStarted }: LandingProps) {
  const [showInstructions, setShowInstructions] = useState(false);

  const handleGetStarted = () => {
    if (onGetStarted) {
      onGetStarted();
    } else {
      document.getElementById('get-started')?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="landing">
      {/* Hero Section */}
      <section className="hero">
        <div className="hero-content">
          <h1 className="hero-title">
            Instagram RSS
          </h1>
          <p className="hero-subtitle">
            Own your content. Share with RSS.
          </p>
          <p className="hero-description">
            An Instagram clone powered entirely by RSS feeds. Post photos, follow feeds,
            and have full control of your content hosted on GitHub. Works best with GitHub Pages
            for fast, reliable content delivery—we'll guide you through the automatic setup.
          </p>
          <div className="hero-buttons">
            <button onClick={handleGetStarted} className="btn btn-primary btn-large">
              Get Started Free
            </button>
            <button
              onClick={() => setShowInstructions(!showInstructions)}
              className="btn btn-secondary btn-large"
            >
              {showInstructions ? 'Hide' : 'Show'} Instructions
            </button>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="features">
        <div className="container">
          <h2 className="section-title">Why Instagram RSS?</h2>
          <div className="features-grid">
            <div className="feature-card">
              <div className="feature-icon">📸</div>
              <h3>Create Posts</h3>
              <p>Upload photos from your camera or library. Add captions. Your content, your way.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">🔗</div>
              <h3>Follow RSS Feeds</h3>
              <p>Follow any RSS feed. See posts from friends and creators in one unified feed.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">💾</div>
              <h3>Your Content, Your Control</h3>
              <p>All content stored in your GitHub repository. Full ownership and control.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">🆓</div>
              <h3>Free Forever</h3>
              <p>Open source and always free. No subscriptions, no ads, no data selling.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">🌐</div>
              <h3>Open Standards</h3>
              <p>Built on RSS 2.0. Works with any RSS reader. Standard, interoperable format.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">📱</div>
              <h3>Works Everywhere</h3>
              <p>Progressive Web App. Works on desktop, mobile, and installs like a native app.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">🚀</div>
              <h3>GitHub Pages Integration</h3>
              <p>Automatically configured during setup for fast, global content delivery. Your RSS feed and images are served via GitHub Pages.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Step-by-Step Instructions */}
      {showInstructions && (
        <section className="instructions" id="instructions">
          <div className="container">
            <h2 className="section-title">Getting Started in 5 Easy Steps</h2>
            
            <div className="steps">
              <div className="step">
                <div className="step-number">1</div>
                <div className="step-content">
                  <h3>Create a GitHub Account</h3>
                  <p>If you don't already have one, sign up for a free GitHub account.</p>
                  <div className="step-actions">
                    <a
                      href="https://github.com/signup"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-outline"
                    >
                      Sign up for GitHub →
                    </a>
                  </div>
                </div>
              </div>

              <div className="step">
                <div className="step-number">2</div>
                <div className="step-content">
                  <h3>Create a GitHub Personal Access Token</h3>
                  <p>
                    You'll need a token to authenticate the app with GitHub. Don't worry,
                    it's easier than it sounds!
                  </p>
                  <ol className="step-list">
                    <li>Go to <a href="https://github.com/settings/tokens" target="_blank" rel="noopener noreferrer">GitHub Settings → Developer settings → Personal access tokens → Tokens (classic)</a></li>
                    <li>Click <strong>"Generate new token (classic)"</strong></li>
                    <li>Give it a name like <code>"Instagram RSS"</code></li>
                    <li>Select the <strong><code>repo</code></strong> scope (check the box)</li>
                    <li>Click <strong>"Generate token"</strong> at the bottom</li>
                    <li><strong>Copy the token immediately</strong> - you won't be able to see it again!</li>
                  </ol>
                  <div className="step-note">
                    <strong>💡 Tip:</strong> The token looks like <code>ghp_xxxxxxxxxxxxxxxxxxxx</code>
                  </div>
                </div>
              </div>

              <div className="step">
                <div className="step-number">3</div>
                <div className="step-content">
                  <h3>Login to Instagram RSS</h3>
                  <p>Paste your GitHub Personal Access Token into the app to authenticate.</p>
                  <ol className="step-list">
                    <li>Click <strong>"Get Started Free"</strong> above</li>
                    <li>Paste your token in the <strong>"GitHub Personal Access Token"</strong> field</li>
                    <li>Click <strong>"Login"</strong></li>
                  </ol>
                  <div className="step-note">
                    <strong>🔒 Security:</strong> Your token is stored locally in your browser only.
                    It's never sent to any server except GitHub's API.
                  </div>
                </div>
              </div>

              <div className="step">
                <div className="step-number">4</div>
                <div className="step-content">
                  <h3>Set Up Your Repository & GitHub Pages</h3>
                  <p>The app will guide you through creating your repository and automatically configure GitHub Pages for optimal performance.</p>
                  <ol className="step-list">
                    <li>Choose a repository name (e.g., <code>instagram-rss</code>)</li>
                    <li>Click <strong>"Set Up Repository"</strong></li>
                    <li>The app will automatically:
                      <ul>
                        <li>Create the repository (or use existing one)</li>
                        <li>Enable GitHub Pages for fast content delivery</li>
                        <li>Initialize your RSS feed</li>
                      </ul>
                    </li>
                  </ol>
                  <div className="step-note">
                    <strong>🚀 GitHub Pages:</strong> Automatically enabled during setup, so your content 
                    (images and RSS feed) is served via GitHub's global CDN for fast, reliable access worldwide.
                  </div>
                  <div className="step-note">
                    <strong>📁 Repository Structure:</strong> Your posts will be organized by year/month,
                    and your RSS feed will be at <code>feed.rss</code>
                  </div>
                </div>
              </div>

              <div className="step">
                <div className="step-number">5</div>
                <div className="step-content">
                  <h3>Start Creating Posts!</h3>
                  <p>You're all set! Start sharing photos and following RSS feeds.</p>
                  <ol className="step-list">
                    <li>Use the <strong>"Create"</strong> tab to upload photos</li>
                    <li>Add captions (optional)</li>
                    <li>Your posts are automatically saved to GitHub and added to your RSS feed</li>
                    <li>Use the <strong>"Following"</strong> tab to add RSS feed URLs</li>
                    <li>View all posts in the <strong>"Feed"</strong> tab</li>
                  </ol>
                  <div className="step-note">
                    <strong>🔗 Your RSS Feed URL:</strong> Once set up with GitHub Pages, your feed will be available at:<br/>
                    <code>https://YOUR-USERNAME.github.io/YOUR-REPO/feed.rss</code><br/>
                    <small>(Also available at: <code>https://raw.githubusercontent.com/YOUR-USERNAME/YOUR-REPO/main/feed.rss</code>)</small>
                  </div>
                </div>
              </div>
            </div>

            <div className="instructions-footer">
              <p>Ready to get started?</p>
              <button onClick={handleGetStarted} className="btn btn-primary btn-large">
                Get Started Free
              </button>
            </div>
          </div>
        </section>
      )}

      {/* FAQ Section */}
      <section className="faq">
        <div className="container">
          <h2 className="section-title">Frequently Asked Questions</h2>
          <div className="faq-list">
            <div className="faq-item">
              <h3>Is this really free?</h3>
              <p>
                Yes! Instagram RSS is completely free and open source. There are no subscriptions,
                no ads, and we never sell your data. Your content is stored in your own GitHub
                repository, which is also free for public repositories.
              </p>
            </div>
            <div className="faq-item">
              <h3>Do I need to know how to code?</h3>
              <p>
                No coding knowledge required! The app handles everything for you. You just need
                to create a GitHub account and get a personal access token (we provide step-by-step
                instructions for this).
              </p>
            </div>
            <div className="faq-item">
              <h3>Where is my data stored?</h3>
              <p>
                All your posts and images are stored in your own GitHub repository. Your content
                is automatically served via GitHub Pages for fast, global access. You have
                complete control and ownership. You can delete the repository at any time.
              </p>
            </div>
            <div className="faq-item">
              <h3>What is GitHub Pages and why does it matter?</h3>
              <p>
                GitHub Pages is a free hosting service that serves your content through GitHub's
                global CDN. This means your RSS feed and images load fast for everyone, everywhere.
                The app automatically enables GitHub Pages during repository setup—no configuration
                needed on your end! Your content will be accessible at <code>https://YOUR-USERNAME.github.io/YOUR-REPO</code>
              </p>
            </div>
            <div className="faq-item">
              <h3>Can I follow people who don't use Instagram RSS?</h3>
              <p>
                Yes! As long as they have an RSS feed, you can follow it. The app works with
                any RSS 2.0 feed. You can follow blogs, other social media platforms that
                export RSS, or anyone else who publishes RSS feeds.
              </p>
            </div>
            <div className="faq-item">
              <h3>Is my content private or public?</h3>
              <p>
                When you create a GitHub repository, you can choose to make it public or private.
                Public repositories are free, while private repositories require a GitHub paid plan
                (unless you're a student or using GitHub for free). Your RSS feed URL depends on
                whether your repository is public or private.
              </p>
            </div>
            <div className="faq-item">
              <h3>Can I use this on my phone?</h3>
              <p>
                Yes! Instagram RSS is a Progressive Web App (PWA), which means it works great on
                mobile devices. You can install it to your home screen and use it like a native app.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="cta" id="get-started">
        <div className="container">
          <h2>Ready to Own Your Content?</h2>
          <p>Join Instagram RSS today and take control of your social media presence.</p>
          <button onClick={handleGetStarted} className="btn btn-primary btn-large">
            Get Started Free
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer className="footer">
        <div className="container">
          <p>
            Instagram RSS is open source and free forever.{' '}
            <a href="https://github.com" target="_blank" rel="noopener noreferrer">
              View on GitHub
            </a>
          </p>
          <p className="footer-note">
            Built with ❤️ for content ownership and open standards
          </p>
        </div>
      </footer>
    </div>
  );
}