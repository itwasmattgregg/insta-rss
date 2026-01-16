import { parseFeed, rssItemsToPosts } from './rss';
import type { Post, FollowedFeed, ReadState } from '../types';

const FOLLOWED_FEEDS_KEY = 'insta-rss-followed-feeds';
const READ_STATE_KEY = 'insta-rss-read-state';

/**
 * Get all followed feeds from localStorage
 */
export function getFollowedFeeds(): FollowedFeed[] {
  try {
    const stored = localStorage.getItem(FOLLOWED_FEEDS_KEY);
    if (!stored) return [];
    const feeds = JSON.parse(stored) as FollowedFeed[];
    return feeds.map((feed) => ({
      ...feed,
      addedAt: new Date(feed.addedAt),
    }));
  } catch (error) {
    console.error('Error loading followed feeds:', error);
    return [];
  }
}

/**
 * Add a feed to followed feeds
 */
export async function followFeed(url: string): Promise<FollowedFeed> {
  // Validate feed by trying to parse it
  await parseFeed(url);

  const feeds = getFollowedFeeds();
  
  // Check if already following
  if (feeds.some((f) => f.url === url)) {
    throw new Error('Feed is already being followed');
  }

  const feed = await parseFeed(url);
  const newFeed: FollowedFeed = {
    url,
    title: feed.title,
    addedAt: new Date(),
  };

  feeds.push(newFeed);
  localStorage.setItem(FOLLOWED_FEEDS_KEY, JSON.stringify(feeds));

  return newFeed;
}

/**
 * Remove a feed from followed feeds
 */
export function unfollowFeed(url: string): void {
  const feeds = getFollowedFeeds();
  const filtered = feeds.filter((f) => f.url !== url);
  localStorage.setItem(FOLLOWED_FEEDS_KEY, JSON.stringify(filtered));
}

/**
 * Fetch all followed feeds and merge them
 */
export async function fetchAllFeeds(): Promise<Post[]> {
  const feeds = getFollowedFeeds();
  const allPosts: Post[] = [];

  // Fetch all feeds in parallel
  const feedPromises = feeds.map(async (followed) => {
    try {
      const feed = await parseFeed(followed.url);
      const posts = rssItemsToPosts(feed.items, followed.url);
      return posts;
    } catch (error) {
      console.error(`Error fetching feed ${followed.url}:`, error);
      return [];
    }
  });

  const postsArrays = await Promise.all(feedPromises);
  
  // Flatten and merge
  for (const posts of postsArrays) {
    allPosts.push(...posts);
  }

  // Sort by publication date (newest first)
  allPosts.sort((a, b) => b.pubDate.getTime() - a.pubDate.getTime());

  return allPosts;
}

/**
 * Get read state from localStorage
 */
export function getReadState(): ReadState {
  try {
    const stored = localStorage.getItem(READ_STATE_KEY);
    if (!stored) return {};
    const state = JSON.parse(stored) as { [key: string]: string[] };
    const readState: ReadState = {};
    for (const [feedUrl, guids] of Object.entries(state)) {
      readState[feedUrl] = new Set(guids);
    }
    return readState;
  } catch (error) {
    console.error('Error loading read state:', error);
    return {};
  }
}

/**
 * Mark a post as read
 */
export function markPostAsRead(feedUrl: string, guid: string): void {
  const state = getReadState();
  if (!state[feedUrl]) {
    state[feedUrl] = new Set();
  }
  state[feedUrl].add(guid);
  saveReadState(state);
}

/**
 * Mark a post as unread
 */
export function markPostAsUnread(feedUrl: string, guid: string): void {
  const state = getReadState();
  if (state[feedUrl]) {
    state[feedUrl].delete(guid);
    if (state[feedUrl].size === 0) {
      delete state[feedUrl];
    }
    saveReadState(state);
  }
}

/**
 * Check if a post is read
 */
export function isPostRead(feedUrl: string, guid: string): boolean {
  const state = getReadState();
  return state[feedUrl]?.has(guid) || false;
}

/**
 * Get unread posts count
 */
export function getUnreadCount(posts: Post[]): number {
  return posts.filter((post) => !isPostRead(post.feedUrl, post.guid)).length;
}

/**
 * Check if all posts are read (all caught up)
 */
export function areAllPostsRead(posts: Post[]): boolean {
  return getUnreadCount(posts) === 0;
}

/**
 * Save read state to localStorage
 */
function saveReadState(readState: ReadState): void {
  const serializable: { [key: string]: string[] } = {};
  for (const [feedUrl, guids] of Object.entries(readState)) {
    serializable[feedUrl] = Array.from(guids);
  }
  localStorage.setItem(READ_STATE_KEY, JSON.stringify(serializable));
}

/**
 * Clear all read state
 */
export function clearReadState(): void {
  localStorage.removeItem(READ_STATE_KEY);
}