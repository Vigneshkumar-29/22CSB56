import axios from 'axios';

// Logging middleware as required by the test specifications
// Must be used for all API calls, errors, warnings, and key actions
const EVALUATION_SERVICE_BASE_URL = 'http://20.244.56.144/evaluation-service';

/**
 * Mandatory logging function that sends logs to the evaluation service
 * @param {string} stack - The stack trace or location information
 * @param {string} level - Log level (info, warning, error, debug)
 * @param {string} package - Package or module name where log originated
 * @param {string} message - The log message
 */
export const Log = async (stack, level, packageName, message) => {
  try {
    // Get auth token from localStorage if available
    const token = localStorage.getItem('authToken');
    
    const logData = {
      stack,
      level,
      package: packageName,
      message
    };

    const config = {
      method: 'POST',
      url: `${EVALUATION_SERVICE_BASE_URL}/logs`,
      data: logData,
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` })
      }
    };

    await axios(config);
    
    // Don't use console.log as per requirements - but we can still log locally for development
    if (import.meta.env.DEV) {
      // Only for development debugging
      const timestamp = new Date().toISOString();
      const logMessage = `[${timestamp}] [${level.toUpperCase()}] [${packageName}] ${message}`;
      if (level === 'error') {
        console.error(logMessage, stack);
      } else if (level === 'warning') {
        console.warn(logMessage);
      } else {
        console.info(logMessage);
      }
    }
  } catch (logError) {
    // If logging fails, we need to handle it gracefully
    // Store failed logs in localStorage for retry later
    const failedLog = {
      stack,
      level,
      package: packageName,
      message,
      timestamp: new Date().toISOString(),
      error: logError.message
    };
    
    const failedLogs = JSON.parse(localStorage.getItem('failedLogs') || '[]');
    failedLogs.push(failedLog);
    localStorage.setItem('failedLogs', JSON.stringify(failedLogs));
  }
};

/**
 * Retry failed logs
 */
export const retryFailedLogs = async () => {
  const failedLogs = JSON.parse(localStorage.getItem('failedLogs') || '[]');
  
  if (failedLogs.length === 0) return;
  
  const retriedLogs = [];
  
  for (const log of failedLogs) {
    try {
      await Log(log.stack, log.level, log.package, log.message);
    } catch (retryError) {
      // Keep the log for next retry if it fails again
      retriedLogs.push(log);
      console.warn('Failed to retry log:', retryError.message);
    }
  }
  
  localStorage.setItem('failedLogs', JSON.stringify(retriedLogs));
};

/**
 * Log API calls
 */
export const logApiCall = (method, url, status, responseTime) => {
  Log(
    `API Call: ${method} ${url}`,
    'info',
    'api-client',
    `${method} ${url} - Status: ${status} - Time: ${responseTime}ms`
  );
};

/**
 * Log errors
 */
export const logError = (error, context = '') => {
  const stack = error.stack || error.toString();
  const message = `${context ? context + ': ' : ''}${error.message}`;
  Log(stack, 'error', 'application', message);
};

/**
 * Log warnings
 */
export const logWarning = (message, context = '') => {
  Log(
    `Warning in ${context}`,
    'warning',
    'application',
    message
  );
};

/**
 * Log info messages
 */
export const logInfo = (message, context = '') => {
  Log(
    `Info from ${context}`,
    'info',
    'application',
    message
  );
};

// Export default Log function
export default Log;