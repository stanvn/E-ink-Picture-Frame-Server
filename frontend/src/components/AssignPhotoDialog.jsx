import PropTypes from 'prop-types';
import { useEffect, useMemo, useState } from 'react';
import {
  Avatar,
  Box,
  Dialog,
  DialogContent,
  DialogTitle,
  List,
  ListItem,
  ListItemButton,
  ListItemAvatar,
  ListItemText,
  TextField,
  Typography
} from '@mui/material';

export function AssignPhotoDialog({ open, photos, currentPhotoId, loading = false, onClose, onSelect }) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!open) {
      setQuery('');
    }
  }, [open]);

  const filteredPhotos = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) {
      return photos;
    }
    return photos.filter((photo) =>
      [photo.originalFilename, photo.mimeType]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(trimmed))
    );
  }, [photos, query]);

  return (
    <Dialog open={open} onClose={loading ? undefined : onClose} fullWidth maxWidth="sm">
      <DialogTitle>Select a photo</DialogTitle>
      <DialogContent dividers>
        {photos.length === 0 ? (
          <Box sx={{ py: 3 }}>
            <Typography align="center" color="text.secondary">
              Upload photos in the gallery first, then assign them to frames here.
            </Typography>
          </Box>
        ) : (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <TextField
              label="Search photos"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Filter by name or mime type"
              autoFocus
            />
            <List disablePadding sx={{ maxHeight: 360, overflowY: 'auto' }}>
              {filteredPhotos.map((photo) => {
                const selected = currentPhotoId === photo.id;
                return (
                  <ListItem key={photo.id} disablePadding>
                    <ListItemButton
                      onClick={() => onSelect(photo)}
                      selected={selected}
                      disabled={loading}
                    >
                      <ListItemAvatar>
                        <Avatar variant="rounded" src={photo.downloadUrl} alt={photo.originalFilename} />
                      </ListItemAvatar>
                      <ListItemText
                        primary={photo.originalFilename}
                        secondary={`${photo.mimeType} • ${Math.max(1, Math.round(photo.size / 1024))} KB`}
                      />
                    </ListItemButton>
                  </ListItem>
                );
              })}
              {filteredPhotos.length === 0 ? (
                <Box sx={{ py: 3 }}>
                  <Typography align="center" color="text.secondary">
                    No photos match “{query}”. Try a different filter.
                  </Typography>
                </Box>
              ) : null}
            </List>
          </Box>
        )}
      </DialogContent>
    </Dialog>
  );
}

AssignPhotoDialog.propTypes = {
  open: PropTypes.bool.isRequired,
  photos: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.string.isRequired,
      originalFilename: PropTypes.string.isRequired,
      mimeType: PropTypes.string,
      size: PropTypes.number.isRequired,
      downloadUrl: PropTypes.string
    })
  ).isRequired,
  currentPhotoId: PropTypes.string,
  loading: PropTypes.bool,
  onClose: PropTypes.func.isRequired,
  onSelect: PropTypes.func.isRequired
};

export default AssignPhotoDialog;
