import { Message, EmbedBuilder } from 'discord.js';
import { magicEdenAPI } from '../../index';

export class NFTCommands {
  async handle(command: string, args: string[], message: Message): Promise<void> {
    switch (command) {
      case 'search':
        await this.handleSearch(args, message);
        break;

      case 'collection':
        await this.handleCollection(args, message);
        break;

      case 'floor':
        await this.handleFloor(args, message);
        break;

      case 'buy':
        await this.handleBuy(args, message);
        break;

      case 'sell':
        await this.handleSell(args, message);
        break;

      case 'list':
      case 'listing':
        await this.handleListings(args, message);
        break;

      default:
        await message.reply('❓ NFT command not recognized. Use `!help` for available commands.');
    }
  }

  private async handleSearch(args: string[], message: Message): Promise<void> {
    if (args.length === 0) {
      await message.reply('❌ Please provide a search term. Usage: `!search <nft_name>`');
      return;
    }

    const searchTerm = args.join(' ');
    await message.reply(`🔍 Searching for "${searchTerm}"...`);

    try {
      const results = await magicEdenAPI.searchNFTs(searchTerm);

      if (results.length === 0) {
        await message.reply(`❌ No NFTs found for "${searchTerm}"`);
        return;
      }

      const embed = new EmbedBuilder()
        .setTitle(`🔍 Search Results for "${searchTerm}"`)
        .setColor('#00ff00')
        .setTimestamp();

      results.slice(0, 5).forEach((nft: any) => {
        embed.addFields({
          name: nft.name,
          value: `💰 ${nft.price} SOL | 📊 Floor: ${nft.floorPrice} SOL`,
          inline: true,
        });
      });

      await message.reply({ embeds: [embed] });
    } catch (error) {
      console.error('Search error:', error);
      await message.reply('❌ Error searching NFTs. Please try again later.');
    }
  }

  private async handleCollection(args: string[], message: Message): Promise<void> {
    if (args.length === 0) {
      await message.reply('❌ Please provide a collection name. Usage: `!collection <collection_name>`');
      return;
    }

    const collectionName = args.join(' ');
    await message.reply(`📊 Fetching collection data for "${collectionName}"...`);

    try {
      const collection = await magicEdenAPI.getCollection(collectionName);

      const embed = new EmbedBuilder()
        .setTitle(`📊 ${collection.name}`)
        .setDescription(collection.description || 'No description available')
        .setColor('#0099ff')
        .addFields(
          { name: '💰 Floor Price', value: `${collection.floorPrice} SOL`, inline: true },
          { name: '📈 24h Volume', value: `${collection.volume24h} SOL`, inline: true },
          { name: '🔢 Supply', value: collection.supply?.toString() || 'Unknown', inline: true }
        )
        .setTimestamp();

      if (collection.imageUrl) {
        embed.setThumbnail(collection.imageUrl);
      }

      await message.reply({ embeds: [embed] });
    } catch (error) {
      console.error('Collection error:', error);
      await message.reply('❌ Error fetching collection data. Please try again later.');
    }
  }

  private async handleFloor(args: string[], message: Message): Promise<void> {
    if (args.length === 0) {
      await message.reply('❌ Please provide a collection symbol. Usage: `!floor <collection_symbol>`');
      return;
    }

    const symbol = args[0].toUpperCase();

    try {
      const floorPrice = await magicEdenAPI.getFloorPrice(symbol);

      const embed = new EmbedBuilder()
        .setTitle(`💰 Floor Price for ${symbol}`)
        .setDescription(`${floorPrice} SOL`)
        .setColor('#ff9900')
        .setTimestamp();

      await message.reply({ embeds: [embed] });
    } catch (error) {
      console.error('Floor price error:', error);
      await message.reply('❌ Error fetching floor price. Please try again later.');
    }
  }

  private async handleBuy(args: string[], message: Message): Promise<void> {
    if (args.length < 2) {
      await message.reply('❌ Usage: `!buy <nft_mint_address> <price>`');
      return;
    }

    const mintAddress = args[0];
    const price = parseFloat(args[1]);

    if (isNaN(price) || price <= 0) {
      await message.reply('❌ Please provide a valid price in SOL.');
      return;
    }

    await message.reply(`🛒 Attempting to buy NFT ${mintAddress} for ${price} SOL...`);

    try {
      // This would integrate with wallet and Magic Eden API
      const result = await magicEdenAPI.buyNFT(mintAddress, price, message.author.id);

      if (result.success) {
        const embed = new EmbedBuilder()
          .setTitle('✅ Purchase Successful!')
          .setDescription(`Successfully purchased NFT for ${price} SOL`)
          .addFields(
            { name: '🔗 Transaction', value: `[View on Solscan](${result.txUrl})` }
          )
          .setColor('#00ff00')
          .setTimestamp();

        await message.reply({ embeds: [embed] });
      } else {
        await message.reply(`❌ Purchase failed: ${result.error}`);
      }
    } catch (error) {
      console.error('Buy error:', error);
      await message.reply('❌ Error processing purchase. Please try again later.');
    }
  }

  private async handleSell(args: string[], message: Message): Promise<void> {
    if (args.length < 2) {
      await message.reply('❌ Usage: `!sell <nft_mint_address> <price>`');
      return;
    }

    const mintAddress = args[0];
    const price = parseFloat(args[1]);

    if (isNaN(price) || price <= 0) {
      await message.reply('❌ Please provide a valid price in SOL.');
      return;
    }

    await message.reply(`🏷️ Listing NFT ${mintAddress} for ${price} SOL...`);

    try {
      // This would integrate with wallet and Magic Eden API
      const result = await magicEdenAPI.listNFT(mintAddress, price, message.author.id);

      if (result.success) {
        const embed = new EmbedBuilder()
          .setTitle('✅ Listing Created!')
          .setDescription(`NFT listed for ${price} SOL`)
          .addFields(
            { name: '🔗 Listing URL', value: result.listingUrl || 'Check Magic Eden' }
          )
          .setColor('#00ff00')
          .setTimestamp();

        await message.reply({ embeds: [embed] });
      } else {
        await message.reply(`❌ Listing failed: ${result.error}`);
      }
    } catch (error) {
      console.error('Sell error:', error);
      await message.reply('❌ Error creating listing. Please try again later.');
    }
  }

  private async handleListings(args: string[], message: Message): Promise<void> {
    const collection = args[0];

    try {
      const listings = await magicEdenAPI.getListings(collection);

      if (listings.length === 0) {
        await message.reply('❌ No active listings found.');
        return;
      }

      const embed = new EmbedBuilder()
        .setTitle(`📋 Active Listings${collection ? ` for ${collection}` : ''}`)
        .setColor('#0099ff')
        .setTimestamp();

      listings.slice(0, 10).forEach((listing: any) => {
        embed.addFields({
          name: `${listing.name} (${listing.price} SOL)`,
          value: `[View on Magic Eden](${listing.url})`,
          inline: true,
        });
      });

      await message.reply({ embeds: [embed] });
    } catch (error) {
      console.error('Listings error:', error);
      await message.reply('❌ Error fetching listings. Please try again later.');
    }
  }
}
