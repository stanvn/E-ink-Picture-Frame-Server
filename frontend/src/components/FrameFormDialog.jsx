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
import { COLOR_MODE_OPTIONS, DEFAULT_COLOR_MODE } from '../constants/colorModes';

const defaultValues = {
  name: '',
  description: '',
  width: '',
  height: '',
  colorMode: DEFAULT_COLOR_MODE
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

  const matchedMode =
    (typeof initialValues.colorMode === 'string' &&
      COLOR_MODE_OPTIONS.find((option) => option.id === initialValues.colorMode)?.id) ||
    (normalizedColors.length === 2 && normalizedColors.includes('black') && normalizedColors.includes('white')
      ? 'black-white'
      : null) ||
    DEFAULT_COLOR_MODE;

  return {
    name: initialValues.name ?? '',
    description: initialValues.description ?? '',
    width: initialValues.resolution?.width ?? '',
    height: initialValues.resolution?.height ?? '',
    colorMode: matchedMode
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

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});

    const payload = {
      name: formState.name.trim(),
      description: formState.description.trim() ? formState.description.trim() : null,
      resolution: { width: Math.round(widthValue), height: Math.round(heightValue) },
      colorMode: formState.colorMode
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
                <InputLabel id="color-mode-label">Color mode</InputLabel>
                <Select
                  labelId="color-mode-label"
                  label="Color mode"
                  name="colorMode"
                  value={formState.colorMode}
                  onChange={handleChange}
                  disabled={COLOR_MODE_OPTIONS.length === 1}
                >
                  {COLOR_MODE_OPTIONS.map((option) => (
                    <MenuItem key={option.id} value={option.id}>
                      {option.label}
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
    colorMode: PropTypes.string
  }),
  isSubmitting: PropTypes.bool
};

export default FrameFormDialog;
