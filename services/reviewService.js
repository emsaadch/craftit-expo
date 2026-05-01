import api from './api';

/**
 * Submit a review for a completed order.
 * @param {Object} payload - { orderId, rating, comment }
 */
export async function submitReview(payload) {
  const { data } = await api.post('/api/reviews', payload);
  return data;
}

/**
 * Get reviews for a manufacturer.
 * @param {string} manufacturerId
 */
export async function getManufacturerReviews(manufacturerId) {
  const { data } = await api.get('/api/reviews', { params: { manufacturerId } });
  return data;
}

/**
 * Get the review for a specific order.
 */
export async function getOrderReview(orderId) {
  const { data } = await api.get(`/api/reviews/order/${orderId}`);
  return data;
}
