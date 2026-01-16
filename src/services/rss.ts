import type { RSSItem, Post } from '../types';

export interface RSSFeed {
  title: string;
  description: string;
  link: string;
  items: RSSItem[];
  feedUrl: string;
}

// Using browser-native fetch + DOMParser instead of rss-parser
// to avoid Node.js EventEmitter compatibility issues

/**
 * Parse an RSS feed from a URL using browser-native APIs
 */
export async function parseFeed(url: string): Promise<RSSFeed> {
  try {
    // Fetch the RSS feed with cache-busting to ensure fresh content
    const response = await fetch(url, {
      cache: 'no-store', // Don't cache RSS feeds - they need to be fresh
    });
    if (!response.ok) {
      throw new Error(`Failed to fetch RSS feed: ${response.statusText}`);
    }
    const xmlText = await response.text();
    
    // Parse XML using browser's DOMParser
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(xmlText, 'text/xml');
    
    // Check for parsing errors
    const parseError = xmlDoc.querySelector('parsererror');
    if (parseError) {
      throw new Error('Failed to parse XML');
    }
    
    // Extract feed information
    const channel = xmlDoc.querySelector('channel');
    if (!channel) {
      throw new Error('Invalid RSS feed: no channel element found');
    }
    
    const feedTitle = channel.querySelector('title')?.textContent || '';
    const feedDescription = channel.querySelector('description')?.textContent || '';
    const feedLink = channel.querySelector('link')?.textContent || url;
    
    // Extract items
    const itemElements = channel.querySelectorAll('item');
    const items: RSSItem[] = [];
    
    itemElements.forEach((itemEl) => {
      const guid = itemEl.querySelector('guid')?.textContent || 
                   itemEl.querySelector('link')?.textContent || 
                   '';
      const title = itemEl.querySelector('title')?.textContent || '';
      const description = itemEl.querySelector('description')?.textContent || '';
      const pubDate = itemEl.querySelector('pubDate')?.textContent || 
                     new Date().toISOString();
      const link = itemEl.querySelector('link')?.textContent;
      
      // Extract image URL from various possible locations
      let imageUrl: string | undefined;
      
      // Check enclosure first (most reliable)
      const enclosure = itemEl.querySelector('enclosure');
      if (enclosure) {
        const enclosureType = enclosure.getAttribute('type');
        const enclosureUrl = enclosure.getAttribute('url');
        if (enclosureType?.startsWith('image/') && enclosureUrl) {
          imageUrl = enclosureUrl;
        }
      }
      
      // Check for image:url namespace element
      // XML namespaces can appear in different formats, check both tagName and localName
      if (!imageUrl) {
        const allChildren = Array.from(itemEl.children);
        for (const child of allChildren) {
          const tagName = child.tagName || '';
          const localName = (child as any).localName || '';
          // Check for image:url in various formats
          if (
            tagName === 'image:url' || 
            tagName.toLowerCase() === 'image:url' ||
            localName === 'url' ||
            tagName.includes('url')
          ) {
            // Check if parent namespace suggests it's an image
            const text = child.textContent?.trim();
            if (text && (text.startsWith('http://') || text.startsWith('https://'))) {
              imageUrl = text;
              break;
            }
          }
        }
      }
      
      // Check for media:content namespace element
      if (!imageUrl) {
        const allChildren = Array.from(itemEl.children);
        for (const child of allChildren) {
          const tagName = child.tagName || '';
          if (tagName.includes('content') || tagName.toLowerCase().includes('media')) {
            const type = child.getAttribute('type');
            const url = child.getAttribute('url');
            if (type?.startsWith('image/') && url) {
              imageUrl = url;
              break;
            }
          }
        }
      }
      
      // Try to extract image from HTML content
      if (!imageUrl && description) {
        const imgMatch = description.match(/<img[^>]+src=["']([^"']+)["']/i);
        if (imgMatch) {
          imageUrl = imgMatch[1];
        }
      }
      
      items.push({
        guid,
        title,
        description,
        pubDate,
        imageUrl,
        link: link || undefined,
      });
    });

    return {
      title: feedTitle,
      description: feedDescription,
      link: feedLink,
      items,
      feedUrl: url,
    };
  } catch (error) {
    console.error('Error parsing RSS feed:', error);
    throw new Error(`Failed to parse RSS feed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Convert RSS items to Post objects
 */
export function rssItemsToPosts(items: RSSItem[], feedUrl: string): Post[] {
  return items.map((item) => ({
    id: item.guid,
    guid: item.guid,
    title: item.title,
    description: item.description,
    pubDate: new Date(item.pubDate),
    imageUrl: item.imageUrl,
    caption: item.description,
    feedUrl,
  }));
}

/**
 * Generate RSS 2.0 XML from posts
 */
export function generateRSSFeed(
  title: string,
  description: string,
  link: string,
  items: RSSItem[]
): string {
  const now = new Date().toUTCString();
  
  let xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:image="http://web.resource.org/rss/1.0/modules/image/">
  <channel>
    <title>${escapeXml(title)}</title>
    <description>${escapeXml(description)}</description>
    <link>${escapeXml(link)}</link>
    <lastBuildDate>${now}</lastBuildDate>
    <pubDate>${now}</pubDate>
    <generator>Insta RSS</generator>
`;

  for (const item of items) {
    xml += `    <item>
      <title>${escapeXml(item.title)}</title>
      <description>${escapeXml(item.description)}</description>
      <guid isPermaLink="false">${escapeXml(item.guid)}</guid>
      <pubDate>${new Date(item.pubDate).toUTCString()}</pubDate>
`;
    
    if (item.imageUrl) {
      xml += `      <enclosure url="${escapeXml(item.imageUrl)}" type="image/jpeg"/>
      <image:url>${escapeXml(item.imageUrl)}</image:url>
`;
    }
    
    if (item.link) {
      xml += `      <link>${escapeXml(item.link)}</link>
`;
    }
    
    xml += `    </item>
`;
  }

  xml += `  </channel>
</rss>`;

  return xml;
}

/**
 * Parse existing RSS feed XML
 */
export function parseRSSXML(xml: string): { items: RSSItem[] } {
  // For simplicity, we'll use the rss-parser to parse XML string
  // In a real implementation, you might want to use fast-xml-parser
  const items: RSSItem[] = [];
  
  // Extract items from XML using regex (basic implementation)
  const itemRegex = /<item>([\s\S]*?)<\/item>/g;
  let match;
  
  while ((match = itemRegex.exec(xml)) !== null) {
    const itemXml = match[1];
    const guidMatch = itemXml.match(/<guid[^>]*>([^<]+)<\/guid>/);
    const titleMatch = itemXml.match(/<title>([^<]+)<\/title>/);
    const descMatch = itemXml.match(/<description>([^<]+)<\/description>/);
    const pubDateMatch = itemXml.match(/<pubDate>([^<]+)<\/pubDate>/);
    const imageMatch = itemXml.match(/<image:url>([^<]+)<\/image:url>/) || 
                      itemXml.match(/<enclosure[^>]+url="([^"]+)"/);
    const linkMatch = itemXml.match(/<link>([^<]+)<\/link>/);

    if (guidMatch) {
      items.push({
        guid: guidMatch[1].trim(),
        title: titleMatch ? titleMatch[1].trim() : '',
        description: descMatch ? descMatch[1].trim() : '',
        pubDate: pubDateMatch ? pubDateMatch[1].trim() : new Date().toISOString(),
        imageUrl: imageMatch ? imageMatch[1].trim() : undefined,
        link: linkMatch ? linkMatch[1].trim() : undefined,
      });
    }
  }

  return { items };
}

/**
 * Escape XML special characters
 */
function escapeXml(unsafe: string): string {
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}