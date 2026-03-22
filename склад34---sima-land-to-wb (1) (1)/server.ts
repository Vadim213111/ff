console.log('Server starting...');
import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import cors from 'cors';
import multer from 'multer';
import Database from 'better-sqlite3';
import cron from 'node-cron';
import fs from 'fs';
import xlsx from 'xlsx';
import admin from 'firebase-admin';

import { 
  dbGet, 
  dbAll, 
  dbRun, 
  getSimalandStocksBatch, 
  getSimalandPrices, 
  getSimalandDimensions, 
  getSimalandDataCombined,
  updateWBStocks, 
  updateWBPrices, 
  updateOzonStocks,
  updateOzonPrices,
  calcFinalPrice 
} from './src/services/syncService';

// Initialize Firebase Admin
try {
  console.log('Initializing Firebase Admin...');
  if (admin.apps.length === 0) {
    let projectId = undefined;
    try {
      const configPath = path.join(process.cwd(), 'firebase-applet-config.json');
      if (fs.existsSync(configPath)) {
        const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
        projectId = config.projectId;
        console.log(`Found firebase-applet-config.json, using projectId: ${projectId}`);
      }
    } catch (e) {
      console.warn('Could not read firebase-applet-config.json', e);
    }

    if (process.env.FIREBASE_SERVICE_ACCOUNT) {
      admin.initializeApp({
        credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)),
        projectId: projectId
      });
      console.log('Firebase Admin initialized with service account');
    } else {
      console.log('No FIREBASE_SERVICE_ACCOUNT found, attempting default initialization...');
      admin.initializeApp({ projectId: projectId });
      console.log('Firebase Admin initialized with default credentials');
    }
  } else {
    console.log('Firebase Admin already initialized');
  }
} catch (error) {
  console.error('Firebase Admin initialization error:', error);
  console.log('Continuing without Firebase Admin. Auth middleware will fail.');
}

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

// Auth Middleware
const authMiddleware = async (req: any, res: any, next: any) => {
  if (admin.apps.length === 0) {
    console.error('Firebase Admin not initialized');
    return res.status(500).json({ error: 'Firebase Admin not initialized' });
  }

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    console.warn(`Unauthorized access attempt: No Bearer token found in ${req.method} ${req.url}`);
    return res.status(401).json({ error: 'Unauthorized: No token provided' });
  }

  const token = authHeader.split('Bearer ')[1];
  try {
    const decodedToken = await admin.auth().verifyIdToken(token);
    req.user = decodedToken;
    next();
  } catch (error: any) {
    console.error(`Auth error for ${req.method} ${req.url}:`, error.message);
    res.status(401).json({ error: 'Unauthorized: Invalid token' });
  }
};

const upload = multer({ dest: 'uploads/' });
if (!fs.existsSync('uploads')) {
  fs.mkdirSync('uploads');
}

// Initialize DB
const dbFile = 'sync_bot.db';
let db: Database.Database;
try {
  console.log(`Connecting to database: ${dbFile}...`);
  db = new Database(dbFile);
  console.log('Database connected');
} catch (err) {
  console.error('Failed to connect to database:', err);
  process.exit(1);
}

initDb();
setupCronJobs();

