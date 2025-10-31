import PropTypes from 'prop-types';
import { Box, Stack, Typography } from '@mui/material';

export function EmptyState({ title, description, action = null }) {
  return (
    <Box sx={{ py: 6 }}>
      <Stack spacing={1.5} maxWidth={480} margin="0 auto" textAlign="center">
        <Typography variant="h6">{title}</Typography>
        {description ? (
          <Typography variant="body2" color="text.secondary">
            {description}
          </Typography>
        ) : null}
        {action ? <Box>{action}</Box> : null}
      </Stack>
    </Box>
  );
}

EmptyState.propTypes = {
  title: PropTypes.string.isRequired,
  description: PropTypes.string,
  action: PropTypes.node
};

export default EmptyState;
