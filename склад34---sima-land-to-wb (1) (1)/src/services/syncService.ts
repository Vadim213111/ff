import Database from 'better-sqlite3';

// Helper to wrap better-sqlite3 in promises for backward compatibility
export function dbGet(db: Database.Database, sql: string, params: any[] = []): Promise<any> {
  return new Promise((resolve, reject) => {
    try {
      const row = db.prepare(sql).get(params);
      resolve(row);
    } catch (err) {
      reject(err);
    }
  });
}

export function dbAll(db: Database.Database, sql: string, params: any[] = []): Promise<any[]> {
  return new Promise((resolve, reject) => {
    try {
      const rows = db.prepare(sql).all(params);
      resolve(rows);
    } catch (err) {
      reject(err);
    }
  });
}

export function dbRun(db: Database.Database, sql: string, params: any[] = []): Promise<void> {
  return new Promise((resolve, reject) => {
    try {
      db.prepare(sql).run(params);
      resolve();
    } catch (err) {
      reject(err);
    }
  });
}

export function calcFinalPrice(cost: number, volume: number, packagingFix = 20, packagingPercent = 2) {
  const modifiedCost = cost + packagingFix + (cost * packagingPercent / 100);
  let volCat = 'gt10';
  if (volume <= 3) volCat = 'le3';
  else if (volume <= 5) volCat = '3to5';
  else if (volume <= 10) volCat = '5to10';

  const rules = [
    [0, 50, [110, 110], [110, 110], [180, 110], [200, 110]],
    [50, 100, [110, 110], [130, 110], [180, 110], [200, 110]],
    [100, 200, [120, 110], [140, 110], [190, 120], [210, 120]],
    [200, 300, [130, 110], [150, 110], [200, 120], [220, 120]],
    [300, 400, [140, 110], [160, 110], [210, 120], [230, 120]],
    [400, 500, [150, 110], [170, 110], [220, 120], [240, 120]],
    [500, 600, [160, 110], [180, 110], [230, 120], [250, 120]],
    [600, 700, [170, 110], [190, 110], [240, 120], [260, 120]],
    [700, 800, [180, 110], [200, 110], [250, 120], [270, 120]],
    [800, 900, [190, 110], [210, 110], [260, 120], [280, 120]],
    [900, 1000, [200, 110], [220, 110], [270, 120], [290, 120]],
    [1000, 1100, [210, 110], [230, 110], [280, 120], [300, 120]],
    [1100, 1200, [220, 110], [240, 110], [290, 120], [310, 120]],
    [1200, 1300, [230, 110], [250, 110], [300, 120], [320, 120]],
    [1300, 1400, [240, 110], [260, 110], [310, 120], [330, 120]],
    [1400, 1500, [250, 110], [270, 110], [320, 120], [340, 120]],
    [1500, 1600, [260, 110], [280, 110], [330, 120], [350, 120]],
    [1600, 1700, [270, 110], [290, 110], [340, 120], [360, 120]],
    [1700, 1800, [280, 110], [300, 110], [350, 120], [370, 120]],
    [1800, 1900, [290, 110], [310, 110], [360, 120], [380, 120]],
    [1900, 2000, [300, 110], [320, 110], [370, 120], [390, 120]],
    [2000, 2500, [310, 110], [330, 110], [380, 120], [400, 120]],
    [2500, 3000, [320, 110], [340, 110], [390, 120], [410, 120]],
    [3000, 3500, [330, 110], [350, 110], [400, 120], [420, 120]],
    [3500, 4000, [340, 110], [360, 110], [410, 120], [430, 120]],
    [4000, 4500, [350, 110], [370, 110], [420, 120], [440, 120]],
    [4500, 5000, [360, 110], [380, 110], [430, 120], [450, 120]]
  ];

  let rule = null;
  for (const r of rules) {
    if (modifiedCost >= (r[0] as number) && modifiedCost < (r[1] as number)) {
      if (volCat === 'le3') rule = r[2];
      else if (volCat === '3to5') rule = r[3];
      else if (volCat === '5to10') rule = r[4];
      else rule = r[5];
      break;
    }
  }

  if (!rule) rule = [370, 110]; // Fallback

  const [fixedMarkup, percentMarkup] = rule as [number, number];
  const tempSum = modifiedCost + fixedMarkup;
  return Math.floor(tempSum * (1 + percentMarkup / 100));
}

