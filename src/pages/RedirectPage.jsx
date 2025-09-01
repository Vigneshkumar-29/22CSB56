import React, { useEffect, useState } from 'react';
import { useParams, Navigate } from 'react-router-dom';
import {
  Container,
  Paper,
  Typography,
  Box,
  CircularProgress,
  Alert,
  Button,
  Card,
  CardContent
} from '@mui/material';
import {
  Link as LinkIcon,
  Error as ErrorIcon,
  Home as HomeIcon
} from '@mui/icons-material';
import { urlService } from '../services/urlService';
import { logInfo, logWarning, logError } from '../middleware/logging';

const RedirectPage = () => {
  const { shortCode } = useParams();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [redirectUrl, setRedirectUrl] = useState(null);
  const [countdown, setCountdown] = useState(3);

  useEffect(() => {
    handleRedirect();
  }, [shortCode]);

  useEffect(() => {
    if (redirectUrl && countdown > 0) {
      const timer = setTimeout(() => {
        setCountdown(prev => prev - 1);
      }, 1000);

      return () => clearTimeout(timer);
    } else if (redirectUrl && countdown === 0) {
      window.location.href = redirectUrl;
    }
  }, [redirectUrl, countdown]);

  const handleRedirect = async () => {
    try {
      logInfo(`Processing redirect for short code: ${shortCode}`, 'RedirectPage');
      
      if (!shortCode) {
        throw new Error('No short code provided');
      }

      const originalUrl = urlService.redirectToOriginal(shortCode);
      
      if (!originalUrl) {
        logWarning(`Short code not found or expired: ${shortCode}`, 'RedirectPage');
        setError('URL not found or has expired');
        setLoading(false);
        return;
      }

      setRedirectUrl(originalUrl);
      setLoading(false);
      
      logInfo(`Redirect successful for ${shortCode} -> ${originalUrl}`, 'RedirectPage');
      
    } catch (error) {
      logError(error, 'Redirect failed');
      setError(error.message || 'An error occurred during redirection');
      setLoading(false);
    }
  };

  const handleManualRedirect = () => {
    if (redirectUrl) {
      window.location.href = redirectUrl;
    }
  };

  if (loading) {
    return (
      <Container maxWidth="sm" sx={{ mt: 8 }}>
        <Paper elevation={3} sx={{ p: 4, textAlign: 'center' }}>
          <CircularProgress size={60} sx={{ mb: 3 }} />
          <Typography variant="h5" gutterBottom>
            Processing Redirect...
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Looking up URL for code: <strong>{shortCode}</strong>
          </Typography>
        </Paper>
      </Container>
    );
  }

  if (error) {
    return (
      <Container maxWidth="sm" sx={{ mt: 8 }}>
        <Paper elevation={3} sx={{ p: 4 }}>
          <Box sx={{ textAlign: 'center', mb: 3 }}>
            <ErrorIcon sx={{ fontSize: 60, color: 'error.main', mb: 2 }} />
            <Typography variant="h5" gutterBottom color="error">
              Redirect Failed
            </Typography>
          </Box>

          <Alert severity="error" sx={{ mb: 3 }}>
            <Typography variant="body1">
              {error}
            </Typography>
          </Alert>

          <Card sx={{ mb: 3, bgcolor: 'grey.50' }}>
            <CardContent>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                Short code:
              </Typography>
              <Typography variant="body1" sx={{ fontFamily: 'monospace' }}>
                {shortCode}
              </Typography>
            </CardContent>
          </Card>

          <Box sx={{ textAlign: 'center' }}>
            <Button 
              variant="contained" 
              startIcon={<HomeIcon />}
              href="/"
              size="large"
            >
              Go to URL Shortener
            </Button>
          </Box>
        </Paper>
      </Container>
    );
  }

  if (redirectUrl) {
    return (
      <Container maxWidth="sm" sx={{ mt: 8 }}>
        <Paper elevation={3} sx={{ p: 4 }}>
          <Box sx={{ textAlign: 'center', mb: 3 }}>
            <LinkIcon sx={{ fontSize: 60, color: 'success.main', mb: 2 }} />
            <Typography variant="h5" gutterBottom color="success.main">
              Redirecting...
            </Typography>
          </Box>

          <Alert severity="success" sx={{ mb: 3 }}>
            <Typography variant="body1">
              URL found! Redirecting in <strong>{countdown}</strong> seconds...
            </Typography>
          </Alert>

          <Card sx={{ mb: 3, bgcolor: 'grey.50' }}>
            <CardContent>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                Short code:
              </Typography>
              <Typography variant="body1" sx={{ fontFamily: 'monospace', mb: 2 }}>
                {shortCode}
              </Typography>

              <Typography variant="body2" color="text.secondary" gutterBottom>
                Redirecting to:
              </Typography>
              <Typography 
                variant="body1" 
                color="primary"
                sx={{ 
                  wordBreak: 'break-all',
                  fontWeight: 'bold'
                }}
              >
                {redirectUrl}
              </Typography>
            </CardContent>
          </Card>

          <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center' }}>
            <Button 
              variant="contained" 
              onClick={handleManualRedirect}
              size="large"
            >
              Go Now
            </Button>
            
            <Button 
              variant="outlined" 
              href="/"
              size="large"
            >
              Cancel
            </Button>
          </Box>
        </Paper>
      </Container>
    );
  }

  return <Navigate to="/" replace />;
};

export default RedirectPage;