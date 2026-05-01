import api from './api';

/**
 * Upload a single file to S3 via the backend.
 * @param {Object} file - { uri, name, type } from image picker or file system
 * @returns {{ url: string }} S3 public URL
 */
export async function uploadFile(file) {
  const formData = new FormData();
  formData.append('file', {
    uri: file.uri,
    name: file.name || 'upload.jpg',
    type: file.type || 'image/jpeg',
  });

  const { data } = await api.post('/api/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });

  return data; // { url }
}

/**
 * Update user profile fields including optional profile image and push token.
 * @param {string} userId
 * @param {Object} payload - { name, phone, city, country, profileImage, pushToken }
 */
export async function updateUserProfile(userId, payload) {
  const { data } = await api.patch(`/api/users/${userId}`, payload);
  return data;
}
