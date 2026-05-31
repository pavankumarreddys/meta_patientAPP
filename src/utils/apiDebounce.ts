// API debounce utility to prevent excessive API calls
type DebounceFunction = (...args: any[]) => Promise<any>;

const pendingCalls = new Map<string, Promise<any>>();
const callTimestamps = new Map<string, number>();

/**
 * Debounces API calls to prevent excessive requests
 * @param key - Unique key for the API call
 * @param apiFunction - The API function to call
 * @param args - Arguments to pass to the API function
 * @param debounceMs - Debounce time in milliseconds (default: 1000ms)
 * @returns Promise with API response
 */
export const debounceApiCall = async <T>(
  key: string,
  apiFunction: DebounceFunction,
  args: any[] = [],
  debounceMs: number = 1000
): Promise<T> => {
  const now = Date.now();
  const lastCall = callTimestamps.get(key) || 0;

  // If there's a pending call for this key, return it
  if (pendingCalls.has(key)) {
    console.log(`🔄 Reusing pending API call: ${key}`);
    return pendingCalls.get(key) as Promise<T>;
  }

  // If the last call was too recent, wait before making a new call
  if (now - lastCall < debounceMs) {
    console.log(`⏸️ Debouncing API call: ${key}, waiting ${debounceMs - (now - lastCall)}ms`);
    return new Promise<T>((resolve, reject) => {
      setTimeout(() => {
        debounceApiCall(key, apiFunction, args, debounceMs)
          .then(resolve)
          .catch(reject);
      }, debounceMs - (now - lastCall));
    });
  }

  // Make the API call
  console.log(`📡 Making API call: ${key}`);
  const promise = apiFunction(...args);
  
  pendingCalls.set(key, promise);
  callTimestamps.set(key, now);

  try {
    const result = await promise;
    pendingCalls.delete(key);
    return result as T;
  } catch (error) {
    pendingCalls.delete(key);
    throw error;
  }
};

/**
 * Clear debounce cache for a specific key or all keys
 */
export const clearApiDebounceCache = (key?: string) => {
  if (key) {
    pendingCalls.delete(key);
    callTimestamps.delete(key);
    console.log(`🧹 Cleared debounce cache for: ${key}`);
  } else {
    pendingCalls.clear();
    callTimestamps.clear();
    console.log(`🧹 Cleared all debounce cache`);
  }
};
