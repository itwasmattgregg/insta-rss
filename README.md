# Instagram RSS

An Instagram clone powered entirely by RSS feeds. Own your content, host it on GitHub, and share it through standard RSS feeds.

## Features

- 📸 **Create Posts**: Upload photos from your camera or library, add captions
- 🖼️ **Instagram-like Feed**: View posts from all the RSS feeds you follow
- 🔗 **Follow Feeds**: Add any RSS feed URL to your following list
- 💾 **Your Content, Your Control**: All content is stored in your GitHub repository
- 🌐 **Open Standards**: Built on RSS 2.0 with custom extensions for images
- 📱 **Progressive Web App**: Works offline and installable on mobile devices
- 🆓 **Free Forever**: Open source and always free

## How It Works

1. **Create a GitHub Account** (if you don't have one)
   - Go to [github.com](https://github.com) and sign up

2. **Create a GitHub Personal Access Token**
   - Go to [GitHub Settings > Developer settings > Personal access tokens > Tokens (classic)](https://github.com/settings/tokens)
   - Click "Generate new token (classic)"
   - Give it a name like "Instagram RSS"
   - Select the `repo` scope (full control of private repositories)
   - Click "Generate token"
   - **Copy the token** - you'll need it to authenticate

3. **Set Up Your Repository**
   - Open the Instagram RSS app
   - Login with your GitHub Personal Access Token
   - Set up a repository name (e.g., `instagram-rss`)
   - The app will create the repository and initialize the RSS feed for you

4. **Start Creating Posts**
   - Use the "Create" tab to upload photos
   - Add captions (optional)
   - Your posts are automatically committed to GitHub and added to your RSS feed

5. **Follow Other Feeds**
   - Use the "Following" tab to add RSS feed URLs
   - Any RSS feed URL works, but feeds from GitHub repos work best
   - GitHub feed URLs look like: `https://raw.githubusercontent.com/username/repo/main/feed.rss`

6. **View Your Feed**
   - The "Feed" tab shows all posts from feeds you follow
   - Posts are sorted by date (newest first)
   - When you've read everything, you'll see "You're all caught up!"

## Your RSS Feed URL

Once you've set up your repository, your RSS feed will be available at:

```
https://raw.githubusercontent.com/USERNAME/REPO_NAME/main/feed.rss
```

Replace `USERNAME` with your GitHub username and `REPO_NAME` with your repository name.

## Repository Structure

Your repository will have the following structure:

```
your-repo/
├── feed.rss              # Your RSS feed file
└── posts/
    └── YYYY/             # Year
        └── MM/           # Month
            └── timestamp-hash.jpg  # Image files
```

## RSS Feed Format

The app uses RSS 2.0 with custom extensions for images. Each post includes:

- **Title**: Your post caption
- **Description**: Post caption/description
- **Publication Date**: When the post was created
- **Image**: Referenced via `<enclosure>` and `<image:url>` tags
- **GUID**: Unique identifier for each post

Example RSS item:

```xml
<item>
  <title>My First Post</title>
  <description>This is my first post on Instagram RSS!</description>
  <guid isPermaLink="false">2024-01-15-1234567890</guid>
  <pubDate>Mon, 15 Jan 2024 12:00:00 GMT</pubDate>
  <enclosure url="https://raw.githubusercontent.com/user/repo/main/posts/2024/01/timestamp-hash.jpg" type="image/jpeg"/>
  <image:url>https://raw.githubusercontent.com/user/repo/main/posts/2024/01/timestamp-hash.jpg</image:url>
</item>
```

## Development Setup

### Prerequisites

- Node.js 18+ and npm
- A GitHub account

### Installation

1. Clone this repository:

```bash
git clone https://github.com/yourusername/insta-rss.git
cd insta-rss
```

1. Install dependencies:

```bash
npm install
```

1. Create a `.env` file (optional, for GitHub OAuth):

```env
VITE_GITHUB_CLIENT_ID=your_github_oauth_client_id
```

1. Start the development server:

```bash
npm run dev
```

1. Open your browser to the URL shown in the terminal (usually `http://localhost:5173`)

### Building for Production

```bash
npm run build
```

The built files will be in the `dist` directory.

### GitHub OAuth Setup (Optional)

If you want to use GitHub OAuth instead of Personal Access Tokens:

1. Go to [GitHub Settings > Developer settings > OAuth Apps](https://github.com/settings/developers)
2. Click "New OAuth App"
3. Fill in:
   - **Application name**: Instagram RSS
   - **Homepage URL**: Your app URL
   - **Authorization callback URL**: `https://your-app-url/auth/callback`
4. Copy the Client ID
5. Add it to your `.env` file as `VITE_GITHUB_CLIENT_ID`

Note: GitHub OAuth requires a backend server to handle the OAuth callback. For simplicity, the app uses Personal Access Tokens by default.

## Technologies Used

- **React** - UI framework
- **TypeScript** - Type safety
- **Vite** - Build tool and dev server
- **Octokit** - GitHub API client
- **RSS Parser** - RSS feed parsing
- **Browser Image Compression** - Client-side image processing
- **Date-fns** - Date formatting

## Contributing

This is an open source project. Contributions are welcome!

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is open source and available under the MIT License.

## Privacy & Data Ownership

- All your content is stored in your own GitHub repository
- The app runs entirely in your browser
- No server stores your data
- You have full control over your content
- You can delete your repository at any time

## Support

For issues, questions, or contributions, please open an issue on GitHub.

## Roadmap

- [ ] Support for video posts
- [ ] Multiple images per post
- [ ] Comments/reactions via separate RSS feeds
- [ ] Feed discovery mechanism
- [ ] Support for other hosting providers (GitLab, self-hosted)
- [ ] Mobile app (iOS/Android)
