import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import { CssBaseline, Box } from '@mui/material';
import Navigation from './components/Navigation';
import UrlShortenerPage from './pages/UrlShortenerPage';
import StatisticsPage from './pages/StatisticsPage';
import RedirectPage from './pages/RedirectPage';
import { retryFailedLogs } from './middleware/logging';
import { logInfo } from './middleware/logging';

// Create Material-UI theme
const theme = createTheme({
  palette: {
    primary: {
      main: '#1976d2',
    },
    secondary: {
      main: '#dc004e',
    },
  },
  typography: {
    fontFamily: '"Roboto", "Helvetica", "Arial", sans-serif',
    h4: {
      fontWeight: 600,
    },
    h6: {
      fontWeight: 600,
    },
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
        },
      },
    },
  },
});

function App() {
  useEffect(() => {
    // Initialize application
    logInfo('Application started', 'App');
    
    // Retry any failed logs on app start
    retryFailedLogs();
    
    // Clean up expired URLs periodically
    const cleanupInterval = setInterval(() => {
      // This will be handled by the URL service
    }, 5 * 60 * 1000); // Every 5 minutes
    
    return () => {
      clearInterval(cleanupInterval);
    };
  }, []);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Router>
        <Box sx={{ minHeight: '100vh', bgcolor: 'grey.50', width: '100%' }}>
          <Navigation />
          <Box className="main-content">
            <Routes>
              {/* Main application routes */}
              <Route path="/" element={<Navigate to="/shortener" replace />} />
              <Route path="/shortener" element={<UrlShortenerPage />} />
              <Route path="/statistics" element={<StatisticsPage />} />
              
              {/* Short URL redirect route */}
              <Route path="/s/:shortCode" element={<RedirectPage />} />
              
              {/* Catch all route */}
              <Route path="*" element={<Navigate to="/shortener" replace />} />
            </Routes>
          </Box>
        </Box>
      </Router>
    </ThemeProvider>
  );
}

export default App;
