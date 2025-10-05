import { Message, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { walletManager } from '../../index';

export class WalletCommands {
  async handle(command: string, args: string[], message: Message): Promise<void> {
    switch (command) {
      case 'connect':
        await this.handleConnect(args, message);
        break;

      case 'disconnect':
        await this.handleDisconnect(args, message);
        break;

      case 'wallet':
        await this.handleWalletInfo(args, message);
        break;

      case 'balance':
        await this.handleBalance(args, message);
        break;

      default:
        await message.reply('❓ Wallet command not recognized. Use `!help` for available commands.');
    }
  }

  private async handleConnect(args: string[], message: Message): Promise<void> {
    const userId = message.author.id;

    try {
      // Check if user already has a connected wallet
      const existingWallet = await walletManager.getUserWallet(userId);

      if (existingWallet) {
        await message.reply('❌ You already have a connected wallet. Use `!disconnect` first if you want to connect a different wallet.');
        return;
      }

      // Create connect button
      const connectButton = new ButtonBuilder()
        .setCustomId(`connect_wallet_${userId}`)
        .setLabel('🔗 Connect Wallet')
        .setStyle(ButtonStyle.Primary);

      const row = new ActionRowBuilder<ButtonBuilder>()
        .addComponents(connectButton);

      const embed = new EmbedBuilder()
        .setTitle('🔗 Connect Your Wallet')
        .setDescription('Click the button below to connect your Solana wallet using Wallet Connect.')
        .setColor('#0099ff')
        .addFields(
          { name: 'Supported Wallets', value: '• Phantom\n• Solflare\n• Backpack\n• Any Wallet Connect compatible wallet' },
          { name: 'Note', value: 'Make sure to have your wallet app open and ready to approve the connection.' }
        )
        .setTimestamp();

      await message.reply({
        embeds: [embed],
        components: [row]
      });

      // Set up interaction collector for the button
      const filter = (interaction: any) => interaction.customId === `connect_wallet_${userId}`;
      const collector = message.channel.createMessageComponentCollector({ filter, time: 300000 }); // 5 minutes

      collector.on('collect', async (interaction: any) => {
        if (interaction.user.id !== userId) {
          await interaction.reply({ content: '❌ This button is not for you!', ephemeral: true });
          return;
        }

        await interaction.deferReply({ ephemeral: true });

        try {
          // Generate wallet connect URI
          const walletConnectUri = await walletManager.generateWalletConnectUri(userId);

          await interaction.editReply({
            content: `📱 **Scan this QR code with your wallet app or copy the URI below:**\n\n🔗 \`${walletConnectUri}\`\n\n⏰ This connection request will expire in 5 minutes.`
          });

          // Wait for wallet connection
          const connectionResult = await walletManager.waitForWalletConnection(userId, 300000);

          if (connectionResult.success) {
            await message.channel.send(`✅ <@${userId}>'s wallet connected successfully!\n💳 Address: \`${connectionResult.walletAddress}\``);

            // Update user's wallet info in database
            await walletManager.updateUserWallet(userId, connectionResult.walletAddress);
          } else {
            await interaction.followUp({ content: `❌ Wallet connection failed: ${connectionResult.error}`, ephemeral: true });
          }
        } catch (error) {
          console.error('Wallet connection error:', error);
          await interaction.editReply('❌ Error connecting wallet. Please try again.');
        }

        collector.stop();
      });

      collector.on('end', () => {
        // Button expired
        connectButton.setDisabled(true);
      });

    } catch (error) {
      console.error('Connect command error:', error);
      await message.reply('❌ Error initiating wallet connection. Please try again later.');
    }
  }

  private async handleDisconnect(args: string[], message: Message): Promise<void> {
    const userId = message.author.id;

    try {
      const existingWallet = await walletManager.getUserWallet(userId);

      if (!existingWallet) {
        await message.reply('❌ You don\'t have a connected wallet to disconnect.');
        return;
      }

      await walletManager.disconnectWallet(userId);

      await message.reply('✅ Wallet disconnected successfully!');
    } catch (error) {
      console.error('Disconnect error:', error);
      await message.reply('❌ Error disconnecting wallet. Please try again later.');
    }
  }

  private async handleWalletInfo(args: string[], message: Message): Promise<void> {
    const userId = message.author.id;

    try {
      const walletInfo = await walletManager.getUserWallet(userId);

      if (!walletInfo) {
        await message.reply('❌ No wallet connected. Use `!connect` to connect your wallet.');
        return;
      }

      const embed = new EmbedBuilder()
        .setTitle('💳 Wallet Information')
        .setColor('#0099ff')
        .addFields(
          { name: '📍 Address', value: `\`${walletInfo.address}\`` },
          { name: '🔗 Connected At', value: walletInfo.connectedAt.toLocaleString() },
          { name: '💰 Balance', value: `${walletInfo.balance} SOL` }
        )
        .setTimestamp();

      await message.reply({ embeds: [embed] });
    } catch (error) {
      console.error('Wallet info error:', error);
      await message.reply('❌ Error fetching wallet information. Please try again later.');
    }
  }

  private async handleBalance(args: string[], message: Message): Promise<void> {
    const userId = message.author.id;

    try {
      const walletInfo = await walletManager.getUserWallet(userId);

      if (!walletInfo) {
        await message.reply('❌ No wallet connected. Use `!connect` to connect your wallet.');
        return;
      }

      // Refresh balance from blockchain
      await walletManager.refreshBalance(userId);

      const embed = new EmbedBuilder()
        .setTitle('💰 Wallet Balance')
        .setDescription(`${walletInfo.balance} SOL`)
        .setColor('#00ff00')
        .addFields(
          { name: '📍 Address', value: `\`${walletInfo.address}\`` },
          { name: '🔄 Last Updated', value: new Date().toLocaleString() }
        )
        .setTimestamp();

      await message.reply({ embeds: [embed] });
    } catch (error) {
      console.error('Balance error:', error);
      await message.reply('❌ Error fetching balance. Please try again later.');
    }
  }
}
