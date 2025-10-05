import { prisma } from '../index';

export class DatabaseManager {
  async initialize(): Promise<void> {
    try {
      // Test database connection
      await prisma.$connect();
      console.log('✅ Database connected successfully');

      // Run any pending migrations
      await this.runMigrations();

      // Initialize default data if needed
      await this.initializeDefaultData();

    } catch (error) {
      console.error('❌ Database initialization failed:', error);
      throw error;
    }
  }

  private async runMigrations(): Promise<void> {
    try {
      // Prisma will handle migrations automatically with db push
      // This is just for logging purposes
      console.log('🔄 Checking database schema...');
    } catch (error) {
      console.error('Migration error:', error);
      throw error;
    }
  }

  private async initializeDefaultData(): Promise<void> {
    try {
      // Create any initial data your bot might need
      // For example, default settings, admin users, etc.

      console.log('📦 Initializing default data...');

      // Example: Create a default admin user if none exists
      const adminCount = await prisma.user.count({
        where: {
          discordId: process.env.DISCORD_BOT_OWNER_ID || 'default_admin',
        },
      });

      if (adminCount === 0 && process.env.DISCORD_BOT_OWNER_ID) {
        await prisma.user.create({
          data: {
            discordId: process.env.DISCORD_BOT_OWNER_ID,
            discordUsername: 'Bot Owner',
          },
        });
        console.log('👑 Created default admin user');
      }

    } catch (error) {
      console.error('Default data initialization error:', error);
      // Don't throw here as this isn't critical
    }
  }

  async getUserStats(userId: string): Promise<{
    totalSpent: number;
    totalBought: number;
    totalSold: number;
    activeListings: number;
    favoriteCollections: string[];
  }> {
    try {
      const user = await prisma.user.findUnique({
        where: { discordId: userId },
        include: {
          purchases: true,
          sales: true,
          listings: {
            where: {
              status: 'ACTIVE',
            },
          },
          preferences: true,
        },
      });

      if (!user) {
        return {
          totalSpent: 0,
          totalBought: 0,
          totalSold: 0,
          activeListings: 0,
          favoriteCollections: [],
        };
      }

      const totalSpent = user.purchases.reduce((sum, purchase) => sum + purchase.price, 0);
      const totalBought = user.purchases.length;
      const totalSold = user.sales.length;
      const activeListings = user.listings.length;
      const favoriteCollections = user.preferences?.preferredCollections || [];

      return {
        totalSpent,
        totalBought,
        totalSold,
        activeListings,
        favoriteCollections,
      };
    } catch (error) {
      console.error('Get user stats error:', error);
      throw error;
    }
  }

  async getBotStats(): Promise<{
    totalUsers: number;
    totalNFTs: number;
    totalCollections: number;
    totalVolume: number;
    totalTransactions: number;
  }> {
    try {
      const totalUsers = await prisma.user.count();
      const totalNFTs = await prisma.nFT.count();
      const totalCollections = await prisma.collection.count();

      const purchases = await prisma.purchase.aggregate({
        _sum: {
          price: true,
        },
      });

      const sales = await prisma.sale.aggregate({
        _sum: {
          price: true,
        },
      });

      const totalVolume = (purchases._sum.price || 0) + (sales._sum.price || 0);
      const totalTransactions = await prisma.purchase.count() + await prisma.sale.count();

      return {
        totalUsers,
        totalNFTs,
        totalCollections,
        totalVolume,
        totalTransactions,
      };
    } catch (error) {
      console.error('Get bot stats error:', error);
      throw error;
    }
  }

  async updateUserActivity(userId: string, activity: 'buy' | 'sell' | 'list'): Promise<void> {
    try {
      const user = await prisma.user.findUnique({
        where: { discordId: userId },
      });

      if (!user) {
        // Create user if doesn't exist
        await prisma.user.create({
          data: {
            discordId: userId,
          },
        });
      }

      // Update activity counters based on activity type
      switch (activity) {
        case 'buy':
          await prisma.user.update({
            where: { discordId: userId },
            data: {
              totalBought: {
                increment: 1,
              },
            },
          });
          break;

        case 'sell':
          await prisma.user.update({
            where: { discordId: userId },
            data: {
              totalSold: {
                increment: 1,
              },
            },
          });
          break;

        case 'list':
          // Listing doesn't increment counters, just tracks activity
          break;
      }
    } catch (error) {
      console.error('Update user activity error:', error);
      throw error;
    }
  }

  async cleanupExpiredListings(): Promise<number> {
    try {
      const expiredListings = await prisma.listing.updateMany({
        where: {
          status: 'ACTIVE',
          expiresAt: {
            lt: new Date(),
          },
        },
        data: {
          status: 'EXPIRED',
        },
      });

      if (expiredListings.count > 0) {
        console.log(`🧹 Cleaned up ${expiredListings.count} expired listings`);
      }

      return expiredListings.count;
    } catch (error) {
      console.error('Cleanup expired listings error:', error);
      return 0;
    }
  }

  async backupUserData(userId: string): Promise<any> {
    try {
      const userData = await prisma.user.findUnique({
        where: { discordId: userId },
        include: {
          purchases: {
            include: {
              nft: true,
            },
          },
          sales: {
            include: {
              nft: true,
            },
          },
          listings: {
            include: {
              nft: true,
            },
          },
          preferences: true,
        },
      });

      if (!userData) {
        throw new Error('User not found');
      }

      // Return structured backup data
      return {
        user: {
          discordId: userData.discordId,
          discordUsername: userData.discordUsername,
          walletAddress: userData.walletAddress,
          totalSpent: userData.totalSpent,
          totalBought: userData.totalBought,
          totalSold: userData.totalSold,
          createdAt: userData.createdAt,
        },
        preferences: userData.preferences,
        purchases: userData.purchases,
        sales: userData.sales,
        listings: userData.listings,
        exportedAt: new Date(),
      };
    } catch (error) {
      console.error('Backup user data error:', error);
      throw error;
    }
  }

  async healthCheck(): Promise<{
    status: 'healthy' | 'unhealthy';
    database: boolean;
    connection: boolean;
  }> {
    try {
      // Test database connection
      await prisma.$queryRaw`SELECT 1`;

      return {
        status: 'healthy',
        database: true,
        connection: true,
      };
    } catch (error) {
      console.error('Health check failed:', error);
      return {
        status: 'unhealthy',
        database: false,
        connection: false,
      };
    }
  }
}
