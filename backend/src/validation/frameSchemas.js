'use strict';

const Joi = require('joi');
const {
  FRAME_COLOR_PRESETS,
  DEFAULT_FRAME_COLOR_PRESET,
  findPresetByColors
} = require('../constants/frameColorPresets');

const resolutionSchema = Joi.object({
  width: Joi.number().integer().positive().required(),
  height: Joi.number().integer().positive().required()
});

const paletteColorValues = Array.from(
  new Set(FRAME_COLOR_PRESETS.flatMap((preset) => preset.colors))
);

const supportedColorsSchema = Joi.array()
  .items(Joi.string().trim().lowercase().valid(...paletteColorValues))
  .custom((value, helpers) => {
    const preset = findPresetByColors(value);
    if (!preset) {
      const labels = FRAME_COLOR_PRESETS.map((item) => item.label).join(', ');
      return helpers.error('any.invalid', { message: `Unsupported palette. Choose one of: ${labels}` });
    }
    return preset.colors;
  })
  .default(DEFAULT_FRAME_COLOR_PRESET.colors)
  .required();

const cropSettingsSchema = Joi.object({
  x: Joi.number().integer().min(0).required(),
  y: Joi.number().integer().min(0).required(),
  width: Joi.number().integer().positive().required(),
  height: Joi.number().integer().positive().required()
}).allow(null);

const baseFrameSchema = {
  name: Joi.string().trim().min(1).max(120).required(),
  description: Joi.string().trim().allow('', null).max(500).default(null),
  resolution: resolutionSchema,
  supportedColors: supportedColorsSchema,
  assignedPhotoId: Joi.string().trim().allow(null).default(null),
  cropSettings: cropSettingsSchema.default(null)
};

const createFrameSchema = Joi.object(baseFrameSchema);

const updateFrameSchema = Joi.object({
  name: baseFrameSchema.name.optional(),
  description: baseFrameSchema.description.optional(),
  resolution: resolutionSchema.optional(),
  supportedColors: supportedColorsSchema.optional(),
  assignedPhotoId: baseFrameSchema.assignedPhotoId.optional(),
  cropSettings: cropSettingsSchema.optional()
}).min(1);

module.exports = {
  createFrameSchema,
  updateFrameSchema
};
