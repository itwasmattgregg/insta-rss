import { useState, useEffect } from 'react';
import {
  getFollowedFeeds,
  followFeed,
  unfollowFeed,
} from '../../services/feedAggregator';
import type { FollowedFeed } from '../../types';
import './Following.css';

export function Following() {
  const [feeds, setFeeds] = useState<FollowedFeed[]>([]);
  const [newFeedUrl, setNewFeedUrl] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    loadFeeds();
  }, []);

  const loadFeeds = () => {
    const followedFeeds = getFollowedFeeds();
    setFeeds(followedFeeds);
  };

  const handleAddFeed = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    setSuccess(null);

    try {
      await followFeed(newFeedUrl);
      setNewFeedUrl('');
      setSuccess('Feed added successfully!');
      loadFeeds();
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add feed');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRemoveFeed = (url: string) => {
    if (confirm('Are you sure you want to unfollow this feed?')) {
      unfollowFeed(url);
      loadFeeds();
      setSuccess('Feed removed');
      setTimeout(() => setSuccess(null), 2000);
    }
  };

  const validateUrl = (url: string): boolean => {
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  };

  return (
    <div className="following-container">
      <div className="following-card">
        <h2>Following</h2>

        {success && <div className="success-message">{success}</div>}
        {error && <div className="error-message">{error}</div>}

        <form onSubmit={handleAddFeed} className="add-feed-form">
          <div className="form-group">
            <label htmlFor="feed-url">RSS Feed URL</label>
            <input
              id="feed-url"
              type="url"
              value={newFeedUrl}
              onChange={(e) => setNewFeedUrl(e.target.value)}
              placeholder="https://example.com/feed.rss"
              required
              disabled={isLoading}
            />
            <small>
              You can follow any RSS feed URL. For feeds with images, we recommend using GitHub Pages URLs:
              <code>https://username.github.io/repo/feed.rss</code>
              <br />
              Text-only RSS feeds from any source will work fine, but GitHub Pages feeds ensure images load properly.
            </small>
          </div>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={isLoading || !validateUrl(newFeedUrl)}
          >
            {isLoading ? 'Adding...' : 'Follow Feed'}
          </button>
        </form>

        <div className="feeds-list">
          <h3>Followed Feeds ({feeds.length})</h3>
          {feeds.length === 0 ? (
            <div className="empty-state">
              <p>You're not following any feeds yet.</p>
              <p>Add an RSS feed URL above to get started!</p>
            </div>
          ) : (
            <ul className="feeds">
              {feeds.map((feed) => (
                <li key={feed.url} className="feed-item">
                  <div className="feed-info">
                    <h4>{feed.title || 'Untitled Feed'}</h4>
                    <p className="feed-url">{feed.url}</p>
                    <small className="feed-added">
                      Added {feed.addedAt.toLocaleDateString()}
                    </small>
                  </div>
                  <button
                    onClick={() => handleRemoveFeed(feed.url)}
                    className="btn btn-danger"
                  >
                    Unfollow
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}