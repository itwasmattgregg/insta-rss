import { useState, useEffect, useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { useAuth } from '../../hooks/useAuth';
import { getRSSFeedURL, deletePost } from '../../services/github';
import { parseFeed, rssItemsToPosts } from '../../services/rss';
import type { Post } from '../../types';
import { format } from 'date-fns';
import './Profile.css';

export function Profile() {
  const { user, repo } = useAuth();
  const [feedUrl, setFeedUrl] = useState<string | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (repo && user) {
      const url = getRSSFeedURL(repo.owner.login, repo.name);
      setFeedUrl(url);
      
      // Load user's own posts
      loadOwnPosts(url);
    } else {
      setIsLoading(false);
    }
  }, [repo, user]);

  const loadOwnPosts = async (url: string) => {
    setIsLoading(true);
    setError(null);
    
    try {
      const feed = await parseFeed(url);
      const ownPosts = rssItemsToPosts(feed.items, url);
      // Sort by date (newest first)
      ownPosts.sort((a, b) => b.pubDate.getTime() - a.pubDate.getTime());
      setPosts(ownPosts);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load posts');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeletePost = async (post: Post) => {
    if (!repo) return;
    
    if (!confirm(`Are you sure you want to delete this post? This will permanently delete the image and remove it from your RSS feed.`)) {
      return;
    }

    // Optimistically remove the post from the UI
    setPosts((prevPosts) => prevPosts.filter((p) => p.guid !== post.guid));

    setIsLoading(true);
    setError(null);

    try {
      await deletePost(repo, post);
      // Reload posts after a delay to ensure GitHub Pages has updated
      // Even if the delete succeeded, reload to ensure consistency
      setTimeout(async () => {
        if (feedUrl) {
          await loadOwnPosts(feedUrl);
        }
      }, 2000);
    } catch (err) {
      // If deletion failed, reload to restore the post
      if (feedUrl) {
        await loadOwnPosts(feedUrl);
      }
      setError(err instanceof Error ? err.message : 'Failed to delete post');
      setIsLoading(false);
    }
  };

  const copyFeedUrl = () => {
    if (feedUrl) {
      navigator.clipboard.writeText(feedUrl);
      // Show feedback (you could add a toast notification here)
      alert('Feed URL copied to clipboard!');
    }
  };

  if (!user || !repo) {
    return (
      <div className="profile-container">
        <div className="profile-card">
          <p>Please set up your repository first to view your profile.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="profile-container">
      <div className="profile-card">
        <div className="profile-header">
          <img src={user.avatar_url} alt={user.login} className="profile-avatar" />
          <div className="profile-info">
            <h1>{user.name || user.login}</h1>
            <p className="profile-username">@{user.login}</p>
            {user.email && <p className="profile-email">{user.email}</p>}
          </div>
        </div>

        <div className="profile-section">
          <h2>Your RSS Feed</h2>
          {feedUrl && (
            <div className="feed-url-section">
              <div className="feed-url-display">
                <input
                  type="text"
                  value={feedUrl}
                  readOnly
                  className="feed-url-input"
                />
                <button onClick={copyFeedUrl} className="btn btn-primary">
                  Copy URL
                </button>
              </div>
              <p className="feed-url-help">
                Share this URL with others so they can follow your feed!
              </p>
            </div>
          )}
        </div>

        <div className="profile-section">
          <h2>QR Code</h2>
          {feedUrl && (
            <div className="qr-code-section">
              <div className="qr-code-wrapper">
                <QRCodeSVG
                  value={feedUrl}
                  size={256}
                  level="M"
                  includeMargin={true}
                />
              </div>
              <p className="qr-code-help">
                Scan this QR code to get your RSS feed URL on mobile devices
              </p>
              <button
                onClick={() => {
                  // Create a download link for the QR code
                  const qrElement = document.querySelector('.qr-code-wrapper svg');
                  if (qrElement) {
                    const svgData = new XMLSerializer().serializeToString(qrElement as SVGElement);
                    const canvas = document.createElement('canvas');
                    const ctx = canvas.getContext('2d');
                    const img = new Image();
                    img.onload = () => {
                      canvas.width = img.width;
                      canvas.height = img.height;
                      ctx?.drawImage(img, 0, 0);
                      canvas.toBlob((blob) => {
                        if (blob) {
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement('a');
                          a.href = url;
                          a.download = 'rss-feed-qr-code.png';
                          a.click();
                          URL.revokeObjectURL(url);
                        }
                      });
                    };
                    img.src = 'data:image/svg+xml;base64,' + btoa(svgData);
                  }
                }}
                className="btn btn-secondary"
              >
                Download QR Code
              </button>
            </div>
          )}
        </div>

        <div className="profile-section">
          <h2>Your Posts ({posts.length})</h2>
          {isLoading ? (
            <div className="loading">Loading your posts...</div>
          ) : error ? (
            <div className="error-message">{error}</div>
          ) : posts.length === 0 ? (
            <div className="empty-state">
              <p>You haven't created any posts yet.</p>
              <p>Use the "Create" tab to share your first post!</p>
            </div>
          ) : (
            <div className="posts-timeline">
              {posts.map((post) => (
                <PostTimelineItem
                  key={post.guid}
                  post={post}
                  onDelete={handleDeletePost}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

interface PostTimelineItemProps {
  post: Post;
  onDelete: (post: Post) => void;
}

function PostTimelineItem({ post, onDelete }: PostTimelineItemProps) {
  const [showMenu, setShowMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowMenu(false);
      }
    };

    if (showMenu) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [showMenu]);

  return (
    <div className="post-timeline-item">
      <div className="post-timeline-header">
        <div className="post-timeline-content">
          {post.imageUrl && (
            <div className="post-timeline-image">
              <img
                src={post.imageUrl}
                alt={post.title}
                loading="lazy"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = 'none';
                }}
              />
            </div>
          )}
          <div className="post-timeline-text">
            {post.caption && (
              <p className="post-timeline-caption">{post.caption}</p>
            )}
            <time className="post-timeline-date">
              {format(post.pubDate, 'MMMM d, yyyy · h:mm a')}
            </time>
          </div>
        </div>
        <div className="post-timeline-menu" ref={menuRef}>
          <button
            className="post-menu-button"
            onClick={(e) => {
              e.stopPropagation();
              setShowMenu(!showMenu);
            }}
            aria-label="Post menu"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 20 20"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <circle cx="10" cy="5" r="1.5" fill="currentColor" />
              <circle cx="10" cy="10" r="1.5" fill="currentColor" />
              <circle cx="10" cy="15" r="1.5" fill="currentColor" />
            </svg>
          </button>
          {showMenu && (
            <div className="post-menu-dropdown">
              <button
                className="post-menu-item delete"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowMenu(false);
                  onDelete(post);
                }}
              >
                Delete Post
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}