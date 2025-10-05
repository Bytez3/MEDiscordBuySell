import { Message, EmbedBuilder } from 'discord.js';
import { prisma } from '../../index';

export class UserCommands {
  async handle(command: string, args: string[], message: Message): Promise<void> {
    switch (command) {
      case 'profile':
        await this.handleProfile(args, message);
        break;

      case 'settings':
        await this.handleSettings(args, message);
        break;

      case 'help':
        await this.handleHelp(args, message);
        break;

      case 'stats':
        await this.handleStats(args, message);
        break;

      default:
        await message.reply('❓ User command not recognized. Use `!help` for available commands.');
    }
  }

  private async handleProfile(args: string[], message: Message): Promise<void> {
    const userId = message.author.id;
    const targetUser = args[0] ? await message.guild?.members.fetch(args[0]).catch(() => null) : message.member;

    if (args[0] && !targetUser) {
      await message.reply('❌ User not found in this server.');
      return;
    }

    const profileUserId = targetUser?.id || userId;

    try {
      const user = await prisma.user.findUnique({
        where: { discordId: profileUserId },
        include: {
          _count: {
            select: {
              purchases: true,
              sales: true,
              listings: true,
            },
          },
        },
      });

      if (!user) {
        await message.reply('❌ User profile not found. They need to connect their wallet first!');
        return;
      }

      const embed = new EmbedBuilder()
        .setTitle(`👤 ${targetUser?.displayName || user.discordUsername || 'Unknown User'}'s Profile`)
        .setColor('#0099ff')
        .addFields(
          { name: '💳 Wallet Connected', value: user.walletAddress ? '✅' : '❌', inline: true },
          { name: '💰 Total Spent', value: `${user.totalSpent} SOL`, inline: true },
          { name: '🛒 NFTs Bought', value: user._count.purchases.toString(), inline: true },
          { name: '🏷️ NFTs Sold', value: user._count.sales.toString(), inline: true },
          { name: '📋 Active Listings', value: user._count.listings.toString(), inline: true },
          { name: '📈 Member Since', value: user.createdAt.toLocaleDateString(), inline: true }
        )
        .setTimestamp();

      if (user.walletAddress) {
        embed.addFields({
          name: '💳 Wallet Address',
          value: `\`${user.walletAddress}\``,
        });
      }

      await message.reply({ embeds: [embed] });
    } catch (error) {
      console.error('Profile error:', error);
      await message.reply('❌ Error fetching profile. Please try again later.');
    }
  }

  private async handleSettings(args: string[], message: Message): Promise<void> {
    const discordId = message.author.id;

    try {
      // First, get or create the user
      let user = await prisma.user.findUnique({
        where: { discordId },
        include: { preferences: true },
      });

      if (!user) {
        user = await prisma.user.create({
          data: {
            discordId,
            discordUsername: message.author.username,
          },
          include: { preferences: true },
        });
      }

      let userPreferences = user.preferences;

      if (!userPreferences) {
        // Create default preferences
        userPreferences = await prisma.userPreferences.create({
          data: {
            userId: user.id,
          },
        });
      }

      const embed = new EmbedBuilder()
        .setTitle('⚙️ User Settings')
        .setColor('#0099ff')
        .addFields(
          { name: '🤖 Auto-Buy Enabled', value: userPreferences.autoBuyEnabled ? '✅' : '❌', inline: true },
          { name: '💰 Max Auto-Buy Price', value: userPreferences.maxAutoBuyPrice ? `${userPreferences.maxAutoBuyPrice} SOL` : 'Not set', inline: true },
          { name: '📂 Preferred Collections', value: userPreferences.preferredCollections.length > 0 ? userPreferences.preferredCollections.join(', ') : 'None', inline: true }
        )
        .setFooter({ text: 'Use !settings <option> <value> to modify settings' })
        .setTimestamp();

      await message.reply({ embeds: [embed] });

      // Handle setting modifications
      if (args.length >= 2) {
        await this.handleSettingModification(args, message, userPreferences);
      }
    } catch (error) {
      console.error('Settings error:', error);
      await message.reply('❌ Error accessing settings. Please try again later.');
    }
  }

