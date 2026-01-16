import { Octokit } from '@octokit/rest';
import type { GitHubUser, GitHubRepo, RSSItem, Post } from '../types';
import { generateRSSFeed, parseRSSXML } from './rss';

let octokit: Octokit | null = null;

/**
 * Initialize Octokit with authentication token
 */
export function initializeGitHub(token: string): void {
  octokit = new Octokit({ auth: token });
}

/**
 * Get authenticated user
 */
export async function getAuthenticatedUser(): Promise<GitHubUser> {
  if (!octokit) {
    throw new Error('GitHub client not initialized');
  }

  const { data } = await octokit.users.getAuthenticated();
  return {
    login: data.login,
    id: data.id,
    avatar_url: data.avatar_url,
    name: data.name || undefined,
    email: data.email || undefined,
  };
}

/**
 * Get or create a repository for the user
 */
export async function getOrCreateRepo(repoName: string, isPrivate: boolean = false): Promise<GitHubRepo> {
  if (!octokit) {
    throw new Error('GitHub client not initialized');
  }

  const user = await getAuthenticatedUser();

  try {
    // Try to get the repo
    const { data } = await octokit.repos.get({
      owner: user.login,
      repo: repoName,
    });
    return {
      name: data.name,
      full_name: data.full_name,
      owner: { login: data.owner.login },
      default_branch: data.default_branch,
    };
  } catch (error: any) {
    if (error.status === 404) {
      // Repo doesn't exist, create it
      const { data } = await octokit.repos.createForAuthenticatedUser({
        name: repoName,
        private: isPrivate,
        auto_init: true,
        description: 'Instagram RSS feed repository',
      });
      return {
        name: data.name,
        full_name: data.full_name,
        owner: { login: data.owner.login },
        default_branch: data.default_branch,
      };
    }
    throw error;
  }
}

/**
 * Get file content from repository
 */
export async function getFileContent(
  owner: string,
  repo: string,
  path: string,
  branch?: string
): Promise<string | null> {
  if (!octokit) {
    throw new Error('GitHub client not initialized');
  }

  try {
    const { data } = await octokit.repos.getContent({
      owner,
      repo,
      path,
      ref: branch,
    });

    if (Array.isArray(data)) {
      throw new Error('Path is a directory, not a file');
    }

    if (data.type !== 'file' || !('content' in data)) {
      return null;
    }

    // Decode base64 content
    return atob(data.content.replace(/\s/g, ''));
  } catch (error: any) {
    if (error.status === 404) {
      return null;
    }
    throw error;
  }
}

/**
 * Get file SHA for updating existing files
 */
async function getFileSHA(
  owner: string,
  repo: string,
  path: string,
  branch?: string
): Promise<string | null> {
  if (!octokit) {
    throw new Error('GitHub client not initialized');
  }

  try {
    const { data } = await octokit.repos.getContent({
      owner,
      repo,
      path,
      ref: branch,
    });

    if (Array.isArray(data) || data.type !== 'file' || !('sha' in data)) {
      return null;
    }

    return data.sha;
  } catch (error: any) {
    if (error.status === 404) {
      return null;
    }
    throw error;
  }
}

/**
 * Create or update a file in the repository
 */
export async function createOrUpdateFile(
  owner: string,
  repo: string,
  path: string,
  content: string,
  message: string,
  branch?: string,
  isBase64: boolean = false
): Promise<void> {
  if (!octokit) {
    throw new Error('GitHub client not initialized');
  }

  const fileSha = await getFileSHA(owner, repo, path, branch);
  // If content is already base64 (like images), don't encode again
  const encodedContent = isBase64 ? content : btoa(content);

  if (fileSha) {
    // Update existing file
    await octokit.repos.createOrUpdateFileContents({
      owner,
      repo,
      path,
      message,
      content: encodedContent,
      sha: fileSha,
      branch,
    });
  } else {
    // Create new file
    await octokit.repos.createOrUpdateFileContents({
      owner,
      repo,
      path,
      message,
      content: encodedContent,
      branch,
    });
  }
}

/**
 * Create a post: upload image and update RSS feed
 */
