import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  Grid,
  Stack,
  Typography
} from '@mui/material';
import EditIcon from '@mui/icons-material/EditOutlined';
import DeleteIcon from '@mui/icons-material/DeleteOutline';
import PhotoIcon from '@mui/icons-material/PhotoOutlined';
import CropIcon from '@mui/icons-material/CropOutlined';
import AssignmentIcon from '@mui/icons-material/AssignmentTurnedInOutlined';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { useFrame } from '../hooks/useFrame';
import { usePhotos } from '../hooks/usePhotos';
import { updateFrame, deleteFrame } from '../api/frames';
import { LoadingState } from '../components/LoadingState';
import { ErrorState } from '../components/ErrorState';
import { PageHeader } from '../components/PageHeader';
import FrameFormDialog from '../components/FrameFormDialog';
import AssignPhotoDialog from '../components/AssignPhotoDialog';
import ConfirmDialog from '../components/ConfirmDialog';
import CropperDialog from '../components/CropperDialog';
import { useNotifications } from '../providers/NotificationProvider';

function MetadataRow({ label, value }) {
  return (
    <Stack direction="row" spacing={1} justifyContent="space-between">
      <Typography variant="body2" color="text.secondary">
        {label}
      </Typography>
      <Typography variant="body2" fontWeight={500} sx={{ textAlign: 'right' }}>
        {value}
      </Typography>
    </Stack>
  );
}

