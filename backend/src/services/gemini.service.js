const env = require('../config/env');
const { ROUTINE_TARGET_MUSCLES } = require('../constants/routine.constants');

const GEMINI_API_ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models';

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
  const apiKey = env.GEMINI_API_KEY;

  if (apiKey) {
    const candidateModels = options.model
      ? [options.model, 'gemini-3.1-flash-lite', 'gemini-3.5-flash-lite']
      : ['gemini-3.1-flash-lite', 'gemini-3.5-flash-lite', 'gemini-3.8-flash'];

    for (const model of candidateModels) {
      try {
        const url = `${GEMINI_API_ENDPOINT}/${model}:generateContent?key=${apiKey}`;
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), options.timeoutMs ?? 7000);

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
                parts: [{ text: prompt }],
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
          console.warn(`[Gemini Service] Model ${model} returned status ${response.status}.`);
          continue; // Try next candidate model
        }

        const data = await response.json();
        const candidateText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (candidateText) {
          return candidateText.trim();
        }
        console.warn(`[Gemini Service] Model ${model} returned empty content.`);
      } catch (err) {
        console.warn(`[Gemini Service] Model ${model} attempt failed:`, err.message);
      }
    }
  }

  // Resilient heuristic fallback
  return null;
}

/**
 * Grim Reaper AI Coach: Answers questions and form advice
 */
