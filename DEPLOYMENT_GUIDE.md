# 🚀 Deployment Guide - Magic Eden Discord Bot

This guide will help you deploy your Discord bot from development to production.

## 📋 Prerequisites

- **Node.js 18+** installed
- **PostgreSQL database** (local or cloud)
- **Discord Bot Account** created
- **Magic Eden API Key** (optional for enhanced features)
- **Wallet Connect Project ID**

## 🎯 Step-by-Step Deployment

### 1. Discord Bot Setup

1. Go to [Discord Developer Portal](https://discord.com/developers/applications)
2. Click "New Application"
3. Give it a name (e.g., "Magic Eden Bot")
4. Go to "Bot" section
5. Click "Add Bot"
6. Enable these **Privileged Gateway Intents**:
   - ✅ Presence Intent
   - ✅ Server Members Intent
   - ✅ Message Content Intent
7. Copy the **Bot Token** (you'll need this!)

### 2. Invite Bot to Your Server

1. In Discord Developer Portal, go to "OAuth2" → "URL Generator"
2. Select these scopes:
   - ✅ `bot`
   - ✅ `applications.commands`
3. Select these bot permissions:
   - ✅ Send Messages
   - ✅ Embed Links
   - ✅ Read Message History
   - ✅ Add Reactions
   - ✅ Use External Emojis
4. Copy the generated URL and open it in your browser
5. Select your server and authorize

### 3. Database Setup

#### Option A: Local PostgreSQL

```bash
# Install PostgreSQL (if not already installed)
# Windows: Download from postgresql.org
# Mac: brew install postgresql
# Linux: sudo apt-get install postgresql

# Create database
psql -U postgres
CREATE DATABASE magic_eden_bot;
\q
```

#### Option B: Cloud Database (Recommended for Production)

**Supabase (Free tier available):**
1. Go to [supabase.com](https://supabase.com)
2. Create new project
3. Copy the connection string from Settings → Database

**Railway (Easy deployment):**
1. Go to [railway.app](https://railway.app)
2. Create new project → Provision PostgreSQL
3. Copy the DATABASE_URL

**Neon (Serverless Postgres):**
1. Go to [neon.tech](https://neon.tech)
2. Create project
3. Copy connection string

### 4. Environment Configuration

Create a `.env` file in your project root:

```env
# Discord Configuration
DISCORD_BOT_TOKEN=your_bot_token_here
DISCORD_CLIENT_ID=your_application_id_here
DISCORD_GUILD_ID=your_server_id_here

# Magic Eden API
MAGIC_EDEN_API_KEY=your_api_key_or_leave_empty
MAGIC_EDEN_BASE_URL=https://api-mainnet.magiceden.dev/v2

# Wallet Connect
WALLETCONNECT_PROJECT_ID=get_from_walletconnect_cloud
SOLANA_RPC_URL=https://api.mainnet-beta.solana.com
SOLANA_NETWORK=mainnet-beta

# Database (use your connection string)
DATABASE_URL="postgresql://username:password@host:5432/magic_eden_bot?schema=public"

# Optional: Magic SDK
MAGIC_API_KEY=optional_magic_api_key

# Bot Configuration
NODE_ENV=production
LOG_LEVEL=info
```

**Important Notes:**
- For production, use a paid RPC URL (e.g., from QuickNode, Helius, or Alchemy)
- Free RPC endpoints have rate limits and may be unreliable
- Get WalletConnect Project ID from [cloud.walletconnect.com](https://cloud.walletconnect.com)

### 5. Install Dependencies

```bash
npm install
```

### 6. Database Migration

```bash
# Generate Prisma Client
npm run db:generate

# Push schema to database
npm run db:push

# Optional: Open Prisma Studio to verify
npm run db:studio
```

### 7. Build the Project

```bash
npm run build
```

### 8. Start the Bot

#### Development Mode:
```bash
npm run dev
```

#### Production Mode:
```bash
npm start
```

## ☁️ Cloud Deployment Options

### Option 1: Railway (Easiest)

1. **Install Railway CLI:**
   ```bash
   npm install -g @railway/cli
   ```

2. **Login:**
   ```bash
   railway login
   ```

3. **Initialize:**
   ```bash
   railway init
   ```

4. **Add PostgreSQL:**
   ```bash
   railway add postgresql
   ```

5. **Set Environment Variables:**
   ```bash
   railway variables set DISCORD_BOT_TOKEN=your_token
   railway variables set MAGIC_EDEN_API_KEY=your_key
   # ... set all other variables
   ```

6. **Deploy:**
   ```bash
   railway up
   ```

### Option 2: Heroku

1. **Create Heroku app:**
   ```bash
   heroku create magic-eden-discord-bot
   ```

2. **Add PostgreSQL:**
   ```bash
   heroku addons:create heroku-postgresql:mini
   ```

3. **Set environment variables:**
   ```bash
   heroku config:set DISCORD_BOT_TOKEN=your_token
   heroku config:set MAGIC_EDEN_API_KEY=your_key
   # ... set all other variables
   ```

4. **Deploy:**
   ```bash
   git push heroku main
   ```

5. **Scale worker:**
   ```bash
   heroku ps:scale worker=1
   ```

Add a `Procfile`:
```
worker: npm start
```

### Option 3: DigitalOcean App Platform

1. Connect your GitHub repository
2. Select Node.js environment
3. Add PostgreSQL database
4. Configure environment variables
5. Deploy!

### Option 4: VPS (Advanced)

For AWS, Azure, or DigitalOcean Droplets:

1. **SSH into your server:**
   ```bash
   ssh user@your-server-ip
   ```

2. **Install Node.js:**
   ```bash
   curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
   sudo apt-get install -y nodejs
   ```

3. **Install PostgreSQL:**
   ```bash
   sudo apt-get install postgresql postgresql-contrib
   ```

4. **Clone repository:**
   ```bash
   git clone your-repo-url
   cd magic-eden-discord-bot
   ```

5. **Install dependencies:**
   ```bash
   npm install
   ```

6. **Set up PM2 (Process Manager):**
   ```bash
   npm install -g pm2
   pm2 start npm --name "discord-bot" -- start
   pm2 save
   pm2 startup
   ```

7. **Configure nginx (optional, for webhooks):**
   ```bash
   sudo apt-get install nginx
   # Configure reverse proxy if needed
   ```

## 🔒 Security Best Practices

### 1. Environment Variables
- **Never commit** `.env` files
- Use secure key management (AWS Secrets Manager, HashiCorp Vault)
- Rotate API keys regularly

### 2. Database Security
- Use strong passwords
- Enable SSL connections
- Regular backups
- Restrict IP access

### 3. Bot Security
- Implement rate limiting
- Validate all user inputs
- Log suspicious activity
- Monitor error rates

### 4. API Keys
- Use environment-specific keys
- Implement request quotas
- Monitor usage

## 📊 Monitoring & Logging

### Setup Logging

Install logging library:
```bash
npm install winston
```

Create `src/utils/logger.ts`:
```typescript
import winston from 'winston';

export const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.File({ filename: 'error.log', level: 'error' }),
    new winston.transports.File({ filename: 'combined.log' }),
  ],
});

if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: winston.format.simple(),
  }));
}
```

### Monitoring Services

**Free Options:**
- **Uptime Robot** - Monitor bot uptime
- **BetterStack** - Log management
- **Sentry** - Error tracking

**Paid Options:**
- **Datadog** - Full observability
- **New Relic** - APM
- **LogRocket** - Session replay

## 🔄 CI/CD Setup

### GitHub Actions Example

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy Bot

on:
  push:
    branches: [ main ]

jobs:
  deploy:
    runs-on: ubuntu-latest
    
    steps:
    - uses: actions/checkout@v3
    
    - name: Setup Node.js
      uses: actions/setup-node@v3
      with:
        node-version: '18'
    
    - name: Install dependencies
      run: npm ci
    
    - name: Run tests
      run: npm test
    
    - name: Build
      run: npm run build
    
    - name: Deploy to Railway
      run: |
        npm install -g @railway/cli
        railway up
      env:
        RAILWAY_TOKEN: ${{ secrets.RAILWAY_TOKEN }}
```

## 🔧 Maintenance

### Regular Tasks

**Daily:**
- Monitor error logs
- Check bot uptime
- Review rate limit usage

**Weekly:**
- Database cleanup (expired listings)
- Performance analysis
- User feedback review

**Monthly:**
- Security updates
- Dependency updates
- Backup verification

### Update Process

```bash
# Pull latest changes
git pull origin main

# Install dependencies
npm install

# Run database migrations
npm run db:push

# Rebuild
npm run build

# Restart bot
pm2 restart discord-bot
```

## 🐛 Troubleshooting

### Bot Won't Start

**Check:**
1. All environment variables set?
2. Database accessible?
3. Node.js version 18+?
4. Port not already in use?

```bash
# Check logs
pm2 logs discord-bot

# Check status
pm2 status
```

### Database Connection Issues

```bash
# Test connection
psql $DATABASE_URL -c "SELECT 1"

# Check Prisma schema
npm run db:push
```

### Discord Connection Issues

- Verify bot token is correct
- Check privileged intents are enabled
- Ensure bot has proper permissions in server

### Rate Limiting

- Implement caching
- Use better RPC provider
- Add request queuing

## 📈 Scaling

### Horizontal Scaling

For high-traffic bots:

1. **Sharding** (Discord.js built-in):
   ```typescript
   const client = new Client({
     shards: 'auto',
     intents: [...],
   });
   ```

2. **Load Balancing**:
   - Use Redis for shared state
   - Implement message queues (RabbitMQ, Bull)
   - Separate command processing

3. **Database Optimization**:
   - Connection pooling
   - Read replicas
   - Query optimization
   - Caching layer (Redis)

## 🎯 Production Checklist

- [ ] All environment variables configured
- [ ] Database properly set up and migrated
- [ ] Bot invited to server with correct permissions
- [ ] Privileged intents enabled
- [ ] Error logging configured
- [ ] Monitoring set up
- [ ] Backups automated
- [ ] Rate limiting implemented
- [ ] Security review completed
- [ ] Documentation updated
- [ ] Team trained on operations

## 📚 Additional Resources

- [Discord.js Guide](https://discordjs.guide/)
- [Prisma Documentation](https://www.prisma.io/docs)
- [Magic Eden API Docs](https://api.magiceden.dev/)
- [Solana Web3.js Guide](https://docs.solana.com/developing/clients/javascript-api)

---

**Need Help?** Open an issue on GitHub or join our Discord community!

*Happy deploying! 🚀*
