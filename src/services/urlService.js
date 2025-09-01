import { logInfo, logError, logWarning } from '../middleware/logging.js';
import { storageService } from './storageService.js';

/**
 * URL service for handling URL shortening and analytics
 */
class UrlService {
  constructor() {
    this.baseShortUrl = 'http://localhost:3000/s/';
  }

  /**
   * Validate URL format
   * @param {string} url - URL to validate
   * @returns {boolean} True if valid URL
   */
  validateUrl(url) {
    try {
      const urlPattern = /^(https?:\/\/)?([\da-z\.-]+)\.([a-z\.]{2,6})([\/\w \.-]*)*\/?$/;
      
      // Add protocol if missing
      let fullUrl = url;
      if (!url.startsWith('http://') && !url.startsWith('https://')) {
        fullUrl = 'http://' + url;
      }
      
      // Test with URL constructor for additional validation
      new URL(fullUrl);
      
      // Test with regex for basic format
      return urlPattern.test(url) || urlPattern.test(fullUrl);
      
    } catch (error) {
      return false;
    }
  }

  /**
   * Validate custom short code
   * @param {string} shortCode - Short code to validate
   * @returns {Object} Validation result with isValid and message
   */
  validateShortCode(shortCode) {
    if (!shortCode) {
      return { isValid: true, message: '' }; // Empty is ok - will generate random
    }
    
    // Check length
    if (shortCode.length < 3 || shortCode.length > 20) {
      return {
        isValid: false,
        message: 'Short code must be between 3 and 20 characters'
      };
    }
    
    // Check characters (alphanumeric and hyphens/underscores only)
    const allowedPattern = /^[a-zA-Z0-9_-]+$/;
    if (!allowedPattern.test(shortCode)) {
      return {
        isValid: false,
        message: 'Short code can only contain letters, numbers, hyphens, and underscores'
      };
    }
    
    // Check reserved words
    const reservedWords = ['api', 'admin', 'www', 'app', 'home', 'about', 'contact', 'help', 'stats', 'analytics'];
    if (reservedWords.includes(shortCode.toLowerCase())) {
      return {
        isValid: false,
        message: 'Short code cannot be a reserved word'
      };
    }
    
    return { isValid: true, message: '' };
  }

  /**
   * Validate validity period
   * @param {string|number} validityMinutes - Validity period in minutes
   * @returns {Object} Validation result with isValid, message, and parsed value
   */
  validateValidityPeriod(validityMinutes) {
    if (!validityMinutes) {
      return { isValid: true, message: '', value: 30 }; // Default 30 minutes
    }
    
    const parsed = parseInt(validityMinutes, 10);
    
    if (isNaN(parsed)) {
      return {
        isValid: false,
        message: 'Validity period must be a number',
        value: null
      };
    }
    
    if (parsed < 1) {
      return {
        isValid: false,
        message: 'Validity period must be at least 1 minute',
        value: null
      };
    }
    
    if (parsed > 525600) { // 1 year in minutes
      return {
        isValid: false,
        message: 'Validity period cannot exceed 1 year (525600 minutes)',
        value: null
      };
    }
    
    return { isValid: true, message: '', value: parsed };
  }

