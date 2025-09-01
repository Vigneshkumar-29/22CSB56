import { logInfo, logWarning, logError } from '../middleware/logging.js';

/**
 * Local storage service for managing shortened URLs and session data
 */
class StorageService {
  constructor() {
    this.SHORTENED_URLS_KEY = 'shortenedUrls';
    this.URL_STATS_KEY = 'urlStats';
    this.SESSION_DATA_KEY = 'sessionData';
  }

  /**
   * Save a shortened URL to local storage
   * @param {Object} urlData - URL data to save
   * @param {string} urlData.id - Unique identifier
   * @param {string} urlData.originalUrl - Original long URL
   * @param {string} urlData.shortUrl - Shortened URL
   * @param {string} urlData.shortCode - Short code used
   * @param {number} urlData.validityMinutes - Validity period in minutes
   * @param {Date} urlData.createdAt - Creation timestamp
   * @param {Date} urlData.expiresAt - Expiry timestamp
   * @param {boolean} urlData.isCustom - Whether shortcode was custom
   */
  saveShortenedUrl(urlData) {
    try {
      const existingUrls = this.getShortenedUrls();
      
      // Check for duplicate short codes
      const duplicateShortCode = existingUrls.find(url => url.shortCode === urlData.shortCode);
      if (duplicateShortCode) {
        throw new Error(`Short code '${urlData.shortCode}' already exists`);
      }
      
      // Add new URL data
      const newUrlData = {
        ...urlData,
        createdAt: urlData.createdAt || new Date().toISOString(),
        expiresAt: urlData.expiresAt || new Date(Date.now() + (urlData.validityMinutes * 60 * 1000)).toISOString(),
        clicks: 0,
        clickHistory: []
      };
      
      existingUrls.push(newUrlData);
      localStorage.setItem(this.SHORTENED_URLS_KEY, JSON.stringify(existingUrls));
      
      logInfo(`Shortened URL saved: ${urlData.shortCode} -> ${urlData.originalUrl}`, 'StorageService');
      return newUrlData;
      
    } catch (error) {
      logError(error, 'Failed to save shortened URL');
      throw error;
    }
  }

  /**
   * Get all shortened URLs from local storage
   * @returns {Array} Array of shortened URL objects
   */
  getShortenedUrls() {
    try {
      const urls = localStorage.getItem(this.SHORTENED_URLS_KEY);
      const parsedUrls = urls ? JSON.parse(urls) : [];
      
      // Filter out expired URLs
      const now = new Date();
      const validUrls = parsedUrls.filter(url => {
        const expiry = new Date(url.expiresAt);
        return expiry > now;
      });
      
      // If we filtered out expired URLs, update storage
      if (validUrls.length !== parsedUrls.length) {
        localStorage.setItem(this.SHORTENED_URLS_KEY, JSON.stringify(validUrls));
        logInfo(`Removed ${parsedUrls.length - validUrls.length} expired URLs`, 'StorageService');
      }
      
      return validUrls;
      
    } catch (error) {
      logError(error, 'Failed to retrieve shortened URLs');
      return [];
    }
  }

  /**
   * Get a specific shortened URL by short code
   * @param {string} shortCode - Short code to find
   * @returns {Object|null} URL object or null if not found
   */
  getShortenedUrlByCode(shortCode) {
    try {
      const urls = this.getShortenedUrls();
      const url = urls.find(u => u.shortCode === shortCode);
      
      if (!url) {
        logWarning(`Short code not found: ${shortCode}`, 'StorageService');
        return null;
      }
      
      // Check if expired
      const now = new Date();
      const expiry = new Date(url.expiresAt);
      if (expiry <= now) {
        logWarning(`Short code expired: ${shortCode}`, 'StorageService');
        return null;
      }
      
      return url;
      
    } catch (error) {
      logError(error, 'Failed to get URL by short code');
      return null;
    }
  }

