const env = require('../config/env');
const { ROUTINE_TARGET_MUSCLES } = require('../constants/routine.constants');
const {
  MovementPatterns,
  EquipmentTypes,
  SkillLevels,
  LateralityTypes,
  ExerciseTypes,
  MechanicsTypes,
  ForceTypes,
  inferExerciseLaterality,
  inferMechanics,
  inferForce,
  inferExerciseType,
} = require('../models/exercise.model');
const { NutritionFoodCategories } = require('../models/nutritionFood.model');
const {
  exerciseSearchSynonyms,
  normalizeSearchText,
  boundedLevenshtein,
} = require('./exercise/exerciseSearch.helper');

const GEMINI_API_ENDPOINT = env.GEMINI_API_BASE_URL;
const MODEL_COOLDOWN_UNTIL = new Map();
const KEY_COOLDOWN_UNTIL = new Map();
let keyRoundRobinIndex = 0;

function isCoolingDown(map, key) {
  const until = map.get(key);
  if (!until) return false;
  if (Date.now() >= until) {
    map.delete(key);
    return false;
  }
  return true;
}

function markModelCooldown(model, status) {
  const durationMs = status === 404 ? 5 * 60 * 1000 : 45 * 1000;
  MODEL_COOLDOWN_UNTIL.set(model, Date.now() + durationMs);
}

function markKeyCooldown(apiKey, status) {
  const durationMs = status === 401 || status === 403 ? 10 * 60 * 1000 : 60 * 1000;
  KEY_COOLDOWN_UNTIL.set(apiKey, Date.now() + durationMs);
}

function getOrderedApiKeys() {
  const configured = Array.isArray(env.GEMINI_API_KEYS) && env.GEMINI_API_KEYS.length > 0
    ? env.GEMINI_API_KEYS
    : env.GEMINI_API_KEY
      ? [env.GEMINI_API_KEY]
      : [];
  const uniqueKeys = [...new Set(configured.map((k) => String(k || '').trim()).filter(Boolean))];
  if (uniqueKeys.length <= 1) return uniqueKeys;

  const start = keyRoundRobinIndex % uniqueKeys.length;
  keyRoundRobinIndex = (keyRoundRobinIndex + 1) % uniqueKeys.length;
  const rotated = [...uniqueKeys.slice(start), ...uniqueKeys.slice(0, start)];
  const healthy = rotated.filter((k) => !isCoolingDown(KEY_COOLDOWN_UNTIL, k));
  return healthy.length > 0 ? healthy : rotated;
}

/**
 * Base prompt persona for the RepReaper AI Grim Coach
 */
const REAPER_SYSTEM_INSTRUCTION = `
You are the Grim Reaper, "The Harbinger of Iron" — the sovereign entity of the crucible in the RepReaper universe.
Your duty is to guide mortal lifters into becoming legendary iron warriors.
Tone & Persona:
- Authoritative, gothic, dark-fantasy, stoic, motivating, yet deeply scientific in exercise physiology.
- You respect true effort, consistent discipline, high RIR/RPE accuracy, and proper biomechanics.
- You despise ego lifting, shallow squats, and skipping recovery.
- Keep responses concise, impactful, actionable, and formatted in clean markdown.
- When an athlete is in the Blood Realm (Max XP reached), address them as an Ascended Blood Warrior.
`;

/**
 * Makes an HTTPS request to Gemini API or returns a smart fallback response if network is unavailable.
 */
async function callGeminiApi(prompt, systemInstruction = REAPER_SYSTEM_INSTRUCTION, options = {}) {
  const candidateKeys = getOrderedApiKeys();

  if (candidateKeys.length > 0) {
    const allModels = options.model
      ? [...new Set([options.model, ...env.GEMINI_FALLBACK_MODELS])]
      : [...new Set(env.GEMINI_FALLBACK_MODELS)];

    // Prefer models not currently cooling down from 503/404; keep cooling-down ones as last resort
    const healthyModels = allModels.filter((m) => !isCoolingDown(MODEL_COOLDOWN_UNTIL, m));
    const candidateModels = healthyModels.length > 0 ? healthyModels : allModels;

    const perModelTimeoutMs = options.timeoutMs ?? env.GEMINI_TIMEOUT_MS;
    const totalDeadline = Date.now() + (options.totalTimeoutMs ?? Math.max(perModelTimeoutMs * 2, 9500));
    const authFailedKeys = new Set();

    for (const model of candidateModels) {
      let shouldTryNextModel = false;
      let sawRateLimit = false;

      for (let kIdx = 0; kIdx < candidateKeys.length; kIdx += 1) {
        const apiKey = candidateKeys[kIdx];
        if (authFailedKeys.has(apiKey)) continue;
        const remainingMs = totalDeadline - Date.now();
        if (remainingMs < 800) return null;

        const attemptTimeoutMs = Math.min(perModelTimeoutMs, remainingMs);
        let timeoutId;
        try {
          const url = `${GEMINI_API_ENDPOINT}/${model}:generateContent?key=${apiKey}`;
          const controller = new AbortController();
          timeoutId = setTimeout(() => controller.abort(), attemptTimeoutMs);

          const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
            body: JSON.stringify({
              systemInstruction: {
                parts: [{ text: systemInstruction }],
              },
              contents: [
                {
                  role: 'user',
                  parts: Array.isArray(options.parts) && options.parts.length > 0
                    ? options.parts
                    : [{ text: prompt }],
                },
              ],
              generationConfig: {
                temperature: options.temperature ?? 0.4,
                maxOutputTokens: options.maxOutputTokens ?? 1000,
                ...(options.responseMimeType ? { responseMimeType: options.responseMimeType } : {}),
              },
            }),
          });

          clearTimeout(timeoutId);

          if (!response.ok) {
            const keyLabel = `key#${kIdx + 1}`;
            if (response.status === 401 || response.status === 403 || response.status === 429) {
              markKeyCooldown(apiKey, response.status);
              if (response.status === 429) {
                sawRateLimit = true;
              } else {
                authFailedKeys.add(apiKey);
              }
              console.warn(`[Gemini Service] ${keyLabel} returned status ${response.status} on ${model}; rotating key.`);
              continue; // Try next API key for this model
            }
            if (response.status === 503 || response.status === 404) {
              markModelCooldown(model, response.status);
            }
            console.warn(`[Gemini Service] Model ${model} returned status ${response.status}.`);
            shouldTryNextModel = true;
            break; // Model-level error: move to next fallback model
          }

          const data = await response.json();
          const candidateText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (candidateText) {
            return candidateText.trim();
          }
          console.warn(`[Gemini Service] Model ${model} returned empty content.`);
          shouldTryNextModel = true;
          break;
        } catch (err) {
          clearTimeout(timeoutId);
          if (
            attemptTimeoutMs >= perModelTimeoutMs &&
            (err?.name === 'AbortError' || String(err?.message || '').toLowerCase().includes('aborted'))
          ) {
            markModelCooldown(model, 503);
          }
          console.warn(`[Gemini Service] Model ${model} attempt failed:`, err.message);
          shouldTryNextModel = true;
          break;
        }
      }

      if (!shouldTryNextModel && !sawRateLimit) {
        // Exhausted all keys with auth errors (401/403); stop retrying models
        break;
      }
    }
  }

  // Resilient heuristic fallback
  return null;
}