async function getReaperCoachAdvice({ message, profile = {}, context = {} }) {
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
  const completedSets = session.totalCompletedSets || (session.exercises || []).reduce((acc, ex) => acc + (ex.sets || []).filter(s => s.isCompleted).length, 0);
  const avgRpe = session.avgRpe || 8;
  const durationMin = Math.round((session.durationSeconds || 1800) / 60);

  const prompt = `
Session Data:
- Title: ${session.name || 'Strength Session'}
- Total Volume: ${totalVolume} kg
- Completed Sets: ${completedSets}
- Duration: ${durationMin} minutes
- Average RPE: ${avgRpe}
- Athlete Rank: ${profile.reaperRank || 'TRAINEE'}

Provide a 2-3 paragraph post-workout verdict as the Grim Reaper. Critique volume execution, rate intensity, and specify recovery instructions.
`;

  const aiText = await callGeminiApi(prompt);
  if (aiText) return aiText;

  // Fallback verdict
  return `### **The Reaper's Verdict**\n\n**Tonnage Acknowledged:** You moved **${totalVolume.toLocaleString()} kg** across **${completedSets} working sets** in **${durationMin} minutes** at an average effort of **RPE ${avgRpe}**.\n\nYour tribute has been recorded into the immutable ledger. Muscle fibers have broken; consume your proteins, rehydrate your cells, and let sleep weave iron into your sinews. Prepare for the next trial.`;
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
}) {
  const targetFocus = targetMuscles.length
    ? targetMuscles.join(', ')
    : 'No specific groups; create a balanced full-body routine.';
  const prompt = `
Create a safe, balanced ${daysPerWeek}-day ${goal} routine for an ${experience} lifter.
Available equipment: ${equipment.join(', ')}.
Target muscle groups to emphasize: ${targetFocus}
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
      model: 'gemini-3.1-flash-lite',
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
 * (e.g. "tri", "trice", "bice and back", "tight chest", "winged lats", "sqaut") using Gemini AI,
 * with resilient offline heuristic fallback.
 */
async function smartSearchExercises({ query, availableExercises = [], limit = 10 }) {
  if (!query || !query.trim()) {
    return { matches: [], interpretedBy: 'EMPTY' };
  }

  const cleanQuery = query.trim();
  const catalogNames = availableExercises.map((e) => (typeof e === 'string' ? e : e.canonicalName || e.name)).filter(Boolean);

  const prompt = `
Lifter Search Query: "${cleanQuery}"

Target Catalogue Exercises (sample of up to 120 valid names):
${JSON.stringify(catalogNames.slice(0, 120))}

Interpret what movement, muscle groups, anatomy, or biomechanical relief the lifter is searching for:
- Shorthand / Slang: "tri" or "trice" = Triceps; "bi" or "bice" = Biceps; "delts" = Shoulders/Deltoids; "abs" = Core/Abdominals; "quads" = Quadriceps; "hams" = Hamstrings; "glutes" = Glutes.
- Multi-muscle / Split: "bice and back" = Biceps curls + Lat/Upper back pulling; "chest trice" = Pectoral presses/flyes + Tricep extensions.
- Symptoms / Needs: "tight chest" = Chest stretches, mobility openers, deep ROM flyes, and upper-back scapular retractors (e.g. Face Pull, Doorway Stretch).
- Common typos: "sqaut" = Squat, "benc" = Bench Press, "rdl" = Romanian Deadlift.

Select up to ${limit} exercises from the target catalogue that best satisfy this search.
For each exercise, provide a crisp 1-sentence reason explaining why it matches what the lifter is asking for.
Return ONLY valid JSON in this format:
[
  { "canonicalName": "exact name from catalogue", "reason": "1-sentence reason" }
]
`;

  const aiText = await callGeminiApi(
    prompt,
    'You are an expert exercise physiologist and AI search engine for a gym app. Return only valid JSON array.',
    {
      model: 'gemini-3.1-flash-lite',
      timeoutMs: 8000,
      maxOutputTokens: 1000,
      responseMimeType: 'application/json',
    }
  );

  if (aiText) {
    try {
      const cleanJson = aiText.replace(/^```(?:json)?\s*|\s*```$/gi, '').trim();
      const parsed = JSON.parse(cleanJson);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return {
          matches: parsed.slice(0, limit),
          interpretedBy: 'GEMINI_AI',
        };
      }
    } catch (err) {
      console.warn('[Gemini Service] Failed to parse smart search JSON response:', err.message);
    }
  }

  // Resilient heuristic fallback
  return {
    matches: fallbackHeuristicSearch(cleanQuery, catalogNames, limit),
    interpretedBy: 'HEURISTIC_AI',
  };
}

function fallbackHeuristicSearch(query, catalogNames, limit = 10) {
  const q = query.toLowerCase();
  const STOP_WORDS = new Set(['and', 'with', 'for', 'the', 'a', 'to', 'in', 'of', 'workout', 'exercises', 'day']);
  const tokens = q.split(/[\s,+/&]+/).filter((t) => t.length > 0 && !STOP_WORDS.has(t));

  const SYNONYMS = {
    tri: ['tricep', 'triceps', 'skull crusher', 'pushdown', 'dip'],
    tris: ['tricep', 'triceps', 'skull crusher', 'pushdown', 'dip'],
    trice: ['tricep', 'triceps', 'skull crusher', 'pushdown', 'dip'],
    tricep: ['tricep', 'triceps', 'dip', 'pushdown'],
    triceps: ['tricep', 'triceps', 'dip', 'pushdown'],
    bi: ['bicep', 'biceps', 'curl', 'chin-up'],
    bis: ['bicep', 'biceps', 'curl', 'chin-up'],
    bice: ['bicep', 'biceps', 'curl', 'chin-up'],
    bicep: ['bicep', 'biceps', 'curl', 'chin-up'],
    biceps: ['bicep', 'biceps', 'curl', 'chin-up'],
    back: ['lat', 'row', 'pull', 'deadlift', 'rhomboid'],
    chest: ['bench', 'fly', 'press', 'push-up', 'dip', 'pectoral'],
    tight: ['stretch', 'mobility', 'face pull', 'fly', 'foam roll'],
    delts: ['shoulder', 'overhead', 'lateral raise', 'face pull'],
    quads: ['squat', 'leg extension', 'lunge', 'leg press'],
    hams: ['deadlift', 'leg curl', 'rdl', 'good morning'],
    abs: ['plank', 'crunch', 'leg raise', 'ab wheel'],
  };

  const results = [];
  for (const name of catalogNames) {
    const lowerName = name.toLowerCase();
    let score = 0;
    const reasons = [];

    for (const token of tokens) {
      if (lowerName.includes(token)) {
        score += 15;
        reasons.push(`Direct match for "${token}"`);
      }
      const syns = SYNONYMS[token] || [];
      for (const s of syns) {
        if (lowerName.includes(s)) {
          score += 10;
          reasons.push(`Targets ${s} (synonym for "${token}")`);
          break;
        }
      }
    }

    if (score > 0) {
      results.push({
        canonicalName: name,
        score,
        reason: reasons[0] || `Recommended match for "${query}"`,
      });
    }
  }

  results.sort((a, b) => b.score - a.score);
  return results.slice(0, limit).map((r) => ({
    canonicalName: r.canonicalName,
    reason: r.reason,
  }));
}

const VALID_MOVEMENT_PATTERNS = new Set([
  'SQUAT', 'HINGE', 'PUSH_HORIZONTAL', 'PUSH_VERTICAL',
  'PULL_HORIZONTAL', 'PULL_VERTICAL', 'CARRY', 'CORE', 'ISOLATION',
]);

const VALID_EQUIPMENT_TYPES = new Set([
  'BODYWEIGHT', 'DUMBBELLS', 'BARBELL', 'KETTLEBELL',
  'CABLES', 'MACHINES', 'RESISTANCE_BANDS', 'PULL_UP_BAR', 'FULL_GYM',
]);

const VALID_SKILL_LEVELS = new Set(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']);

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
  "movementPattern": "One of: SQUAT, HINGE, PUSH_HORIZONTAL, PUSH_VERTICAL, PULL_HORIZONTAL, PULL_VERTICAL, CARRY, CORE, ISOLATION",
  "equipmentRequired": "One of: BODYWEIGHT, DUMBBELLS, BARBELL, KETTLEBELL, CABLES, MACHINES, RESISTANCE_BANDS, PULL_UP_BAR, FULL_GYM",
  "skillLevel": "One of: BEGINNER, INTERMEDIATE, ADVANCED",
  "coachingCues": ["3 short, actionable form cues a beginner can understand"],
  "instructions": ["3 clear step-by-step setup and execution steps"]
}`;

  const rawText = await callGeminiApi(
    prompt,
    'You are an exercise physiology database assistant. Output strictly valid JSON matching the requested schema.',
    {
      temperature: 0.2,
      maxOutputTokens: 700,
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

        const movementPattern = VALID_MOVEMENT_PATTERNS.has(String(parsed.movementPattern || '').toUpperCase())
          ? String(parsed.movementPattern).toUpperCase()
          : 'ISOLATION';
        const equipmentRequired = VALID_EQUIPMENT_TYPES.has(String(parsed.equipmentRequired || '').toUpperCase())
          ? String(parsed.equipmentRequired).toUpperCase()
          : 'BODYWEIGHT';
        const skillLevel = VALID_SKILL_LEVELS.has(String(parsed.skillLevel || '').toUpperCase())
          ? String(parsed.skillLevel).toUpperCase()
          : 'BEGINNER';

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
          coachingCues: Array.isArray(parsed.coachingCues)
            ? parsed.coachingCues.map((c) => String(c).trim()).filter(Boolean).slice(0, 5)
            : [],
          instructions: Array.isArray(parsed.instructions)
            ? parsed.instructions.map((s) => String(s).trim()).filter(Boolean).slice(0, 6)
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

module.exports = {
  callGeminiApi,
  getReaperCoachAdvice,
  analyzeWorkoutSession,
  generateAiRoutine,
  smartSearchExercises,
  fallbackHeuristicSearch,
  generateExerciseDefinition,
};