  /**
   * Record a click on a shortened URL
   * @param {string} shortCode - Short code that was clicked
   * @param {Object} clickData - Click metadata
   * @param {string} clickData.timestamp - Click timestamp
   * @param {string} clickData.source - Click source (referrer)
   * @param {string} clickData.location - Coarse-grained location
   * @param {string} clickData.userAgent - User agent string
   */
  recordClick(shortCode, clickData = {}) {
    try {
      const urls = this.getShortenedUrls();
      const urlIndex = urls.findIndex(u => u.shortCode === shortCode);
      
      if (urlIndex === -1) {
        logWarning(`Cannot record click for non-existent short code: ${shortCode}`, 'StorageService');
        return false;
      }
      
      // Update click count and history
      urls[urlIndex].clicks = (urls[urlIndex].clicks || 0) + 1;
      urls[urlIndex].clickHistory = urls[urlIndex].clickHistory || [];
      
      const clickRecord = {
        timestamp: clickData.timestamp || new Date().toISOString(),
        source: clickData.source || 'direct',
        location: clickData.location || 'unknown',
        userAgent: clickData.userAgent || navigator.userAgent || 'unknown'
      };
      
      urls[urlIndex].clickHistory.push(clickRecord);
      
      // Keep only last 100 clicks to avoid storage bloat
      if (urls[urlIndex].clickHistory.length > 100) {
        urls[urlIndex].clickHistory = urls[urlIndex].clickHistory.slice(-100);
      }
      
      localStorage.setItem(this.SHORTENED_URLS_KEY, JSON.stringify(urls));
      
      logInfo(`Click recorded for ${shortCode}: total clicks = ${urls[urlIndex].clicks}`, 'StorageService');
      return true;
      
    } catch (error) {
      logError(error, 'Failed to record click');
      return false;
    }
  }

  /**
   * Check if a short code is available
   * @param {string} shortCode - Short code to check
   * @returns {boolean} True if available, false if taken
   */
  isShortCodeAvailable(shortCode) {
    try {
      const urls = this.getShortenedUrls();
      return !urls.some(url => url.shortCode === shortCode);
    } catch (error) {
      logError(error, 'Failed to check short code availability');
      return false;
    }
  }

  /**
   * Generate a unique short code
   * @param {number} length - Length of short code (default 6)
   * @returns {string} Generated unique short code
   */
  generateUniqueShortCode(length = 6) {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let attempts = 0;
    const maxAttempts = 100;
    
    while (attempts < maxAttempts) {
      let shortCode = '';
      for (let i = 0; i < length; i++) {
        shortCode += chars.charAt(Math.floor(Math.random() * chars.length));
      }
      
      if (this.isShortCodeAvailable(shortCode)) {
        logInfo(`Generated unique short code: ${shortCode}`, 'StorageService');
        return shortCode;
      }
      
      attempts++;
    }
    
    // If we can't generate a unique code, throw an error
    throw new Error('Unable to generate unique short code after maximum attempts');
  }

  /**
   * Save session data
   * @param {Object} data - Session data to save
   */
  saveSessionData(data) {
    try {
      localStorage.setItem(this.SESSION_DATA_KEY, JSON.stringify(data));
      logInfo('Session data saved', 'StorageService');
    } catch (error) {
      logError(error, 'Failed to save session data');
    }
  }

  /**
   * Get session data
   * @returns {Object} Session data object
   */
  getSessionData() {
    try {
      const data = localStorage.getItem(this.SESSION_DATA_KEY);
      return data ? JSON.parse(data) : {};
    } catch (error) {
      logError(error, 'Failed to retrieve session data');
      return {};
    }
  }

  /**
   * Clear all stored data
   */
  clearAllData() {
    try {
      localStorage.removeItem(this.SHORTENED_URLS_KEY);
      localStorage.removeItem(this.URL_STATS_KEY);
      localStorage.removeItem(this.SESSION_DATA_KEY);
      logInfo('All storage data cleared', 'StorageService');
    } catch (error) {
      logError(error, 'Failed to clear storage data');
    }
  }

  /**
   * Get storage statistics
   * @returns {Object} Storage usage statistics
   */
  getStorageStats() {
    try {
      const urls = this.getShortenedUrls();
      const totalClicks = urls.reduce((sum, url) => sum + (url.clicks || 0), 0);
      
      return {
        totalUrls: urls.length,
        totalClicks,
        avgClicksPerUrl: urls.length > 0 ? Math.round(totalClicks / urls.length * 100) / 100 : 0,
        storageUsed: JSON.stringify(urls).length
      };
    } catch (error) {
      logError(error, 'Failed to get storage statistics');
      return {
        totalUrls: 0,
        totalClicks: 0,
        avgClicksPerUrl: 0,
        storageUsed: 0
      };
    }
  }
}

// Export singleton instance
export const storageService = new StorageService();
export default storageService;