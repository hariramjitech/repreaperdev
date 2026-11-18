const { z } = require('zod');
const { EquipmentTypes } = require('../models/exercise.model');
const { ROUTINE_TARGET_MUSCLES } = require('../constants/routine.constants');

const generateAiRoutineSchema = z.object({
  body: z.object({
    goal: z.enum(['STRENGTH', 'HYPERTROPHY', 'ENDURANCE', 'HEALTH']).optional(),
    daysPerWeek: z.number().int().min(2).max(6).optional(),
    equipment: z.array(z.enum(EquipmentTypes)).max(EquipmentTypes.length).optional(),
    experience: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']).optional(),
    targetMuscles: z.array(z.enum(ROUTINE_TARGET_MUSCLES)).max(ROUTINE_TARGET_MUSCLES.length).optional(),
  }).strict().optional(),
});

module.exports = { generateAiRoutineSchema };
