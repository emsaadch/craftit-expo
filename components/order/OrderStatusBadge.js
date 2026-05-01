import React from "react";
import { colors } from "../../constants/theme";
import Badge from "../ui/Badge";
import { ORDER_STATUS } from "../../constants/orderStatus";

/**
 * Colored status badge for orders.
 * @param {string} status - Order status key
 * @param {'sm'|'md'} size
 */
export default function OrderStatusBadge({ status, size = "md", style }) {
  const config = ORDER_STATUS[status] || {
    label: status,
    color: colors.textSecondary,
    bg: colors.backgroundAlt,
  };

  return (
    <Badge
      label={config.label}
      color={config.color}
      bg={config.bg}
      size={size}
      style={style}
    />
  );
}
