import React, { useState, useEffect } from 'react';
import {
  Container,
  Paper,
  Typography,
  Box,
  Grid,
  Card,
  CardContent,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  IconButton,
  Tooltip,
  Alert,
  Button
} from '@mui/material';
import {
  Analytics as AnalyticsIcon,
  ContentCopy as CopyIcon,
  Visibility as ViewIcon,
  Schedule as ScheduleIcon,
  Link as LinkIcon,
  Mouse as ClickIcon,
  Refresh as RefreshIcon
} from '@mui/icons-material';
import { urlService } from '../services/urlService';
import { logInfo, logError } from '../middleware/logging';

const StatisticsPage = () => {
  const [urlAnalytics, setUrlAnalytics] = useState([]);
  const [storageStats, setStorageStats] = useState({});
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    loadStatistics();
  }, [refreshKey]);

  const loadStatistics = () => {
    try {
      logInfo('Loading URL statistics', 'StatisticsPage');
      
      const analytics = urlService.getUrlAnalytics();
      const stats = urlService.getStorageStats();
      
      setUrlAnalytics(analytics);
      setStorageStats(stats);
      
      logInfo(`Loaded statistics for ${analytics.length} URLs`, 'StatisticsPage');
    } catch (error) {
      logError(error, 'Failed to load statistics');
    }
  };

  const handleRefresh = () => {
    setRefreshKey(prev => prev + 1);
    urlService.cleanExpiredUrls();
  };

  const handleCopyToClipboard = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      logInfo(`Copied to clipboard: ${text}`, 'StatisticsPage');
    } catch (error) {
      logError(error, 'Failed to copy to clipboard');
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString();
  };

  const getStatusChip = (url) => {
    if (url.isExpired) {
      return <Chip label="Expired" color="error" size="small" />;
    }
    return <Chip label="Active" color="success" size="small" />;
  };

  return (
    <Box className="page-container" sx={{ width: '100%', px: { xs: 2, sm: 3, md: 4, lg: 6 }, py: { xs: 2, sm: 3, md: 4 } }}>
      <Container maxWidth={false} sx={{ px: 0 }}>
        <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, justifyContent: 'space-between', alignItems: { xs: 'flex-start', sm: 'center' }, mb: 4, gap: 2 }}>
          <Typography 
            variant="h4" 
            sx={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: 2,
              fontSize: { xs: '1.75rem', sm: '2rem', md: '2.125rem' },
              fontWeight: 700,
              color: 'primary.main'
            }}
          >
            <AnalyticsIcon fontSize="large" />
            URL Statistics
          </Typography>
          
          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={handleRefresh}
            sx={{
              borderRadius: 2,
              px: 3,
              '&:hover': {
                transform: 'translateY(-1px)',
                boxShadow: 2
              }
            }}
          >
            Refresh
          </Button>
        </Box>

        {/* Overview Statistics */}
        <Grid container spacing={{ xs: 2, sm: 3 }} sx={{ mb: 4 }}>
          <Grid item xs={6} sm={3}>
            <Card sx={{ 
              borderRadius: 3,
              transition: 'all 0.3s ease',
              '&:hover': {
                boxShadow: 4,
                transform: 'translateY(-4px)'
              }
            }}>
              <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1, sm: 2 } }}>
                  <LinkIcon color="primary" sx={{ fontSize: { xs: '1.5rem', sm: '2rem' } }} />
                  <Box>
                    <Typography variant="h4" color="primary" sx={{ fontSize: { xs: '1.5rem', sm: '2rem' }, fontWeight: 700 }}>
                      {storageStats.totalUrls || 0}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>
                      Total URLs
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={6} sm={3}>
            <Card sx={{ 
              borderRadius: 3,
              transition: 'all 0.3s ease',
              '&:hover': {
                boxShadow: 4,
                transform: 'translateY(-4px)'
              }
            }}>
              <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1, sm: 2 } }}>
                  <ClickIcon color="secondary" sx={{ fontSize: { xs: '1.5rem', sm: '2rem' } }} />
                  <Box>
                    <Typography variant="h4" color="secondary" sx={{ fontSize: { xs: '1.5rem', sm: '2rem' }, fontWeight: 700 }}>
                      {storageStats.totalClicks || 0}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>
                      Total Clicks
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={6} sm={3}>
            <Card sx={{ 
              borderRadius: 3,
              transition: 'all 0.3s ease',
              '&:hover': {
                boxShadow: 4,
                transform: 'translateY(-4px)'
              }
            }}>
              <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1, sm: 2 } }}>
                  <AnalyticsIcon color="success" sx={{ fontSize: { xs: '1.5rem', sm: '2rem' } }} />
                  <Box>
                    <Typography variant="h4" color="success.main" sx={{ fontSize: { xs: '1.5rem', sm: '2rem' }, fontWeight: 700 }}>
                      {storageStats.avgClicksPerUrl || 0}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>
                      Avg Clicks/URL
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={6} sm={3}>
            <Card sx={{ 
              borderRadius: 3,
              transition: 'all 0.3s ease',
              '&:hover': {
                boxShadow: 4,
                transform: 'translateY(-4px)'
              }
            }}>
              <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1, sm: 2 } }}>
                  <ScheduleIcon color="warning" sx={{ fontSize: { xs: '1.5rem', sm: '2rem' } }} />
                  <Box>
                    <Typography variant="h4" color="warning.main" sx={{ fontSize: { xs: '1.5rem', sm: '2rem' }, fontWeight: 700 }}>
                      {urlAnalytics.filter(url => !url.isExpired).length}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>
                      Active URLs
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {/* URLs Table */}
        <Paper 
          elevation={3} 
          sx={{ 
            borderRadius: 3,
            overflow: 'hidden'
          }}
        >
          <Box sx={{ p: { xs: 2, sm: 3 } }}>
            <Typography 
              variant="h6" 
              gutterBottom 
              sx={{ 
                fontWeight: 600,
                color: 'primary.main',
                fontSize: { xs: '1.1rem', sm: '1.25rem' }
              }}
            >
              Shortened URLs
            </Typography>

            {urlAnalytics.length === 0 ? (
              <Alert 
                severity="info" 
                sx={{ 
                  mt: 2,
                  borderRadius: 2
                }}
              >
                No shortened URLs found. Create some URLs using the shortener to see statistics here.
              </Alert>
            ) : (
              <TableContainer sx={{ 
                mt: 2,
                borderRadius: 2,
                maxHeight: { xs: 400, sm: 600 },
                '&::-webkit-scrollbar': {
                  width: '8px',
                  height: '8px'
                },
                '&::-webkit-scrollbar-track': {
                  backgroundColor: '#f1f1f1',
                  borderRadius: '10px'
                },
                '&::-webkit-scrollbar-thumb': {
                  backgroundColor: '#c1c1c1',
                  borderRadius: '10px'
                }
              }}>
                <Table stickyHeader>
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 600, bgcolor: 'primary.main', color: 'white' }}>Short Code</TableCell>
                      <TableCell sx={{ fontWeight: 600, bgcolor: 'primary.main', color: 'white', display: { xs: 'none', md: 'table-cell' } }}>Original URL</TableCell>
                      <TableCell sx={{ fontWeight: 600, bgcolor: 'primary.main', color: 'white' }}>Status</TableCell>
                      <TableCell sx={{ fontWeight: 600, bgcolor: 'primary.main', color: 'white' }}>Clicks</TableCell>
                      <TableCell sx={{ fontWeight: 600, bgcolor: 'primary.main', color: 'white', display: { xs: 'none', sm: 'table-cell' } }}>Created</TableCell>
                      <TableCell sx={{ fontWeight: 600, bgcolor: 'primary.main', color: 'white', display: { xs: 'none', lg: 'table-cell' } }}>Expires</TableCell>
                      <TableCell sx={{ fontWeight: 600, bgcolor: 'primary.main', color: 'white' }}>Actions</TableCell>
                    </TableRow>
                  </TableHead>
                <TableBody>
                  {urlAnalytics.map((url, index) => (
                    <TableRow key={url.id || index}>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Typography variant="body2" sx={{ fontWeight: 'bold', color: 'primary.main' }}>
                            {url.shortCode}
                          </Typography>
                          {url.isCustom && (
                            <Chip label="Custom" size="small" variant="outlined" />
                          )}
                        </Box>
                      </TableCell>
                      
                      <TableCell>
                        <Typography 
                          variant="body2" 
                          sx={{ 
                            maxWidth: 300, 
                            overflow: 'hidden', 
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap'
                          }}
                        >
                          {url.originalUrl}
                        </Typography>
                      </TableCell>

                      <TableCell>
                        {getStatusChip(url)}
                      </TableCell>

                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Typography variant="h6">
                            {url.clicks || 0}
                          </Typography>
                          {(url.clicks || 0) > 0 && (
                            <Typography variant="caption" color="text.secondary">
                              ({url.clickRate || 0}/hr)
                            </Typography>
                          )}
                        </Box>
                      </TableCell>

                      <TableCell>
                        <Typography variant="body2">
                          {formatDate(url.createdAt)}
                        </Typography>
                      </TableCell>

                      <TableCell>
                        <Box>
                          <Typography variant="body2" color={url.isExpired ? 'error' : 'text.primary'}>
                            {formatDate(url.expiresAt)}
                          </Typography>
                          {!url.isExpired && (
                            <Typography variant="caption" color="text.secondary">
                              ({url.timeRemaining} left)
                            </Typography>
                          )}
                        </Box>
                      </TableCell>

                      <TableCell>
                        <Box sx={{ display: 'flex', gap: 1 }}>
                          <Tooltip title="Copy short URL">
                            <IconButton 
                              size="small" 
                              onClick={() => handleCopyToClipboard(url.shortUrl)}
                            >
                              <CopyIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          
                          <Tooltip title="View details">
                            <IconButton size="small">
                              <ViewIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </Box>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
            )}
          </Box>
        </Paper>
      </Container>
    </Box>
  );
};

export default StatisticsPage;