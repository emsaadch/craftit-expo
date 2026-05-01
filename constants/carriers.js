/**
 * Carrier tracking URL map
 * mirrors lib/carriers.js on the backend
 * Usage: Linking.openURL(CARRIER_URLS[order.carrier] + order.trackingNumber)
 */
export const CARRIER_URLS = {
  DHL: 'https://www.dhl.com/en/express/tracking.html?AWB=',
  FedEx: 'https://www.fedex.com/fedextrack/?trknbr=',
  UPS: 'https://www.ups.com/track?tracknum=',
  TCS: 'https://www.tcsexpress.com/track/',
  Leopards: 'https://www.leopardscourier.com/leopards-packages-tracking/?track_number=',
  Trax: 'https://app.traxlogistics.pk/tracking?code=',
  BlueEX: 'https://www.blueex.com/page/tracking?id=',
  'Pakistan Post': 'https://track.pakpost.gov.pk/tracking/track.php?q=',
  CallCourier: 'https://www.callcourier.com.pk/tracking?tracking_no=',
  PostEx: 'https://postex.pk/tracking?tn=',
};