export async function createPost(
  repo: GitHubRepo,
  imageFile: Blob,
  imageFilename: string,
  caption: string,
  branch?: string
): Promise<void> {
  if (!octokit) {
    throw new Error('GitHub client not initialized');
  }

  const owner = repo.owner.login;
  const repoName = repo.name;
  const defaultBranch = branch || repo.default_branch;

  // Generate post path: posts/YYYY/MM/filename.jpg
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const imagePath = `posts/${year}/${month}/${imageFilename}`;

  // Convert blob to base64
  const base64Content = await blobToBase64(imageFile);

  // Create the image file (base64Content is already base64, so don't encode again)
  await createOrUpdateFile(
    owner,
    repoName,
    imagePath,
    base64Content,
    `Add post: ${caption || 'Untitled'}`,
    defaultBranch,
    true // isBase64 = true
  );

  // Generate image URL (GitHub Pages URL)
  const imageUrl = `https://${owner}.github.io/${repoName}/${imagePath}`;

  // Read existing RSS feed
  const existingFeedContent = await getFileContent(owner, repoName, 'feed.rss', defaultBranch);
  let existingItems: RSSItem[] = [];

  if (existingFeedContent) {
    try {
      const parsed = parseRSSXML(existingFeedContent);
      existingItems = parsed.items;
    } catch (error) {
      console.error('Error parsing existing RSS feed:', error);
      // Continue with empty items if parsing fails
    }
  }

  // Create new post item
  const guid = `${year}-${month}-${Date.now()}`;
  const newItem: RSSItem = {
    guid,
    title: caption || 'Untitled Post',
    description: caption || '',
    pubDate: now.toISOString(),
    imageUrl,
  };

  // Add new item to the beginning
  const allItems = [newItem, ...existingItems];

  // Generate new RSS feed
  const feedTitle = `${owner}'s Instagram RSS Feed`;
  const feedDescription = `Personal Instagram RSS feed for ${owner}`;
  const feedLink = `https://github.com/${owner}/${repoName}`;
  const rssContent = generateRSSFeed(feedTitle, feedDescription, feedLink, allItems);

  // Update RSS feed
  await createOrUpdateFile(
    owner,
    repoName,
    'feed.rss',
    rssContent,
    `Update feed: Add post ${guid}`,
    defaultBranch
  );
}

/**
 * Get RSS feed URL for a repository (GitHub Pages)
 */
export function getRSSFeedURL(owner: string, repo: string): string {
  return `https://${owner}.github.io/${repo}/feed.rss`;
}

/**
 * Enable GitHub Pages for a repository
 */
export async function enableGitHubPages(repo: GitHubRepo): Promise<void> {
  if (!octokit) {
    throw new Error('GitHub client not initialized');
  }

  const owner = repo.owner.login;
  const repoName = repo.name;
  const branch = repo.default_branch;

  try {
    // First, check if Pages is already enabled and configured correctly
    let needsUpdate = true;
    try {
      const { data: pagesInfo } = await octokit.repos.getPagesSite({
        owner,
        repo: repoName,
      });
      
      // Check if Pages is already enabled with the correct branch and path
      // Status can be 'built', 'building', 'queued', or 'errored' - all are valid
      if (
        pagesInfo.source?.branch === branch &&
        pagesInfo.source?.path === '/'
      ) {
        needsUpdate = false;
      }
    } catch (error: any) {
      // If getPagesSite returns 404, Pages is not enabled, so we need to enable it
      if (error.status !== 404) {
        throw error;
      }
    }

    // Only update if Pages is not already configured correctly
    if (needsUpdate) {
      // Enable or update GitHub Pages configuration
      await octokit.repos.updateInformationAboutPagesSite({
        owner,
        repo: repoName,
        source: {
          branch: branch,
          path: '/',
        },
      });
    }
  } catch (error: any) {
    // Log the error but don't fail the repo setup process
    // The user can manually enable Pages later if needed
    console.warn('Failed to enable GitHub Pages:', error.message);
    
    // If it's a permissions error, we might want to surface this to the user
    // but for now, we'll just log it since repo creation is more important
    if (error.status === 403 || error.status === 401) {
      console.warn('GitHub Pages setup requires proper permissions. You may need to enable it manually in repository settings.');
    }
  }
}

/**
 * Convert blob to base64 string
 */
async function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      // Remove data URL prefix if present
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

/**
 * Delete a file from the repository
 */
