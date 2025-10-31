import { Grid, Stack, Typography } from '@mui/material';
import PhotoLibraryIcon from '@mui/icons-material/PhotoLibraryOutlined';
import CollectionsIcon from '@mui/icons-material/CollectionsBookmarkOutlined';
import { useFrames } from '../hooks/useFrames';
import { usePhotos } from '../hooks/usePhotos';
import { LoadingState } from '../components/LoadingState';
import { ErrorState } from '../components/ErrorState';
import { StatCard } from '../components/StatCard';
import { PageHeader } from '../components/PageHeader';

export default function DashboardPage() {
  const framesQuery = useFrames();
  const photosQuery = usePhotos();

  if (framesQuery.isLoading || photosQuery.isLoading) {
    return <LoadingState message="Loading your workspace" />;
  }

  if (framesQuery.isError) {
    return <ErrorState title="Unable to load frames" error={framesQuery.error} onRetry={framesQuery.refetch} />;
  }

  if (photosQuery.isError) {
    return <ErrorState title="Unable to load photos" error={photosQuery.error} onRetry={photosQuery.refetch} />;
  }

  const frameCount = framesQuery.data?.length ?? 0;
  const photoCount = photosQuery.data?.length ?? 0;

  return (
    <Stack spacing={4}>
      <PageHeader
        title="Overview"
        subtitle="Monitor the health of your library and see quick stats at a glance."
      />
      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <StatCard
            label="Connected Frames"
            value={frameCount}
            icon={<CollectionsIcon fontSize="large" />}
          />
        </Grid>
        <Grid item xs={12} md={6}>
          <StatCard
            label="Uploaded Photos"
            value={photoCount}
            icon={<PhotoLibraryIcon fontSize="large" />}
          />
        </Grid>
      </Grid>
      <Typography variant="body2" color="text.secondary">
        Use the navigation to review frames, manage photo assignments, and upload new content.
      </Typography>
    </Stack>
  );
}