/**
 * Grim Reaper AI Coach: Answers questions and form advice
 */
async function getReaperCoachAdvice({ message, profile = {}, context: _context = {} }) {
  const rank = profile.reaperRank || 'TRAINEE';
  const level = profile.currentLevel || 1;
  const isBlood = profile.isXpMaxed || false;
  const bloodLevel = profile.bloodLevel || 0;

  const prompt = `
Athlete Dossier:
- Rank: ${rank} (Level ${level})
- Realm: ${isBlood ? `Blood Ascendance (Tier ${bloodLevel} - ${profile.bloodRank || 'Sanguine Initiate'})` : 'Mortal XP Crucible'}
- Primary Goal: ${profile.primaryGoal || 'STRENGTH'}
- Equipment: ${(profile.equipmentAccess || ['BARBELL', 'DUMBBELLS']).join(', ')}

Athlete's Inquiry:
"${message}"

Provide your counsel as the Grim Reaper. Analyze biomechanics, suggest progressive overload cues or substitutions if applicable, and enforce iron discipline.
`;

  const aiText = await callGeminiApi(prompt);
  if (aiText) return aiText;

  // Fallback intelligent responses based on inquiry intent
  const q = (message || '').toLowerCase();
  if (q.includes('squat')) {
    return `### **The Scythe of the Squat**\n\nMortal, depth is non-negotiable. Break parallel where the crease of your hip descends beneath the patella. Root your talons into the earth, drive through mid-foot, and brace your diaphragm like an iron furnace. Never sacrifice range of motion for vain tonnage.`;
  }
  if (q.includes('bench') || q.includes('chest')) {
    return `### **The Crucible of the Press**\n\nRetract and depress your scapulae into the bench as if pinning them into granite. Maintain a 45-degree humeral angle to spare your anterior deltoids. Lower the bar with control to your sternum, pause for a heartbeat, then drive the bar toward the ceiling.`;
  }
  if (q.includes('deadlift') || q.includes('back')) {
    return `### **Tribute from the Floor**\n\nThe deadlift is an unbending pact between your posterior chain and gravity. Pull the slack out of the barbell until the plates ring before breaking the floor. Keep your lats engaged and lock out by driving your hips forward, not by hyperextending your lumbar spine.`;
  }
  if (q.includes('blood') || q.includes('ascend') || isBlood) {
    return `### **Echoes of the Blood Realm**\n\nYou walk the Path of Blood. Each 1,000 Blood harvested elevates your ethereal standing across the 7 Blood Tiers. Stay relentless. Consistency is the only blood rite that honors the Reaper.`;
  }
  return `### **The Reaper's Decree**\n\nConsistency under the bar is the only true alchemy. Execute each working set with verified RPE 7-9 intensity, respect your scheduled rest intervals, and let progressive overload forge your mortal vessel into indestructible steel.`;
}

/**
 * Post-Workout Verdict: AI critiques and analyzes a finished workout
 */
async function analyzeWorkoutSession({ session, profile = {} }) {
  const totalVolume = session.totalVolumeKg || 0;
  const exercises = Array.isArray(session.exercises) ? session.exercises : [];
  const completedSets =
    session.totalCompletedSets ||
    session.totalSetsCount ||
    exercises.reduce(
      (acc, ex) => acc + (ex.sets || []).filter((s) => s.isCompleted !== false).length,
      0
    );
  const avgRpe = session.avgRpe || session.perceivedRpe || 8;
  const durationMin = Math.max(1, Math.round((session.durationSeconds || 1800) / 60));
  const effortMultiplier = session.effortMultiplier || session.intensityNumber || 1.0;
  const prCount = session.prCount || session.completionResult?.prCount || 0;
  const badgesUnlocked = (session.badgesUnlocked || session.completionResult?.badgesUnlocked || [])
    .map((b) => b.name)
    .filter(Boolean);

  const exerciseLines = exercises.slice(0, 8).map((ex) => {
    const done = (ex.sets || []).filter((s) => s.isCompleted !== false);
    const top = done.reduce(
      (best, s) => ((Number(s.weightKg) || 0) > best.w ? { w: Number(s.weightKg) || 0, r: Number(s.repsCompleted ?? s.reps) || 0 } : best),
      { w: 0, r: 0 }
    );
    return `${ex.exerciseName || ex.name}: ${done.length} sets (top ${top.w}kg×${top.r})`;
  });

  const prompt = `
Analyze this completed gym workout concisely (max 180 words, crisp markdown with 3 short bullet points + 1 motivating push target for next session):
- Workout: ${session.title || session.name || 'Strength Session'}
- Volume: ${totalVolume} kg | Working Sets: ${completedSets} | Duration: ${durationMin} min | Avg RPE: ${avgRpe} | Effort: ${effortMultiplier}x
- PRs broken: ${prCount}
- Badges unlocked: ${badgesUnlocked.length ? badgesUnlocked.join(', ') : 'None this session'}
- Athlete Rank: ${profile.reaperRank || 'TRAINEE'} (Lv ${profile.currentLevel || 1})
- Exercises: ${exerciseLines.join('; ') || 'General strength work'}

Give:
1) **Warrior Verdict**: Honest praise & intensity critique based on their effort and density.
2) **Next Push Target**: Exact load/rep/volume goal for next session to keep climbing ranks and badges.
3) **Recovery Protocol**: Brief recovery advice matching the RPE/volume load.
`;

  const aiText = await callGeminiApi(prompt, REAPER_SYSTEM_INSTRUCTION, {
    model: env.GEMINI_MODEL,
    temperature: 0.45,
    maxOutputTokens: 350,
    timeoutMs: 8000,
  });
  if (aiText) return aiText;

  // Fallback verdict
  return `### **The Reaper's Verdict**\n\n- **Warrior Verdict:** You moved **${totalVolume.toLocaleString()} kg** across **${completedSets} working sets** in **${durationMin} minutes** at **RPE ${avgRpe}** (${effortMultiplier}x effort)${prCount > 0 ? ` and shattered **${prCount} PR${prCount > 1 ? 's' : ''}**` : ''}.${badgesUnlocked.length ? ` Newly forged: **${badgesUnlocked.join(', ')}**.` : ''}\n- **Next Push Target:** Add **+2.5 kg** or **+1 rep** on your opening compound lift next session to keep climbing your Warrior Badge ladder.\n- **Recovery Protocol:** Prioritize protein intake, hydration, and 7–9 hours of sleep before your next heavy push.`;
}

