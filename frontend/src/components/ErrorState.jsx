import PropTypes from 'prop-types';
import { Alert, Box, Button, Stack, Typography } from '@mui/material';

export function ErrorState({ title = 'Something went wrong', error = null, onRetry = null }) {
  return (
    <Box sx={{ py: 6 }}>
      <Stack spacing={2} maxWidth={480} margin="0 auto" textAlign="center">
        <Alert severity="error" sx={{ justifyContent: 'center' }}>
          {title}
        </Alert>
        <Typography variant="body2" color="text.secondary">
          {error?.message || 'An unexpected error occurred. Please try again.'}
        </Typography>
        {onRetry ? (
          <Button variant="outlined" onClick={onRetry} sx={{ alignSelf: 'center' }}>
            Retry
          </Button>
        ) : null}
      </Stack>
    </Box>
  );
}

ErrorState.propTypes = {
  title: PropTypes.string,
  error: PropTypes.shape({
    message: PropTypes.string
  }),
  onRetry: PropTypes.func
};

export default ErrorState;
