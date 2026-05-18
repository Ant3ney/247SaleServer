let fetch = require('node-fetch');
let ApiCache = require('../models/apiCache');

const CHEAP_SHARK_BASE_URL = 'https://www.cheapshark.com/api/1.0';
const ONE_HOUR = 60 * 60 * 1000;

const ttl = {
   freshDeals: Number(process.env.FRESH_DEALS_CACHE_MS) || 6 * ONE_HOUR,
   specialDeals: Number(process.env.SPECIAL_DEALS_CACHE_MS) || 24 * ONE_HOUR,
   dealDetails: Number(process.env.DEAL_DETAILS_CACHE_MS) || 6 * ONE_HOUR,
   gameSearch: Number(process.env.GAME_SEARCH_CACHE_MS) || 30 * 24 * ONE_HOUR,
};

function isFresh(cacheRecord, ttlMs) {
   if (!cacheRecord || !cacheRecord.fetchedAt) {
      return false;
   }

   return Date.now() - cacheRecord.fetchedAt.getTime() < ttlMs;
}

async function fetchJson(url) {
   let response = await fetch(url, { method: 'get' });

   if (!response.ok) {
      throw new Error(`CheapShark returned ${response.status} for ${url}`);
   }

   return response.json();
}

async function getCachedJson(key, url, ttlMs) {
   let cacheRecord = await ApiCache.findOne({ key });

   if (isFresh(cacheRecord, ttlMs)) {
      return cacheRecord.data;
   }

   try {
      let data = await fetchJson(url);

      await ApiCache.findOneAndUpdate(
         { key },
         {
            key,
            data,
            fetchedAt: new Date(),
         },
         {
            upsert: true,
            new: true,
            setDefaultsOnInsert: true,
         }
      );

      return data;
   } catch (err) {
      if (cacheRecord) {
         console.error(
            `CheapShark fetch failed for ${key}; serving stale cache because ${err.message}`
         );
         return cacheRecord.data;
      }

      throw err;
   }
}

async function getFreshDeals() {
   return getCachedJson(
      'cheapshark:deals',
      `${CHEAP_SHARK_BASE_URL}/deals`,
      ttl.freshDeals
   );
}

async function getDealById(id) {
   return getCachedJson(
      `cheapshark:deal:${id}`,
      `${CHEAP_SHARK_BASE_URL}/deals?id=${encodeURIComponent(id)}`,
      ttl.dealDetails
   );
}

async function searchGamesByTitle(title) {
   return getCachedJson(
      `cheapshark:games:title:${title}`,
      `${CHEAP_SHARK_BASE_URL}/games?title=${encodeURIComponent(title)}`,
      ttl.gameSearch
   );
}

module.exports = {
   ttl,
   getFreshDeals,
   getDealById,
   searchGamesByTitle,
};
