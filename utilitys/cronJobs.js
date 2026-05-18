let cron = require('node-cron');
let SpecialDeals = require('../models/specialDealIndexes');
let popularIndexes = [];
let cheapSharkCache = require('./cheapSharkCache');
let featureDealNames = require('../config/featuredGameTitles');
let featuredIds = [];
let saleIndexes = [];
let globalDeals = {};

exports.dayCron = async () => {
   await getAndSetSpecialDealIndexes();
};

let getAndSetSpecialDealIndexes = async () => {
   console.log('running a task every day');
   let existingSpecialDeals = await SpecialDeals.findOne({});

   if (
      existingSpecialDeals &&
      existingSpecialDeals.createdAt &&
      Date.now() - existingSpecialDeals.createdAt.getTime() <
         cheapSharkCache.ttl.specialDeals
   ) {
      console.log('Special deals cache is fresh. Skipping CheapShark refresh.');
      return existingSpecialDeals;
   }

   console.log('Getting deal length');
   popularIndexes = [];
   let length = await getDealAndLength();
   console.log('length: ' + length);
   for (let i = 0; i < 4; i++) {
      addNumber(length);
   }
   let featuredDeal = await createFeaturedDeal();
   let popularDealsFromIndexes = await getPopularDealsFromIndexes();

   let specialDeals = await SpecialDeals.findOneAndUpdate(
      {},
      {
         featured: featuredDeal,
         popular: popularDealsFromIndexes,
         createdAt: new Date(),
      },
      {
         upsert: true,
         new: true,
         setDefaultsOnInsert: true,
      }
   );

   console.log('The cached special deal is below');
   console.log(specialDeals);
   return specialDeals;
};

async function getPopularDealsFromIndexes() {
   let popularDeals = [];
   for (let i = 0; i < popularIndexes.length; i++) {
	   console.log("Waiting popular deals");
	   	   	   await	wait(1000);

	   
      let popularIndex = popularIndexes[i];
      popularDeals.push(globalDeals[popularIndex]);
   }
   console.log('popularDeals below');
   console.log(popularDeals);
   return popularDeals;
}

async function wait(time) {
	return new Promise((res, rej) => {
		setTimeout(() => {
			res();
		}, time);
	});
}

async function createFeaturedDeal() {
   let featuredId;
   console.log('Getting get ids of featured names');
   featuredIds = await getIdsOfFeaturedNames();
   console.log('Getting ids of featured titles that are on sale');
   let saleIDs = await getFeaturedIDIndexesThatAreOnSale(featuredIds);
   let featuredIndex;
   if (saleIDs.length <= 0) {
      console.log('No game in featured list is on sale');
      featuredId =
         featuredIds[Math.floor(Math.random() * (featuredIds.length - 1))];
   } else {
      featuredId = saleIDs[Math.floor(Math.random() * (saleIDs.length - 1))];
   }
   featuredIndex = featuredIds.indexOf(featuredId);
   console.log('Getting deal from selected id');
   let featuredDeal = await getDealFromId(featuredId);
   featuredDeal.picture = `https://serene-williams-bb8bee.netlify.app/images/FeaturedThumbnails/${featureDealNames[featuredIndex]}.png`;
   featuredDeal.dealID = featuredId;
   return featuredDeal;
}

async function getIdsOfFeaturedNames() {
   featuredIds = [];
   for (let i = 0; i < featureDealNames.length; i++) {
	   console.log("Waiting");
	   await	wait(1000);

      let featuredDealName = featureDealNames[i];
      let deal = await cheapSharkCache.searchGamesByTitle(featuredDealName);
      if (!deal[0]) {
         continue;
      } else {
         featuredIds.push(deal[0].cheapestDealID);
      }
   }
   return featuredIds;
}

async function getDealFromId(id) {
   return cheapSharkCache.getDealById(id);
}

async function getFeaturedIDIndexesThatAreOnSale(featuredIds) {
   saleIndexes = [];
   console.log('featuredIds.length below');
   console.log(featuredIds.length);
   for (let i = 0; i < featuredIds.length; i++) {
      let featuredId = featuredIds[i];
	   console.log("Waiting too");
	   	   await	wait(1000);

      let deal = await cheapSharkCache.getDealById(featuredId);

      let onSale = false;
      if (deal.salePrice < deal.retailPrice) {
         onSale = true;
      }
      if (onSale) {
         saleIndexes.push(featuredId);
      }
      console.log(`${i} out of ${featuredIds.length - 1}`);
   }

   return saleIndexes;
}

let getDealAndLength = async () => {
   try {
      let deals = await cheapSharkCache.getFreshDeals();
      globalDeals = deals;
      return deals.length;
   } catch (err) {
      console.error(
         'error happeoned in get fresh deals fetch because ' + err.message
      );
      throw err;
   }
};

function addNumber(max) {
   let num = Math.floor(Math.random() * max);
   while (popularIndexes.indexOf(num) >= 0) {
      num = Math.floor(Math.random() * max);
   }
   popularIndexes.push(num);
}
