import PropTypes from 'prop-types';
import { Box, CircularProgress, Stack, Typography } from '@mui/material';

export function LoadingState({ message = 'Loading...' }) {
  return (
    <Box sx={{ py: 6 }}>
      <Stack direction="row" spacing={2} alignItems="center" justifyContent="center">
        <CircularProgress color="primary" size={32} thickness={4} />
        <Typography variant="body1" color="text.secondary">
          {message}
        </Typography>
      </Stack>
    </Box>
  );
}

LoadingState.propTypes = {
  message: PropTypes.string
};

export default LoadingState;
