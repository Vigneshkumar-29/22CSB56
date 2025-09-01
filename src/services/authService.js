import axios from 'axios';
import { logApiCall, logError, logInfo } from '../middleware/logging.js';

const EVALUATION_SERVICE_BASE_URL = 'http://20.244.56.144/evaluation-service';

/**
 * Authentication service for handling registration and token management
 */
class AuthService {
  constructor() {
    this.baseURL = EVALUATION_SERVICE_BASE_URL;
  }

  /**
   * Register a new user
   * @param {Object} registrationData - User registration data
   * @param {string} registrationData.name - User's full name
   * @param {string} registrationData.email - User's email
   * @param {string} registrationData.mobile - User's mobile number
   * @param {string} registrationData.rollNo - User's roll number
   * @param {string} registrationData.githubUsername - User's GitHub username
   * @param {string} registrationData.accessCode - Access code provided for registration
   * @returns {Promise<Object>} Registration response with client credentials
   */
  async register(registrationData) {
    const startTime = Date.now();
    
    try {
      logInfo('Starting user registration process', 'AuthService');
      
      const response = await axios({
        method: 'POST',
        url: `${this.baseURL}/register`,
        data: {
          name: registrationData.name,
          email: registrationData.email,
          mobile: registrationData.mobile,
          rollNo: registrationData.rollNo,
          githubUsername: registrationData.githubUsername,
          accessCode: registrationData.accessCode
        },
        headers: {
          'Content-Type': 'application/json'
        }
      });

      const responseTime = Date.now() - startTime;
      logApiCall('POST', '/register', response.status, responseTime);
      
      // Store client credentials securely
      if (response.data.clientId && response.data.clientSecret) {
        localStorage.setItem('clientId', response.data.clientId);
        localStorage.setItem('clientSecret', response.data.clientSecret);
        logInfo('Client credentials stored successfully', 'AuthService');
      }
      
      logInfo('User registration completed successfully', 'AuthService');
      return response.data;
      
    } catch (error) {
      const responseTime = Date.now() - startTime;
      logApiCall('POST', '/register', error.response?.status || 0, responseTime);
      logError(error, 'User registration failed');
      throw new Error(`Registration failed: ${error.response?.data?.message || error.message}`);
    }
  }

  /**
   * Authenticate user and get bearer token
   * @param {string} clientId - Client ID from registration
   * @param {string} clientSecret - Client secret from registration
   * @returns {Promise<string>} Bearer token for API authentication
   */
  async authenticate(clientId = null, clientSecret = null) {
    const startTime = Date.now();
    
    try {
      // Use provided credentials or get from storage
      const id = clientId || localStorage.getItem('clientId');
      const secret = clientSecret || localStorage.getItem('clientSecret');
      
      if (!id || !secret) {
        throw new Error('Client credentials not found. Please register first.');
      }

      logInfo('Starting authentication process', 'AuthService');
      
      const response = await axios({
        method: 'POST',
        url: `${this.baseURL}/auth`,
        data: {
          clientId: id,
          clientSecret: secret
        },
        headers: {
          'Content-Type': 'application/json'
        }
      });

      const responseTime = Date.now() - startTime;
      logApiCall('POST', '/auth', response.status, responseTime);
      
      // Store the bearer token
      if (response.data.token) {
        localStorage.setItem('authToken', response.data.token);
        localStorage.setItem('tokenExpiry', Date.now() + (24 * 60 * 60 * 1000)); // 24 hours
        logInfo('Authentication token stored successfully', 'AuthService');
      }
      
      logInfo('Authentication completed successfully', 'AuthService');
      return response.data.token;
      
    } catch (error) {
      const responseTime = Date.now() - startTime;
      logApiCall('POST', '/auth', error.response?.status || 0, responseTime);
      logError(error, 'Authentication failed');
      throw new Error(`Authentication failed: ${error.response?.data?.message || error.message}`);
    }
  }

  /**
   * Get current auth token from storage
   * @returns {string|null} Current bearer token or null if not found/expired
   */
  getToken() {
    const token = localStorage.getItem('authToken');
    const expiry = localStorage.getItem('tokenExpiry');
    
    if (!token || !expiry) {
      return null;
    }
    
    if (Date.now() > parseInt(expiry)) {
      this.clearAuth();
      logInfo('Auth token expired and cleared', 'AuthService');
      return null;
    }
    
    return token;
  }

  /**
   * Check if user is authenticated
   * @returns {boolean} True if authenticated with valid token
   */
  isAuthenticated() {
    return !!this.getToken();
  }

  /**
   * Get client credentials from storage
   * @returns {Object|null} Client credentials or null if not found
   */
  getClientCredentials() {
    const clientId = localStorage.getItem('clientId');
    const clientSecret = localStorage.getItem('clientSecret');
    
    if (!clientId || !clientSecret) {
      return null;
    }
    
    return { clientId, clientSecret };
  }

  /**
   * Clear all authentication data
   */
  clearAuth() {
    localStorage.removeItem('authToken');
    localStorage.removeItem('tokenExpiry');
    logInfo('Authentication data cleared', 'AuthService');
  }

  /**
   * Clear all stored data including client credentials
   */
  clearAllData() {
    localStorage.removeItem('authToken');
    localStorage.removeItem('tokenExpiry');
    localStorage.removeItem('clientId');
    localStorage.removeItem('clientSecret');
    logInfo('All authentication data cleared', 'AuthService');
  }

  /**
   * Get authorization header for API requests
   * @returns {Object} Authorization header object
   */
  getAuthHeader() {
    const token = this.getToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
  }
}

// Export singleton instance
export const authService = new AuthService();
export default authService;