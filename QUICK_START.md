# ⚡ Quick Start - 5 Minutes to Running Bot

> **🏆 Hackathon Prize**: Win a Junior Dev position at Bytes3 + $300 USDC!  
> Deadline: **November 30th, 2025** | Follow & contact [@bytes3_team](https://twitter.com/bytes3_team) to submit

## 🎯 Prerequisites
- Node.js 18+
- PostgreSQL database
- Discord Bot Token

## 🚀 Steps

### 1. Install (1 min)
```bash
npm install
```

### 2. Configure (2 min)

Create `.env` file:
```env
DISCORD_BOT_TOKEN=paste_your_bot_token_here
DISCORD_CLIENT_ID=paste_your_app_id_here
DATABASE_URL="postgresql://user:pass@localhost:5432/dbname"
MAGIC_EDEN_BASE_URL=https://api-mainnet.magiceden.dev/v2
SOLANA_RPC_URL=https://api.mainnet-beta.solana.com
```

**Get Discord Token:**
1. Go to https://discord.com/developers/applications
2. Create New Application
3. Go to "Bot" → Add Bot
4. Copy token
5. Enable "Message Content Intent" under Privileged Gateway Intents

**Invite Bot:**
1. Go to OAuth2 → URL Generator
2. Select: `bot`, `applications.commands`
3. Select permissions: Send Messages, Embed Links, Read Message History
4. Open generated URL

### 3. Database (1 min)
```bash
npm run db:generate
npm run db:push
```

### 4. Run (1 min)
```bash
npm run dev
```

## ✅ Test

In Discord:
```
!help
!profile
```

## 🎉 Done!

Now read:
- `README.md` - Full documentation
- `VIBE_CODING_GUIDE.md` - How to extend
- `HACKATHON_GUIDE.md` - Build cool features

## 🐛 Troubleshooting

**Bot not responding?**
- Check bot token is correct
- Verify "Message Content Intent" is enabled
- Make sure bot is in your server

**Database error?**
- Check PostgreSQL is running
- Verify DATABASE_URL is correct
- Run `npm run db:push` again

**npm install fails?**
- Use Node.js 18 or higher
- Try `npm install --legacy-peer-deps`

## 📚 Next Steps

1. **Read the docs** - Check out all the guides
2. **Explore the code** - See how it works
3. **Build features** - Make it your own!
4. **Deploy it** - Use DEPLOYMENT_GUIDE.md

Happy coding! 🚀