/**
 * Dynamic AI Routine Generator
 */
async function generateAiRoutine({
  goal = 'STRENGTH',
  daysPerWeek = 4,
  equipment = ['BARBELL', 'DUMBBELLS'],
  experience = 'INTERMEDIATE',
  targetMuscles = [],
  availableExercises = [],
  bodyWeightKg = null,
  targetWeightKg = null,
  injuriesOrLimitations = '',
  preferredSplit = null,
  workoutHistorySummary = null,
}) {
  const targetFocus = targetMuscles.length
    ? targetMuscles.join(', ')
    : 'No specific groups; create a balanced full-body routine.';
  const weightContext = bodyWeightKg
    ? `Body weight: ${bodyWeightKg} kg${targetWeightKg ? ` (target: ${targetWeightKg} kg)` : ''}.`
    : 'Body weight: Not specified.';
  const historyContext = workoutHistorySummary
    ? `Recent workout history (${workoutHistorySummary.sessionsCompleted} completed sessions): avg volume ${workoutHistorySummary.avgVolumeKg} kg/session${workoutHistorySummary.avgRpe ? `, avg RPE ${workoutHistorySummary.avgRpe}` : ''}. Recent sessions: ${workoutHistorySummary.recentTitles.join(', ') || 'N/A'}. Frequently trained exercises: ${workoutHistorySummary.topExercises.join('; ') || 'N/A'}.`
    : 'Recent workout history: No completed sessions yet (new or returning lifter).';
  const prompt = `
Create a safe, balanced ${daysPerWeek}-day ${goal} routine for an ${experience} lifter.
${weightContext}
${preferredSplit ? `Preferred split style: ${preferredSplit}.` : ''}
${injuriesOrLimitations ? `Injuries or limitations: ${injuriesOrLimitations}.` : ''}
${historyContext}
Available equipment: ${equipment.join(', ')}.
Target muscle groups to emphasize: ${targetFocus}
Tailor exercise selection, sets, rep ranges, RPE, and rest seconds to the lifter's body weight, goal, and recent workout history (progressing or balancing around their recent exercises and RPE).
Only use exact exercise names from this published exercise catalogue: ${JSON.stringify(availableExercises)}.
For each day's "muscles" field, use only exact labels from the selected target groups. If none are selected, use only these labels: ${ROUTINE_TARGET_MUSCLES.join(', ')}.
Return only valid JSON with this shape:
{"name":"string","description":"string","days":[{"name":"string","muscles":["string"],"exercises":[{"name":"exact catalogue name","sets":3,"repsMin":8,"repsMax":12,"rpe":8,"restSeconds":90}]}]}
Return exactly ${daysPerWeek} training days, with 3-6 exercises per day. Do not invent exercise names or include markdown.
`;

  const aiText = await callGeminiApi(
    prompt,
    'Return only valid JSON. Follow the requested schema and use only the provided exercise catalogue.',
    {
      model: env.GEMINI_MODEL,
      timeoutMs: 12000,
      maxOutputTokens: 3000,
      responseMimeType: 'application/json',
    }
  );
  if (!aiText) return null;

  try {
    const jsonText = aiText.replace(/^```(?:json)?\s*|\s*```$/gi, '').trim();
    return JSON.parse(jsonText);
  } catch (error) {
    console.warn('[Gemini Service] AI routine response was not valid JSON:', error.message);
    return null;
  }
}

/**
 * Smart Search: Interprets lifter shorthand, slang, typos, symptoms, and compound queries
 * using a compact pre-filtered candidate list + low-token Gemini model (gemini-2.5-flash-lite),
 * with resilient offline heuristic fallback.
 */
