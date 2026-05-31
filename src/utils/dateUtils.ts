/**
 * Date Formatting Utilities
 * Common functions for formatting dates and times across the application
 */

/**
 * Format date string to readable format with weekday, day, month, and year
 * @param dateString - ISO date string or any valid date string
 * @returns Formatted date string (e.g., "Monday, 7 February 2026")
 */
export const formatDate = (dateString: string): string => {
  if (!dateString) return '';
  
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return '';
  
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
};

/**
 * Format date string to 12-hour time format with AM/PM
 * @param dateString - ISO date string or any valid date string
 * @returns Formatted time string (e.g., "2:30 PM")
 */
export const formatTime = (dateString: string): string => {
  if (!dateString) return '';
  
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return '';
  
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
};

/**
 * Format date string to both date and time in 12-hour format
 * @param dateString - ISO date string or any valid date string
 * @returns Formatted date and time string (e.g., "Monday, 7 February 2026 at 2:30 PM")
 */
export const formatDateTime = (dateString: string): string => {
  if (!dateString) return '';
  
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return '';
  
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
};

/**
 * Format date string to short format
 * @param dateString - ISO date string or any valid date string
 * @returns Short formatted date string (e.g., "Feb 7, 2026")
 */
export const formatShortDate = (dateString: string): string => {
  if (!dateString) return '';
  
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return '';
  
  return date.toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

/**
 * Format date string to compact format for display in lists
 * @param dateString - ISO date string or any valid date string
 * @returns Compact formatted date string (e.g., "07/02/2026")
 */
export const formatCompactDate = (dateString: string): string => {
  if (!dateString) return '';
  
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return '';
  
  return date.toLocaleDateString('en-US', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
};

/**
 * Get relative time string (e.g., "2 hours ago", "yesterday")
 * @param dateString - ISO date string or any valid date string
 * @returns Relative time string
 */
export const getRelativeTime = (dateString: string): string => {
  if (!dateString) return '';
  
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return '';
  
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
  
  if (diffInSeconds < 60) {
    return 'Just now';
  } else if (diffInSeconds < 3600) {
    const minutes = Math.floor(diffInSeconds / 60);
    return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
  } else if (diffInSeconds < 86400) {
    const hours = Math.floor(diffInSeconds / 3600);
    return `${hours} hour${hours > 1 ? 's' : ''} ago`;
  } else if (diffInSeconds < 604800) {
    const days = Math.floor(diffInSeconds / 86400);
    if (days === 1) return 'Yesterday';
    return `${days} days ago`;
  } else {
    return formatShortDate(dateString);
  }
};

/**
 * Format appointment slot time to 12-hour format with AM/PM
 * Handles both time strings (e.g., "14:30") and already formatted strings
 * @param timeSlot - Time slot string in various formats
 * @returns Formatted time string in 12-hour format (e.g., "2:30 PM")
 */
export const formatAppointmentSlot = (timeSlot: string): string => {
  if (!timeSlot) return '';
  
  // If it already contains AM/PM, return as is
  if (timeSlot.toLowerCase().includes('am') || timeSlot.toLowerCase().includes('pm')) {
    return timeSlot;
  }
  
  // Try to parse time in HH:MM format
  const timeMatch = timeSlot.match(/^(\d{1,2}):(\d{2})$/);
  if (timeMatch) {
    const hours = parseInt(timeMatch[1]);
    const minutes = parseInt(timeMatch[2]);
    
    const date = new Date();
    date.setHours(hours, minutes, 0, 0);
    
    return formatTime(date.toISOString());
  }
  
  // If all else fails, return the original string
  return timeSlot;
};
