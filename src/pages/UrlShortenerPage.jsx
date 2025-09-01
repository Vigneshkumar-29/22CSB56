import React, { useState } from 'react';
import {
  Container,
  Paper,
  Typography,
  TextField,
  Button,
  Box,
  Grid,
  Divider,
  Alert,
  Snackbar,
  CircularProgress,
  Card,
  CardContent,
  Chip,
  IconButton,
  Tooltip,
  InputAdornment
} from '@mui/material';
import {
  Add as AddIcon,
  Delete as DeleteIcon,
  Link as LinkIcon,
  Schedule as ScheduleIcon,
  ContentCopy as CopyIcon,
  CheckCircle as CheckIcon
} from '@mui/icons-material';
import { urlService } from '../services/urlService';
import { logInfo, logError } from '../middleware/logging';

const UrlShortenerPage = () => {
  const [urls, setUrls] = useState([
    { originalUrl: '', customShortCode: '', validityMinutes: '30' }
  ]);
  const [results, setResults] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });
  const [errors, setErrors] = useState({});

  const showSnackbar = (message, severity = 'success') => {
    setSnackbar({ open: true, message, severity });
  };

  const handleCloseSnackbar = () => {
    setSnackbar({ ...snackbar, open: false });
  };

  const handleAddUrl = () => {
    if (urls.length < 5) {
      setUrls([...urls, { originalUrl: '', customShortCode: '', validityMinutes: '30' }]);
      logInfo(`Added new URL field. Total fields: ${urls.length + 1}`, 'UrlShortenerPage');
    } else {
      showSnackbar('Maximum 5 URLs allowed', 'warning');
    }
  };

  const handleRemoveUrl = (index) => {
    if (urls.length > 1) {
      const newUrls = urls.filter((_, i) => i !== index);
      setUrls(newUrls);
      
      // Clear errors for removed field
      const newErrors = { ...errors };
      delete newErrors[index];
      setErrors(newErrors);
      
      logInfo(`Removed URL field at index ${index}. Remaining fields: ${newUrls.length}`, 'UrlShortenerPage');
    }
  };

  const handleUrlChange = (index, field, value) => {
    const newUrls = [...urls];
    newUrls[index][field] = value;
    setUrls(newUrls);

    // Clear error for this field when user starts typing
    if (errors[index] && errors[index][field]) {
      const newErrors = { ...errors };
      delete newErrors[index][field];
      if (Object.keys(newErrors[index] || {}).length === 0) {
        delete newErrors[index];
      }
      setErrors(newErrors);
    }
  };

  const validateInputs = () => {
    const newErrors = {};
    let hasError = false;

    urls.forEach((url, index) => {
      const urlErrors = {};

      // Validate original URL
      if (!url.originalUrl.trim()) {
        urlErrors.originalUrl = 'URL is required';
        hasError = true;
      } else if (!urlService.validateUrl(url.originalUrl)) {
        urlErrors.originalUrl = 'Invalid URL format';
        hasError = true;
      }

      // Validate custom short code if provided
      if (url.customShortCode.trim()) {
        const shortCodeValidation = urlService.validateShortCode(url.customShortCode);
        if (!shortCodeValidation.isValid) {
          urlErrors.customShortCode = shortCodeValidation.message;
          hasError = true;
        }
      }

      // Validate validity period
      const validityValidation = urlService.validateValidityPeriod(url.validityMinutes);
      if (!validityValidation.isValid) {
        urlErrors.validityMinutes = validityValidation.message;
        hasError = true;
      }

      if (Object.keys(urlErrors).length > 0) {
        newErrors[index] = urlErrors;
      }
    });

    setErrors(newErrors);
    return !hasError;
  };

  const handleShortenUrls = async () => {
    logInfo('Starting URL shortening process', 'UrlShortenerPage');
    
    if (!validateInputs()) {
      showSnackbar('Please fix the validation errors', 'error');
      return;
    }

    setIsLoading(true);
    setResults([]);

    try {
      // Filter out empty URLs
      const validUrls = urls.filter(url => url.originalUrl.trim());
      
      if (validUrls.length === 0) {
        showSnackbar('Please enter at least one URL', 'warning');
        setIsLoading(false);
        return;
      }

      const results = await urlService.shortenMultipleUrls(validUrls);
      setResults(results);

      const successCount = results.filter(r => r.success).length;
      const errorCount = results.length - successCount;

      if (successCount === results.length) {
        showSnackbar(`Successfully shortened ${successCount} URL${successCount > 1 ? 's' : ''}!`, 'success');
        logInfo(`Successfully shortened ${successCount} URLs`, 'UrlShortenerPage');
      } else if (successCount > 0) {
        showSnackbar(`${successCount} URL${successCount > 1 ? 's' : ''} shortened, ${errorCount} failed`, 'warning');
        logInfo(`Partial success: ${successCount} URLs shortened, ${errorCount} failed`, 'UrlShortenerPage');
      } else {
        showSnackbar('All URLs failed to shorten', 'error');
        logError(new Error('All URLs failed to shorten'), 'UrlShortenerPage');
      }

    } catch (error) {
      logError(error, 'URL shortening process failed');
      showSnackbar('An error occurred while shortening URLs', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopyToClipboard = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      showSnackbar('Copied to clipboard!', 'success');
      logInfo(`Copied to clipboard: ${text}`, 'UrlShortenerPage');
    } catch (error) {
      logError(error, 'Failed to copy to clipboard');
      showSnackbar('Failed to copy to clipboard', 'error');
    }
  };

  const formatExpiryTime = (expiryDate) => {
    const date = new Date(expiryDate);
    return date.toLocaleString();
  };

  return (
    <Box className="page-container" sx={{ width: '100%', px: { xs: 2, sm: 3, md: 4, lg: 6 }, py: { xs: 2, sm: 3, md: 4 } }}>
      <Container maxWidth={false} sx={{ px: 0 }}>
        <Paper 
          elevation={3} 
          sx={{ 
            p: { xs: 2, sm: 3, md: 4 },
            borderRadius: 3,
            background: 'linear-gradient(145deg, #ffffff 0%, #f8f9fa 100%)'
          }}
        >
          <Typography 
            variant="h4" 
            gutterBottom 
            sx={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: 2,
              fontSize: { xs: '1.75rem', sm: '2rem', md: '2.125rem' },
              fontWeight: 700,
              color: 'primary.main',
              mb: 2
            }}
          >
            <LinkIcon fontSize="large" />
            URL Shortener
          </Typography>
        
        <Typography 
          variant="body1" 
          color="text.secondary" 
          gutterBottom 
          sx={{ 
            mb: 4,
            fontSize: { xs: '0.95rem', sm: '1rem' },
            maxWidth: '600px'
          }}
        >
          Shorten up to 5 URLs with custom short codes and validity periods
        </Typography>

        <Box sx={{ mb: 4 }}>
          {urls.map((url, index) => (
            <Card 
              key={index} 
              sx={{ 
                mb: 3, 
                border: errors[index] ? '2px solid' : '1px solid',
                borderColor: errors[index] ? 'error.main' : 'divider',
                borderRadius: 3,
                transition: 'all 0.3s ease',
                '&:hover': {
                  boxShadow: 3,
                  transform: 'translateY(-2px)'
                }
              }}
            >
              <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                  <Typography 
                    variant="h6" 
                    sx={{ 
                      flexGrow: 1,
                      fontSize: { xs: '1.1rem', sm: '1.25rem' },
                      fontWeight: 600,
                      color: 'primary.main'
                    }}
                  >
                    URL #{index + 1}
                  </Typography>
                  {urls.length > 1 && (
                    <Tooltip title="Remove this URL">
                      <IconButton 
                        onClick={() => handleRemoveUrl(index)}
                        color="error"
                        size="small"
                        sx={{
                          '&:hover': {
                            bgcolor: 'error.light',
                            color: 'white'
                          }
                        }}
                      >
                        <DeleteIcon />
                      </IconButton>
                    </Tooltip>
                  )}
                </Box>

                <Grid container spacing={{ xs: 2, sm: 3 }}>
                  <Grid item xs={12} lg={6}>
                    <TextField
                      fullWidth
                      label="Original URL *"
                      placeholder="https://example.com/very/long/url"
                      value={url.originalUrl}
                      onChange={(e) => handleUrlChange(index, 'originalUrl', e.target.value)}
                      error={!!errors[index]?.originalUrl}
                      helperText={errors[index]?.originalUrl}
                      sx={{
                        '& .MuiOutlinedInput-root': {
                          borderRadius: 2
                        }
                      }}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <LinkIcon color="primary" />
                          </InputAdornment>
                        ),
                      }}
                    />
                  </Grid>

                  <Grid item xs={12} sm={6} lg={3}>
                    <TextField
                      fullWidth
                      label="Custom Short Code"
                      placeholder="my-link"
                      value={url.customShortCode}
                      onChange={(e) => handleUrlChange(index, 'customShortCode', e.target.value)}
                      error={!!errors[index]?.customShortCode}
                      helperText={errors[index]?.customShortCode || 'Optional - leave empty for random'}
                      sx={{
                        '& .MuiOutlinedInput-root': {
                          borderRadius: 2
                        }
                      }}
                    />
                  </Grid>

                  <Grid item xs={12} sm={6} lg={3}>
                    <TextField
                      fullWidth
                      type="number"
                      label="Validity (minutes)"
                      value={url.validityMinutes}
                      onChange={(e) => handleUrlChange(index, 'validityMinutes', e.target.value)}
                      error={!!errors[index]?.validityMinutes}
                      helperText={errors[index]?.validityMinutes || 'Default: 30 minutes'}
                      sx={{
                        '& .MuiOutlinedInput-root': {
                          borderRadius: 2
                        }
                      }}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <ScheduleIcon color="primary" />
                          </InputAdornment>
                        ),
                      }}
                    />
                  </Grid>
                </Grid>
              </CardContent>
            </Card>
          ))}

          <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: 2, mt: 3, alignItems: { xs: 'stretch', sm: 'center' } }}>
            <Button
              variant="outlined"
              startIcon={<AddIcon />}
              onClick={handleAddUrl}
              disabled={urls.length >= 5}
              sx={{
                borderRadius: 2,
                flex: { xs: 'none', sm: '0 0 auto' },
                '&:hover': {
                  transform: 'translateY(-1px)',
                  boxShadow: 2
                }
              }}
            >
              Add URL ({urls.length}/5)
            </Button>

            <Button
              variant="contained"
              size="large"
              onClick={handleShortenUrls}
              disabled={isLoading}
              sx={{ 
                minWidth: { xs: '100%', sm: 200 },
                borderRadius: 2,
                fontWeight: 600,
                py: 1.5,
                background: 'linear-gradient(45deg, #1976d2 30%, #42a5f5 90%)',
                '&:hover': {
                  background: 'linear-gradient(45deg, #1565c0 30%, #1976d2 90%)',
                  transform: 'translateY(-2px)',
                  boxShadow: 4
                },
                '&:disabled': {
                  background: 'rgba(0, 0, 0, 0.12)'
                }
              }}
            >
              {isLoading ? (
                <>
                  <CircularProgress size={20} sx={{ mr: 1, color: 'white' }} />
                  Shortening...
                </>
              ) : (
                'Shorten URLs'
              )}
            </Button>
          </Box>
        </Box>

        {results.length > 0 && (
          <>
            <Divider sx={{ my: 4 }} />
            
            <Typography variant="h5" gutterBottom>
              Results
            </Typography>

            {results.map((result, index) => (
              <Card key={index} sx={{ mb: 2 }}>
                <CardContent>
                  {result.success ? (
                    <Box>
                      <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                        <CheckIcon color="success" sx={{ mr: 1 }} />
                        <Typography variant="h6" color="success.main">
                          Successfully Shortened
                        </Typography>
                        <Chip 
                          label={result.data.isCustom ? 'Custom' : 'Generated'} 
                          size="small" 
                          sx={{ ml: 1 }}
                          color={result.data.isCustom ? 'primary' : 'default'}
                        />
                      </Box>

                      <Grid container spacing={2}>
                        <Grid item xs={12} md={6}>
                          <Typography variant="body2" color="text.secondary">
                            Original URL:
                          </Typography>
                          <Typography variant="body1" sx={{ wordBreak: 'break-all', mb: 1 }}>
                            {result.data.originalUrl}
                          </Typography>
                        </Grid>

                        <Grid item xs={12} md={6}>
                          <Typography variant="body2" color="text.secondary">
                            Short URL:
                          </Typography>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Typography variant="body1" color="primary.main" sx={{ fontWeight: 'bold' }}>
                              {result.data.shortUrl}
                            </Typography>
                            <Tooltip title="Copy to clipboard">
                              <IconButton 
                                size="small" 
                                onClick={() => handleCopyToClipboard(result.data.shortUrl)}
                              >
                                <CopyIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          </Box>
                        </Grid>

                        <Grid item xs={12} md={6}>
                          <Typography variant="body2" color="text.secondary">
                            Expires:
                          </Typography>
                          <Typography variant="body1">
                            {formatExpiryTime(result.data.expiresAt)}
                          </Typography>
                        </Grid>

                        <Grid item xs={12} md={6}>
                          <Typography variant="body2" color="text.secondary">
                            Valid for:
                          </Typography>
                          <Typography variant="body1">
                            {result.data.validityMinutes} minutes
                          </Typography>
                        </Grid>
                      </Grid>
                    </Box>
                  ) : (
                    <Box>
                      <Typography variant="h6" color="error.main" gutterBottom>
                        Failed to Shorten
                      </Typography>
                      <Alert severity="error">
                        {result.error}
                      </Alert>
                    </Box>
                  )}
                </CardContent>
              </Card>
            ))}
          </>
        )}
        </Paper>

        <Snackbar
          open={snackbar.open}
          autoHideDuration={6000}
          onClose={handleCloseSnackbar}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        >
          <Alert onClose={handleCloseSnackbar} severity={snackbar.severity} sx={{ width: '100%' }}>
            {snackbar.message}
          </Alert>
        </Snackbar>
      </Container>
    </Box>
  );
};

export default UrlShortenerPage;