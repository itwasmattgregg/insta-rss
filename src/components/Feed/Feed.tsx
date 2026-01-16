import { useState, useEffect, useRef, useCallback } from 'react';
import { fetchAllFeeds, areAllPostsRead, markPostAsRead, isPostRead } from '../../services/feedAggregator';
import type { Post } from '../../types';
import './Feed.css';
import { format } from 'date-fns';

export function Feed() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadFeeds = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const allPosts = await fetchAllFeeds();
      setPosts(allPosts);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load feeds');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadFeeds();
  }, []);

  const handlePostClick = (post: Post) => {
    if (!isPostRead(post.feedUrl, post.guid)) {
      markPostAsRead(post.feedUrl, post.guid);
      // Trigger a re-render to update read state
      setPosts([...posts]);
    }
  };

  const handlePostRead = useCallback((post: Post) => {
    if (!isPostRead(post.feedUrl, post.guid)) {
      markPostAsRead(post.feedUrl, post.guid);
      // Trigger a re-render to update read state
      setPosts((prevPosts) => [...prevPosts]);
    }
  }, []);

  if (isLoading) {
    return (
      <div className="feed-container">
        <div className="loading">Loading feeds...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="feed-container">
        <div className="error-message">{error}</div>
        <button onClick={loadFeeds} className="btn btn-primary">
          Retry
        </button>
      </div>
    );
  }

  if (posts.length === 0) {
    return (
      <div className="feed-container">
        <div className="empty-state">
          <h2>No posts yet</h2>
          <p>Start following RSS feeds to see posts here!</p>
        </div>
      </div>
    );
  }

  const allCaughtUp = areAllPostsRead(posts);

  return (
    <div className="feed-container">
      {allCaughtUp && (
        <div className="caught-up">
          <div className="caught-up-content">
            <h3>✨ You're all caught up!</h3>
            <p>You've seen all posts from the feeds you follow.</p>
          </div>
        </div>
      )}

      <div className="posts-list">
        {posts.map((post) => (
          <PostCard
            key={post.guid}
            post={post}
            onClick={() => handlePostClick(post)}
            onMarkAsRead={() => handlePostRead(post)}
          />
        ))}
      </div>
    </div>
  );
}

interface PostCardProps {
  post: Post;
  onClick: () => void;
  onMarkAsRead: () => void;
}

function PostCard({ post, onClick, onMarkAsRead }: PostCardProps) {
  const isRead = isPostRead(post.feedUrl, post.guid);
  const cardRef = useRef<HTMLElement>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);

  useEffect(() => {
    // Skip if already read
    if (isRead) {
      return;
    }

    const cardElement = cardRef.current;
    if (!cardElement) {
      return;
    }

    // Find the sentinel element at the bottom of the post
    const sentinel = cardElement.querySelector('.post-sentinel') as HTMLElement;
    if (!sentinel) {
      return;
    }

    // Create intersection observer to detect when bottom of post (sentinel) is visible
    observerRef.current = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          // When the sentinel (bottom of post) becomes visible, mark as read
          if (entry.isIntersecting) {
            onMarkAsRead();
          }
        });
      },
      {
        // Trigger when the bottom element enters the viewport
        rootMargin: '0px',
        threshold: 0,
      }
    );

    observerRef.current.observe(sentinel);

    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, [isRead, onMarkAsRead]);

  return (
    <article
      ref={cardRef}
      className={`post-card ${isRead ? 'read' : ''}`}
      onClick={onClick}
    >
      {post.imageUrl && (
        <div className="post-image-container">
          <img
            src={post.imageUrl}
            alt={post.title}
            className="post-image"
            loading="lazy"
            onError={(e) => {
              // Hide image on error
              (e.target as HTMLImageElement).style.display = 'none';
            }}
          />
        </div>
      )}
      <div className="post-content">
        {(post.caption || post.title) && (
          <div className="post-caption">
            {post.caption || post.title}
          </div>
        )}
        <div className="post-meta">
          <time dateTime={post.pubDate.toISOString()}>
            {format(post.pubDate, 'MMM d, yyyy · h:mm a')}
          </time>
          {post.feedUrl && (
            <span className="post-source">
              from {new URL(post.feedUrl).hostname}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}