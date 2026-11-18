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
    try {
      const model = options.model || 'gemini-1.5-flash';
      const url = `${GEMINI_API_ENDPOINT}/${model}:generateContent?key=${apiKey}`;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), options.timeoutMs ?? 6000);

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
            temperature: options.temperature ?? 0.7,
            maxOutputTokens: options.maxOutputTokens ?? 800,
            ...(options.responseMimeType ? { responseMimeType: options.responseMimeType } : {}),
          },
        }),
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        console.warn(`[Gemini Service] API request failed with status ${response.status}.`);
        return null;
      }

      const data = await response.json();
      const candidateText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (candidateText) {
        return candidateText.trim();
      }
      console.warn('[Gemini Service] API response did not contain generated text.');
    } catch (err) {
      // Graceful fallback for offline sandbox or network interruptions
      console.warn('[Gemini Service] Falling back to heuristic response due to network/API status:', err.message);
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

module.exports = {
  callGeminiApi,
  getReaperCoachAdvice,
  analyzeWorkoutSession,
  generateAiRoutine,
};