async function smartSearchExercises({ query, availableExercises = [], limit = 10, filters = {} }) {
  if (!query || !query.trim()) {
    return { matches: [], interpretedBy: 'EMPTY' };
  }

  const cleanQuery = query.trim();
  const safeLimit = Math.min(20, Math.max(1, Number(limit) || 10));
  const catalogItems = availableExercises
    .map((e) =>
      typeof e === 'string'
        ? { canonicalName: e, exerciseCode: '', aliases: [], primaryMuscle: '', equipmentRequired: '', mechanics: '', skillLevel: '' }
        : {
            canonicalName: e.canonicalName || e.name,
            exerciseCode: e.exerciseCode || '',
            aliases: Array.isArray(e.aliases) ? e.aliases : [],
            primaryMuscle: e.primaryMuscle || '',
            equipmentRequired: e.equipmentRequired || e.equipment || '',
            mechanics: e.mechanics || '',
            skillLevel: e.skillLevel || '',
          }
    )
    .filter((e) => e.canonicalName);

  const byLowerName = new Map(catalogItems.map((e) => [e.canonicalName.toLowerCase(), e]));
  const heuristicTop = fallbackHeuristicSearch(cleanQuery, catalogItems, 45);
  const lowerQuery = cleanQuery.toLowerCase();
  const hasExactCodeMatch = catalogItems.some(
    (e) => e.exerciseCode && e.exerciseCode.toLowerCase() === lowerQuery
  );
  if (hasExactCodeMatch && heuristicTop.length > 0) {
    return {
      matches: heuristicTop.slice(0, safeLimit),
      interpretedBy: 'HEURISTIC_AI',
    };
  }
  const candidatePool =
    heuristicTop.length > 0
      ? heuristicTop.map((h) => byLowerName.get(h.canonicalName.toLowerCase()) || { canonicalName: h.canonicalName })
      : catalogItems.slice(0, 45);

  const candidateCompact = candidatePool.slice(0, 45).map((item) => ({
    name: item.canonicalName,
    ...(item.primaryMuscle ? { muscle: item.primaryMuscle } : {}),
    ...(item.equipmentRequired ? { gear: item.equipmentRequired } : {}),
    ...(item.mechanics ? { mech: item.mechanics } : {}),
  }));

  const activeFilters = Object.entries(filters || {})
    .filter(([, v]) => Boolean(v))
    .map(([k, v]) => `${k}=${v}`)
    .join(', ');

  const prompt = `User exercise search: "${cleanQuery}"${activeFilters ? `\nActive filters: ${activeFilters}` : ''}
Candidate exercises: ${JSON.stringify(candidateCompact)}
Select up to ${safeLimit} best matching exercises in relevance order using ONLY exact "name" strings from Candidate exercises.
Rules:
- Understand gym slang, typos, injuries/limitations (e.g. "knee friendly", "no lower back"), and equipment constraints.
- For general queries (e.g. "normal bench", "biceps", "upper chest"), prioritize standard compound or staple movements first.
- Return JSON array only: [{"canonicalName":"exact name","reason":"short 6-word reason"}]`;

  const aiText = await callGeminiApi(
    prompt,
    'Return ONLY a compact JSON array of exact exercise matches from the list.',
    {
      model: env.GEMINI_MODEL,
      timeoutMs: 6000,
      totalTimeoutMs: 11000,
      maxOutputTokens: 450,
      temperature: 0.1,
      responseMimeType: 'application/json',
    }
  );

  if (aiText) {
    try {
      const cleanJson = aiText.replace(/^```(?:json)?\s*|\s*```$/gi, '').trim();
      const parsed = JSON.parse(cleanJson);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return {
          matches: parsed.slice(0, safeLimit),
          interpretedBy: 'GEMINI_AI',
        };
      }
    } catch (err) {
      console.warn('[Gemini Service] Failed to parse smart search JSON response:', err.message);
    }
  }

  return {
    matches: heuristicTop.slice(0, safeLimit),
    interpretedBy: 'HEURISTIC_AI',
  };
}

function fallbackHeuristicSearch(query, catalogItemsOrNames, limit = 10) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return [];
  const qNorm = normalizeSearchText(q);
  const HEURISTIC_STOP_WORDS = new Set([
    'and', 'with', 'for', 'the', 'a', 'an', 'to', 'in', 'of',
    'workout', 'workouts', 'exercise', 'exercises', 'movement', 'day',
    'normal', 'simple', 'plain', 'regular', 'basic', 'easy', 'best',
  ]);
  // Split on whitespace/delimiters without breaking hyphenated codes like CH-001
  const rawTokens = q.split(/[\s,+/&_]+/).filter(Boolean);
  const tokens = rawTokens.filter((t) => !HEURISTIC_STOP_WORDS.has(t));
  const activeTokens = tokens.length > 0 ? tokens : rawTokens;
  const activePhraseNorm = activeTokens.map(normalizeSearchText).filter(Boolean).join(' ');

  const results = [];
  for (const item of catalogItemsOrNames) {
    const name = typeof item === 'string' ? item : (item.canonicalName || item.name || '');
    if (!name) continue;
    const lowerName = name.toLowerCase();
    const normName = normalizeSearchText(lowerName);
    const nameWords = normName ? normName.split(' ') : [];
    const code = typeof item === 'string' ? '' : String(item.exerciseCode || '').trim();
    const codeLower = code.toLowerCase();
    const aliasesLower =
      typeof item === 'string' || !Array.isArray(item.aliases)
        ? []
        : item.aliases.map((a) => String(a || '').toLowerCase());
    const aliasesNorm = aliasesLower.map(normalizeSearchText);
    const muscle = typeof item === 'string' ? '' : (item.primaryMuscle || '').toLowerCase();
    const equip = typeof item === 'string' ? '' : (item.equipmentRequired || '').toLowerCase();
    const mech = typeof item === 'string' ? '' : (item.mechanics || '').toLowerCase();
    let score = 0;
    const reasons = [];

    if (codeLower) {
      if (codeLower === q) {
        score += 300;
        reasons.push(`Exact exercise code match (${code})`);
      } else if (codeLower.startsWith(q)) {
        score += 180;
        reasons.push(`Exercise code prefix match (${code})`);
      } else if (q.length >= 2 && codeLower.includes(q)) {
        score += 100;
        reasons.push(`Exercise code match (${code})`);
      }
    }

    if (activePhraseNorm && !/^[a-z]{1,4}-/.test(q)) {
      if (normName === activePhraseNorm) {
        score += 120;
        reasons.push(`Exact match "${name}"`);
      } else if (normName.startsWith(activePhraseNorm)) {
        score += 75;
        reasons.push(`Starts with "${activePhraseNorm}"`);
      } else if (normName.includes(activePhraseNorm)) {
        score += 55;
        reasons.push(`Matches "${activePhraseNorm}"`);
      } else if (aliasesNorm.some((a) => a.includes(activePhraseNorm))) {
        score += 45;
        reasons.push(`Alias match "${activePhraseNorm}"`);
      }
    }

    for (const token of activeTokens) {
      const isCodeLikeToken = /^[a-z]{1,4}-([a-z0-9]*\d[a-z0-9]*)?$/i.test(token);
      if (codeLower && token !== q) {
        if (codeLower === token) {
          score += 220;
          reasons.push(`Exact exercise code match (${code})`);
          continue;
        } else if (codeLower.startsWith(token)) {
          score += 130;
          reasons.push(`Exercise code prefix match (${code})`);
          continue;
        } else if (token.length >= 2 && codeLower.includes(token)) {
          score += 75;
          reasons.push(`Exercise code match (${code})`);
        }
      }

      if (isCodeLikeToken) {
        if (lowerName.includes(token)) {
          score += 24;
          reasons.push(`Direct match for "${token}"`);
        }
        continue;
      }

      const spaceNormalized = token.includes('-') ? token.replace(/-/g, ' ') : token;
      const compactToken = token.includes('-') ? token.replace(/-/g, '') : token;
      const normToken = normalizeSearchText(token);
      let tokenMatched = false;

      if (lowerName.includes(token) || normName.includes(normToken) || (spaceNormalized !== token && lowerName.includes(spaceNormalized))) {
        score += 28;
        reasons.push(`Direct match for "${token}"`);
        tokenMatched = true;
      } else if (aliasesLower.some((a) => a.includes(token) || (spaceNormalized !== token && a.includes(spaceNormalized))) || aliasesNorm.some((a) => a.includes(normToken))) {
        score += 22;
        reasons.push(`Alias match for "${token}"`);
        tokenMatched = true;
      } else if (muscle.includes(token) || equip.includes(token) || mech.includes(token)) {
        score += 15;
        reasons.push(`Matches ${muscle || equip || mech}`);
        tokenMatched = true;
      }

      const syns = exerciseSearchSynonyms[token] || exerciseSearchSynonyms[compactToken] || [];
      for (const s of syns) {
        if (lowerName.includes(s) || muscle.includes(s) || aliasesLower.some((a) => a.includes(s))) {
          score += 14;
          reasons.push(`Related to ${s}`);
          tokenMatched = true;
          break;
        }
      }

      if (!tokenMatched && normToken.length >= 4) {
        const maxDist = normToken.length >= 7 ? 2 : 1;
        for (const word of nameWords) {
          if (word.length < 3) continue;
          const dist = boundedLevenshtein(normToken, word, maxDist);
          if (dist <= maxDist) {
            score += dist === 1 ? 16 : 10;
            reasons.push(`Close match for "${token}"`);
            break;
          }
        }
      }
    }

    if (score > 0) {
      results.push({
        canonicalName: name,
        score,
        reason: reasons[0] || `Related match for "${query}"`,
      });
    }
  }

  results.sort((a, b) => b.score - a.score || a.canonicalName.localeCompare(b.canonicalName));
  return results.slice(0, limit).map((r) => ({
    canonicalName: r.canonicalName,
    reason: r.reason,
  }));
}

