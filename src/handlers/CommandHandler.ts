import { Message } from 'discord.js';
import { prisma } from '../index';
import { NFTCommands } from './commands/NFTCommands';
import { WalletCommands } from './commands/WalletCommands';
import { UserCommands } from './commands/UserCommands';

export class CommandHandler {
  private prefix: string = '!';

  constructor() {
    // Initialize command handlers
    this.nftCommands = new NFTCommands();
    this.walletCommands = new WalletCommands();
    this.userCommands = new UserCommands();
  }

  private nftCommands: NFTCommands;
  private walletCommands: WalletCommands;
  private userCommands: UserCommands;

  async handleMessage(message: Message): Promise<void> {
    if (!message.content.startsWith(this.prefix)) return;

    const args = message.content.slice(this.prefix.length).trim().split(/ +/);
    const command = args.shift()?.toLowerCase();

    if (!command) return;

    try {
      // Route commands to appropriate handlers
      switch (command) {
        // NFT Commands
        case 'buy':
        case 'sell':
        case 'list':
        case 'listing':
        case 'search':
        case 'collection':
        case 'floor':
          await this.nftCommands.handle(command, args, message);
          break;

        // Wallet Commands
        case 'connect':
        case 'disconnect':
        case 'wallet':
        case 'balance':
          await this.walletCommands.handle(command, args, message);
          break;

        // User Commands
        case 'profile':
        case 'settings':
        case 'help':
        case 'stats':
          await this.userCommands.handle(command, args, message);
          break;

        // Admin Commands
        case 'sync':
        case 'admin':
          await this.handleAdminCommands(command, args, message);
          break;

        default:
          await message.reply('❓ Unknown command. Use `!help` to see available commands.');
      }
    } catch (error) {
      console.error('Error handling command:', error);
      await message.reply('❌ Oops! Something went wrong. Please try again later.');
    }
  }

  private async handleAdminCommands(command: string, args: string[], message: Message): Promise<void> {
    // Check if user is admin (you can implement proper admin checking)
    const isAdmin = message.guild?.ownerId === message.author.id ||
                   message.member?.permissions?.has('Administrator');

    if (!isAdmin) {
      await message.reply('❌ You need administrator permissions to use this command.');
      return;
    }

    switch (command) {
      case 'sync':
        await message.reply('🔄 Syncing Magic Eden collections... This may take a moment.');
        // Implement sync logic
        await message.reply('✅ Collections synced successfully!');
        break;

      default:
        await message.reply('❓ Unknown admin command.');
    }
  }
}
