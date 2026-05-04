import api from "./api";

/**
 * Upload a single file to S3 via the backend.
 * @param {Object} file - { uri, name, type } from image picker or file system
 * @param {'image'|'3d-model'|'document'} fileType - must match server FILE_TYPES
 * @returns {{ url: string }} S3 public URL
 */
export async function uploadFile(file, fileType = "image") {
  const formData = new FormData();

  formData.append("file", {
    uri: file.uri,
    name: file.name || "upload.jpg",
    type: file.type || "image/jpeg",
  });

  formData.append("type", fileType);

  const { data } = await api.post("/api/upload", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });

  return { url: data.file?.url || data.url };
}

/**
 * Update user profile fields including optional profile image and push token.
 * @param {string} userId
 * @param {Object} payload - { name, phone, profilePicture, pushToken, ... }
 */
export async function updateUserProfile(userId, payload) {
  const { data } = await api.patch(`/api/users/${userId}`, payload);
  return data;
}
