const dns = require('node:dns');
require('dotenv').config();
const mongoose = require('mongoose');
const { NutritionFoodModel } = require('../models/nutritionFood.model');

const APPLY = process.argv.includes('--apply');

function inferCorrectCategory(food) {
  const name = String(food.name || '');
  const lower = name.toLowerCase();
  const cat = food.category;

  if (/\b(gumbo|jambalaya|biryani|khichdi|thali|burrito|lasagna|pasta bowl|rice bowl|curry with|stroganoff)\b/i.test(lower)) {
    return 'MEALS';
  }
  if (
    (/\b(beverages?|soda|cola|juice|coffee|espresso|chai|tea|smoothie|lassi|milkshake|powerade|gatorade|lemonade|drink mix|sattu drink|protein shake|protein drink)\b/i.test(lower) ||
      /^beverages\b/i.test(lower)) &&
    !/\b(chicken|beef|pork|pancake|waffle|bagel|biscuit|gumbo|soup|bar|cake)\b/i.test(lower)
  ) {
    return 'DRINKS';
  }
  if (
    /\b(pancake|waffle|muffin|bagel|bread|roti|chapati|paratha|dosa|idli|oats|oatmeal|rice|noodle|pasta)\b/i.test(lower) &&
    !/\b(milkshake|smoothie|shake|drink|tea|coffee|soup|broth)\b/i.test(lower)
  ) {
    if (cat === 'DRINKS' || cat === 'FRUIT') return 'CARBS';
  }
  if (
    /\b(chicken|turkey|beef|pork|salmon|tuna|egg|eggs|paneer|tofu|seitan|mutton|fish|prawn|shrimp)\b/i.test(lower) &&
    !/\b(broth|soup|shake|smoothie|drink|noodle|rice|bagel|biscuit|croissan)\b/i.test(lower) &&
    cat === 'DRINKS'
  ) {
    return 'PROTEIN';
  }
  return cat;
}

async function runAudit() {
  if (process.env.DB_USE_PUBLIC_DNS !== 'false') {
    dns.setServers(['8.8.8.8', '1.1.1.1']);
  }
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });

  const all = await NutritionFoodModel.find({ isPublished: true }).lean();
  const ops = [];
  const stats = {
    scanned: all.length,
    categoryFixed: 0,
    caloriesFixed: 0,
    duplicatesUnpublished: 0,
    corruptedUnpublished: 0,
  };

  const seenSignature = new Map();

  for (const f of all) {
    const patch = {};
    const p = Number(f.protein) || 0;
    const c = Number(f.carbs) || 0;
    const fat = Number(f.fat) || 0;
    const cal = Number(f.calories) || 0;
    const macroSum = p + c + fat;
    const calcCal = Math.round(p * 4 + c * 4 + fat * 9);

    // 1. Corrupt impossible >100g macros per 100g serving
    if (/^\s*100\s*g\s*$/i.test(f.portion || '') && macroSum > 102) {
      patch.isPublished = false;
      stats.corruptedUnpublished += 1;
    }

    // 2. Calorie vs macro consistency check
    if (!patch.isPublished && calcCal > 10 && (cal === 0 || Math.abs(calcCal - cal) > Math.max(45, calcCal * 0.4))) {
      patch.calories = calcCal;
      stats.caloriesFixed += 1;
    }

    // 3. Wrong category fixes
    const inferredCat = inferCorrectCategory(f);
    if (inferredCat && inferredCat !== f.category) {
      patch.category = inferredCat;
      stats.categoryFixed += 1;
    }

    // 4. Exact duplicate detection (same normalized name + portion + calories)
    const sig = `${String(f.name || '').trim().toLowerCase()}|${String(f.portion || '').trim().toLowerCase()}|${patch.calories ?? cal}`;
    if (seenSignature.has(sig)) {
      patch.isPublished = false;
      stats.duplicatesUnpublished += 1;
    } else {
      seenSignature.set(sig, f._id);
    }

    if (Object.keys(patch).length > 0) {
      ops.push({
        updateOne: {
          filter: { _id: f._id },
          update: { $set: patch },
        },
      });
    }
  }

  console.log('[FoodAudit]', JSON.stringify({ ...stats, totalOps: ops.length, mode: APPLY ? 'APPLY' : 'DRY_RUN' }, null, 2));
  if (APPLY && ops.length > 0) {
    for (let i = 0; i < ops.length; i += 500) {
      await NutritionFoodModel.bulkWrite(ops.slice(i, i + 500));
    }
    console.log(`[FoodAudit] Applied ${ops.length} updates.`);
  }
  await mongoose.disconnect();
}

runAudit().catch((err) => {
  console.error('[FoodAudit] Failed:', err);
  process.exit(1);
});
