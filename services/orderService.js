import api from "./api";

function toStringId(value) {
  if (!value) return "";
  if (typeof value === "string") return value;
  if (typeof value.toHexString === "function") return value.toHexString();
  if (typeof value.toString === "function") {
    const stringValue = value.toString();
    if (stringValue && stringValue !== "[object Object]") return stringValue;
  }
  if (value.$oid) return value.$oid;
  return value._id || value.id || "";
}

function toArray(value) {
  if (Array.isArray(value)) return value;
  return [];
}

function normalizeImageList(images) {
  if (!images) return [];
  if (Array.isArray(images)) {
    return images
      .map((image) => {
        if (!image) return null;
        if (typeof image === "string") return image;
        return image.url || image.uri || null;
      })
      .filter(Boolean);
  }
  if (typeof images === "string") return [images];
  return [];
}

function formatDeliveryAddress(address) {
  if (!address) return "";
  if (typeof address === "string") return address;

  const parts = [
    address.name,
    address.street,
    address.city,
    address.state,
    address.postalCode,
    address.country,
  ].filter(Boolean);

  return parts.join(", ");
}

function normalizeOrder(order) {
  if (!order || typeof order !== "object") return order;

  const productSource =
    order.product || order.productId || order.productDetails || {};
  const manufacturerSource = order.manufacturer || order.manufacturerId || {};

  const productImages = normalizeImageList(
    productSource.images || order.images || order.productImages,
  );

  const manufacturerName =
    manufacturerSource.businessName ||
    manufacturerSource.name ||
    order.manufacturerName ||
    "Unknown manufacturer";

  return {
    ...order,
    _id: toStringId(order._id) || toStringId(order.id),
    status: String(order.status || "").toLowerCase(),
    orderNumber:
      order.orderNumber ||
      `ORD-${(toStringId(order._id) || "").slice(-8).toUpperCase()}`,
    totalAmount:
      order.totalAmount ?? order.totalPrice ?? order.amount ?? order.price ?? 0,
    shippingAddress:
      order.shippingAddress || formatDeliveryAddress(order.deliveryAddress),
    product: {
      ...productSource,
      _id: toStringId(productSource._id) || toStringId(productSource.id),
      name:
        productSource.name ||
        order.productName ||
        order.productTitle ||
        "Custom Order",
      description:
        productSource.description ||
        order.productDescription ||
        order.notes ||
        "No description provided.",
      images: productImages,
      imageUrl: productImages[0] || order.productImage || null,
    },
    manufacturer: {
      ...manufacturerSource,
      _id:
        toStringId(manufacturerSource._id) ||
        toStringId(manufacturerSource.id) ||
        toStringId(order.manufacturerId),
      businessName: manufacturerName,
      profileImage:
        manufacturerSource.profileImage ||
        manufacturerSource.businessLogo ||
        manufacturerSource.avatar ||
        null,
    },
    milestones: toArray(order.milestones),
  };
}

/**
 * Get all orders for the authenticated customer.
 */
export async function getOrders() {
  const { data } = await api.get("/api/orders");
  const orders = Array.isArray(data)
    ? data
    : Array.isArray(data?.orders)
      ? data.orders
      : [];
  return orders.map(normalizeOrder);
}

/**
 * Get order detail including milestones and tracking.
 */
export async function getOrderById(id) {
  const { data } = await api.get(`/api/orders/${id}`);
  const order = data?.order || data;
  return normalizeOrder(order);
}

/**
 * Request cancellation of a pending order.
 * @param {string} id - Order ID
 * @param {string} reason - Cancellation reason
 */
export async function cancelOrder(id, reason) {
  const { data } = await api.post(`/api/orders/${id}/cancel`, {
    action: "request",
    reason,
  });
  return data;
}

/**
 * Get milestones for an order.
 */
export async function getOrderMilestones(id) {
  const { data } = await api.get(`/api/orders/${id}/milestones`);
  return data;
}

/**
 * Get existing review for an order.
 */
export async function getOrderReview(orderId) {
  const { data } = await api.get(`/api/orders/${orderId}/review`);
  return data;
}
