import React from 'react';
import { useParams } from 'react-router-dom';
import { Box, Typography } from '@mui/material';

const ReservationDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();

  return (
    <Box>
      <Typography variant="h4" component="h1" gutterBottom>
        Reservation Details
      </Typography>
      <Typography variant="body1">
        Reservation ID: {id}
      </Typography>
      {/* Reservation details implementation */}
    </Box>
  );
};

export default ReservationDetailsPage;