  private async handleSettingModification(args: string[], message: Message, preferences: any): Promise<void> {
    const setting = args[0].toLowerCase();
    const value = args.slice(1).join(' ');

    try {
      switch (setting) {
        case 'autobuy':
          const enabled = value.toLowerCase() === 'true' || value.toLowerCase() === 'on' || value.toLowerCase() === 'enable';
          await prisma.userPreferences.update({
            where: { id: preferences.id },
            data: { autoBuyEnabled: enabled },
          });
          await message.reply(`✅ Auto-buy ${enabled ? 'enabled' : 'disabled'}!`);
          break;

        case 'maxprice':
          const maxPrice = parseFloat(value);
          if (isNaN(maxPrice) || maxPrice < 0) {
            await message.reply('❌ Please provide a valid price in SOL.');
            return;
          }
          await prisma.userPreferences.update({
            where: { id: preferences.id },
            data: { maxAutoBuyPrice: maxPrice },
          });
          await message.reply(`✅ Max auto-buy price set to ${maxPrice} SOL!`);
          break;

        case 'addcollection':
          const newCollections = value.split(',').map((c: string) => c.trim().toUpperCase());
          const updatedCollections = [...new Set([...preferences.preferredCollections, ...newCollections])];
          await prisma.userPreferences.update({
            where: { id: preferences.id },
            data: { preferredCollections: updatedCollections },
          });
          await message.reply(`✅ Added collections: ${newCollections.join(', ')}`);
          break;

        case 'removecollection':
          const collectionsToRemove = value.split(',').map((c: string) => c.trim().toUpperCase());
          const filteredCollections = preferences.preferredCollections.filter(
            (c: string) => !collectionsToRemove.includes(c)
          );
          await prisma.userPreferences.update({
            where: { id: preferences.id },
            data: { preferredCollections: filteredCollections },
          });
          await message.reply(`✅ Removed collections: ${collectionsToRemove.join(', ')}`);
          break;

        default:
          await message.reply('❌ Unknown setting. Available: autobuy, maxprice, addcollection, removecollection');
      }
    } catch (error) {
      console.error('Setting modification error:', error);
      await message.reply('❌ Error updating settings. Please try again later.');
    }
  }

  private async handleHelp(args: string[], message: Message): Promise<void> {
    const embed = new EmbedBuilder()
      .setTitle('🤖 Magic Eden Discord Bot Help')
      .setDescription('A vibe-coded NFT trading bot for Magic Eden')
      .setColor('#00ff00')
      .addFields(
        {
          name: '💰 **NFT Commands**',
          value: '`!search <term>` - Search for NFTs\n`!collection <name>` - Get collection info\n`!floor <symbol>` - Get floor price\n`!buy <mint> <price>` - Buy NFT\n`!sell <mint> <price>` - List NFT for sale\n`!list <collection>` - Show active listings',
        },
        {
          name: '💳 **Wallet Commands**',
          value: '`!connect` - Connect your wallet\n`!disconnect` - Disconnect wallet\n`!wallet` - Show wallet info\n`!balance` - Check SOL balance',
        },
        {
          name: '👤 **User Commands**',
          value: '`!profile [user]` - Show user profile\n`!settings [option] [value]` - Manage settings\n`!stats` - Show bot statistics\n`!help [command]` - Show this help',
        }
      )
      .setFooter({ text: 'Built with ❤️ for the Solana NFT community' })
      .setTimestamp();

    await message.reply({ embeds: [embed] });
  }

  private async handleStats(args: string[], message: Message): Promise<void> {
    try {
      const totalUsers = await prisma.user.count();
      const totalNFTs = await prisma.nFT.count();
      const totalCollections = await prisma.collection.count();
      const totalPurchases = await prisma.purchase.count();
      const totalSales = await prisma.sale.count();

      const embed = new EmbedBuilder()
        .setTitle('📊 Bot Statistics')
        .setColor('#0099ff')
        .addFields(
          { name: '👥 Total Users', value: totalUsers.toString(), inline: true },
          { name: '🖼️ Total NFTs', value: totalNFTs.toString(), inline: true },
          { name: '📂 Collections', value: totalCollections.toString(), inline: true },
          { name: '🛒 Purchases', value: totalPurchases.toString(), inline: true },
          { name: '🏷️ Sales', value: totalSales.toString(), inline: true },
          { name: '💰 Total Volume', value: 'Calculating...', inline: true }
        )
        .setTimestamp();

      await message.reply({ embeds: [embed] });
    } catch (error) {
      console.error('Stats error:', error);
      await message.reply('❌ Error fetching statistics. Please try again later.');
    }
  }
}