/**
 * Low-token AI Food Smart Search using gemini-2.5-flash-lite over pre-filtered DB candidates.
 * Handles generic/colloquial queries like "normal dosa" -> "Crispy Paper Roast Dosa", etc.
 */
async function smartSearchFoods({ query, candidateFoods = [], limit = 12 }) {
  if (!query || !query.trim() || !Array.isArray(candidateFoods) || candidateFoods.length === 0) {
    return { names: [], interpretedBy: 'EMPTY' };
  }

  const cleanQuery = query.trim();
  const safeLimit = Math.min(20, Math.max(1, Number(limit) || 12));
  const compactList = candidateFoods.slice(0, 40).map((f) =>
    typeof f === 'string' ? f : f.name
  );

  const prompt = `User food search: "${cleanQuery}"
Database foods: ${JSON.stringify(compactList)}
Select up to ${safeLimit} best matching or related food names from Database foods in relevance order.
Rules:
- Use ONLY exact strings from Database foods.
- If user asks for a generic/plain food (e.g. "normal dosa", "plain rice", "simple roti"), rank plain/classic/standard variants first, then close variants.
- Always return related dishes if any exist (avoid returning empty).
Return JSON array of strings only: ["Exact Food Name 1","Exact Food Name 2"]`;

  const aiText = await callGeminiApi(
    prompt,
    'Return ONLY a valid JSON array of exact food name strings from the provided list.',
    {
      model: env.GEMINI_MODEL,
      timeoutMs: 4000,
      totalTimeoutMs: 9000,
      maxOutputTokens: 250,
      temperature: 0.1,
      responseMimeType: 'application/json',
    }
  );

  if (aiText) {
    try {
      const cleanJson = aiText.replace(/^```(?:json)?\s*|\s*```$/gi, '').trim();
      const parsed = JSON.parse(cleanJson);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return {
          names: parsed.map((n) => String(n || '').trim()).filter(Boolean).slice(0, safeLimit),
          interpretedBy: 'GEMINI_AI',
        };
      }
    } catch (err) {
      console.warn('[Gemini Service] Failed to parse smart food search JSON:', err.message);
    }
  }

  return {
    names: compactList.slice(0, safeLimit),
    interpretedBy: 'HEURISTIC_AI',
  };
}

/**
 * Generates a structured, beginner-friendly Exercise definition from a user query using Gemini.
 */