export default function FrameDetailPage() {
  const { frameId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { notify } = useNotifications();

  const frameQuery = useFrame(frameId);
  const photosQuery = usePhotos();

  const [isEditOpen, setEditOpen] = useState(false);
  const [isAssignOpen, setAssignOpen] = useState(false);
  const [isCropOpen, setCropOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmUnassign, setConfirmUnassign] = useState(false);

  const updateFrameMutation = useMutation({
    mutationFn: ({ id, payload }) => updateFrame(id, payload),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['frames'] });
      queryClient.invalidateQueries({ queryKey: ['frames', data.id] });
      notify({ message: 'Frame updated', severity: 'success' });
    },
    onError: (error) => {
      notify({ message: error.message || 'Unable to update frame', severity: 'error' });
    }
  });

  const deleteFrameMutation = useMutation({
    mutationFn: (id) => deleteFrame(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['frames'] });
      notify({ message: 'Frame deleted', severity: 'success' });
      navigate('/frames');
    },
    onError: (error) => {
      notify({ message: error.message || 'Unable to delete frame', severity: 'error' });
    }
  });

  const frame = frameQuery.data;
  const photos = photosQuery.data ?? [];
  const assignedPhoto = useMemo(() => photos.find((photo) => photo.id === frame?.assignedPhotoId), [photos, frame]);
  const hasAssignment = Boolean(frame?.assignedPhotoId);
  const isPhotosLoading = photosQuery.isLoading;
  const canAdjustCrop = hasAssignment && Boolean(assignedPhoto) && !isPhotosLoading;
  const supportedColorsLabel = useMemo(() => {
    if (!frame) {
      return '';
    }
    if (Array.isArray(frame.supportedColors) && frame.supportedColors.length > 0) {
      return frame.supportedColors.join(', ');
    }
    return 'Not specified';
  }, [frame]);

  if (frameQuery.isLoading) {
    return <LoadingState message="Loading frame" />;
  }

  if (frameQuery.isError) {
    return <ErrorState title="Unable to load frame" error={frameQuery.error} onRetry={frameQuery.refetch} />;
  }

  if (!frame) {
    return <ErrorState title="Frame not found" error={{ message: 'The requested frame does not exist.' }} />;
  }

  const handleEditSubmit = async (payload) => {
    await updateFrameMutation.mutateAsync({ id: frame.id, payload });
    setEditOpen(false);
  };

  const handleAssign = async (photo) => {
    setAssignOpen(false);
    await updateFrameMutation.mutateAsync({ id: frame.id, payload: { assignedPhotoId: photo.id, cropSettings: null } });
  };

  const handleUnassign = async () => {
    setConfirmUnassign(false);
    await updateFrameMutation.mutateAsync({ id: frame.id, payload: { assignedPhotoId: null, cropSettings: null } });
  };

  const handleCropSave = async (cropSettings) => {
    await updateFrameMutation.mutateAsync({ id: frame.id, payload: { cropSettings } });
    setCropOpen(false);
  };

  const handleCropClear = async () => {
    await updateFrameMutation.mutateAsync({ id: frame.id, payload: { cropSettings: null } });
    setCropOpen(false);
  };

  const isUpdating = updateFrameMutation.isPending;

  return (
    <Stack spacing={3}>
      <Button variant="text" startIcon={<ArrowBackIcon />} onClick={() => navigate('/frames')} sx={{ alignSelf: 'flex-start' }}>
        Back to frames
      </Button>

      <PageHeader
        title={frame.name}
        subtitle={`Frame ID: ${frame.id}`}
        action={
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
            <Button variant="outlined" startIcon={<EditIcon />} onClick={() => setEditOpen(true)}>
              Edit frame
            </Button>
            <Button
              variant="contained"
              startIcon={<AssignmentIcon />}
              onClick={() => setAssignOpen(true)}
              disabled={photosQuery.isLoading || isUpdating}
            >
              {frame.assignedPhotoId ? 'Change photo' : 'Assign photo'}
            </Button>
            <Button color="error" startIcon={<DeleteIcon />} onClick={() => setConfirmDelete(true)}>
              Delete frame
            </Button>
          </Stack>
        }
      />

      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <Card elevation={0} sx={{ borderRadius: 3 }}>
            <CardContent>
              <Stack spacing={2}>
                <Typography variant="h6">Frame metadata</Typography>
                <MetadataRow label="Resolution" value={`${frame.resolution.width} × ${frame.resolution.height}`} />
                <MetadataRow label="Supported colors" value={supportedColorsLabel} />
                <MetadataRow label="Description" value={frame.description ?? 'Not provided'} />
                <MetadataRow
                  label="Photo assigned"
                  value={frame.assignedPhotoId ? frame.assignedPhotoId : 'None'}
                />
                <MetadataRow
                  label="Conversion status"
                  value={frame.hasConvertedPhoto ? 'Converted asset ready' : 'Awaiting conversion'}
                />
                <MetadataRow
                  label="Last updated"
                  value={frame.updatedAt ? new Date(frame.updatedAt).toLocaleString() : 'Not available'}
                />
                {frame.cropSettings ? (
                  <MetadataRow
                    label="Crop"
                    value={`${frame.cropSettings.width}×${frame.cropSettings.height} @ (${frame.cropSettings.x}, ${frame.cropSettings.y})`}
                  />
                ) : null}
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={6}>
          <Card elevation={0} sx={{ borderRadius: 3, height: '100%' }}>
            <CardContent sx={{ height: '100%' }}>
              <Stack spacing={2} height="100%">
                <Stack direction="row" justifyContent="space-between" alignItems="center">
                  <Typography variant="h6">Assigned photo</Typography>
                  {frame.assignedPhotoId ? (
                    <Chip
                      icon={<PhotoIcon fontSize="small" />}
                      label={frame.hasConvertedPhoto ? 'Converted' : 'Pending'}
                      color="primary"
                      size="small"
                    />
                  ) : null}
                </Stack>
                <Divider />
                {hasAssignment ? (
                  isPhotosLoading ? (
                    <Stack spacing={2} alignItems="flex-start">
                      <Typography variant="body2" color="text.secondary">
                        Loading assigned photo details…
                      </Typography>
                    </Stack>
                  ) : photosQuery.isError ? (
                    <Stack spacing={2} alignItems="flex-start">
                      <Typography variant="body2" color="error.main">
                        Unable to load photo metadata. You can reassign or remove the photo.
                      </Typography>
                      <Button
                        color="warning"
                        variant="outlined"
                        onClick={() => setConfirmUnassign(true)}
                        disabled={isUpdating}
                      >
                        Remove assignment
                      </Button>
                    </Stack>
                  ) : assignedPhoto ? (
                    <Stack spacing={2} flexGrow={1}>
                      <Box
                        sx={{
                          borderRadius: 2,
                          overflow: 'hidden',
                          border: '1px solid',
                          borderColor: 'divider',
                          position: 'relative',
                          paddingTop: '56%'
                        }}
                      >
                        {frame.hasConvertedPhoto ? (
                          <Box
                            component="img"
                            src={frame.photoUrl}
                            alt={`Converted preview for ${frame.name}`}
                            sx={{
                              position: 'absolute',
                              top: 0,
                              left: 0,
                              width: '100%',
                              height: '100%',
                              objectFit: 'cover'
                            }}
                          />
                        ) : (
                          <Stack
                            spacing={1}
                            alignItems="center"
                            justifyContent="center"
                            sx={{
                              position: 'absolute',
                              inset: 0,
                              px: 3,
                              textAlign: 'center'
                            }}
                          >
                            <Typography variant="body2" color="text.secondary">
                              Conversion queued. A preview will appear once processing completes.
                            </Typography>
                          </Stack>
                        )}
                      </Box>
                      <Typography variant="body2" color="text.secondary">
                        Original: {assignedPhoto.originalFilename} ({assignedPhoto.width}×{assignedPhoto.height})
                      </Typography>
                      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
                        <Button
                          variant="outlined"
                          startIcon={<CropIcon />}
                          onClick={() => setCropOpen(true)}
                          disabled={isUpdating || !canAdjustCrop}
                        >
                          Adjust crop
                        </Button>
                        <Button
                          color="warning"
                          variant="outlined"
                          onClick={() => setConfirmUnassign(true)}
                          disabled={isUpdating}
                        >
                          Remove assignment
                        </Button>
                      </Stack>
                    </Stack>
                  ) : (
                    <Stack spacing={2} alignItems="flex-start">
                      <Typography variant="body2" color="text.secondary">
                        The assigned photo could not be found. Remove the assignment and choose a new photo.
                      </Typography>
                      <Button
                        color="warning"
                        variant="outlined"
                        onClick={() => setConfirmUnassign(true)}
                        disabled={isUpdating}
                      >
                        Remove assignment
                      </Button>
                    </Stack>
                  )
                ) : (
                  <Stack spacing={2} alignItems="flex-start">
                    <Typography variant="body2" color="text.secondary">
                      No photo assigned yet. Assign a photo to trigger conversion and preview the e-ink output.
                    </Typography>
                    <Button
                      variant="contained"
                      startIcon={<AssignmentIcon />}
                      onClick={() => setAssignOpen(true)}
                      disabled={photosQuery.isLoading || isUpdating}
                    >
                      Assign photo
                    </Button>
                  </Stack>
                )}
              </Stack>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <FrameFormDialog
        open={isEditOpen}
        title="Edit frame"
        initialValues={frame}
        onClose={() => setEditOpen(false)}
        onSubmit={handleEditSubmit}
        isSubmitting={isUpdating}
      />

      <AssignPhotoDialog
        open={isAssignOpen}
        photos={photos}
        currentPhotoId={frame.assignedPhotoId}
        loading={isUpdating || photosQuery.isLoading}
        onClose={() => setAssignOpen(false)}
        onSelect={handleAssign}
      />

      {canAdjustCrop ? (
        <CropperDialog
          open={isCropOpen}
          frame={frame}
          photo={assignedPhoto}
          onClose={() => setCropOpen(false)}
          onSave={handleCropSave}
          onClear={handleCropClear}
          isSaving={isUpdating}
        />
      ) : null}

      <ConfirmDialog
        open={confirmDelete}
        title="Delete frame"
        description="Deleting the frame also removes any converted assets associated with it."
        confirmLabel="Delete"
        loading={deleteFrameMutation.isPending}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => deleteFrameMutation.mutate(frame.id)}
      />

      <ConfirmDialog
        open={confirmUnassign}
        title="Remove assigned photo"
        description="The frame will no longer serve a photo until a new one is assigned. Converted assets will be cleaned up."
        confirmLabel="Remove"
        loading={isUpdating}
        onCancel={() => setConfirmUnassign(false)}
        onConfirm={handleUnassign}
      />
    </Stack>
  );
}
