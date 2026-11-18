const { z } = require('zod');
const { EquipmentTypes } = require('../models/exercise.model');

const generateAiRoutineSchema = z.object({
  body: z.object({
    goal: z.enum(['STRENGTH', 'HYPERTROPHY', 'ENDURANCE', 'HEALTH']).optional(),
    daysPerWeek: z.number().int().min(2).max(6).optional(),
    equipment: z.array(z.enum(EquipmentTypes)).max(EquipmentTypes.length).optional(),
    experience: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']).optional(),
  }).strict().optional(),
});

module.exports = { generateAiRoutineSchema };
