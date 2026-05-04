/**
 * TanStack Query key factories for cache management.
 * Always use these factories — never inline strings — so invalidation is consistent.
 */
export const queryKeys = {
  products: {
    all: ["products"],
    list: (filters) => ["products", "list", filters],
    detail: (id) => ["products", "detail", id],
    related: (id) => ["products", "related", id],
    qa: (id) => ["products", "qa", id],
    suggested: () => ["products", "suggested"],
    recentlyViewed: () => ["products", "recentlyViewed"],
  },
  manufacturers: {
    all: ["manufacturers"],
    list: (filters) => ["manufacturers", "list", filters],
    detail: (id) => ["manufacturers", "detail", id],
  },
  orders: {
    all: ["orders"],
    list: (filter) => ["orders", "list", filter],
    detail: (id) => ["orders", "detail", id],
    review: (id) => ["orders", "review", id],
  },
  chat: {
    inbox: () => ["chat", "inbox"],
    thread: (orderId) => ["chat", "thread", orderId],
  },
  notifications: {
    all: () => ["notifications"],
  },
  wishlist: {
    all: () => ["wishlist"],
  },
  support: {
    list: () => ["support", "list"],
    detail: (id) => ["support", "detail", id],
  },
  groupBuys: {
    all: ["groupBuys"],
    list: (filters) => ["groupBuys", "list", filters],
    detail: (id) => ["groupBuys", "detail", id],
    mine: () => ["groupBuys", "mine"],
  },
  rfqs: {
    all: ["rfqs"],
    list: () => ["rfqs", "list"],
    detail: (id) => ["rfqs", "detail", id],
    bids: (rfqId) => ["rfqs", "bids", rfqId],
  },
  bids: {
    detail: (id) => ["bids", "detail", id],
  },
};