export async function deleteFile(
  owner: string,
  repo: string,
  path: string,
  message: string,
  branch?: string
): Promise<void> {
  if (!octokit) {
    throw new Error('GitHub client not initialized');
  }

  const fileSha = await getFileSHA(owner, repo, path, branch);
  if (!fileSha) {
    throw new Error('File not found');
  }

  await octokit.repos.deleteFile({
    owner,
    repo,
    path,
    message,
    sha: fileSha,
    branch,
  });
}

/**
 * Get file content and SHA together (useful for atomic updates)
 */
async function getFileContentAndSHA(
  owner: string,
  repo: string,
  path: string,
  branch?: string
): Promise<{ content: string; sha: string } | null> {
  if (!octokit) {
    throw new Error('GitHub client not initialized');
  }

  try {
    const { data } = await octokit.repos.getContent({
      owner,
      repo,
      path,
      ref: branch,
    });

    if (Array.isArray(data) || data.type !== 'file' || !('content' in data) || !('sha' in data)) {
      return null;
    }

    return {
      content: atob(data.content.replace(/\s/g, '')),
      sha: data.sha,
    };
  } catch (error: any) {
    if (error.status === 404) {
      return null;
    }
    throw error;
  }
}

/**
 * Delete a post: remove image file and update RSS feed in a single commit
 */
export async function deletePost(
  repo: GitHubRepo,
  post: Post,
  branch?: string
): Promise<void> {
  if (!octokit) {
    throw new Error('GitHub client not initialized');
  }

  const owner = repo.owner.login;
  const repoName = repo.name;
  const defaultBranch = branch || repo.default_branch;

  // Extract image path from either GitHub Pages URL or raw.githubusercontent.com URL
  // GitHub Pages format: https://username.github.io/repo/posts/YYYY/MM/filename.jpg
  // Raw GitHub format: https://raw.githubusercontent.com/username/repo/branch/posts/YYYY/MM/filename.jpg
  let imagePath: string | null = null;
  if (post.imageUrl) {
    try {
      const url = new URL(post.imageUrl);
      const pathParts = url.pathname.split('/').filter(p => p); // Remove empty strings
      
      if (url.hostname === 'raw.githubusercontent.com') {
        // Raw GitHub URLs: /username/repo/branch/posts/2026/01/file.jpg
        // pathParts will be: ["username", "repo", "branch", "posts", "2026", "01", "file.jpg"]
        // We need to skip the first 3 parts (username, repo, branch) to get the path relative to repo root
        if (pathParts.length > 3) {
          imagePath = pathParts.slice(3).join('/'); // Skip username, repo, branch, then take rest
        }
      } else if (url.hostname.endsWith('.github.io')) {
        // GitHub Pages URLs: https://owner.github.io/repo/posts/2026/01/file.jpg
        // pathParts will be: ["repo", "posts", "2026", "01", "file.jpg"]
        // We need to skip the first part (repo name) to get the path relative to repo root
        if (pathParts.length > 1) {
          imagePath = pathParts.slice(1).join('/'); // Skip repo name, join the rest
        }
      } else {
        throw new Error(`Unsupported image URL host: ${url.hostname}`);
      }
    } catch (error) {
      throw new Error(`Invalid image URL: ${post.imageUrl}. ${error instanceof Error ? error.message : ''}`);
    }
  }

  // Get both file SHAs before making any changes
  const feedData = await getFileContentAndSHA(owner, repoName, 'feed.rss', defaultBranch);
  if (!feedData) {
    throw new Error('RSS feed not found');
  }

  let imageSha: string | null = null;
  if (imagePath && imagePath.startsWith('posts/')) {
    imageSha = await getFileSHA(owner, repoName, imagePath, defaultBranch);
    if (!imageSha) {
      // Image doesn't exist, that's okay - we'll just update the RSS feed
      imagePath = null;
    }
  } else if (post.imageUrl) {
    // If we have an image URL but couldn't extract a valid path, that's an error
    throw new Error(`Could not extract image path from URL: ${post.imageUrl}`);
  }

  // Parse RSS feed and remove the post
  const parsed = parseRSSXML(feedData.content);
  const remainingItems = parsed.items.filter((item) => item.guid !== post.guid);

  // Generate updated RSS feed
  const feedTitle = `${owner}'s Instagram RSS Feed`;
  const feedDescription = `Personal Instagram RSS feed for ${owner}`;
  const feedLink = `https://github.com/${owner}/${repoName}`;
  const rssContent = generateRSSFeed(feedTitle, feedDescription, feedLink, remainingItems);
  const encodedRssContent = btoa(rssContent);

  // Get the current branch reference to create a single commit
  const { data: ref } = await octokit.git.getRef({
    owner,
    repo: repoName,
    ref: `heads/${defaultBranch}`,
  });

  const baseSha = ref.object.sha;

  // Get the base tree
  const { data: baseCommit } = await octokit.git.getCommit({
    owner,
    repo: repoName,
    commit_sha: baseSha,
  });

  // Prepare tree items for the new tree
  const treeItems: any[] = [];

  // Add updated RSS feed
  treeItems.push({
    path: 'feed.rss',
    mode: '100644', // Regular file
    type: 'blob',
    sha: await createBlob(owner, repoName, encodedRssContent),
  });

  // Remove image file if it exists (by not including it in the tree, it will be deleted)
  // But we need to explicitly delete it - let's create a tree that doesn't include it
  // Actually, we need to get all files in the repo and create a tree without the image
  // This is complex. Let's use a simpler approach: create the tree with the RSS update
  // and then use deleteFile which will handle the deletion properly in the tree

  // Get the current tree recursively to find all files
  const { data: baseTree } = await octokit.git.getTree({
    owner,
    repo: repoName,
    tree_sha: baseCommit.tree.sha,
    recursive: 'true',
  });

  // Build new tree excluding the image file and including updated RSS
  for (const item of baseTree.tree) {
    if (item.path === imagePath) {
      // Skip the image file - it will be deleted
      continue;
    }
    if (item.path === 'feed.rss') {
      // Skip old RSS feed - we'll add the new one
      continue;
    }
    // Include all other files
    if (item.type === 'blob' && item.mode && item.sha) {
      treeItems.push({
        path: item.path,
        mode: typeof item.mode === 'string' ? item.mode : String(item.mode),
        type: item.type as 'blob',
        sha: item.sha,
      });
    }
  }

  // Create the new tree
  const { data: newTree } = await octokit.git.createTree({
    owner,
    repo: repoName,
    tree: treeItems,
    base_tree: baseCommit.tree.sha,
  });

  // Get the authenticated user for the commit author
  const { data: user } = await octokit.users.getAuthenticated();

  // Create the commit
  const commitMessage = `Delete post: ${post.caption || post.title || post.guid}`;
  const { data: newCommit } = await octokit.git.createCommit({
    owner,
    repo: repoName,
    message: commitMessage,
    tree: newTree.sha,
    parents: [baseSha],
    author: {
      name: user.name || user.login,
      email: user.email || `${user.id}+${user.login}@users.noreply.github.com`,
    },
    committer: {
      name: user.name || user.login,
      email: user.email || `${user.id}+${user.login}@users.noreply.github.com`,
    },
  });

  // Update the branch reference
  await octokit.git.updateRef({
    owner,
    repo: repoName,
    ref: `heads/${defaultBranch}`,
    sha: newCommit.sha,
  });
}

