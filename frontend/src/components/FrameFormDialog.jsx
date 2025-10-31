import PropTypes from 'prop-types';
import { useEffect, useMemo, useState } from 'react';
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  FormControl,
  Grid,
  InputLabel,
  MenuItem,
  Select,
  TextField
} from '@mui/material';

const COLOR_PRESETS = [
  {
    id: 'black-white',
    label: 'Black & White',
    colors: ['black', 'white']
  }
];

const DEFAULT_COLOR_PRESET = COLOR_PRESETS[0];

const defaultValues = {
  name: '',
  description: '',
  width: '',
  height: '',
  supportedColors: DEFAULT_COLOR_PRESET.id
};

function normalizeInitialValues(initialValues) {
  if (!initialValues) {
    return defaultValues;
  }

  const normalizedColors = Array.from(
    new Set(
      (initialValues.supportedColors ?? [])
        .map((color) => (typeof color === 'string' ? color.trim().toLowerCase() : ''))
        .filter(Boolean)
    )
  );

  const matchedPreset =
    COLOR_PRESETS.find(
      (preset) =>
        preset.colors.length === normalizedColors.length &&
        preset.colors.every((color) => normalizedColors.includes(color))
    ) || DEFAULT_COLOR_PRESET;

  return {
    name: initialValues.name ?? '',
    description: initialValues.description ?? '',
    width: initialValues.resolution?.width ?? '',
    height: initialValues.resolution?.height ?? '',
    supportedColors: matchedPreset.id
  };
}

export function FrameFormDialog({ open, title, onClose, onSubmit, initialValues, isSubmitting = false }) {
  const normalizedInitialValues = useMemo(() => normalizeInitialValues(initialValues), [initialValues]);
  const [formState, setFormState] = useState(normalizedInitialValues);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    setFormState(normalizedInitialValues);
    setErrors({});
  }, [normalizedInitialValues]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormState((prev) => ({ ...prev, [name]: value }));
  };

  const handleClose = () => {
    if (isSubmitting) {
      return;
    }
    onClose();
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const nextErrors = {};

    if (!formState.name.trim()) {
      nextErrors.name = 'Frame name is required';
    }

    const widthValue = Number(formState.width);
    const heightValue = Number(formState.height);

    if (!Number.isFinite(widthValue) || widthValue <= 0) {
      nextErrors.width = 'Width must be a positive number';
    }

    if (!Number.isFinite(heightValue) || heightValue <= 0) {
      nextErrors.height = 'Height must be a positive number';
    }

    const selectedPreset = COLOR_PRESETS.find((preset) => preset.id === formState.supportedColors) || DEFAULT_COLOR_PRESET;

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});

    const payload = {
      name: formState.name.trim(),
      description: formState.description.trim() ? formState.description.trim() : null,
      resolution: { width: Math.round(widthValue), height: Math.round(heightValue) },
      supportedColors: [...selectedPreset.colors]
    };

    await onSubmit(payload);
  };

  return (
    <Dialog open={open} onClose={handleClose} fullWidth maxWidth="sm">
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>
        <DialogContentText sx={{ mb: 2 }} color="text.secondary">
          Configure the frame metadata, supported display colors, and resolution to help conversions target the
          correct output.
        </DialogContentText>
        <form id="frame-form" onSubmit={handleSubmit}>
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <TextField
                name="name"
                label="Frame name"
                value={formState.name}
                onChange={handleChange}
                error={Boolean(errors.name)}
                helperText={errors.name}
                fullWidth
                autoFocus
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                name="description"
                label="Description"
                multiline
                minRows={2}
                value={formState.description}
                onChange={handleChange}
                fullWidth
              />
            </Grid>
            <Grid item xs={6}>
              <TextField
                name="width"
                label="Resolution width"
                type="number"
                value={formState.width}
                onChange={handleChange}
                error={Boolean(errors.width)}
                helperText={errors.width}
                fullWidth
              />
            </Grid>
            <Grid item xs={6}>
              <TextField
                name="height"
                label="Resolution height"
                type="number"
                value={formState.height}
                onChange={handleChange}
                error={Boolean(errors.height)}
                helperText={errors.height}
                fullWidth
              />
            </Grid>
            <Grid item xs={12}>
              <FormControl fullWidth>
                <InputLabel id="supported-colors-label">Supported colors</InputLabel>
                <Select
                  labelId="supported-colors-label"
                  label="Supported colors"
                  name="supportedColors"
                  value={formState.supportedColors}
                  onChange={handleChange}
                  disabled={COLOR_PRESETS.length === 1}
                >
                  {COLOR_PRESETS.map((preset) => (
                    <MenuItem key={preset.id} value={preset.id}>
                      {preset.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
          </Grid>
        </form>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={handleClose} color="inherit" disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" form="frame-form" variant="contained" disabled={isSubmitting}>
          {isSubmitting ? 'Saving…' : 'Save frame'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

FrameFormDialog.propTypes = {
  open: PropTypes.bool.isRequired,
  title: PropTypes.string.isRequired,
  onClose: PropTypes.func.isRequired,
  onSubmit: PropTypes.func.isRequired,
  initialValues: PropTypes.shape({
    name: PropTypes.string,
    description: PropTypes.string,
    resolution: PropTypes.shape({
      width: PropTypes.number,
      height: PropTypes.number
    }),
    supportedColors: PropTypes.arrayOf(PropTypes.string)
  }),
  isSubmitting: PropTypes.bool
};

export default FrameFormDialog;
