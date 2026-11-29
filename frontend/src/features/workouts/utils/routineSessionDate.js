export function getRoutineExercises(routine) {
  if (Array.isArray(routine?.schedule)) {
    return routine.schedule.flatMap((day) => day.exercises || []);
  }
  return routine?.exercises || [];
}

export function getRoutineDraft(response) {
  const candidates = [
    response?.data?.draft,
    response?.draft,
    response?.data?.data?.draft,
  ];
  return (
    candidates.find(
      (draft) =>
        draft &&
        typeof draft.name === 'string' &&
        Array.isArray(draft.schedule) &&
        draft.schedule.length > 0
    ) || null
  );
}

export function computeActiveSessionDateInfo(activeWorkout, nowMs) {
  if (!activeWorkout) return null;
  const sessionDate = new Date(activeWorkout.startedAt || activeWorkout.createdAt || nowMs);
  const today = new Date(nowMs);

  const isToday =
    sessionDate.getFullYear() === today.getFullYear() &&
    sessionDate.getMonth() === today.getMonth() &&
    sessionDate.getDate() === today.getDate();

  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const isYesterday =
    sessionDate.getFullYear() === yesterday.getFullYear() &&
    sessionDate.getMonth() === yesterday.getMonth() &&
    sessionDate.getDate() === yesterday.getDate();

  const cleanTitle = activeWorkout.title
    ? activeWorkout.title.replace(/\s*•\s*[A-Za-z]+,\s*[A-Za-z]+\s*\d+/g, '').trim()
    : 'Workout';

  if (isToday) {
    return {
      isToday: true,
      tag: 'Today',
      label: 'Resume Workout',
      sessionName: cleanTitle,
      notice: null,
    };
  }

  if (isYesterday) {
    const yesterdayLabel = sessionDate.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
    return {
      isYesterday: true,
      tag: 'Yesterday',
      label: "Resume Yesterday's Workout",
      sessionName: cleanTitle,
      dateLabel: yesterdayLabel,
      notice: `Unfinished workout from yesterday (${yesterdayLabel}). Complete it, or discard to start fresh today.`,
    };
  }

  const daysAgo = Math.max(2, Math.floor((today - sessionDate) / (1000 * 60 * 60 * 24)));
  const dateLabel = sessionDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return {
    isOld: true,
    tag: `${daysAgo}d ago`,
    label: `Resume Session (${dateLabel})`,
    sessionName: cleanTitle,
    dateLabel,
    notice: `Unfinished workout from ${dateLabel} (${daysAgo} days ago). Resume to complete or discard to start fresh.`,
  };
}
