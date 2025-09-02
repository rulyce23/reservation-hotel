import React from 'react';
import { useParams } from 'react-router-dom';
import { Box, Typography } from '@mui/material';

const RoomDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();

  return (
    <Box>
      <Typography variant="h4" component="h1" gutterBottom>
        Room Details
      </Typography>
      <Typography variant="body1">
        Room ID: {id}
      </Typography>
      {/* Room details implementation */}
    </Box>
  );
};

export default RoomDetailsPage;
