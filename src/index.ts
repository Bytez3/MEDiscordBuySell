import { Client, GatewayIntentBits, Events } from 'discord.js';
import { config } from 'dotenv';
import { PrismaClient } from '@prisma/client';
import { CommandHandler } from './handlers/CommandHandler';
import { MagicEdenAPI } from './services/MagicEdenAPI';
import { WalletManager } from './services/WalletManager';
import { DatabaseManager } from './services/DatabaseManager';

// Load environment variables
config();

// Initialize Prisma Client
export const prisma = new PrismaClient();

// Initialize services
export const magicEdenAPI = new MagicEdenAPI();
export const walletManager = new WalletManager();
export const dbManager = new DatabaseManager();

// Create Discord client
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.DirectMessages,
  ],
});

// Initialize command handler
const commandHandler = new CommandHandler();

// Bot ready event
client.once(Events.ClientReady, async (readyClient) => {
  console.log(`🚀 ${readyClient.user.tag} is now vibe coding!`);

  // Initialize database connection
  try {
    await dbManager.initialize();
    console.log('✅ Database connected successfully');
  } catch (error) {
    console.error('❌ Database connection failed:', error);
    process.exit(1);
  }

  // Sync Magic Eden collections
  try {
    await magicEdenAPI.syncCollections();
    console.log('✅ Magic Eden collections synced');
  } catch (error) {
    console.error('❌ Failed to sync collections:', error);
  }
});

// Message event handler
client.on(Events.MessageCreate, async (message) => {
  if (message.author.bot) return;

  await commandHandler.handleMessage(message);
});

// Error handling
client.on(Events.Error, (error) => {
  console.error('Discord client error:', error);
});

client.on(Events.Warn, (warning) => {
  console.warn('Discord client warning:', warning);
});

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n👋 Shutting down gracefully...');

  try {
    await prisma.$disconnect();
    client.destroy();
    console.log('✅ Cleanup completed');
  } catch (error) {
    console.error('❌ Error during cleanup:', error);
  }

  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\n👋 Received SIGTERM, shutting down gracefully...');

  try {
    await prisma.$disconnect();
    client.destroy();
    console.log('✅ Cleanup completed');
  } catch (error) {
    console.error('❌ Error during cleanup:', error);
  }

  process.exit(0);
});

// Start the bot
async function startBot() {
  try {
    const token = process.env.DISCORD_BOT_TOKEN;
    if (!token) {
      throw new Error('DISCORD_BOT_TOKEN is not set in environment variables');
    }

    await client.login(token);
  } catch (error) {
    console.error('❌ Failed to start bot:', error);
    process.exit(1);
  }
}

// Handle uncaught errors
process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// Start the bot if this file is run directly
if (require.main === module) {
  startBot();
}