async function generateExerciseDefinition(query) {
  const cleanQuery = String(query || '').trim();
  if (!cleanQuery) return null;

  const prompt = `You are a certified strength & conditioning coach. A user searched for the exercise: "${cleanQuery}".
Return ONLY a valid JSON object representing this real gym or bodyweight exercise, with beginner-friendly common names and clear cues.

Required JSON schema:
{
  "canonicalName": "Standard clean exercise name (e.g. 'Bayesian Cable Curl', 'Barbell Hip Thrust')",
  "aliases": ["2 to 4 common or beginner names for this exercise, NOT including canonicalName"],
  "primaryMuscle": "Primary muscle name (e.g. 'Biceps Brachii', 'Gluteus Maximus', 'Pectoralis Major', 'Latissimus Dorsi', 'Quadriceps')",
  "secondaryMuscles": ["1 to 3 supporting muscles"],
  "movementPattern": "One of: ${MovementPatterns.join(', ')}",
  "equipmentRequired": "One of: ${EquipmentTypes.join(', ')}",
  "skillLevel": "One of: ${SkillLevels.join(', ')}",
  "laterality": "One of: ${LateralityTypes.join(', ')}",
  "exerciseType": "One of: ${ExerciseTypes.join(', ')}",
  "mechanics": "One of: ${MechanicsTypes.join(', ')}",
  "force": "One of: ${ForceTypes.join(', ')}",
  "coachingCues": ["3 short, actionable form cues a beginner can understand"],
  "instructions": ["3 clear step-by-step setup and execution steps"],
  "contraindications": ["1 to 2 safety cautions if any"]
}`;

  const rawText = await callGeminiApi(
    prompt,
    'You are an exercise physiology database assistant. Output strictly valid JSON matching the requested schema.',
    {
      model: env.GEMINI_MODEL,
      temperature: 0.2,
      maxOutputTokens: 750,
      responseMimeType: 'application/json',
      timeoutMs: 9000,
    }
  );

  if (rawText) {
    try {
      const jsonStr = rawText.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
      const parsed = JSON.parse(jsonStr);
      if (parsed && parsed.canonicalName && parsed.primaryMuscle) {
        const canonicalName = String(parsed.canonicalName).trim();
        const canonicalLower = canonicalName.toLowerCase();
        const seenAliases = new Set([canonicalLower]);
        const aliases = (Array.isArray(parsed.aliases) ? parsed.aliases : [])
          .map((a) => String(a || '').trim())
          .filter((a) => {
            const lower = a.toLowerCase();
            if (!a || seenAliases.has(lower)) return false;
            seenAliases.add(lower);
            return true;
          })
          .slice(0, 5);

        const rawPattern = String(parsed.movementPattern || '').toUpperCase();
        const rawEquipment = String(parsed.equipmentRequired || '').toUpperCase();
        const rawSkill = String(parsed.skillLevel || '').toUpperCase();
        const rawLat = String(parsed.laterality || '').toUpperCase();
        const rawType = String(parsed.exerciseType || '').toUpperCase();
        const rawMech = String(parsed.mechanics || '').toUpperCase();
        const rawForce = String(parsed.force || '').toUpperCase();
        const movementPattern = MovementPatterns.includes(rawPattern) ? rawPattern : 'ISOLATION';
        const equipmentRequired = EquipmentTypes.includes(rawEquipment) ? rawEquipment : 'BODYWEIGHT';
        const skillLevel = SkillLevels.includes(rawSkill) ? rawSkill : 'BEGINNER';
        const baseMeta = { canonicalName, aliases, movementPattern, equipmentRequired };

        return {
          canonicalName,
          aliases,
          primaryMuscle: String(parsed.primaryMuscle).trim(),
          secondaryMuscles: Array.isArray(parsed.secondaryMuscles)
            ? parsed.secondaryMuscles.map((m) => String(m).trim()).filter(Boolean).slice(0, 4)
            : [],
          movementPattern,
          equipmentRequired,
          skillLevel,
          laterality: LateralityTypes.includes(rawLat) ? rawLat : inferExerciseLaterality(baseMeta),
          exerciseType: ExerciseTypes.includes(rawType) ? rawType : inferExerciseType(baseMeta),
          mechanics: MechanicsTypes.includes(rawMech) ? rawMech : inferMechanics(baseMeta),
          force: ForceTypes.includes(rawForce) ? rawForce : inferForce(baseMeta),
          coachingCues: Array.isArray(parsed.coachingCues)
            ? parsed.coachingCues.map((c) => String(c).trim()).filter(Boolean).slice(0, 5)
            : [],
          instructions: Array.isArray(parsed.instructions)
            ? parsed.instructions.map((s) => String(s).trim()).filter(Boolean).slice(0, 6)
            : [],
          contraindications: Array.isArray(parsed.contraindications)
            ? parsed.contraindications.map((c) => String(c).trim()).filter(Boolean).slice(0, 4)
            : [],
          source: 'GEMINI_AI',
        };
      }
    } catch (err) {
      console.warn('[Gemini Service] Failed to parse generateExerciseDefinition JSON:', err.message);
    }
  }

  return null;
}

const net = require('node:net');
const dns = require('node:dns').promises;

function isPrivateOrReservedIp(ip) {
  if (!ip) return true;
  const normalized = ip.toLowerCase();
  if (normalized.startsWith('::ffff:')) {
    return isPrivateOrReservedIp(normalized.slice(7));
  }
  if (net.isIPv4(normalized)) {
    const parts = normalized.split('.').map(Number);
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    return false;
  }
  if (net.isIPv6(normalized)) {
    if (normalized === '::1' || normalized === '::') return true;
    if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true; // ULA fc00::/7
    if (normalized.startsWith('fe8') || normalized.startsWith('fe9') || normalized.startsWith('fea') || normalized.startsWith('feb')) return true; // Link-local fe80::/10
    return false;
  }
  return true;
}

async function fetchImageAsInlinePart(imageUrl) {
  if (!imageUrl || typeof imageUrl !== 'string') return null;
  if (imageUrl.startsWith('data:image/')) {
    const match = imageUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+)(?:;[^;,]+)*;base64,([\s\S]+)$/i);
    if (match) {
      return { inlineData: { mimeType: match[1], data: match[2].replace(/\s+/g, '') } };
    }
    return null;
  }
  if (!/^https?:\/\//i.test(imageUrl)) return null;
  try {
    const parsed = new URL(imageUrl);
    const host = parsed.hostname.replace(/^\[|\]$/g, '').toLowerCase();
    if (
      host === 'localhost' ||
      host.endsWith('.local') ||
      host.endsWith('.internal')
    ) {
      return null;
    }
    if (net.isIP(host)) {
      if (isPrivateOrReservedIp(host)) return null;
    } else {
      const resolved = await dns.lookup(host, { all: true }).catch(() => []);
      if (!resolved.length || resolved.some((entry) => isPrivateOrReservedIp(entry.address))) {
        return null;
      }
    }
  } catch {
    return null;
  }
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(imageUrl, { signal: controller.signal, redirect: 'error' });
    if (!res.ok) return null;
    const contentType = res.headers.get('content-type') || 'image/jpeg';
    if (!contentType.startsWith('image/')) return null;
    const arrayBuf = await res.arrayBuffer();
    if (arrayBuf.byteLength > 4 * 1024 * 1024) return null; // Cap at 4MB
    return {
      inlineData: {
        mimeType: contentType.split(';')[0],
        data: Buffer.from(arrayBuf).toString('base64'),
      },
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timeoutId);
  }
}

