const env = require('../config/env');

const GEMINI_API_ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent';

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
async function callGeminiApi(prompt, systemInstruction = REAPER_SYSTEM_INSTRUCTION) {
  const apiKey = env.GEMINI_API_KEY;

  if (apiKey) {
    try {
      const url = `${GEMINI_API_ENDPOINT}?key=${apiKey}`;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 6000);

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
            temperature: 0.7,
            maxOutputTokens: 800,
          },
        }),
      });

      clearTimeout(timeoutId);

      if (response.ok) {
        const data = await response.json();
        const candidateText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (candidateText) {
          return candidateText.trim();
        }
      }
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
async function generateAiRoutine({ goal = 'STRENGTH', daysPerWeek = 4, equipment = ['BARBELL', 'DUMBBELLS'], experience = 'INTERMEDIATE' }) {
  const prompt = `
Generate a structured, high-yield ${daysPerWeek}-day training split tailored for an ${experience} lifter focusing on ${goal}. Available equipment: ${equipment.join(', ')}.
Format as markdown with Day-by-Day exercises, sets (3-4 sets), rep ranges (5-8 for strength, 8-12 for hypertrophy), and RPE guidance.
`;

  const aiText = await callGeminiApi(prompt);
  if (aiText) return aiText;

  // Fallback structured routine
  return `### **Reaper's Crucible Routine (${daysPerWeek}-Day Split)**\n\n#### **Day 1: Heavy Anterior (Squat & Press)**\n- Barbell Back Squat: 4 sets x 6 reps (RPE 8, 3 min rest)\n- Overhead Press: 3 sets x 8 reps (RPE 8, 2 min rest)\n- Romanian Deadlift: 3 sets x 10 reps (RPE 7, 2 min rest)\n- Standing Calf Raises: 3 sets x 15 reps (RPE 9, 90s rest)\n\n#### **Day 2: Posterior & Horizontal Pull**\n- Conventional Deadlift: 3 sets x 5 reps (RPE 8.5, 3 min rest)\n- Barbell Bent-Over Row: 4 sets x 8 reps (RPE 8, 2 min rest)\n- Incline Dumbbell Bench Press: 3 sets x 10 reps (RPE 8, 2 min rest)\n- Hanging Leg Raises: 3 sets x 12 reps (RPE 8, 60s rest)`;
}

module.exports = {
  callGeminiApi,
  getReaperCoachAdvice,
  analyzeWorkoutSession,
  generateAiRoutine,
};