  /**
   * Shorten a single URL
   * @param {Object} urlData - URL data to shorten
   * @param {string} urlData.originalUrl - Original long URL
   * @param {string} urlData.customShortCode - Custom short code (optional)
   * @param {number} urlData.validityMinutes - Validity period in minutes (optional, default 30)
   * @returns {Promise<Object>} Shortened URL data
   */
  async shortenUrl(urlData) {
    try {
      logInfo(`Starting URL shortening process for: ${urlData.originalUrl}`, 'UrlService');
      
      // Validate original URL
      if (!this.validateUrl(urlData.originalUrl)) {
        throw new Error('Invalid URL format. Please enter a valid URL.');
      }
      
      // Validate custom short code if provided
      if (urlData.customShortCode) {
        const shortCodeValidation = this.validateShortCode(urlData.customShortCode);
        if (!shortCodeValidation.isValid) {
          throw new Error(shortCodeValidation.message);
        }
        
        // Check if custom short code is available
        if (!storageService.isShortCodeAvailable(urlData.customShortCode)) {
          throw new Error(`Short code '${urlData.customShortCode}' is already taken. Please choose another.`);
        }
      }
      
      // Validate validity period
      const validityValidation = this.validateValidityPeriod(urlData.validityMinutes);
      if (!validityValidation.isValid) {
        throw new Error(validityValidation.message);
      }
      
      // Generate or use provided short code
      const shortCode = urlData.customShortCode || storageService.generateUniqueShortCode();
      const validityMinutes = validityValidation.value;
      
      // Normalize URL (add protocol if missing)
      let normalizedUrl = urlData.originalUrl;
      if (!normalizedUrl.startsWith('http://') && !normalizedUrl.startsWith('https://')) {
        normalizedUrl = 'http://' + normalizedUrl;
      }
      
      // Create shortened URL data
      const shortenedUrlData = {
        id: Date.now() + Math.random(), // Simple unique ID
        originalUrl: normalizedUrl,
        shortUrl: this.baseShortUrl + shortCode,
        shortCode: shortCode,
        validityMinutes: validityMinutes,
        isCustom: !!urlData.customShortCode,
        createdAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + (validityMinutes * 60 * 1000)).toISOString()
      };
      
      // Save to storage
      const savedUrl = storageService.saveShortenedUrl(shortenedUrlData);
      
      logInfo(`URL successfully shortened: ${shortCode}`, 'UrlService');
      return savedUrl;
      
    } catch (error) {
      logError(error, 'URL shortening failed');
      throw error;
    }
  }

  /**
   * Shorten multiple URLs
   * @param {Array} urlsData - Array of URL data objects
   * @returns {Promise<Array>} Array of results with success/error for each URL
   */
  async shortenMultipleUrls(urlsData) {
    logInfo(`Starting bulk URL shortening for ${urlsData.length} URLs`, 'UrlService');
    
    const results = [];
    
    for (let i = 0; i < urlsData.length; i++) {
      try {
        const result = await this.shortenUrl(urlsData[i]);
        results.push({
          success: true,
          data: result,
          index: i,
          error: null
        });
      } catch (error) {
        results.push({
          success: false,
          data: null,
          index: i,
          error: error.message
        });
        logError(error, `Failed to shorten URL at index ${i}`);
      }
    }
    
    const successCount = results.filter(r => r.success).length;
    logInfo(`Bulk shortening completed: ${successCount}/${urlsData.length} successful`, 'UrlService');
    
    return results;
  }

  /**
   * Redirect to original URL using short code
   * @param {string} shortCode - Short code to redirect
   * @returns {string|null} Original URL or null if not found/expired
   */
  redirectToOriginal(shortCode) {
    try {
      logInfo(`Processing redirect request for: ${shortCode}`, 'UrlService');
      
      const urlData = storageService.getShortenedUrlByCode(shortCode);
      
      if (!urlData) {
        logWarning(`Redirect failed: URL not found or expired for ${shortCode}`, 'UrlService');
        return null;
      }
      
      // Record the click
      const clickData = {
        timestamp: new Date().toISOString(),
        source: document.referrer || 'direct',
        location: 'localhost', // In a real app, you'd get actual location
        userAgent: navigator.userAgent
      };
      
      storageService.recordClick(shortCode, clickData);
      
      logInfo(`Redirecting ${shortCode} to ${urlData.originalUrl}`, 'UrlService');
      return urlData.originalUrl;
      
    } catch (error) {
      logError(error, 'Redirect processing failed');
      return null;
    }
  }

  /**
   * Get analytics for all shortened URLs
   * @returns {Array} Array of URL analytics data
   */
  getUrlAnalytics() {
    try {
      const urls = storageService.getShortenedUrls();
      
      return urls.map(url => ({
        ...url,
        isExpired: new Date(url.expiresAt) <= new Date(),
        timeRemaining: this.getTimeRemaining(url.expiresAt),
        clickRate: this.calculateClickRate(url.createdAt, url.clicks || 0)
      }));
      
    } catch (error) {
      logError(error, 'Failed to get URL analytics');
      return [];
    }
  }

  /**
   * Get analytics for a specific short code
   * @param {string} shortCode - Short code to get analytics for
   * @returns {Object|null} URL analytics data or null if not found
   */
  getUrlAnalyticsByCode(shortCode) {
    try {
      const urlData = storageService.getShortenedUrlByCode(shortCode);
      
      if (!urlData) {
        return null;
      }
      
      return {
        ...urlData,
        isExpired: new Date(urlData.expiresAt) <= new Date(),
        timeRemaining: this.getTimeRemaining(urlData.expiresAt),
        clickRate: this.calculateClickRate(urlData.createdAt, urlData.clicks || 0)
      };
      
    } catch (error) {
      logError(error, 'Failed to get URL analytics by code');
      return null;
    }
  }

  /**
   * Calculate time remaining until expiry
   * @param {string} expiryDate - Expiry date string
   * @returns {string} Human-readable time remaining
   */
  getTimeRemaining(expiryDate) {
    const now = new Date();
    const expiry = new Date(expiryDate);
    const diffMs = expiry - now;
    
    if (diffMs <= 0) {
      return 'Expired';
    }
    
    const diffMinutes = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMinutes / 60);
    const diffDays = Math.floor(diffHours / 24);
    
    if (diffDays > 0) {
      return `${diffDays}d ${diffHours % 24}h`;
    } else if (diffHours > 0) {
      return `${diffHours}h ${diffMinutes % 60}m`;
    } else {
      return `${diffMinutes}m`;
    }
  }

  /**
   * Calculate click rate (clicks per hour)
   * @param {string} createdAt - Creation date string
   * @param {number} clicks - Number of clicks
   * @returns {number} Click rate per hour
   */
  calculateClickRate(createdAt, clicks) {
    const now = new Date();
    const created = new Date(createdAt);
    const diffMs = now - created;
    const diffHours = Math.max(diffMs / (1000 * 60 * 60), 0.1); // Minimum 0.1 hour
    
    return Math.round((clicks / diffHours) * 100) / 100;
  }

  /**
   * Get storage statistics
   * @returns {Object} Storage usage statistics
   */
  getStorageStats() {
    return storageService.getStorageStats();
  }

  /**
   * Clean expired URLs from storage
   * @returns {number} Number of URLs cleaned
   */
  cleanExpiredUrls() {
    try {
      const beforeCount = storageService.getShortenedUrls().length;
      // getShortenedUrls automatically filters expired URLs
      const afterCount = storageService.getShortenedUrls().length;
      const cleaned = beforeCount - afterCount;
      
      if (cleaned > 0) {
        logInfo(`Cleaned ${cleaned} expired URLs`, 'UrlService');
      }
      
      return cleaned;
    } catch (error) {
      logError(error, 'Failed to clean expired URLs');
      return 0;
    }
  }
}

// Export singleton instance
export const urlService = new UrlService();
export default urlService;