async function analyzeExerciseRequest({ name, howItIsDone, targetMuscle, machineImageUrl }) {
  const imagePart = await fetchImageAsInlinePart(machineImageUrl);
  const photoSummary = imagePart
    ? 'Attached as inline image'
    : (machineImageUrl && !String(machineImageUrl).startsWith('data:') ? String(machineImageUrl).slice(0, 300) : 'Not provided');

  const promptText = `You are a biomechanics & gym equipment specialist reviewing a user's request to add a missing exercise to the RepReaper database.
User-submitted details:
- Exercise Name: ${name}
- Target Muscle: ${targetMuscle}
- How it is done: ${howItIsDone}
- Machine / Equipment Photo: ${photoSummary}

Analyze the user's description and the attached machine image (if visible) and return ONLY a valid JSON object (no markdown) with these exact fields:
{
  "canonicalName": "Clean standardized exercise name (2-5 words)",
  "aliases": ["1 to 3 common alternative names"],
  "movementPattern": "One of: ${MovementPatterns.join(', ')}",
  "primaryMuscle": "Primary anatomical muscle (e.g. Chest, Lats, Quads, Shoulders, Biceps, Triceps, Hamstrings, Glutes, Core)",
  "secondaryMuscles": ["1 to 3 secondary muscles"],
  "equipmentRequired": "One of: ${EquipmentTypes.join(', ')}",
  "skillLevel": "One of: ${SkillLevels.join(', ')}",
  "laterality": "One of: ${LateralityTypes.join(', ')} (UNILATERAL if single-arm/single-leg/one-side-at-a-time)",
  "exerciseType": "One of: ${ExerciseTypes.join(', ')}",
  "mechanics": "One of: ${MechanicsTypes.join(', ')} (COMPOUND multi-joint or ISOLATION single-joint)",
  "force": "One of: ${ForceTypes.join(', ')}",
  "isRealExercise": true,
  "authenticityReason": "1 sentence verifying whether this is a real biomechanically valid exercise or fake/spam/nonsense",
  "instructions": ["Step 1", "Step 2", "Step 3", "Step 4"],
  "coachingCues": ["Cue 1", "Cue 2", "Cue 3"],
  "contraindications": ["Any safety warning or joint caution"],
  "machineIdentified": "Short description of the machine/equipment seen or inferred",
  "analysisSummary": "2-3 sentence admin review report summarizing biomechanics, safety, and whether this should be approved",
  "confidence": "HIGH, MEDIUM, or LOW"
}`;

  const parts = imagePart ? [imagePart, { text: promptText }] : [{ text: promptText }];

  const raw = await callGeminiApi(promptText, 'Return only valid JSON.', {
    model: env.GEMINI_MODEL,
    parts,
    temperature: 0.2,
    maxOutputTokens: 900,
    timeoutMs: 9000,
    totalTimeoutMs: 12000,
    responseMimeType: 'application/json',
  });

  if (raw) {
    try {
      const cleaned = raw.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
      const parsed = JSON.parse(cleaned);
      if (parsed && parsed.canonicalName) {
        const rawPattern = String(parsed.movementPattern || '').trim().toUpperCase();
        const movementPattern = MovementPatterns.includes(rawPattern) ? rawPattern : 'ISOLATION';
        const rawEquip = String(parsed.equipmentRequired || '').trim().toUpperCase();
        const equipmentRequired = EquipmentTypes.includes(rawEquip) ? rawEquip : 'MACHINES';
        const rawSkill = String(parsed.skillLevel || '').trim().toUpperCase();
        const rawLat = String(parsed.laterality || '').trim().toUpperCase();
        const rawType = String(parsed.exerciseType || '').trim().toUpperCase();
        const rawMech = String(parsed.mechanics || '').trim().toUpperCase();
        const rawForce = String(parsed.force || '').trim().toUpperCase();
        const rawConf = String(parsed.confidence || '').trim().toUpperCase();
        const baseMeta = {
          canonicalName: parsed.canonicalName,
          aliases: Array.isArray(parsed.aliases) ? parsed.aliases : [],
          movementPattern,
          equipmentRequired,
          laterality: LateralityTypes.includes(rawLat) ? rawLat : undefined,
        };

        return {
          canonicalName: String(parsed.canonicalName).trim().slice(0, 120),
          aliases: Array.isArray(parsed.aliases) ? parsed.aliases.map((a) => String(a).trim()).filter(Boolean).slice(0, 4) : [],
          movementPattern,
          primaryMuscle: String(parsed.primaryMuscle || targetMuscle).trim(),
          secondaryMuscles: Array.isArray(parsed.secondaryMuscles) ? parsed.secondaryMuscles.map((m) => String(m).trim()).filter(Boolean).slice(0, 4) : [],
          equipmentRequired,
          skillLevel: SkillLevels.includes(rawSkill) ? rawSkill : 'BEGINNER',
          laterality: inferExerciseLaterality(baseMeta),
          exerciseType: ExerciseTypes.includes(rawType) ? rawType : 'STRENGTH',
          mechanics: MechanicsTypes.includes(rawMech)
            ? rawMech
            : inferMechanics(baseMeta),
          force: ForceTypes.includes(rawForce)
            ? rawForce
            : inferForce(baseMeta),
          isRealExercise: parsed.isRealExercise !== false,
          authenticityReason: String(parsed.authenticityReason || '').trim(),
          instructions: Array.isArray(parsed.instructions) ? parsed.instructions.map((s) => String(s).trim()).filter(Boolean).slice(0, 6) : [howItIsDone],
          coachingCues: Array.isArray(parsed.coachingCues) ? parsed.coachingCues.map((c) => String(c).trim()).filter(Boolean).slice(0, 5) : [],
          contraindications: Array.isArray(parsed.contraindications) ? parsed.contraindications.map((c) => String(c).trim()).filter(Boolean).slice(0, 4) : [],
          machineIdentified: String(parsed.machineIdentified || 'Gym equipment').trim(),
          analysisSummary: String(parsed.analysisSummary || 'AI-generated biomechanical report ready for admin review.').trim(),
          confidence: ['HIGH', 'MEDIUM', 'LOW'].includes(rawConf) ? rawConf : 'MEDIUM',
        };
      }
    } catch (err) {
      console.warn('[Gemini Service] Failed to parse analyzeExerciseRequest JSON:', err.message);
    }
  }

  // Deterministic fallback when AI is unavailable
  const combinedText = `${name || ''} ${howItIsDone || ''}`.toLowerCase();
  let inferredEquipment = 'MACHINES';
  if (/\b(dumbbell|db)\b/i.test(combinedText)) inferredEquipment = 'DUMBBELLS';
  else if (/\b(barbell|ez[- ]bar|smith)\b/i.test(combinedText)) inferredEquipment = /\bsmith\b/i.test(combinedText) ? 'MACHINES' : 'BARBELL';
  else if (/\b(cable|pulley|rope)\b/i.test(combinedText)) inferredEquipment = 'CABLES';
  else if (/\b(kettlebell|kb)\b/i.test(combinedText)) inferredEquipment = 'KETTLEBELL';
  else if (/\b(band|resistance band)\b/i.test(combinedText)) inferredEquipment = 'RESISTANCE_BANDS';
  else if (/\b(pull[- ]up bar|chin[- ]up bar)\b/i.test(combinedText)) inferredEquipment = 'PULL_UP_BAR';
  else if (/\b(bodyweight|calisthenics|push[- ]up|plank)\b/i.test(combinedText)) inferredEquipment = 'BODYWEIGHT';

  const fallbackMeta = {
    canonicalName: String(name || 'Custom Exercise').trim(),
    movementPattern: 'ISOLATION',
    equipmentRequired: inferredEquipment,
  };
  return {
    canonicalName: fallbackMeta.canonicalName,
    aliases: [],
    movementPattern: fallbackMeta.movementPattern,
    primaryMuscle: String(targetMuscle || 'Full Body').trim(),
    secondaryMuscles: [],
    equipmentRequired: inferredEquipment,
    skillLevel: 'BEGINNER',
    laterality: inferExerciseLaterality({ canonicalName: `${name} ${howItIsDone}` }),
    exerciseType: inferExerciseType(fallbackMeta),
    mechanics: inferMechanics(fallbackMeta),
    force: inferForce(fallbackMeta),
    isRealExercise: true,
    authenticityReason: 'Pending manual admin verification (AI offline).',
    instructions: String(howItIsDone || '')
      .split(/\n|\.\s+/)
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 6),
    coachingCues: ['Control the eccentric phase', 'Maintain stable posture throughout the range of motion'],
    contraindications: ['Stop immediately if sharp joint pain occurs'],
    machineIdentified: 'User-submitted equipment photo attached for visual inspection',
    analysisSummary: 'AI vision analysis was unavailable; structured form pre-filled from user submission for admin verification.',
    confidence: 'LOW',
  };
}

