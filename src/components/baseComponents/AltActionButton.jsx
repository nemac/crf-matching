import { Button, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';

const AltActionButton = props => {
  const { text, textSx, buttonSx, iconEnd, to, onClick, disabled } = props;
  return (
    <>
      <Button
        component={to ? RouterLink : 'button'}
        to={to}
        onClick={onClick}
        disabled={disabled}
        endIcon={iconEnd}
        disableElevation
        sx={{
          px: 3,
          py: 1.25,
          bgcolor: 'primary.linkBlue',
          color: 'primary.white',
          boxShadow: 'none',
          borderRadius: 12,
          textTransform: 'none',
          '&:hover': {
            bgcolor: '#0052A3',
            boxShadow: 'none',
          },
          '&.Mui-disabled': {
            bgcolor: '#E5E7EB',
            color: '#9CA3AF',
          },
          ...buttonSx,
        }}
      >
        <Typography
          sx={{
            fontWeight: 500,
            fontSize: '16px',
            lineHeight: 1.5,
            mb: 0,
            color: 'inherit',
            ...textSx,
          }}
        >
          {text ?? 'To be filled'}
        </Typography>
      </Button>
    </>
  );
};
export default AltActionButton;
