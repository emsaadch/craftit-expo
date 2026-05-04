import { useQuery } from "@tanstack/react-query";
import {
  getMyRFQs,
  getRFQById,
  getRFQBids,
  getBidById,
} from "../services/rfqService";
import { queryKeys } from "../constants/queryKeys";

const STALE_LIST = 10 * 60 * 1000; // 10 min
const STALE_DETAIL = 5 * 60 * 1000; // 5 min

/**
 * List of the authenticated customer's RFQs.
 * Accepts an optional `enabled` flag so the Orders screen can lazy-load
 * this query only when the RFQs tab is first opened.
 */
export function useMyRFQs({ enabled = true } = {}) {
  return useQuery({
    queryKey: queryKeys.rfqs.list(),
    queryFn: getMyRFQs,
    staleTime: STALE_LIST,
    enabled,
  });
}

/**
 * Single RFQ detail + its bids.
 */
export function useRFQ(id) {
  return useQuery({
    queryKey: queryKeys.rfqs.detail(id),
    queryFn: () => getRFQById(id),
    enabled: !!id,
    staleTime: STALE_DETAIL,
  });
}

/**
 * Bids for a specific RFQ (via bid comparison service).
 */
export function useRFQBids(rfqId) {
  return useQuery({
    queryKey: queryKeys.rfqs.bids(rfqId),
    queryFn: () => getRFQBids(rfqId),
    enabled: !!rfqId,
    staleTime: STALE_DETAIL,
  });
}

/**
 * Single bid detail.
 */
export function useBid(id) {
  return useQuery({
    queryKey: queryKeys.bids.detail(id),
    queryFn: () => getBidById(id),
    enabled: !!id,
    staleTime: STALE_DETAIL,
  });
}