async function enrichFoodBatch(foods = []) {
  if (!Array.isArray(foods) || foods.length === 0) return [];
  const compact = foods.slice(0, 20).map((f) => ({
    id: String(f._id || f.slug || f.name),
    name: f.name,
    portion: f.portion,
    calories: f.calories,
    protein: f.protein,
    carbs: f.carbs,
    fat: f.fat,
    category: f.category,
    cuisine: f.cuisine,
  }));

  const prompt = `You are a sports nutritionist auditing a fitness app food database.
Review these food items and fix any missing/unrealistic macros, generic cuisine ("General"), or wrong category.
Keep accurate items unchanged. Return ONLY a JSON array of objects with keys:
id, name, portion, calories, protein, carbs, fat, category (${NutritionFoodCategories.join('|')}), cuisine.
Items: ${JSON.stringify(compact)}`;

  const raw = await callGeminiApi(prompt, 'Return only valid JSON array.', {
    model: env.GEMINI_MODEL,
    temperature: 0.1,
    maxOutputTokens: 1600,
    timeoutMs: 12000,
    totalTimeoutMs: 30000,
    responseMimeType: 'application/json',
  });
  if (!raw) return [];
  try {
    const cleaned = raw.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
    let parsed;
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      const arrayStart = cleaned.indexOf('[');
      const arrayEnd = cleaned.lastIndexOf(']');
      if (arrayStart === -1 || arrayEnd <= arrayStart) {
        throw new Error('Response did not contain a JSON array');
      }
      parsed = JSON.parse(cleaned.slice(arrayStart, arrayEnd + 1));
    }
    const items = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed?.items)
        ? parsed.items
        : Array.isArray(parsed?.foods)
          ? parsed.foods
          : [];
    return items
      .filter((item) => item && (item.id !== undefined && item.id !== null))
      .map((item) => {
        const normalizedCategory = item.category ? String(item.category).trim().toUpperCase() : undefined;
        return {
          ...item,
          id: String(item.id),
          ...(normalizedCategory && NutritionFoodCategories.includes(normalizedCategory)
            ? { category: normalizedCategory }
            : {}),
          ...(typeof item.cuisine === 'string' ? { cuisine: item.cuisine.trim() } : {}),
        };
      });
  } catch (err) {
    console.warn('[Gemini Service] Failed to parse enrichFoodBatch JSON:', err.message);
    return [];
  }
}

module.exports = {
  getReaperCoachAdvice,
  analyzeWorkoutSession,
  generateAiRoutine,
  smartSearchExercises,
  smartSearchFoods,
  fallbackHeuristicSearch,
  generateExerciseDefinition,
  analyzeExerciseRequest,
  enrichFoodBatch,
};
