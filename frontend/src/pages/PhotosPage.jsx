import PropTypes from 'prop-types';
import {
  Avatar,
  Box,
  Button,
  Grid,
  Paper,
  Stack,
  Typography
} from '@mui/material';
import CloudUploadIcon from '@mui/icons-material/CloudUploadOutlined';
import DeleteIcon from '@mui/icons-material/DeleteOutline';
import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { usePhotos } from '../hooks/usePhotos';
import { uploadPhoto, deletePhoto } from '../api/photos';
import { LoadingState } from '../components/LoadingState';
import { ErrorState } from '../components/ErrorState';
import { EmptyState } from '../components/EmptyState';
import { PageHeader } from '../components/PageHeader';
import { useNotifications } from '../providers/NotificationProvider';
import PhotoUploadDialog from '../components/PhotoUploadDialog';
import ConfirmDialog from '../components/ConfirmDialog';

function PhotoCard({ photo, onDelete, disabled }) {
  const sizeLabel = photo.size ? `${Math.max(1, Math.round(photo.size / 1024))} KB` : 'Size unknown';
  return (
    <Paper elevation={0} sx={{ p: 2, height: '100%', display: 'flex', flexDirection: 'column', borderRadius: 3 }}>
      <Stack direction="row" spacing={2} alignItems="center">
        <Avatar
          variant="rounded"
          src={photo.downloadUrl}
          alt={photo.originalFilename}
          sx={{ width: 56, height: 56 }}
        />
        <Box>
          <Typography variant="subtitle1">{photo.originalFilename}</Typography>
          <Typography variant="caption" color="text.secondary">
            {sizeLabel} • {photo.width} × {photo.height}
          </Typography>
        </Box>
      </Stack>
      <Box sx={{ flexGrow: 1 }} />
      <Button
        color="error"
        startIcon={<DeleteIcon />}
        onClick={() => onDelete(photo)}
        sx={{ alignSelf: 'flex-start', mt: 2 }}
        disabled={disabled}
      >
        Delete
      </Button>
    </Paper>
  );
}

PhotoCard.propTypes = {
  photo: PropTypes.shape({
    id: PropTypes.string.isRequired,
    originalFilename: PropTypes.string.isRequired,
    downloadUrl: PropTypes.string,
    size: PropTypes.number,
    width: PropTypes.number,
    height: PropTypes.number
  }).isRequired,
  onDelete: PropTypes.func.isRequired,
  disabled: PropTypes.bool
};

PhotoCard.defaultProps = {
  disabled: false
};

export default function PhotosPage() {
  const photosQuery = usePhotos();
  const { notify } = useNotifications();
  const queryClient = useQueryClient();
  const [isUploadOpen, setUploadOpen] = useState(false);
  const [confirmPhoto, setConfirmPhoto] = useState(null);

  const uploadPhotoMutation = useMutation({
    mutationFn: (file) => uploadPhoto(file),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['photos'] });
      setUploadOpen(false);
      notify({ message: `Uploaded “${data.originalFilename}”`, severity: 'success' });
    },
    onError: (error) => {
      notify({ message: error.message || 'Failed to upload photo', severity: 'error' });
    }
  });

  const deletePhotoMutation = useMutation({
    mutationFn: (photoId) => deletePhoto(photoId),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ['photos'] });
      setConfirmPhoto(null);
      notify({ message: 'Photo deleted', severity: 'success' });
    },
    onError: (error) => {
      notify({ message: error.message || 'Failed to delete photo', severity: 'error' });
    }
  });

  if (photosQuery.isLoading) {
    return <LoadingState message="Loading photos" />;
  }

  if (photosQuery.isError) {
    return <ErrorState title="Unable to load photos" error={photosQuery.error} onRetry={photosQuery.refetch} />;
  }

  const photos = photosQuery.data ?? [];
  const isUploading = uploadPhotoMutation.isPending;
  const deletingId = deletePhotoMutation.isPending ? deletePhotoMutation.variables : null;

  const handleUpload = () => {
    setUploadOpen(true);
  };

  const handleDelete = (photo) => {
    setConfirmPhoto(photo);
  };

  const handleUploadSubmit = async (file) => {
    await uploadPhotoMutation.mutateAsync(file);
  };

  const handleConfirmDelete = async () => {
    if (!confirmPhoto) {
      return;
    }
    await deletePhotoMutation.mutateAsync(confirmPhoto.id);
  };

  return (
    <Stack spacing={3}>
      <PageHeader
        title="Photos"
        subtitle="Upload new artwork, review metadata, and manage storage."
        action={
          <Button
            variant="contained"
            startIcon={<CloudUploadIcon />}
            onClick={handleUpload}
            disabled={isUploading}
          >
            Upload Photo
          </Button>
        }
      />
      {photos.length === 0 ? (
        <EmptyState
          title="No photos yet"
          description="Upload your first photo to start populating frames."
          action={
            <Button variant="outlined" startIcon={<CloudUploadIcon />} onClick={handleUpload}>
              Upload Placeholder
            </Button>
          }
        />
      ) : (
        <Grid container spacing={3}>
          {photos.map((photo) => (
            <Grid item key={photo.id} xs={12} sm={6} md={4}>
              <PhotoCard
                photo={photo}
                onDelete={handleDelete}
                disabled={Boolean(deletingId && deletingId === photo.id)}
              />
            </Grid>
          ))}
        </Grid>
      )}

      <PhotoUploadDialog
        open={isUploadOpen}
        onClose={() => setUploadOpen(false)}
        onUpload={handleUploadSubmit}
        isUploading={isUploading}
      />

      <ConfirmDialog
        open={Boolean(confirmPhoto)}
        title="Delete photo"
        description={
          confirmPhoto
            ? `Deleting “${confirmPhoto.originalFilename}” will remove it from the gallery and any frame assignments.`
            : ''
        }
        confirmLabel="Delete"
        loading={deletePhotoMutation.isPending}
        onCancel={() => setConfirmPhoto(null)}
        onConfirm={handleConfirmDelete}
      />
    </Stack>
  );
}