function setupCronJobs() {
  // Auto-sync stocks based on tariff intervals (check every 10 minutes)
  cron.schedule('*/10 * * * *', async () => {
    console.log('Running auto-sync check for stocks...');
    const TARIFF_INTERVALS: Record<string, number> = {
      "Начальный": 360,
      "СТАНДАРТ": 40,
      "ПРО": 20,
      "БИЗНЕС": 10
    };
    
    try {
      const users = await dbAll(db, "SELECT * FROM users WHERE (auto_sync_enabled_wb = 1 OR auto_sync_enabled_ozon = 1)");
      const now = new Date().getTime();
      
      for (const user of users) {
        const wbActive = user.auto_sync_enabled_wb === 1 && user.tariff_wb !== 'БЕСПЛАТНЫЙ' && user.subscription_expires_wb && new Date(user.subscription_expires_wb) > new Date();
        const ozonActive = user.auto_sync_enabled_ozon === 1 && user.tariff_ozon !== 'БЕСПЛАТНЫЙ' && user.subscription_expires_ozon && new Date(user.subscription_expires_ozon) > new Date();

        if (!wbActive && !ozonActive) continue;

        const intervalWb = TARIFF_INTERVALS[user.tariff_wb] || 1440;
        const intervalOzon = TARIFF_INTERVALS[user.tariff_ozon] || 1440;
        
        const lastSyncWb = user.last_sync_wb ? new Date(user.last_sync_wb + 'Z').getTime() : 0;
        const lastSyncOzon = user.last_sync_ozon ? new Date(user.last_sync_ozon + 'Z').getTime() : 0;
        
        const shouldSyncWb = wbActive && (now - lastSyncWb >= intervalWb * 60 * 1000 || !user.last_sync_wb);
        const shouldSyncOzon = ozonActive && (now - lastSyncOzon >= intervalOzon * 60 * 1000 || !user.last_sync_ozon);

        if (!shouldSyncWb && !shouldSyncOzon) continue;

        console.log(`Auto-syncing stocks for user ${user.user_id} (WB: ${shouldSyncWb}, Ozon: ${shouldSyncOzon})`);
        
        const items = await dbAll(db, 'SELECT art, barcode, art_wb, offer_id FROM items WHERE user_id = ? AND is_active = 1', [user.user_id]);
        if (!items.length) continue;
        
        const simalandApiKey = await getSimalandApiKey();
        const arts = items.map(i => i.art);
        const simaData = await getSimalandDataCombined(arts, simalandApiKey);
        
        const wbPayload = [];
        const ozonPayload = [];
        const updates = [];
        
        for (const item of items) {
          const normalizedArt = String(item.art).split('.')[0];
          let stock = simaData[normalizedArt]?.stock || 0;
          
          if (shouldSyncWb && item.barcode) {
            let stockWb = stock;
            if (stockWb <= (user.min_stock_wb || 10)) stockWb = 0;
            else if (stockWb > 34) stockWb = 34;
            wbPayload.push({ sku: String(item.barcode), amount: stockWb });
          }
          
          if (shouldSyncOzon && item.offer_id) {
            let stockOzon = stock;
            if (stockOzon <= (user.min_stock_ozon || 10)) stockOzon = 0;
            else if (stockOzon > 34) stockOzon = 34;
            ozonPayload.push({ offer_id: String(item.offer_id), amount: stockOzon });
          }
          
          updates.push({ art: item.art, sima_stock: stock });
        }
        
        if (wbPayload.length > 0 && user.wb_api_key && user.warehouse_id) {
          await updateWBStocks(wbPayload, user.warehouse_id, user.wb_api_key);
          await dbRun(db, "UPDATE users SET last_sync_wb = datetime('now') WHERE user_id = ?", [user.user_id]);
        }
        if (ozonPayload.length > 0 && user.ozon_client_id && user.ozon_api_key && user.warehouse_id_ozon) {
          await updateOzonStocks(ozonPayload, user.warehouse_id_ozon, user.ozon_client_id, user.ozon_api_key);
          await dbRun(db, "UPDATE users SET last_sync_ozon = datetime('now') WHERE user_id = ?", [user.user_id]);
        }
        
        const updateStmt = db.prepare('UPDATE items SET sima_stock = ? WHERE user_id = ? AND art = ?');
        const syncTransaction = db.transaction((updatesArr) => {
          for (const u of updatesArr) {
            updateStmt.run([u.sima_stock, user.user_id, u.art]);
          }
        });
        syncTransaction(updates);
        
        await dbRun(db, 'INSERT INTO logs (action, status, message) VALUES (?, ?, ?)', ['АВТО-СИНХРОНИЗАЦИЯ', 'SUCCESS', `Остатки обновлены для пользователя ${user.user_id} (WB: ${shouldSyncWb}, Ozon: ${shouldSyncOzon})`]);
      }
    } catch (err: any) {
      console.error('Auto-sync error:', err);
      dbRun(db, 'INSERT INTO logs (action, status, message) VALUES (?, ?, ?)', ['АВТО-СИНХРОНИЗАЦИЯ', 'ERROR', err.message]).catch(console.error);
    }
  });

  // Auto-sync prices every 12 hours
  cron.schedule('0 */12 * * *', async () => {
    console.log('Running auto-sync for prices...');
    try {
      const users = await dbAll(db, "SELECT * FROM users WHERE (auto_sync_enabled_wb = 1 OR auto_sync_enabled_ozon = 1)");
      for (const user of users) {
        const wbActive = user.auto_sync_enabled_wb === 1 && user.tariff_wb !== 'БЕСПЛАТНЫЙ' && user.subscription_expires_wb && new Date(user.subscription_expires_wb) > new Date();
        const ozonActive = user.auto_sync_enabled_ozon === 1 && user.tariff_ozon !== 'БЕСПЛАТНЫЙ' && user.subscription_expires_ozon && new Date(user.subscription_expires_ozon) > new Date();

        if (!wbActive && !ozonActive) continue;

        const items = await dbAll(db, 'SELECT art, barcode, art_wb, offer_id FROM items WHERE user_id = ? AND is_active = 1', [user.user_id]);
        if (!items.length) continue;
        
        const simalandApiKey = await getSimalandApiKey();
        const arts = items.map(i => i.art);
        
        const simaDataWb = wbActive ? await getSimalandDataCombined(arts, simalandApiKey, user.purchase_price_type_wb) : {};
        const simaDataOzon = ozonActive ? await getSimalandDataCombined(arts, simalandApiKey, user.purchase_price_type_ozon) : {};
        
        const wbPayload = [];
        const ozonPayload = [];
        const priceUpdates = [];
        
        for (const item of items) {
          const normalizedArt = String(item.art).split('.')[0];
          const dataWb = simaDataWb[normalizedArt];
          const dataOzon = simaDataOzon[normalizedArt];
          
          const volume = dataWb?.volume || dataOzon?.volume || 1;
          const simaPrice = dataWb?.price || dataOzon?.price || 0;
          if (simaPrice > 0) {
            priceUpdates.push({ art: item.art, price: simaPrice });
          }

          if (wbActive && dataWb?.price != null) {
            const finalPriceWb = calcFinalPrice(dataWb.price, volume, user.markup_fix_wb, user.markup_percent_wb);
            const nmId = item.art_wb || item.barcode;
            if (nmId) {
              wbPayload.push({
                nmID: parseInt(nmId, 10),
                price: finalPriceWb,
                discount: 0
              });
            }
          }

          if (ozonActive && dataOzon?.price != null) {
            const finalPriceOzon = calcFinalPrice(dataOzon.price, volume, user.markup_fix_ozon, user.markup_percent_ozon);
            if (item.offer_id) {
              ozonPayload.push({
                offer_id: String(item.offer_id),
                price: String(finalPriceOzon),
                currency_code: "RUB",
                old_price: "0",
                min_price: "0"
              });
            }
          }
        }
        
        if (wbPayload.length > 0 && user.wb_api_key) {
          await updateWBPrices(wbPayload, user.wb_api_key);
        }
        if (ozonPayload.length > 0 && user.ozon_client_id && user.ozon_api_key) {
          await updateOzonPrices(ozonPayload, user.ozon_client_id, user.ozon_api_key);
        }

        const updatePriceStmt = db.prepare('UPDATE items SET sima_price = ? WHERE user_id = ? AND art = ?');
        const priceTransaction = db.transaction((updatesArr) => {
          for (const p of updatesArr) {
            updatePriceStmt.run([p.price, user.user_id, p.art]);
          }
        });
        priceTransaction(priceUpdates);
        
        if (wbPayload.length > 0 || ozonPayload.length > 0) {
          await dbRun(db, 'INSERT INTO logs (action, status, message) VALUES (?, ?, ?)', ['АВТО-ОБНОВЛЕНИЕ ЦЕН', 'SUCCESS', `Цены обновлены для пользователя ${user.user_id}`]);
        }
      }
    } catch (err: any) {
      console.error('Auto-sync prices error:', err);
      dbRun(db, 'INSERT INTO logs (action, status, message) VALUES (?, ?, ?)', ['АВТО-ОБНОВЛЕНИЕ ЦЕН', 'ERROR', err.message]).catch(console.error);
    }
  });

  // Check subscriptions every day at midnight
  cron.schedule('0 0 * * *', async () => {
    console.log('Checking expired subscriptions...');
    try {
      const users = await dbAll(db, "SELECT * FROM users");
      for (const user of users) {
        const wbExpired = user.tariff_wb !== 'БЕСПЛАТНЫЙ' && user.subscription_expires_wb && new Date(user.subscription_expires_wb) < new Date() && user.stock_reset_done_wb === 0;
        const ozonExpired = user.tariff_ozon !== 'БЕСПЛАТНЫЙ' && user.subscription_expires_ozon && new Date(user.subscription_expires_ozon) < new Date() && user.stock_reset_done_ozon === 0;

        if (!wbExpired && !ozonExpired) continue;

        const items = await dbAll(db, 'SELECT art, barcode, art_wb, offer_id FROM items WHERE user_id = ?', [user.user_id]);
        if (!items.length) continue;
        
        const wbPayload = [];
        const ozonPayload = [];
        for (const item of items) {
          if (wbExpired && item.barcode) {
            wbPayload.push({ sku: String(item.barcode), amount: 0 });
          }
          if (ozonExpired && item.offer_id) {
            ozonPayload.push({ offer_id: String(item.offer_id), amount: 0 });
          }
        }
        
        if (wbPayload.length > 0 && user.wb_api_key && user.warehouse_id) {
          await updateWBStocks(wbPayload, user.warehouse_id, user.wb_api_key);
        }
        if (ozonPayload.length > 0 && user.ozon_client_id && user.ozon_api_key && user.warehouse_id_ozon) {
          await updateOzonStocks(ozonPayload, user.warehouse_id_ozon, user.ozon_client_id, user.ozon_api_key);
        }
        
        if (wbExpired) {
          await dbRun(db, "UPDATE users SET tariff_wb = 'БЕСПЛАТНЫЙ', stock_reset_done_wb = 1 WHERE user_id = ?", [user.user_id]);
        }
        if (ozonExpired) {
          await dbRun(db, "UPDATE users SET tariff_ozon = 'БЕСПЛАТНЫЙ', stock_reset_done_ozon = 1 WHERE user_id = ?", [user.user_id]);
        }
        
        await dbRun(db, 'INSERT INTO logs (action, status, message) VALUES (?, ?, ?)', ['СБРОС ОСТАТКОВ', 'SUCCESS', `Остатки обнулены для пользователя ${user.user_id} (истек тариф WB: ${wbExpired}, Ozon: ${ozonExpired})`]);
      }
    } catch (err: any) {
      console.error('Subscription check error:', err);
    }
  });
}