export async function getSimalandDataCombined(arts: string[], apiKey?: string, priceType = 'обычная') {
  const result: Record<string, { stock: number, price: number, volume: number }> = {};
  const batchSize = 100;
  const normalizedPriceType = String(priceType).toLowerCase().trim();
  
  // Split into batches
  const batches = [];
  for (let i = 0; i < arts.length; i += batchSize) {
    batches.push(arts.slice(i, i + batchSize).map(a => String(a).split('.')[0]));
  }

  // Process batches with concurrency limit of 5
  const concurrencyLimit = 5;
  for (let i = 0; i < batches.length; i += concurrencyLimit) {
    const currentBatches = batches.slice(i, i + concurrencyLimit);
    await Promise.all(currentBatches.map(async (batch) => {
      const url = `https://www.sima-land.ru/api/v3/item/?sid=${batch.join(',')}&expand=stocks&fields=sid,stocks,price,wholesale_price,depth,width,height&per-page=${batch.length}`;
      const headers: any = apiKey ? { 'x-api-key': apiKey, 'Accept': 'application/json' } : { 'Accept': 'application/json' };
      
      try {
        const res = await fetch(url, { headers });
        if (!res.ok) return;
        const data = await res.json();
        
        for (const item of (data.items || [])) {
          // Calculate stock
          let totalStock = 0;
          for (const s of (item.stocks || [])) {
            if (s.stock_id === 2 || s.stock_id === 115) {
              if (String(s.balance).toLowerCase() === 'достаточно') totalStock += 100;
              else totalStock += parseInt(s.balance) || 0;
            }
          }
          
          // Get price
          const price = (normalizedPriceType === 'оптовая' || normalizedPriceType === 'wholesale') ? item.wholesale_price : item.price;
          
          // Calculate volume
          const volumeCm3 = (item.depth || 0) * (item.width || 0) * (item.height || 0);
          const volume = volumeCm3 > 0 ? volumeCm3 / 1000 : 1;

          result[String(item.sid)] = {
            stock: totalStock,
            price: price || 0,
            volume: volume
          };
        }
      } catch (e) {
        console.error('Error fetching combined Sima-Land data:', e);
      }
    }));
  }
  return result;
}

export async function getSimalandStocksBatch(arts: string[], apiKey?: string) {
  const stocksData: Record<string, number> = {};
  const batchSize = 100;
  const batches = [];
  for (let i = 0; i < arts.length; i += batchSize) {
    batches.push(arts.slice(i, i + batchSize).map(a => String(a).split('.')[0]));
  }

  const concurrencyLimit = 5;
  for (let i = 0; i < batches.length; i += concurrencyLimit) {
    const currentBatches = batches.slice(i, i + concurrencyLimit);
    await Promise.all(currentBatches.map(async (batch) => {
      const url = `https://www.sima-land.ru/api/v3/item/?sid=${batch.join(',')}&expand=stocks&fields=sid,stocks&limit=${batch.length}`;
      const headers: any = apiKey ? { 'x-api-key': apiKey } : {};
      try {
        const res = await fetch(url, { headers });
        if (!res.ok) return;
        const data = await res.json();
        for (const item of (data.items || [])) {
          let total = 0;
          for (const stock of (item.stocks || [])) {
            if (stock.stock_id === 2 || stock.stock_id === 115) {
              if (String(stock.balance).toLowerCase() === 'достаточно') total += 100;
              else total += parseInt(stock.balance) || 0;
            }
          }
          stocksData[item.sid] = total;
        }
      } catch (e) {
        console.error('Error fetching Sima-Land stocks:', e);
      }
    }));
  }
  return stocksData;
}

export async function getSimalandPrices(arts: string[], apiKey?: string, priceType = 'обычная') {
  const pricesData: Record<string, number> = {};
  const batchSize = 100;
  const normalizedPriceType = String(priceType).toLowerCase().trim();
  const batches = [];
  for (let i = 0; i < arts.length; i += batchSize) {
    batches.push(arts.slice(i, i + batchSize).map(a => String(a).split('.')[0]));
  }

  const concurrencyLimit = 5;
  for (let i = 0; i < batches.length; i += concurrencyLimit) {
    const currentBatches = batches.slice(i, i + concurrencyLimit);
    await Promise.all(currentBatches.map(async (batch) => {
      const url = `https://www.sima-land.ru/api/v3/item/?sid=${batch.join(',')}&fields=sid,price,wholesale_price&per-page=${batch.length}`;
      const headers: any = apiKey ? { 'x-api-key': apiKey, 'Accept': 'application/json' } : { 'Accept': 'application/json' };
      try {
        const res = await fetch(url, { headers });
        if (!res.ok) return;
        const data = await res.json();
        for (const item of (data.items || [])) {
          const price = (normalizedPriceType === 'оптовая' || normalizedPriceType === 'wholesale') ? item.wholesale_price : item.price;
          if (price > 0) pricesData[String(item.sid)] = price;
        }
      } catch (e) {
        console.error('Error fetching Sima-Land prices:', e);
      }
    }));
  }
  return pricesData;
}

