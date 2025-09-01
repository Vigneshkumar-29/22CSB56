import React from 'react';
import {
  AppBar,
  Toolbar,
  Typography,
  Button,
  Box,
  Container
} from '@mui/material';
import { Link as RouterLink, useLocation } from 'react-router-dom';
import LinkIcon from '@mui/icons-material/Link';
import AnalyticsIcon from '@mui/icons-material/Analytics';

const Navigation = () => {
  const location = useLocation();

  return (
    <AppBar position="static" sx={{ mb: 0, boxShadow: 2 }}>
      <Container maxWidth={false} sx={{ px: { xs: 2, sm: 3, md: 4 } }}>
        <Toolbar sx={{ minHeight: { xs: 56, sm: 64 } }}>
          <LinkIcon sx={{ mr: 2, fontSize: { xs: '1.5rem', sm: '1.75rem' } }} />
          <Typography 
            variant="h6" 
            component="div" 
            sx={{ 
              flexGrow: 1,
              fontSize: { xs: '1.1rem', sm: '1.25rem' },
              fontWeight: 600
            }}
          >
            URL Shortener
          </Typography>
          
          <Box sx={{ display: 'flex', gap: { xs: 1, sm: 2 } }}>
            <Button
              color="inherit"
              component={RouterLink}
              to="/shortener"
              startIcon={<LinkIcon />}
              sx={{
                bgcolor: location.pathname === '/shortener' ? 'rgba(255,255,255,0.15)' : 'transparent',
                borderRadius: 2,
                px: { xs: 1.5, sm: 2 },
                fontSize: { xs: '0.875rem', sm: '1rem' },
                '&:hover': {
                  bgcolor: 'rgba(255,255,255,0.1)'
                }
              }}
            >
              <Box sx={{ display: { xs: 'none', sm: 'block' } }}>Shorten URLs</Box>
              <Box sx={{ display: { xs: 'block', sm: 'none' } }}>Shorten</Box>
            </Button>
            
            <Button
              color="inherit"
              component={RouterLink}
              to="/statistics"
              startIcon={<AnalyticsIcon />}
              sx={{
                bgcolor: location.pathname === '/statistics' ? 'rgba(255,255,255,0.15)' : 'transparent',
                borderRadius: 2,
                px: { xs: 1.5, sm: 2 },
                fontSize: { xs: '0.875rem', sm: '1rem' },
                '&:hover': {
                  bgcolor: 'rgba(255,255,255,0.1)'
                }
              }}
            >
              <Box sx={{ display: { xs: 'none', sm: 'block' } }}>Statistics</Box>
              <Box sx={{ display: { xs: 'block', sm: 'none' } }}>Stats</Box>
            </Button>
          </Box>
        </Toolbar>
      </Container>
    </AppBar>
  );
};

export default Navigation;