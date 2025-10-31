import PropTypes from 'prop-types';
import { useEffect, useState } from 'react';
import Cropper from 'react-easy-crop';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Slider,
  Stack,
  Typography
} from '@mui/material';

export function CropperDialog({
  open,
  photo,
  frame,
  onClose,
  onSave,
  onClear,
  isSaving = false
}) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedPixels, setCroppedPixels] = useState(null);
  const aspectRatio = frame?.resolution?.width && frame?.resolution?.height
    ? frame.resolution.width / frame.resolution.height
    : 1;

  useEffect(() => {
    if (open) {
      setCrop({ x: 0, y: 0 });
      setZoom(1);
      setCroppedPixels(null);
    }
  }, [open]);

  const handleCropComplete = (_, croppedAreaPixels) => {
    setCroppedPixels(croppedAreaPixels);
  };

  const handleSave = () => {
    if (!croppedPixels) {
      return;
    }
    onSave({
      x: Math.round(croppedPixels.x),
      y: Math.round(croppedPixels.y),
      width: Math.round(croppedPixels.width),
      height: Math.round(croppedPixels.height)
    });
  };

  const handleClear = () => {
    onClear();
  };

  return (
    <Dialog open={open} onClose={isSaving ? undefined : onClose} fullWidth maxWidth="md">
      <DialogTitle>Adjust crop</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={3}>
          <Typography variant="body2" color="text.secondary">
            Drag the image to align your artwork within the frame&apos;s {frame.resolution.width}×{frame.resolution.height}{' '}
            resolution. Use the zoom slider to fine-tune the crop.
          </Typography>
          <Box
            sx={{
              position: 'relative',
              width: '100%',
              height: { xs: 280, md: 400 },
              bgcolor: 'black',
              borderRadius: 2,
              overflow: 'hidden'
            }}
          >
            <Cropper
              image={photo.downloadUrl}
              crop={crop}
              zoom={zoom}
              aspect={aspectRatio}
              onCropChange={setCrop}
              onZoomChange={setZoom}
              onCropComplete={handleCropComplete}
              cropShape="rect"
              showGrid
            />
          </Box>
          <Stack spacing={1}>
            <Typography variant="body2" color="text.secondary">
              Zoom
            </Typography>
            <Slider
              value={zoom}
              onChange={(_, value) => setZoom(value)}
              min={1}
              max={3}
              step={0.1}
              aria-label="Zoom"
            />
          </Stack>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button color="inherit" onClick={onClose} disabled={isSaving}>
          Cancel
        </Button>
        <Button color="warning" onClick={handleClear} disabled={isSaving}>
          Clear crop
        </Button>
        <Button variant="contained" onClick={handleSave} disabled={isSaving || !croppedPixels}>
          {isSaving ? 'Saving…' : 'Save crop'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

CropperDialog.propTypes = {
  open: PropTypes.bool.isRequired,
  photo: PropTypes.shape({
    downloadUrl: PropTypes.string.isRequired
  }).isRequired,
  frame: PropTypes.shape({
    resolution: PropTypes.shape({
      width: PropTypes.number,
      height: PropTypes.number
    }).isRequired
  }).isRequired,
  onClose: PropTypes.func.isRequired,
  onSave: PropTypes.func.isRequired,
  onClear: PropTypes.func.isRequired,
  isSaving: PropTypes.bool
};

export default CropperDialog;