export async function getSimalandDimensions(arts: string[], apiKey?: string) {
  const dimsData: Record<string, number> = {};
  const batchSize = 100;
  for (let i = 0; i < arts.length; i += batchSize) {
    const batch = arts.slice(i, i + batchSize);
    const url = `https://www.sima-land.ru/api/v3/item/?sid=${batch.join(',')}&fields=sid,depth,width,height&per-page=${batch.length}`;
    const headers: any = apiKey ? { 'x-api-key': apiKey, 'Accept': 'application/json' } : { 'Accept': 'application/json' };
    
    try {
      const res = await fetch(url, { headers });
      if (!res.ok) throw new Error(`Sima-Land API error: ${res.status}`);
      const data = await res.json();
      
      for (const item of (data.items || [])) {
        const volumeCm3 = (item.depth || 0) * (item.width || 0) * (item.height || 0);
        dimsData[item.sid] = volumeCm3 > 0 ? volumeCm3 / 1000 : 1;
      }
    } catch (e) {
      console.error('Error fetching Sima-Land dimensions:', e);
    }
  }
  return dimsData;
}

export async function updateWBStocks(stocks: any[], warehouseId: string, apiKey: string) {
  const validStocks = [];
  const seen = new Set();
  for (const item of stocks) {
    if (item.sku && item.sku !== 'INVALID_BARCODE' && !seen.has(item.sku)) {
      seen.add(item.sku);
      validStocks.push({ sku: String(item.sku), amount: Math.max(0, parseInt(item.amount) || 0) });
    }
  }

  if (validStocks.length === 0) return;

  const batchSize = 1000;
  const batches = [];
  for (let i = 0; i < validStocks.length; i += batchSize) {
    batches.push(validStocks.slice(i, i + batchSize));
  }

  const concurrencyLimit = 3;
  for (let i = 0; i < batches.length; i += concurrencyLimit) {
    const currentBatches = batches.slice(i, i + concurrencyLimit);
    await Promise.all(currentBatches.map(async (batch) => {
      const url = `https://marketplace-api.wildberries.ru/api/v3/stocks/${warehouseId}`;
      const res = await fetch(url, {
        method: 'PUT',
        headers: {
          'Authorization': apiKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ stocks: batch })
      });

      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(`WB API Error (${res.status}): ${errorText}`);
      }
    }));
  }
}

export async function updateWBPrices(prices: any[], apiKey: string) {
  const batchSize = 1000;
  const batches = [];
  for (let i = 0; i < prices.length; i += batchSize) {
    batches.push(prices.slice(i, i + batchSize));
  }

  const concurrencyLimit = 3;
  for (let i = 0; i < batches.length; i += concurrencyLimit) {
    const currentBatches = batches.slice(i, i + concurrencyLimit);
    await Promise.all(currentBatches.map(async (batch) => {
      const url = `https://discounts-prices-api.wildberries.ru/api/v2/upload/task`;
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Authorization': apiKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ data: batch })
      });

      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(`WB API Error (${res.status}): ${errorText}`);
      }
    }));
  }
}

export async function updateOzonStocks(stocks: any[], warehouseId: string, clientId: string, apiKey: string) {
  const validStocks = [];
  const seen = new Set();
  for (const item of stocks) {
    if (item.offer_id && !seen.has(item.offer_id)) {
      seen.add(item.offer_id);
      validStocks.push({ 
        offer_id: String(item.offer_id), 
        stock: Math.max(0, parseInt(item.amount) || 0),
        warehouse_id: parseInt(warehouseId)
      });
    }
  }

  if (validStocks.length === 0) return;

  const batchSize = 100; // Ozon limit is 100
  const batches = [];
  for (let i = 0; i < validStocks.length; i += batchSize) {
    batches.push(validStocks.slice(i, i + batchSize));
  }

  const concurrencyLimit = 3;
  for (let i = 0; i < batches.length; i += concurrencyLimit) {
    const currentBatches = batches.slice(i, i + concurrencyLimit);
    await Promise.all(currentBatches.map(async (batch) => {
      const url = `https://api-seller.ozon.ru/v2/products/stocks`;
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Client-Id': clientId,
          'Api-Key': apiKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ stocks: batch })
      });

      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(`Ozon API Error (${res.status}): ${errorText}`);
      }
    }));
  }
}

export async function updateOzonPrices(prices: any[], clientId: string, apiKey: string) {
  const batchSize = 1000;
  const batches = [];
  for (let i = 0; i < prices.length; i += batchSize) {
    batches.push(prices.slice(i, i + batchSize));
  }

  const concurrencyLimit = 3;
  for (let i = 0; i < batches.length; i += concurrencyLimit) {
    const currentBatches = batches.slice(i, i + concurrencyLimit);
    await Promise.all(currentBatches.map(async (batch) => {
      const url = `https://api-seller.ozon.ru/v4/product/prices`;
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Client-Id': clientId,
          'Api-Key': apiKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ prices: batch })
      });

      if (!res.ok) {
        // Fallback to v1 if v4 fails
        const urlV1 = `https://api-seller.ozon.ru/v1/product/import/prices`;
        const resV1 = await fetch(urlV1, {
          method: 'POST',
          headers: {
            'Client-Id': clientId,
            'Api-Key': apiKey,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ prices: batch })
        });
        
        if (!resV1.ok) {
          const errorText = await resV1.text();
          throw new Error(`Ozon API Error (${resV1.status}): ${errorText}`);
        }
      }
    }));
  }
}
