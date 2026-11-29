export function buildDeterministicSessionFeedback(workout) {
  if (!workout) return null;

  const exercises = Array.isArray(workout.exercises) ? workout.exercises : [];
  const allSets = exercises.flatMap((ex) => ex.sets || []);
  const completedSets = allSets.filter((s) => s.isCompleted !== false);
  const workingSets = completedSets.filter((s) => (s.setType || 'WORKING') !== 'WARMUP');

  const rpeValues = completedSets
    .map((s) => Number(s.rpe))
    .filter((v) => Number.isFinite(v) && v > 0);
  const avgRpe = rpeValues.length
    ? (rpeValues.reduce((sum, v) => sum + v, 0) / rpeValues.length).toFixed(1)
    : workout.perceivedRpe || null;

  let topSet = null;
  for (const ex of exercises) {
    for (const s of ex.sets || []) {
      if (s.isCompleted === false) continue;
      const weight = Number(s.weightKg) || 0;
      const reps = Number(s.repsCompleted ?? s.reps) || 0;
      if (!topSet || weight > topSet.weight || (weight === topSet.weight && reps > topSet.reps)) {
        topSet = { name: ex.exerciseName || ex.name || 'Exercise', weight, reps };
      }
    }
  }

  const volume = Math.round(Number(workout.totalVolumeKg) || 0);
  const durationMin = Math.round((Number(workout.durationSeconds) || 0) / 60);

  const lines = [
    `### Session Breakdown`,
    `- **Completed sets:** ${completedSets.length} total (${workingSets.length} working) across **${exercises.length}** ${exercises.length === 1 ? 'exercise' : 'exercises'}.`,
  ];

  if (volume > 0) {
    lines.push(`- **Workload density:** ${volume.toLocaleString()} kg lifted${durationMin > 0 ? ` (~${Math.round(volume / durationMin)} kg/min)` : ''}.`);
  }

  if (topSet && topSet.weight > 0) {
    lines.push(`- **Top lift:** **${topSet.name}** at **${topSet.weight} kg × ${topSet.reps} reps**.`);
  }

  if (avgRpe) {
    const rpeNum = Number(avgRpe);
    const recommendation =
      rpeNum >= 9
        ? 'High neural/muscular effort — prioritize sleep, hydration, and consider keeping opening sets submaximal next session.'
        : rpeNum >= 7.5
          ? 'Productive stimulus zone — aim to match or add 1 rep or 1.25–2.5 kg on primary movements next week.'
          : 'Controlled effort — plenty of reserve capacity to progress load or add an extra working set next time.';
    lines.push(`- **Average effort:** RPE ${avgRpe}. ${recommendation}`);
  } else {
    lines.push(`- **Progression cue:** Log RPE on key compound sets next session to track readiness and progressive overload.`);
  }

  return lines.join('\n');
}
