import PropTypes from 'prop-types';
import { useRef, useState } from 'react';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  LinearProgress,
  Stack,
  Typography
} from '@mui/material';

const ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

export function PhotoUploadDialog({ open, onClose, onUpload, isUploading = false }) {
  const inputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');

  const reset = () => {
    setFile(null);
    setError('');
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  };

  const handleClose = () => {
    if (isUploading) {
      return;
    }
    reset();
    onClose();
  };

  const handleSelect = (event) => {
    const nextFile = event.target.files?.[0];
    if (!nextFile) {
      return;
    }

    if (!ACCEPTED_TYPES.includes(nextFile.type)) {
      setError('Unsupported file type. Upload PNG, JPEG, or WebP images.');
      setFile(null);
      return;
    }

    if (nextFile.size > 25 * 1024 * 1024) {
      setError('File exceeds the 25MB upload limit.');
      setFile(null);
      return;
    }

    setError('');
    setFile(nextFile);
  };

  const handleSubmit = async () => {
    if (!file) {
      setError('Select a file to upload.');
      return;
    }

    await onUpload(file);
  };

  return (
    <Dialog open={open} onClose={handleClose} fullWidth maxWidth="sm">
      <DialogTitle>Upload photo</DialogTitle>
      <DialogContent>
        <DialogContentText color="text.secondary" sx={{ mb: 2 }}>
          Choose an image to add it to the gallery. Conversion happens automatically after the photo is assigned to
          a frame.
        </DialogContentText>
        <Stack spacing={2}>
          <Button variant="outlined" component="label">
            Select image
            <input
              hidden
              ref={inputRef}
              type="file"
              accept={ACCEPTED_TYPES.join(',')}
              onChange={handleSelect}
              disabled={isUploading}
            />
          </Button>
          {file ? (
            <Box>
              <Typography variant="subtitle2">Selected file</Typography>
              <Typography variant="body2" color="text.secondary">
                {file.name} • {Math.max(1, Math.round(file.size / 1024))} KB
              </Typography>
            </Box>
          ) : (
            <Typography variant="body2" color="text.secondary">
              No file selected yet.
            </Typography>
          )}
          {error ? (
            <Typography variant="body2" color="error">
              {error}
            </Typography>
          ) : null}
          {isUploading ? <LinearProgress /> : null}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button color="inherit" onClick={handleClose} disabled={isUploading}>
          Cancel
        </Button>
        <Button variant="contained" onClick={handleSubmit} disabled={isUploading || !file}>
          {isUploading ? 'Uploading…' : 'Upload'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

PhotoUploadDialog.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  onUpload: PropTypes.func.isRequired,
  isUploading: PropTypes.bool
};

export default PhotoUploadDialog;
