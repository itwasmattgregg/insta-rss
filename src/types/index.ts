// GitHub and Auth Types
export interface GitHubUser {
  login: string;
  id: number;
  avatar_url: string;
  name?: string;
  email?: string;
}

export interface GitHubRepo {
  name: string;
  full_name: string;
  owner: {
    login: string;
  };
  default_branch: string;
}

export interface AuthState {
  isAuthenticated: boolean;
  user: GitHubUser | null;
  token: string | null;
  repo: GitHubRepo | null;
}

// RSS Feed Types
export interface RSSItem {
  guid: string;
  title: string;
  description: string;
  pubDate: string;
  imageUrl?: string;
  link?: string;
}

export interface RSSFeed {
  title: string;
  description: string;
  link: string;
  items: RSSItem[];
  feedUrl: string;
}

export interface Post {
  id: string;
  guid: string;
  title: string;
  description: string;
  pubDate: Date;
  imageUrl?: string;
  caption?: string;
  feedUrl: string;
}

// Image Processing Types
export interface ImageProcessOptions {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
  format?: string;
}

export interface ProcessedImage {
  file: Blob;
  filename: string;
  width: number;
  height: number;
  size: number;
}

// Feed Following Types
export interface FollowedFeed {
  url: string;
  title?: string;
  addedAt: Date;
}

export interface ReadState {
  [feedUrl: string]: Set<string>; // feedUrl -> Set of read GUIDs
}