function initDb() {
  try {
    db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        user_id TEXT PRIMARY KEY,
        tariff_wb TEXT DEFAULT 'БЕСПЛАТНЫЙ',
        tariff_ozon TEXT DEFAULT 'БЕСПЛАТНЫЙ',
        email TEXT,
        wb_api_key TEXT,
        warehouse_id TEXT,
        ozon_client_id TEXT,
        ozon_api_key TEXT,
        warehouse_id_ozon TEXT,
        markup_fix_wb INTEGER DEFAULT 20,
        markup_percent_wb INTEGER DEFAULT 2,
        purchase_price_type_wb TEXT DEFAULT 'обычная',
        min_stock_wb INTEGER DEFAULT 10,
        auto_sync_enabled_wb INTEGER DEFAULT 1,
        markup_fix_ozon INTEGER DEFAULT 20,
        markup_percent_ozon INTEGER DEFAULT 2,
        purchase_price_type_ozon TEXT DEFAULT 'обычная',
        min_stock_ozon INTEGER DEFAULT 10,
        auto_sync_enabled_ozon INTEGER DEFAULT 1,
        subscription_expires_wb TEXT,
        subscription_expires_ozon TEXT,
        last_sync_wb TEXT,
        last_sync_ozon TEXT,
        stock_reset_done_wb INTEGER DEFAULT 0,
        stock_reset_done_ozon INTEGER DEFAULT 0
      );
      CREATE TABLE IF NOT EXISTS items (
        user_id TEXT,
        art TEXT,
        barcode TEXT,
        art_wb TEXT,
        offer_id TEXT,
        last_stock INTEGER DEFAULT 0,
        sima_stock INTEGER DEFAULT 0,
        sima_price REAL DEFAULT 0,
        is_active INTEGER DEFAULT 1,
        UNIQUE(user_id, art)
      );
    `);

    // Migration for UNIQUE constraint if not present
    try {
      const tableInfo = db.prepare("PRAGMA table_info(items)").all();
      const indexInfo = db.prepare("PRAGMA index_list(items)").all();
      const hasUnique = indexInfo.some((idx: any) => idx.unique === 1 && idx.origin === 'u');
      
      if (!hasUnique) {
        console.log("Adding UNIQUE constraint to items table via temporary table...");
        db.exec(`
          CREATE TABLE items_new (
            user_id TEXT,
            art TEXT,
            barcode TEXT,
            art_wb TEXT,
            offer_id TEXT,
            last_stock INTEGER DEFAULT 0,
            sima_stock INTEGER DEFAULT 0,
            sima_price REAL DEFAULT 0,
            is_active INTEGER DEFAULT 1,
            UNIQUE(user_id, art)
          );
          INSERT OR IGNORE INTO items_new SELECT * FROM items;
          DROP TABLE items;
          ALTER TABLE items_new RENAME TO items;
        `);
      }
    } catch (e) {
      console.error("Migration error:", e);
    }

    db.exec(`
      CREATE TABLE IF NOT EXISTS logs (
        user_id TEXT,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
        action TEXT,
        status TEXT,
        message TEXT
      );
      CREATE TABLE IF NOT EXISTS promo_codes (
        code TEXT PRIMARY KEY,
        tariff TEXT,
        platform TEXT DEFAULT 'wb',
        expires_at DATETIME,
        is_used INTEGER DEFAULT 0
      );
      CREATE INDEX IF NOT EXISTS idx_items_user_id ON items(user_id);
      CREATE INDEX IF NOT EXISTS idx_items_art ON items(art);
      CREATE INDEX IF NOT EXISTS idx_items_barcode ON items(barcode);
      CREATE INDEX IF NOT EXISTS idx_items_offer_id ON items(offer_id);
      CREATE INDEX IF NOT EXISTS idx_items_is_active ON items(is_active);
    `);

    try { db.exec("DELETE FROM items WHERE rowid NOT IN (SELECT MIN(rowid) FROM items GROUP BY user_id, art);"); } catch (e) {}
    try { db.exec("CREATE UNIQUE INDEX IF NOT EXISTS idx_items_user_art ON items(user_id, art);"); } catch (e) {}
    
    // Migration: change user_id to TEXT if it was INTEGER
    try {
      const tableInfo = db.prepare("PRAGMA table_info(users)").all();
      const userIdCol = tableInfo.find((c: any) => c.name === 'user_id') as any;
      if (userIdCol && userIdCol.type === 'INTEGER') {
        console.log('Migrating users table user_id to TEXT...');
      }
    } catch (e) {}
    
    // Add columns if they don't exist (for existing DBs)
    try { db.exec("ALTER TABLE users ADD COLUMN ozon_client_id TEXT;"); } catch (e) {}
    try { db.exec("ALTER TABLE users ADD COLUMN ozon_api_key TEXT;"); } catch (e) {}
    try { db.exec("ALTER TABLE users ADD COLUMN warehouse_id_ozon TEXT;"); } catch (e) {}
    try { db.exec("ALTER TABLE items ADD COLUMN offer_id TEXT;"); } catch (e) {}
    try { db.exec("ALTER TABLE items ADD COLUMN sima_stock INTEGER DEFAULT 0;"); } catch (e) {}
    try { db.exec("ALTER TABLE items ADD COLUMN sima_price REAL DEFAULT 0;"); } catch (e) {}
    try { db.exec("ALTER TABLE items ADD COLUMN is_active INTEGER DEFAULT 1;"); } catch (e) {}
    
    // New platform-specific settings
    try { db.exec("ALTER TABLE users ADD COLUMN markup_fix_wb INTEGER DEFAULT 20;"); } catch (e) {}
    try { db.exec("ALTER TABLE users ADD COLUMN markup_percent_wb INTEGER DEFAULT 2;"); } catch (e) {}
    try { db.exec("ALTER TABLE users ADD COLUMN purchase_price_type_wb TEXT DEFAULT 'обычная';"); } catch (e) {}
    try { db.exec("ALTER TABLE users ADD COLUMN min_stock_wb INTEGER DEFAULT 10;"); } catch (e) {}
    try { db.exec("ALTER TABLE users ADD COLUMN auto_sync_enabled_wb INTEGER DEFAULT 1;"); } catch (e) {}
    
    try { db.exec("ALTER TABLE users ADD COLUMN markup_fix_ozon INTEGER DEFAULT 20;"); } catch (e) {}
    try { db.exec("ALTER TABLE users ADD COLUMN markup_percent_ozon INTEGER DEFAULT 2;"); } catch (e) {}
    try { db.exec("ALTER TABLE users ADD COLUMN purchase_price_type_ozon TEXT DEFAULT 'обычная';"); } catch (e) {}
    try { db.exec("ALTER TABLE users ADD COLUMN min_stock_ozon INTEGER DEFAULT 10;"); } catch (e) {}
    try { db.exec("ALTER TABLE users ADD COLUMN auto_sync_enabled_ozon INTEGER DEFAULT 1;"); } catch (e) {}
    
    try { db.exec("ALTER TABLE users ADD COLUMN tariff_wb TEXT DEFAULT 'БЕСПЛАТНЫЙ';"); } catch (e) {}
    try { db.exec("ALTER TABLE users ADD COLUMN tariff_ozon TEXT DEFAULT 'БЕСПЛАТНЫЙ';"); } catch (e) {}
    try { db.exec("ALTER TABLE users ADD COLUMN subscription_expires_wb TEXT;"); } catch (e) {}
    try { db.exec("ALTER TABLE users ADD COLUMN subscription_expires_ozon TEXT;"); } catch (e) {}
    try { db.exec("ALTER TABLE users ADD COLUMN stock_reset_done_wb INTEGER DEFAULT 0;"); } catch (e) {}
    try { db.exec("ALTER TABLE users ADD COLUMN stock_reset_done_ozon INTEGER DEFAULT 0;"); } catch (e) {}
    try { db.exec("ALTER TABLE users ADD COLUMN last_sync_wb TEXT;"); } catch (e) {}
    try { db.exec("ALTER TABLE users ADD COLUMN last_sync_ozon TEXT;"); } catch (e) {}
    
    try { db.exec("ALTER TABLE promo_codes ADD COLUMN platform TEXT DEFAULT 'wb';"); } catch (e) {}
    
    try { db.exec("CREATE TABLE IF NOT EXISTS global_settings (key TEXT PRIMARY KEY, value TEXT);"); } catch (e) {}
    
    console.log('Database schema initialized successfully');
  } catch (err) {
    console.error('Database initialization error:', err);
  }
}

async function getOrCreateUser(userId: string, email?: string) {
  let user = await dbGet(db, 'SELECT * FROM users WHERE user_id = ?', [userId]);
  if (!user) {
    await dbRun(db, 'INSERT INTO users (user_id, tariff_wb, tariff_ozon, email) VALUES (?, ?, ?, ?)', [userId, 'БЕСПЛАТНЫЙ', 'БЕСПЛАТНЫЙ', email || null]);
    user = await dbGet(db, 'SELECT * FROM users WHERE user_id = ?', [userId]);
  } else if (email && user.email !== email) {
    await dbRun(db, 'UPDATE users SET email = ? WHERE user_id = ?', [email, userId]);
    user.email = email;
  }
  return user;
}

async function getSimalandApiKey() {
  try {
    const row = await dbGet(db, "SELECT value FROM global_settings WHERE key = 'SIMALAND_API_KEY'");
    if (row && row.value) return row.value;
  } catch (e) {}
  return process.env.SIMALAND_API_KEY;
}

// API Routes

const isAdmin = (req: any, res: any, next: any) => {
  if (req.user && req.user.email === 'xxoxc1122@gmail.com') {
    next();
  } else {
    res.status(403).json({ error: 'Forbidden: Admin access required' });
  }
};

app.get('/api/admin/stats', authMiddleware, isAdmin, async (req: any, res) => {
  try {
    const totalUsers = (await dbGet(db, 'SELECT COUNT(*) as count FROM users')).count;
    const totalItems = (await dbGet(db, 'SELECT COUNT(*) as count FROM items')).count;
    const activePromos = (await dbGet(db, 'SELECT COUNT(*) as count FROM promo_codes WHERE is_used = 0')).count;
    const usedPromos = (await dbGet(db, 'SELECT COUNT(*) as count FROM promo_codes WHERE is_used = 1')).count;
    
    res.json({ totalUsers, totalItems, activePromos, usedPromos });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/admin/users', authMiddleware, isAdmin, async (req: any, res) => {
  try {
    const users = await dbAll(db, 'SELECT user_id, email, tariff_wb, tariff_ozon, subscription_expires_wb, subscription_expires_ozon, last_sync_wb, last_sync_ozon, auto_sync_enabled_wb, auto_sync_enabled_ozon FROM users');
    
    const itemCounts = await dbAll(db, 'SELECT user_id, COUNT(*) as count FROM items GROUP BY user_id');
    const countMap = itemCounts.reduce((acc: any, row: any) => {
      acc[row.user_id] = row.count;
      return acc;
    }, {});

    const enrichedUsers = users.map(u => ({
      ...u,
      email: u.email || 'unknown',
      itemsCount: countMap[u.user_id] || 0
    }));

    res.json(enrichedUsers);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/admin/promo', authMiddleware, isAdmin, async (req: any, res) => {
  try {
    const { tariff, days, platform } = req.body;
    if (!tariff || !days) return res.status(400).json({ error: 'Missing tariff or days' });
    
    const code = Math.random().toString(36).substring(2, 10).toUpperCase();
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + parseInt(days, 10));
    const expiresAtStr = expiresAt.toISOString().replace('T', ' ').substring(0, 19);

    await dbRun(db, 'INSERT INTO promo_codes (code, tariff, platform, expires_at) VALUES (?, ?, ?, ?)', [code, tariff, platform || 'wb', expiresAtStr]);
    
    res.json({ code, tariff, platform: platform || 'wb', expiresAt: expiresAtStr });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/admin/promos', authMiddleware, isAdmin, async (req: any, res) => {
  try {
    const promos = await dbAll(db, 'SELECT * FROM promo_codes ORDER BY expires_at DESC');
    res.json(promos);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/admin/settings', authMiddleware, isAdmin, async (req: any, res) => {
  try {
    const row = await dbGet(db, "SELECT value FROM global_settings WHERE key = 'SIMALAND_API_KEY'");
    res.json({ simalandApiKey: row ? row.value : '' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/admin/settings', authMiddleware, isAdmin, async (req: any, res) => {
  try {
    const { simalandApiKey } = req.body;
    await dbRun(db, "INSERT INTO global_settings (key, value) VALUES ('SIMALAND_API_KEY', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", [simalandApiKey]);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/admin/test-simaland', authMiddleware, isAdmin, async (req: any, res) => {
  try {
    const { simalandApiKey } = req.body;
    if (!simalandApiKey) return res.status(400).json({ error: 'API ключ не указан' });

    // Test with a known item or just a general API call
    const url = 'https://www.sima-land.ru/api/v3/item/?limit=1';
    const response = await fetch(url, {
      headers: { 'x-api-key': simalandApiKey, 'Accept': 'application/json' }
    });

    if (response.ok) {
      res.json({ success: true });
    } else {
      const text = await response.text();
      res.status(response.status).json({ error: `Ошибка API Sima-Land (${response.status}): ${text.substring(0, 100)}` });
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/dashboard', authMiddleware, async (req: any, res) => {
  const userId = req.user.uid;
  const { platform } = req.query;
  try {
    const user = await getOrCreateUser(userId, req.user?.email || req.user?.uid);
    
    let totalQuery = 'SELECT COUNT(*) as total FROM items WHERE user_id = ?';
    let stockQuery = 'SELECT COUNT(*) as withStock FROM items WHERE user_id = ? AND last_stock > 0';
    const params = [userId];

    if (platform === 'wb') {
      totalQuery += ' AND barcode IS NOT NULL';
      stockQuery += ' AND barcode IS NOT NULL';
    } else if (platform === 'ozon') {
      totalQuery += ' AND offer_id IS NOT NULL';
      stockQuery += ' AND offer_id IS NOT NULL';
    }

    const totalRow = await dbGet(db, totalQuery, params);
    const stockRow = await dbGet(db, stockQuery, params);
    
    const wbTotalRow = await dbGet(db, 'SELECT COUNT(*) as total FROM items WHERE user_id = ? AND barcode IS NOT NULL', [userId]);
    const ozonTotalRow = await dbGet(db, 'SELECT COUNT(*) as total FROM items WHERE user_id = ? AND offer_id IS NOT NULL', [userId]);

    res.json({
      user: user || {},
      stats: {
        totalItems: totalRow?.total || 0,
        withStock: stockRow?.withStock || 0,
        outOfStock: (totalRow?.total || 0) - (stockRow?.withStock || 0),
        wbItems: wbTotalRow?.total || 0,
        ozonItems: ozonTotalRow?.total || 0
      }
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/items', authMiddleware, async (req: any, res) => {
  const userId = req.user.uid;
  const { platform, page = 1, limit = 50, search = '', filter = 'all', minPrice, maxPrice, minStock, maxStock } = req.query;
  const offset = (Number(page) - 1) * Number(limit);
  
  try {
    let baseQuery = 'FROM items WHERE user_id = ?';
    const params: any[] = [userId];
    
    if (platform === 'wb') {
      baseQuery += ' AND barcode IS NOT NULL';
    } else if (platform === 'ozon') {
      baseQuery += ' AND offer_id IS NOT NULL';
    }
    
    if (search) {
      baseQuery += ' AND (art LIKE ? OR barcode LIKE ? OR offer_id LIKE ?)';
      const searchParam = `%${search}%`;
      params.push(searchParam, searchParam, searchParam);
    }
    
    if (filter === 'active') baseQuery += ' AND is_active = 1';
    else if (filter === 'inactive') baseQuery += ' AND is_active = 0';
    else if (filter === 'stock') baseQuery += ' AND sima_stock > 0';
    else if (filter === 'nostock') baseQuery += ' AND sima_stock = 0';
    
    if (minPrice) { baseQuery += ' AND sima_price >= ?'; params.push(Number(minPrice)); }
    if (maxPrice) { baseQuery += ' AND sima_price <= ?'; params.push(Number(maxPrice)); }
    if (minStock) { baseQuery += ' AND sima_stock >= ?'; params.push(Number(minStock)); }
    if (maxStock) { baseQuery += ' AND sima_stock <= ?'; params.push(Number(maxStock)); }

    const countRow = await dbGet(db, `SELECT COUNT(*) as total ${baseQuery}`, params);
    const rows = await dbAll(db, `SELECT * ${baseQuery} ORDER BY art ASC LIMIT ? OFFSET ?`, [...params, Number(limit), offset]);
    
    res.json({
      items: rows,
      total: countRow.total,
      page: Number(page),
      totalPages: Math.ceil(countRow.total / Number(limit))
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/items/:art', authMiddleware, async (req: any, res) => {
  const userId = req.user.uid;
  const { art } = req.params;
  console.log(`Attempting to delete item: user=${userId}, art=${art}`);
  try {
    const result = db.prepare('DELETE FROM items WHERE user_id = ? AND art = ?').run([userId, String(art)]);
    console.log(`Delete result for ${art}:`, result);
    if (result.changes > 0) {
      res.json({ success: true });
    } else {
      res.status(404).json({ error: 'Товар не найден' });
    }
  } catch (err: any) {
    console.error(`Delete error for ${art}:`, err);
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/items/:art/toggle', authMiddleware, async (req: any, res) => {
  const userId = req.user.uid;
  const { art } = req.params;
  try {
    await dbRun(db, 'UPDATE items SET is_active = 1 - is_active WHERE user_id = ? AND art = ?', [userId, art]);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/settings', authMiddleware, async (req: any, res) => {
  const userId = req.user.uid;
  try {
    const user = await getOrCreateUser(userId, req.user?.email || req.user?.uid);
    res.json(user || {});
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/settings', authMiddleware, async (req: any, res) => {
  const userId = req.user.uid;
  const { 
    wb_api_key, warehouse_id, 
    ozon_client_id, ozon_api_key, warehouse_id_ozon,
    markup_fix_wb, markup_percent_wb, purchase_price_type_wb, min_stock_wb, auto_sync_enabled_wb,
    markup_fix_ozon, markup_percent_ozon, purchase_price_type_ozon, min_stock_ozon, auto_sync_enabled_ozon
  } = req.body;
  
  try {
    await getOrCreateUser(userId, req.user?.email || req.user?.uid);
    await dbRun(db, `
      UPDATE users SET 
        wb_api_key = COALESCE(?, wb_api_key),
        warehouse_id = COALESCE(?, warehouse_id),
        ozon_client_id = COALESCE(?, ozon_client_id),
        ozon_api_key = COALESCE(?, ozon_api_key),
        warehouse_id_ozon = COALESCE(?, warehouse_id_ozon),
        markup_fix_wb = COALESCE(?, markup_fix_wb),
        markup_percent_wb = COALESCE(?, markup_percent_wb),
        purchase_price_type_wb = COALESCE(?, purchase_price_type_wb),
        min_stock_wb = COALESCE(?, min_stock_wb),
        auto_sync_enabled_wb = COALESCE(?, auto_sync_enabled_wb),
        markup_fix_ozon = COALESCE(?, markup_fix_ozon),
        markup_percent_ozon = COALESCE(?, markup_percent_ozon),
        purchase_price_type_ozon = COALESCE(?, purchase_price_type_ozon),
        min_stock_ozon = COALESCE(?, min_stock_ozon),
        auto_sync_enabled_ozon = COALESCE(?, auto_sync_enabled_ozon)
      WHERE user_id = ?
    `, [
      wb_api_key, warehouse_id, 
      ozon_client_id, ozon_api_key, warehouse_id_ozon,
      markup_fix_wb, markup_percent_wb, purchase_price_type_wb, min_stock_wb, auto_sync_enabled_wb,
      markup_fix_ozon, markup_percent_ozon, purchase_price_type_ozon, min_stock_ozon, auto_sync_enabled_ozon,
      userId
    ]);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/logs', authMiddleware, async (req: any, res) => {
  const userId = req.user.uid;
  try {
    const rows = await dbAll(db, 'SELECT * FROM logs WHERE user_id = ? ORDER BY timestamp DESC LIMIT 50', [userId]);
    res.json(rows);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/promo/activate', authMiddleware, async (req: any, res) => {
  const { code, platform } = req.body;
  const userId = req.user.uid;
  
  if (!platform || (platform !== 'wb' && platform !== 'ozon')) {
    return res.status(400).json({ error: 'Не указана площадка (wb или ozon)' });
  }
  
  try {
    const promo = await dbGet(db, 'SELECT * FROM promo_codes WHERE code = ?', [code.toUpperCase()]);
    if (!promo) return res.status(400).json({ error: 'Промокод не найден' });
    if (promo.is_used) return res.status(400).json({ error: 'Промокод уже использован' });
    if (new Date(promo.expires_at) < new Date()) return res.status(400).json({ error: 'Промокод просрочен' });
    
    await getOrCreateUser(userId, req.user?.email || req.user?.uid);
    
    const tariffCol = platform === 'wb' ? 'tariff_wb' : 'tariff_ozon';
    const expiresCol = platform === 'wb' ? 'subscription_expires_wb' : 'subscription_expires_ozon';
    const resetCol = platform === 'wb' ? 'stock_reset_done_wb' : 'stock_reset_done_ozon';

    const transaction = db.transaction(() => {
      db.prepare(`UPDATE users SET ${tariffCol} = ?, ${expiresCol} = ?, ${resetCol} = 0 WHERE user_id = ?`)
        .run([promo.tariff, promo.expires_at, userId]);
      db.prepare('UPDATE promo_codes SET is_used = 1 WHERE code = ?')
        .run([promo.code]);
    });
    transaction();
    
    res.json({ success: true, tariff: promo.tariff, expires_at: promo.expires_at, platform });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Sync endpoints
app.post('/api/sync/stocks', authMiddleware, async (req: any, res) => {
  const userId = req.user.uid;
  try {
    const user = await getOrCreateUser(userId, req.user?.email || req.user?.uid);
    if (!user || !user.wb_api_key || !user.warehouse_id) {
      return res.status(400).json({ error: 'Не настроен API-ключ WB или ID склада' });
    }

    const items = await dbAll(db, 'SELECT art, barcode, art_wb FROM items WHERE user_id = ? AND is_active = 1', [userId]);
    if (!items.length) return res.status(400).json({ error: 'Нет активных товаров для синхронизации' });

    const simalandApiKey = await getSimalandApiKey();
    const arts = items.map(i => i.art);
    const simaData = await getSimalandDataCombined(arts, simalandApiKey);

    const wbPayload = [];
    const updates = [];

    for (const item of items) {
      const normalizedArt = String(item.art).split('.')[0];
      let stock = simaData[normalizedArt]?.stock || 0;
      if (stock <= (user.min_stock_wb || 10)) stock = 0;
      else if (stock > 34) stock = 34;

      if (item.barcode) {
        wbPayload.push({ sku: String(item.barcode), amount: stock });
      }
      updates.push({ art: item.art, stock, sima_stock: stock });
    }

    if (wbPayload.length > 0) {
      await updateWBStocks(wbPayload, user.warehouse_id, user.wb_api_key);
    }

    const updateStmt = db.prepare('UPDATE items SET last_stock = ?, sima_stock = ? WHERE user_id = ? AND art = ?');
    const syncTransaction = db.transaction((updatesArr) => {
      for (const u of updatesArr) {
        updateStmt.run([u.stock, u.sima_stock, userId, u.art]);
      }
    });
    syncTransaction(updates);

    await dbRun(db, "UPDATE users SET last_sync = datetime('now') WHERE user_id = ?", [userId]);
    await dbRun(db, 'INSERT INTO logs (user_id, action, status, message) VALUES (?, ?, ?, ?)', [userId, 'РУЧНАЯ СИНХРОНИЗАЦИЯ', 'SUCCESS', `Остатки успешно обновлены для ${wbPayload.length} товаров`]);

    res.json({ success: true, message: `Остатки успешно обновлены (${wbPayload.length} шт)` });
  } catch (err: any) {
    await dbRun(db, 'INSERT INTO logs (user_id, action, status, message) VALUES (?, ?, ?, ?)', [userId, 'РУЧНАЯ СИНХРОНИЗАЦИЯ', 'ERROR', err.message]);
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/sync/prices', authMiddleware, async (req: any, res) => {
  const userId = req.user.uid;
  try {
    const user = await getOrCreateUser(userId, req.user?.email || req.user?.uid);
    if (!user || !user.wb_api_key) {
      return res.status(400).json({ error: 'Не настроен API-ключ WB' });
    }

    const items = await dbAll(db, 'SELECT art, barcode, art_wb FROM items WHERE user_id = ? AND is_active = 1', [userId]);
    if (!items.length) return res.status(400).json({ error: 'Нет активных товаров для синхронизации' });

    const simalandApiKey = await getSimalandApiKey();
    const arts = items.map(i => i.art);

    const simaData = await getSimalandDataCombined(arts, simalandApiKey, user.purchase_price_type_wb);

    const wbPayload = [];
    const priceUpdates = [];

    for (const item of items) {
      const normalizedArt = String(item.art).split('.')[0];
      const itemData = simaData[normalizedArt];
      if (!itemData || itemData.price == null) continue;

      priceUpdates.push({ art: item.art, price: itemData.price });
      const volume = itemData.volume || 1;
      const finalPrice = calcFinalPrice(itemData.price, volume, user.markup_fix_wb, user.markup_percent_wb);

      const nmId = item.art_wb || item.barcode;
      if (nmId) {
        wbPayload.push({
          nmID: parseInt(nmId, 10),
          price: finalPrice,
          discount: 0
        });
      }
    }

    if (wbPayload.length === 0) {
      throw new Error('Нет валидных данных для отправки цен на WB');
    }

    await updateWBPrices(wbPayload, user.wb_api_key);

    const updatePriceStmt = db.prepare('UPDATE items SET sima_price = ? WHERE user_id = ? AND art = ?');
    const priceTransaction = db.transaction((updatesArr) => {
      for (const p of updatesArr) {
        updatePriceStmt.run([p.price, userId, p.art]);
      }
    });
    priceTransaction(priceUpdates);

    await dbRun(db, 'INSERT INTO logs (user_id, action, status, message) VALUES (?, ?, ?, ?)', [userId, 'ОБНОВЛЕНИЕ ЦЕН', 'SUCCESS', `Цены успешно обновлены для ${wbPayload.length} товаров`]);

    res.json({ success: true, message: `Цены успешно обновлены (${wbPayload.length} шт)` });
  } catch (err: any) {
    await dbRun(db, 'INSERT INTO logs (user_id, action, status, message) VALUES (?, ?, ?, ?)', [userId, 'ОБНОВЛЕНИЕ ЦЕН', 'ERROR', err.message]);
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/sync/ozon/stocks', authMiddleware, async (req: any, res) => {
  const userId = req.user.uid;
  try {
    const user = await getOrCreateUser(userId, req.user?.email || req.user?.uid);
    if (!user || !user.ozon_client_id || !user.ozon_api_key || !user.warehouse_id_ozon) {
      return res.status(400).json({ error: 'Не настроены API-ключи Ozon или ID склада' });
    }

    const items = await dbAll(db, 'SELECT art, offer_id FROM items WHERE user_id = ? AND offer_id IS NOT NULL AND is_active = 1', [userId]);
    if (!items.length) return res.status(400).json({ error: 'Нет активных товаров с offer_id для синхронизации' });

    const simalandApiKey = await getSimalandApiKey();
    const arts = items.map(i => i.art);
    const simaData = await getSimalandDataCombined(arts, simalandApiKey);

    const ozonPayload = [];
    const updates = [];

    for (const item of items) {
      const normalizedArt = String(item.art).split('.')[0];
      let stock = simaData[normalizedArt]?.stock || 0;
      if (stock <= (user.min_stock_ozon || 10)) stock = 0;
      else if (stock > 34) stock = 34;

      ozonPayload.push({ offer_id: String(item.offer_id), amount: stock });
      updates.push({ art: item.art, stock, sima_stock: stock });
    }

    if (ozonPayload.length > 0) {
      await updateOzonStocks(ozonPayload, user.warehouse_id_ozon, user.ozon_client_id, user.ozon_api_key);
    }

    const updateOzonStmt = db.prepare('UPDATE items SET last_stock = ?, sima_stock = ? WHERE user_id = ? AND art = ?');
    const ozonTransaction = db.transaction((updatesArr) => {
      for (const u of updatesArr) {
        updateOzonStmt.run([u.stock, u.sima_stock, userId, u.art]);
      }
    });
    ozonTransaction(updates);

    await dbRun(db, "UPDATE users SET last_sync = datetime('now') WHERE user_id = ?", [userId]);
    await dbRun(db, 'INSERT INTO logs (user_id, action, status, message) VALUES (?, ?, ?, ?)', [userId, 'РУЧНАЯ СИНХРОНИЗАЦИЯ OZON', 'SUCCESS', `Остатки успешно обновлены для ${ozonPayload.length} товаров`]);

    res.json({ success: true, message: `Остатки Ozon успешно обновлены (${ozonPayload.length} шт)` });
  } catch (err: any) {
    await dbRun(db, 'INSERT INTO logs (user_id, action, status, message) VALUES (?, ?, ?, ?)', [userId, 'РУЧНАЯ СИНХРОНИЗАЦИЯ OZON', 'ERROR', err.message]);
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/sync/ozon/prices', authMiddleware, async (req: any, res) => {
  const userId = req.user.uid;
  try {
    const user = await getOrCreateUser(userId, req.user?.email || req.user?.uid);
    if (!user || !user.ozon_client_id || !user.ozon_api_key) {
      return res.status(400).json({ error: 'Не настроены API-ключи Ozon' });
    }

    const items = await dbAll(db, 'SELECT art, offer_id FROM items WHERE user_id = ? AND offer_id IS NOT NULL', [userId]);
    if (!items.length) return res.status(400).json({ error: 'Нет товаров с offer_id для синхронизации' });

    const simalandApiKey = await getSimalandApiKey();
    const arts = items.map(i => i.art);

    const simaData = await getSimalandDataCombined(arts, simalandApiKey, user.purchase_price_type_ozon);

    const ozonPayload = [];

    for (const item of items) {
      const normalizedArt = String(item.art).split('.')[0];
      const itemData = simaData[normalizedArt];
      if (!itemData || itemData.price == null) continue;

      const volume = itemData.volume || 1;
      const finalPrice = calcFinalPrice(itemData.price, volume, user.markup_fix_ozon, user.markup_percent_ozon);

      ozonPayload.push({
        offer_id: String(item.offer_id),
        price: String(finalPrice),
        currency_code: "RUB",
        old_price: "0",
        min_price: "0"
      });
    }

    if (ozonPayload.length === 0) {
      throw new Error('Нет валидных данных для отправки цен на Ozon');
    }

    await updateOzonPrices(ozonPayload, user.ozon_client_id, user.ozon_api_key);

    const updatePriceStmt = db.prepare('UPDATE items SET sima_price = ? WHERE user_id = ? AND art = ?');
    const priceTransaction = db.transaction((updatesArr) => {
      for (const p of updatesArr) {
        updatePriceStmt.run([p.price, userId, p.art]);
      }
    });
    // Collect price updates for Ozon
    const ozonPriceUpdates = items.map(item => {
      const normalizedArt = String(item.art).split('.')[0];
      return { art: item.art, price: simaData[normalizedArt]?.price };
    }).filter(p => p.price != null);
    priceTransaction(ozonPriceUpdates);

    await dbRun(db, 'INSERT INTO logs (user_id, action, status, message) VALUES (?, ?, ?, ?)', [userId, 'ОБНОВЛЕНИЕ ЦЕН OZON', 'SUCCESS', `Цены успешно обновлены для ${ozonPayload.length} товаров`]);

    res.json({ success: true, message: `Цены Ozon успешно обновлены (${ozonPayload.length} шт)` });
  } catch (err: any) {
    await dbRun(db, 'INSERT INTO logs (user_id, action, status, message) VALUES (?, ?, ?, ?)', [userId, 'ОБНОВЛЕНИЕ ЦЕН OZON', 'ERROR', err.message]);
    res.status(500).json({ error: err.message });
  }
});

// File upload
app.post('/api/files/upload', authMiddleware, upload.single('file'), async (req: any, res) => {
  if (!req.file) return res.status(400).json({ error: 'Файл не загружен' });
  
  const { platform } = req.query;
  if (!platform) {
    if (req.file.path) fs.unlinkSync(req.file.path);
    return res.status(400).json({ error: 'Не указана площадка' });
  }

  const userId = req.user.uid;
  try {
    let workbook;
    try {
      workbook = xlsx.readFile(req.file.path);
    } catch (e: any) {
      throw new Error(`Ошибка чтения Excel файла: ${e.message}`);
    }

    const sheetName = workbook.SheetNames[0];
    if (!sheetName) throw new Error('Excel файл пуст (нет листов)');

    const worksheet = workbook.Sheets[sheetName];
    const rawData = xlsx.utils.sheet_to_json(worksheet);
    
    if (!Array.isArray(rawData) || rawData.length === 0) {
      throw new Error('В файле не найдено данных для импорта');
    }

    // Normalize keys to lowercase and handle common variations (Cyrillic and English)
    const data = rawData.map((row: any) => {
      const newRow: any = {};
      Object.keys(row).forEach(key => {
        const lowerKey = key.toLowerCase().trim();
        if (lowerKey === 'art' || lowerKey === 'артикул') newRow.art = row[key];
        else if (lowerKey === 'barcode' || lowerKey === 'баркод' || lowerKey === 'штрихкод') newRow.barcode = row[key];
        else if (lowerKey === 'art_wb' || lowerKey === 'артикул wb') newRow.art_wb = row[key];
        else if (lowerKey === 'offer_id' || lowerKey === 'offer id' || lowerKey === 'артикул ozon') newRow.offer_id = row[key];
        else newRow[key] = row[key];
      });
      return newRow;
    });

    // Validate data structure
    const firstRow: any = data[0];
    if (!firstRow.art || (!firstRow.barcode && !firstRow.offer_id && !firstRow.art_wb)) {
      throw new Error('Неверный формат файла. Обязательные колонки: art (Артикул) и barcode (Баркод) для WB, или offer_id (Артикул Ozon) для Ozon.');
    }

    await getOrCreateUser(userId, req.user?.email || req.user?.uid);
    
    const transaction = db.transaction(() => {
      // Platform-specific replacement
      if (platform === 'wb') {
        db.prepare('UPDATE items SET barcode = NULL, art_wb = NULL WHERE user_id = ?').run([userId]);
      } else if (platform === 'ozon') {
        db.prepare('UPDATE items SET offer_id = NULL WHERE user_id = ?').run([userId]);
      }
      
      // Cleanup items that have no identifiers left
      db.prepare('DELETE FROM items WHERE user_id = ? AND barcode IS NULL AND offer_id IS NULL AND art_wb IS NULL').run([userId]);
      
      const stmt = db.prepare(`
        INSERT INTO items (user_id, art, barcode, art_wb, offer_id) 
        VALUES (?, ?, ?, ?, ?)
        ON CONFLICT(user_id, art) DO UPDATE SET
          barcode = CASE WHEN ? = 'wb' THEN excluded.barcode ELSE items.barcode END,
          art_wb = CASE WHEN ? = 'wb' THEN excluded.art_wb ELSE items.art_wb END,
          offer_id = CASE WHEN ? = 'ozon' THEN excluded.offer_id ELSE items.offer_id END
      `);
      
      let count = 0;
      data.forEach((row: any) => {
        if (row.art && (row.barcode || row.offer_id || row.art_wb)) {
          const art = String(row.art).split('.')[0];
          const barcode = row.barcode ? String(row.barcode).split('.')[0] : null;
          const art_wb = row.art_wb ? String(row.art_wb).split('.')[0] : null;
          const offer_id = row.offer_id ? String(row.offer_id) : null;

          stmt.run([
            userId, 
            art, 
            barcode, 
            art_wb,
            offer_id,
            platform,
            platform,
            platform
          ]);
          count++;
        }
      });
      return count;
    });
    
    const count = transaction();
    fs.unlinkSync(req.file.path); // Clean up
    
    // Fetch initial Sima-Land data for these items in background
    (async () => {
      try {
        const simalandApiKey = await getSimalandApiKey();
        const user = await getOrCreateUser(userId);
        const items = await dbAll(db, 'SELECT art FROM items WHERE user_id = ?', [userId]);
        const arts = items.map(i => i.art);
        
        if (arts.length > 0) {
          const simaData = await getSimalandDataCombined(arts, simalandApiKey, user.purchase_price_type_wb || 'обычная');
          
          const updateStmt = db.prepare('UPDATE items SET sima_stock = ?, sima_price = ? WHERE user_id = ? AND art = ?');
          const uploadTransaction = db.transaction((artsArr) => {
            for (const art of artsArr) {
              const data = simaData[art];
              const stock = data?.stock || 0;
              const price = data?.price || 0;
              updateStmt.run([stock, price, userId, art]);
            }
          });
          uploadTransaction(arts);
          
          console.log(`Initial Sima-Land data fetched for ${arts.length} items for user ${userId}`);
        }
      } catch (e) {
        console.error('Error fetching initial Sima-Land data after upload:', e);
      }
    })();
    
    res.json({ success: true, count });
  } catch (err: any) {
    if (req.file && req.file.path && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    console.error('Upload error:', err);
    res.status(500).json({ error: err.message || 'Ошибка при обработке файла' });
  }
});

app.get('/api/files/download', authMiddleware, async (req: any, res) => {
  const userId = req.user.uid;
  const { platform } = req.query;
  try {
    let query = 'SELECT art, barcode, art_wb, offer_id, last_stock FROM items WHERE user_id = ?';
    const params = [userId];

    if (platform === 'wb') {
      query += ' AND barcode IS NOT NULL';
    } else if (platform === 'ozon') {
      query += ' AND offer_id IS NOT NULL';
    }

    const rows = await dbAll(db, query, params);
    
    const worksheet = xlsx.utils.json_to_sheet(rows);
    const workbook = xlsx.utils.book_new();
    xlsx.utils.book_append_sheet(workbook, worksheet, 'Items');
    
    const buffer = xlsx.write(workbook, { type: 'buffer', bookType: 'xlsx' });
    
    const filename = platform ? `items_${platform}.xlsx` : 'items.xlsx';
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.send(buffer);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Generate promo code (admin only in real app)
app.post('/api/promo/generate', async (req, res) => {
  const { tariff, days } = req.body;
  const code = Math.random().toString(36).substring(2, 10).toUpperCase();
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + (days || 30));
  
  const expiresStr = expiresAt.toISOString().slice(0, 19).replace('T', ' ');
  
  try {
    await dbRun(db, 'INSERT INTO promo_codes (code, tariff, expires_at) VALUES (?, ?, ?)', [code, tariff, expiresStr]);
    res.json({ code, expires_at: expiresStr, tariff });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Global error handler
app.use((err: any, req: any, res: any, next: any) => {
  console.error('Unhandled Error:', err);
  res.status(err.status || 500).json({ 
    error: err.message || 'Внутренняя ошибка сервера',
    details: process.env.NODE_ENV === 'development' ? err.stack : undefined
  });
});

async function startServer() {
  console.log('Starting server initialization...');
  try {
    if (process.env.NODE_ENV !== "production") {
      console.log('Development mode: Initializing Vite...');
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: "spa",
      });
      console.log('Vite middleware created');
      
      // API 404 handler - must be after all API routes but before SPA fallback
      app.all('/api/*', (req, res) => {
        res.status(404).json({ error: `API route not found: ${req.method} ${req.url}` });
      });

      app.use(vite.middlewares);
    } else {
      console.log('Production mode: Serving static files...');
      const distPath = path.join(process.cwd(), 'dist');
      app.use(express.static(distPath));
      
      // API 404 handler - must be after all API routes but before SPA fallback
      app.all('/api/*', (req, res) => {
        res.status(404).json({ error: `API route not found: ${req.method} ${req.url}` });
      });

      app.get('*', (req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }

    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('CRITICAL: Failed to start server:', err);
    process.exit(1);
  }
}

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
  process.exit(1);
});

startServer();