/**
 * Create a blob (used for tree creation)
 */
async function createBlob(owner: string, repo: string, content: string): Promise<string> {
  if (!octokit) {
    throw new Error('GitHub client not initialized');
  }
  const { data } = await octokit.git.createBlob({
    owner,
    repo,
    content,
    encoding: 'base64',
  });
  return data.sha;
}

/**
 * Initialize repository structure (create feed.rss if it doesn't exist)
 */
export async function initializeRepo(repo: GitHubRepo): Promise<void> {
  const owner = repo.owner.login;
  const repoName = repo.name;
  const branch = repo.default_branch;

  // Enable GitHub Pages
  await enableGitHubPages(repo);

  // Check if feed.rss exists
  const existingFeed = await getFileContent(owner, repoName, 'feed.rss', branch);

  if (!existingFeed) {
    // Create initial RSS feed
    const feedTitle = `${owner}'s Instagram RSS Feed`;
    const feedDescription = `Personal Instagram RSS feed for ${owner}`;
    const feedLink = `https://github.com/${owner}/${repoName}`;
    const rssContent = generateRSSFeed(feedTitle, feedDescription, feedLink, []);

    await createOrUpdateFile(
      owner,
      repoName,
      'feed.rss',
      rssContent,
      'Initialize RSS feed',
      branch
    );
  }
}