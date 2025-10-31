import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import PropTypes from 'prop-types';
import {
  Box,
  Button,
  Chip,
  IconButton,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
  Typography
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/DeleteOutline';
import EditIcon from '@mui/icons-material/EditOutlined';
import LaunchIcon from '@mui/icons-material/Launch';
import PhotoIcon from '@mui/icons-material/PhotoOutlined';
import { useFrames } from '../hooks/useFrames';
import { createFrame, deleteFrame, updateFrame } from '../api/frames';
import { LoadingState } from '../components/LoadingState';
import { ErrorState } from '../components/ErrorState';
import { EmptyState } from '../components/EmptyState';
import { PageHeader } from '../components/PageHeader';
import FrameFormDialog from '../components/FrameFormDialog';
import ConfirmDialog from '../components/ConfirmDialog';
import { useNotifications } from '../providers/NotificationProvider';

function FramesTable({ frames, onView, onEdit, onDelete, disabledFrameId }) {
  return (
    <TableContainer component={Paper} elevation={0} sx={{ borderRadius: 3 }}>
      <Table size="medium">
        <TableHead>
          <TableRow>
            <TableCell>Name</TableCell>
            <TableCell>Description</TableCell>
            <TableCell>Resolution</TableCell>
            <TableCell>Supported Colors</TableCell>
            <TableCell>Status</TableCell>
            <TableCell align="right">Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {frames.map((frame) => {
            const isDisabled = disabledFrameId === frame.id;
            return (
              <TableRow key={frame.id} hover>
                <TableCell>
                  <Stack spacing={0.5}>
                    <Button
                      variant="text"
                      size="small"
                      onClick={() => onView(frame)}
                      startIcon={<LaunchIcon fontSize="small" />}
                    >
                      {frame.name}
                    </Button>
                    <Typography variant="caption" color="text.secondary">
                      {frame.id}
                    </Typography>
                  </Stack>
                </TableCell>
                <TableCell sx={{ maxWidth: 260 }}>
                  <Typography variant="body2" color="text.secondary">
                    {frame.description || '—'}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Typography variant="body2">
                    {frame.resolution?.width} × {frame.resolution?.height}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Stack direction="row" spacing={0.5} flexWrap="wrap">
                    {frame.supportedColors?.length ? (
                      frame.supportedColors.map((color) => (
                        <Chip key={color} label={color} size="small" />
                      ))
                    ) : (
                      <Typography variant="body2" color="text.secondary">
                        Not specified
                      </Typography>
                    )}
                  </Stack>
                </TableCell>
                <TableCell>
                  <Stack direction="row" spacing={1} alignItems="center">
                    {frame.assignedPhotoId ? (
                      <Tooltip title="Photo assigned">
                        <Chip
                          icon={<PhotoIcon fontSize="small" />}
                          color="primary"
                          label={frame.hasConvertedPhoto ? 'Converted' : 'Pending'}
                          size="small"
                        />
                      </Tooltip>
                    ) : (
                      <Chip variant="outlined" size="small" label="No photo" />
                    )}
                    {frame.cropSettings ? (
                      <Chip size="small" color="secondary" variant="outlined" label="Cropped" />
                    ) : null}
                  </Stack>
                </TableCell>
                <TableCell align="right">
                  <Stack direction="row" spacing={1} justifyContent="flex-end">
                    <Tooltip title="Edit frame">
                      <span>
                        <IconButton size="small" onClick={() => onEdit(frame)} disabled={isDisabled}>
                          <EditIcon fontSize="small" />
                        </IconButton>
                      </span>
                    </Tooltip>
                    <Tooltip title="Delete frame">
                      <span>
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => onDelete(frame)}
                          disabled={isDisabled}
                        >
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </span>
                    </Tooltip>
                  </Stack>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

FramesTable.propTypes = {
  frames: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.string.isRequired,
      name: PropTypes.string.isRequired,
      description: PropTypes.string,
      resolution: PropTypes.shape({
        width: PropTypes.number,
        height: PropTypes.number
      }),
      supportedColors: PropTypes.arrayOf(PropTypes.string),
      assignedPhotoId: PropTypes.string,
      hasConvertedPhoto: PropTypes.bool,
      cropSettings: PropTypes.shape({
        x: PropTypes.number,
        y: PropTypes.number,
        width: PropTypes.number,
        height: PropTypes.number
      })
    })
  ).isRequired,
  onView: PropTypes.func.isRequired,
  onEdit: PropTypes.func.isRequired,
  onDelete: PropTypes.func.isRequired,
  disabledFrameId: PropTypes.string
};

FramesTable.defaultProps = {
  disabledFrameId: null
};

export default function FramesPage() {
  const framesQuery = useFrames();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { notify } = useNotifications();

  const [isFormOpen, setFormOpen] = useState(false);
  const [editingFrame, setEditingFrame] = useState(null);
  const [confirmFrame, setConfirmFrame] = useState(null);

  const closeForm = () => {
    setFormOpen(false);
    setEditingFrame(null);
  };

  const createFrameMutation = useMutation({
    mutationFn: (payload) => createFrame(payload),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['frames'] });
      closeForm();
      notify({ message: `Frame “${data.name}” created`, severity: 'success' });
    },
    onError: (error) => {
      notify({ message: error.message || 'Failed to create frame', severity: 'error' });
    }
  });

  const updateFrameMutation = useMutation({
    mutationFn: ({ id, payload }) => updateFrame(id, payload),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['frames'] });
      queryClient.invalidateQueries({ queryKey: ['frames', data.id] });
      closeForm();
      notify({ message: `Frame “${data.name}” updated`, severity: 'success' });
    },
    onError: (error) => {
      notify({ message: error.message || 'Failed to update frame', severity: 'error' });
    }
  });

  const deleteFrameMutation = useMutation({
    mutationFn: (id) => deleteFrame(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ['frames'] });
      queryClient.invalidateQueries({ queryKey: ['frames', id] });
      setConfirmFrame(null);
      notify({ message: 'Frame deleted', severity: 'success' });
    },
    onError: (error) => {
      notify({ message: error.message || 'Failed to delete frame', severity: 'error' });
    }
  });

  const openCreateDialog = () => {
    setEditingFrame(null);
    setFormOpen(true);
  };

  const openEditDialog = (frame) => {
    setEditingFrame(frame);
    setFormOpen(true);
  };

  const handleFormSubmit = async (payload) => {
    if (editingFrame) {
      await updateFrameMutation.mutateAsync({ id: editingFrame.id, payload });
    } else {
      await createFrameMutation.mutateAsync(payload);
    }
  };

  const handleDelete = (frame) => {
    setConfirmFrame(frame);
  };

  const handleConfirmDelete = async () => {
    if (!confirmFrame) {
      return;
    }

    await deleteFrameMutation.mutateAsync(confirmFrame.id);
  };

  if (framesQuery.isLoading) {
    return <LoadingState message="Loading frames" />;
  }

  if (framesQuery.isError) {
    return <ErrorState title="Unable to load frames" error={framesQuery.error} onRetry={framesQuery.refetch} />;
  }

  const frames = framesQuery.data ?? [];
  const isSubmitting = createFrameMutation.isPending || updateFrameMutation.isPending;
  const deletingId = deleteFrameMutation.isPending ? deleteFrameMutation.variables : null;

  return (
    <Stack spacing={3}>
      <PageHeader
        title="Frames"
        subtitle="Manage the devices connected to your gallery, assign photos, and track conversion status."
        action={
          <Button variant="contained" startIcon={<AddIcon />} onClick={openCreateDialog}>
            Add Frame
          </Button>
        }
      />
      {frames.length === 0 ? (
        <EmptyState
          title="No frames yet"
          description="Create your first frame to start assigning converted photos."
          action={
            <Button variant="outlined" startIcon={<AddIcon />} onClick={openCreateDialog}>
              Create Frame
            </Button>
          }
        />
      ) : (
        <Box>
          <FramesTable
            frames={frames}
            onView={(frame) => navigate(`/frames/${frame.id}`)}
            onEdit={openEditDialog}
            onDelete={handleDelete}
            disabledFrameId={deletingId || (isSubmitting ? editingFrame?.id : null)}
          />
        </Box>
      )}

      <FrameFormDialog
        open={isFormOpen}
        title={editingFrame ? 'Edit frame' : 'Create frame'}
        initialValues={editingFrame ?? undefined}
        onClose={closeForm}
        onSubmit={handleFormSubmit}
        isSubmitting={isSubmitting}
      />

      <ConfirmDialog
        open={Boolean(confirmFrame)}
        title="Delete frame"
        description="Removing the frame also unassigns any linked photos. This action cannot be undone."
        confirmLabel="Delete"
        loading={deleteFrameMutation.isPending}
        onCancel={() => setConfirmFrame(null)}
        onConfirm={handleConfirmDelete}
      />
    </Stack>
  );
}
