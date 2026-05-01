import * as FileSystem from "expo-file-system/legacy";
import Constants from "expo-constants";
import { Platform } from "react-native";

const isExpoGo = Constants.executionEnvironment === "storeClient";
const useMemoryOnly = isExpoGo || Platform.OS === "web";

function createMemoryStorage() {
  const data = new Map();
  return {
    getString: (key) => data.get(key),
    set: (key, value) => data.set(key, value),
    delete: (key) => data.delete(key),
    getAllKeys: () => Array.from(data.keys()),
  };
}

function createStorage() {
  if (useMemoryOnly) {
    return createMemoryStorage();
  }

  try {
    // Lazy require keeps the app running in environments where MMKV cannot initialize.
    const { MMKV } = require("react-native-mmkv");
    return new MMKV({ id: "model-cache" });
  } catch (error) {
    if (__DEV__) {
      const message = error?.message || String(error);
      console.log(
        "[ModelCache] MMKV unavailable, using in-memory cache:",
        message,
      );
    }
    return createMemoryStorage();
  }
}

const storage = createStorage();

/**
 * Simple hash function for URL → filename.
 * @param {string} url
 * @returns {string} Short alphanumeric hash
 */
function hashUrl(url) {
  let hash = 0;
  for (let i = 0; i < url.length; i++) {
    const char = url.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash; // Convert to 32-bit int
  }
  return Math.abs(hash).toString(36);
}

/**
 * Get the local file:// URI for a 3D model, downloading it if not cached.
 * Uses MMKV to track the mapping from remote URL → local path on disk.
 * Uses Expo FileSystem cache directory — OS may evict this under disk pressure.
 *
 * @param {string} remoteUrl - S3 URL of the .glb file
 * @returns {Promise<string>} Local file:// path
 */
export async function getCachedModelPath(remoteUrl) {
  const cacheKey = "model_" + hashUrl(remoteUrl);
  const cachedPath = storage.getString(cacheKey);

  // Cache hit — verify file still exists on disk
  if (cachedPath) {
    try {
      const info = await FileSystem.getInfoAsync(cachedPath);
      if (info.exists) {
        return cachedPath; // Return cached path
      }
      // File was evicted — fall through to re-download
    } catch (_) {}
  }

  // Cache miss — download to local cache directory
  const localPath = `${FileSystem.cacheDirectory}${cacheKey}.glb`;

  try {
    const { uri } = await FileSystem.downloadAsync(remoteUrl, localPath);
    storage.set(cacheKey, uri);
    return uri;
  } catch (error) {
    console.error("[ModelCache] Failed to download model:", error);
    throw new Error("Failed to download 3D model file");
  }
}

/**
 * Clear all cached model files from disk and MMKV.
 * Useful for a "clear cache" settings option.
 */
export async function clearModelCache() {
  const allKeys = storage.getAllKeys();
  const modelKeys = allKeys.filter((k) => k.startsWith("model_"));

  for (const key of modelKeys) {
    const path = storage.getString(key);
    if (path) {
      await FileSystem.deleteAsync(path, { idempotent: true }).catch(() => {});
    }
    storage.delete(key);
  }
}
