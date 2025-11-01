import Joi, { ObjectSchema } from 'joi';
import { FRAME_COLOR_PRESETS, DEFAULT_FRAME_COLOR_MODE, findPresetByMode } from '../constants/frameColorPresets';
import { FrameCreatePayload, FrameUpdatePayload } from '../types/domain';

const resolutionSchema = Joi.object({
  width: Joi.number().integer().positive().required(),
  height: Joi.number().integer().positive().required()
});

const colorModeSchema = Joi.string()
  .trim()
  .lowercase()
  .custom((value, helpers) => {
    const preset = findPresetByMode(value);
    if (!preset) {
      const labels = FRAME_COLOR_PRESETS.map((item) => item.label).join(', ');
      return helpers.error('any.invalid', {
        message: `Unsupported color mode. Choose one of: ${labels}`
      });
    }
    return preset.id;
  })
  .default(DEFAULT_FRAME_COLOR_MODE)
  .required();

const cropSettingsSchema = Joi.object({
  x: Joi.number().integer().min(0).required(),
  y: Joi.number().integer().min(0).required(),
  width: Joi.number().integer().positive().required(),
  height: Joi.number().integer().positive().required()
}).allow(null);

const nameSchema = Joi.string().trim().min(1).max(120).required();
const descriptionSchema = Joi.string().trim().allow('', null).max(500).default(null);
const assignedPhotoIdSchema = Joi.string().trim().allow(null).default(null);

const baseFrameSchema = {
  name: nameSchema,
  description: descriptionSchema,
  resolution: resolutionSchema,
  colorMode: colorModeSchema,
  assignedPhotoId: assignedPhotoIdSchema,
  cropSettings: cropSettingsSchema.default(null)
};

export const createFrameSchema: ObjectSchema<FrameCreatePayload> = Joi.object(baseFrameSchema);

export const updateFrameSchema: ObjectSchema<FrameUpdatePayload> = Joi.object({
  name: nameSchema.optional(),
  description: descriptionSchema.optional(),
  resolution: resolutionSchema.optional(),
  colorMode: colorModeSchema.optional(),
  assignedPhotoId: assignedPhotoIdSchema.optional(),
  cropSettings: cropSettingsSchema.optional()
}).min(1);
