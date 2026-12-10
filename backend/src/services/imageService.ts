import OpenAI from 'openai';
import { errorMessage } from '../utils/errorMessage';

class ImageService {
  async searchImage(query: string): Promise<string | null> {
    // 1. Try Pixabay (free, real photos, relevant)
    if (process.env.PIXABAY_API_KEY) {
      try {
        const result = await this.searchPixabay(query);
        if (result) return result;
      } catch (error) {
        console.error('Pixabay search failed:', errorMessage(error));
      }
    }

    // 2. Try Unsplash API
    if (process.env.UNSPLASH_ACCESS_KEY) {
      try {
        const result = await this.searchUnsplash(query);
        if (result) return result;
      } catch (error) {
        console.error('Unsplash search failed:', errorMessage(error));
      }
    }

    // 3. Try DALL-E (costs $0.04/image)
    if (process.env.OPENAI_API_KEY && process.env.USE_DALLE_IMAGES === 'true') {
      try {
        return await this.generateWithDallE(query);
      } catch (error) {
        console.error('DALL-E generation failed:', errorMessage(error));
      }
    }

    // 4. Fallback to picsum.photos
    const seed = query.replace(/[^a-zA-Z0-9]/g, '').substring(0, 20).toLowerCase() || 'default';
    return `https://picsum.photos/seed/${seed}/800/450`;
  }

  private async searchPixabay(query: string): Promise<string | null> {
    // Disambiguate tech terms that Pixabay confuses with animals/objects
    const techTerms: Record<string, string> = {
      python: 'programming code', java: 'programming code', ruby: 'programming code',
      rust: 'programming code', swift: 'programming code', go: 'programming code',
      dart: 'programming code', perl: 'programming code', scala: 'programming code',
      react: 'web development', node: 'web development', angular: 'web development',
      django: 'web development', flask: 'web development', laravel: 'web development',
    };
    let cleanQuery = query.replace(/[^a-zA-Z0-9 ]/g, '').trim();
    // Check ALL words for tech terms, not just first
    const words = cleanQuery.toLowerCase().split(/\s+/);
    let replaced = false;
    for (const word of words) {
      if (techTerms[word]) {
        // Replace the tech term with its disambiguation
        cleanQuery = cleanQuery.replace(new RegExp(`\\b${word}\\b`, 'i'), techTerms[word]);
        replaced = true;
        break;
      }
    }
    // If no tech term found, just use the query as-is
    const url = `https://pixabay.com/api/?key=${process.env.PIXABAY_API_KEY}&q=${encodeURIComponent(cleanQuery)}&image_type=illustration&orientation=horizontal&per_page=5&safesearch=true`;

    const response = await fetch(url);
    if (!response.ok) return null;

    const data = (await response.json()) as { hits?: { webformatURL: string }[] };
    if (data.hits && data.hits.length > 0) {
      const idx = Math.floor(Math.random() * Math.min(5, data.hits.length));
      return data.hits[idx].webformatURL;
    }
    return null;
  }

  private async searchUnsplash(query: string): Promise<string | null> {
    const url = `https://api.unsplash.com/search/photos?query=${encodeURIComponent(query)}&per_page=1&orientation=landscape`;
    const response = await fetch(url, {
      headers: { Authorization: `Client-ID ${process.env.UNSPLASH_ACCESS_KEY}` },
    });

    if (!response.ok) return null;

    const data = (await response.json()) as { results?: { urls: { regular: string } }[] };
    if (data.results && data.results.length > 0) {
      return data.results[0].urls.regular;
    }
    return null;
  }

  private async generateWithDallE(query: string): Promise<string> {
    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });

    const response = await openai.images.generate({
      model: 'dall-e-3',
      prompt: `Educational illustration for a course about: ${query}. Clean, professional, modern style. No text in the image.`,
      n: 1,
      size: '1792x1024',
      quality: 'standard',
    });

    const url = response.data?.[0]?.url;
    if (!url) throw new Error('No image URL returned');
    return url;
  }
}

export const imageService = new ImageService();
