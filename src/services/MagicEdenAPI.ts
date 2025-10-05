import { prisma } from '../index';

export interface Collection {
  symbol: string;
  name: string;
  description?: string;
  imageUrl?: string;
  floorPrice?: number;
  volume24h: number;
  supply?: number;
  magicEdenId?: string;
  isVerified: boolean;
}

export interface NFTData {
  mintAddress: string;
  name: string;
  collection: string;
  imageUrl?: string;
  attributes?: any;
  rarity?: number;
  price?: number;
  magicEdenId?: string;
}

export interface ListingData {
  id: string;
  nftMint: string;
  price: number;
  seller: string;
  collection: string;
  name: string;
  imageUrl?: string;
  url: string;
}

export class MagicEdenAPI {
  private baseUrl: string;
  private apiKey?: string;

  constructor() {
    this.baseUrl = process.env.MAGIC_EDEN_BASE_URL || 'https://api-mainnet.magiceden.dev/v2';
    this.apiKey = process.env.MAGIC_EDEN_API_KEY;
  }

  private async fetchFromAPI(endpoint: string): Promise<any> {
    const url = `${this.baseUrl}${endpoint}`;
    const headers: HeadersInit = {
      'User-Agent': 'Magic-Eden-Discord-Bot/1.0.0',
    };

    if (this.apiKey) {
      headers['Authorization'] = `Bearer ${this.apiKey}`;
    }

    try {
      const response = await fetch(url, { headers });

      if (!response.ok) {
        throw new Error(`Magic Eden API error: ${response.status} ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error(`API request failed for ${endpoint}:`, error);
      throw error;
    }
  }

  async searchNFTs(query: string, limit: number = 20): Promise<NFTData[]> {
    try {
      // This is a simplified search - in reality, you'd implement proper search
      const collections = await this.getCollections();
      const results: NFTData[] = [];

      for (const collection of collections.slice(0, 5)) {
        if (collection.name.toLowerCase().includes(query.toLowerCase()) ||
            collection.symbol.toLowerCase().includes(query.toLowerCase())) {
          const listings = await this.getListings(collection.symbol, 5);
          results.push(...listings.map(listing => ({
            mintAddress: listing.nftMint,
            name: listing.name,
            collection: listing.collection,
            imageUrl: listing.imageUrl,
            price: listing.price,
          })));
        }
      }

      return results.slice(0, limit);
    } catch (error) {
      console.error('NFT search error:', error);
      throw error;
    }
  }

  async getCollection(symbol: string): Promise<Collection> {
    try {
      // Try to find in database first
      let collection = await prisma.collection.findUnique({
        where: { symbol: symbol.toUpperCase() },
      });

      if (collection) {
        return collection;
      }

      // Fetch from Magic Eden API if not in database
      const collections = await this.getCollections();
      collection = collections.find(c => c.symbol.toUpperCase() === symbol.toUpperCase());

      if (!collection) {
        throw new Error(`Collection ${symbol} not found`);
      }

      return collection;
    } catch (error) {
      console.error(`Get collection error for ${symbol}:`, error);
      throw error;
    }
  }

  async getCollections(limit: number = 100): Promise<Collection[]> {
    try {
      const endpoint = `/collections?offset=0&limit=${limit}`;
      const data = await this.fetchFromAPI(endpoint);

      return data.map((item: any) => ({
        symbol: item.symbol,
        name: item.name,
        description: item.description,
        imageUrl: item.image,
        floorPrice: item.floorPrice / 1000000000, // Convert lamports to SOL
        volume24h: item.volumeAll / 1000000000,
        supply: item.supply,
        magicEdenId: item.collectionId || item.symbol,
        isVerified: item.isVerified || false,
      }));
    } catch (error) {
      console.error('Get collections error:', error);
      throw error;
    }
  }

  async getFloorPrice(symbol: string): Promise<number> {
    try {
      const collection = await this.getCollection(symbol);
      return collection.floorPrice || 0;
    } catch (error) {
      console.error(`Get floor price error for ${symbol}:`, error);
      throw error;
    }
  }

  async getListings(collection?: string, limit: number = 50): Promise<ListingData[]> {
    try {
      const endpoint = collection
        ? `/collections/${collection}/listings?offset=0&limit=${limit}`
        : `/listings?offset=0&limit=${limit}`;

      const data = await this.fetchFromAPI(endpoint);

      return data.map((item: any) => ({
        id: item.listingId || item.id,
        nftMint: item.tokenMint,
        price: item.price / 1000000000, // Convert lamports to SOL
        seller: item.seller,
        collection: item.collectionSymbol || collection || 'Unknown',
        name: item.name || 'Unknown NFT',
        imageUrl: item.image,
        url: `https://magiceden.io/item-details/${item.tokenMint}`,
      }));
    } catch (error) {
      console.error('Get listings error:', error);
      throw error;
    }
  }

  async getNFT(mintAddress: string): Promise<NFTData | null> {
    try {
      // Try to find in database first
      const nft = await prisma.nFT.findUnique({
        where: { mintAddress },
        include: { collection: true },
      });

      if (nft) {
        return {
          mintAddress: nft.mintAddress,
          name: nft.name,
          collection: nft.collection.symbol,
          imageUrl: nft.imageUrl || undefined,
          attributes: nft.attributes,
          rarity: nft.rarity || undefined,
          magicEdenId: nft.magicEdenId || undefined,
        };
      }

      // Fetch from Magic Eden API
      const endpoint = `/tokens/${mintAddress}`;
      const data = await this.fetchFromAPI(endpoint);

      if (!data) return null;

      return {
        mintAddress: data.mintAddress,
        name: data.name,
        collection: data.collection,
        imageUrl: data.json?.image,
        attributes: data.json?.attributes,
        rarity: data.rarity,
        magicEdenId: data.id,
      };
    } catch (error) {
      console.error(`Get NFT error for ${mintAddress}:`, error);
      return null;
    }
  }

  async buyNFT(mintAddress: string, price: number, buyerId: string): Promise<{ success: boolean; txUrl?: string; error?: string }> {
    try {
      // This is a placeholder for the actual buy implementation
      // In a real implementation, you would:
      // 1. Validate the user has enough SOL
      // 2. Create a transaction with Magic Eden
      // 3. Execute the transaction via Wallet Connect
      // 4. Update the database with the purchase

      console.log(`Buy request: ${buyerId} buying ${mintAddress} for ${price} SOL`);

      // Simulate API call
      const endpoint = `/instructions/buy_now`;
      const buyData = {
        tokenMint: mintAddress,
        price: Math.floor(price * 1000000000), // Convert SOL to lamports
        buyer: 'placeholder_wallet_address', // This would come from user's connected wallet
      };

      // In a real implementation, you would make this API call
      // const response = await fetch(`${this.baseUrl}${endpoint}`, {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify(buyData),
      // });

      return {
        success: false,
        error: 'Buy functionality not yet implemented - this is a demo',
      };
    } catch (error) {
      console.error('Buy NFT error:', error);
      return {
        success: false,
        error: 'Failed to process purchase',
      };
    }
  }

  async listNFT(mintAddress: string, price: number, sellerId: string): Promise<{ success: boolean; listingUrl?: string; error?: string }> {
    try {
      // This is a placeholder for the actual listing implementation
      // In a real implementation, you would:
      // 1. Validate the user owns the NFT
      // 2. Create a listing transaction
      // 3. Execute via Wallet Connect
      // 4. Update the database

      console.log(`List request: ${sellerId} listing ${mintAddress} for ${price} SOL`);

      return {
        success: false,
        error: 'List functionality not yet implemented - this is a demo',
      };
    } catch (error) {
      console.error('List NFT error:', error);
      return {
        success: false,
        error: 'Failed to create listing',
      };
    }
  }

  async syncCollections(): Promise<void> {
    try {
      console.log('Starting collection sync...');

      const collections = await this.getCollections(200);

      for (const collection of collections) {
        await prisma.collection.upsert({
          where: { symbol: collection.symbol },
          update: {
            name: collection.name,
            description: collection.description,
            imageUrl: collection.imageUrl,
            floorPrice: collection.floorPrice,
            volume24h: collection.volume24h,
            supply: collection.supply,
            magicEdenId: collection.magicEdenId,
            isVerified: collection.isVerified,
            updatedAt: new Date(),
          },
          create: {
            symbol: collection.symbol,
            name: collection.name,
            description: collection.description,
            imageUrl: collection.imageUrl,
            floorPrice: collection.floorPrice,
            volume24h: collection.volume24h,
            supply: collection.supply,
            magicEdenId: collection.magicEdenId,
            isVerified: collection.isVerified,
          },
        });
      }

      console.log(`Synced ${collections.length} collections`);
    } catch (error) {
      console.error('Collection sync error:', error);
      throw error;
    }
  }
}
