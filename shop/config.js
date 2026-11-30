// Shop settings. On the live site these come from SMR Admin; this file is the preview copy.
window.SHOP_CONFIG = {
  // Markup is NOT set. While it is null the shop shows cost prices and checkout stays locked.
  markup: null,            // e.g. { type: 'percent', value: 50 }  (prices round UP to whole pounds, never .99/.90)
  checkoutEnabled: false,  // can only be switched on from SMR Admin once markup is set
  vatRegistered: false,    // SMR is not VAT registered: VAT paid to suppliers is part of cost, customers are not charged VAT
  cpoBuffer: 0.05,
  // Hours to bring every supplier cut-off forward, so SMR has time to place orders by hand. Owner to decide before launch (2–3 h discussed).
  cutoffBufferHours: 0,         // already applied in the data
  // Supplier delivery charges to SMR (inc VAT, what SMR pays)
  delivery: {
    IP:  { name: 'instantprint', fee: 5.99, freeOverExVat: 75, note: '£4.99 + VAT, free on orders over £75 ex VAT' },
    SP:  { name: 'Solopress', fee: 0, note: 'Free UK mainland delivery' },
    CPO: { name: 'Cheapest Print Online', fee: 0, note: 'Delivery included in price' },
    BP:  { name: 'Banana Print', fee: 4.95, note: '£4.95 per order' },
    EE:  { name: 'Elegant Event Essentials', fee: 5, freeOverIncVat: 100, note: '£5 per order, free over £100 inc VAT' },
    VB:  { name: 'Vinyl Banners Printing', fee: 0, note: 'Delivery cost to confirm' }
  },
  // Discount codes are managed in SMR Admin. Empty in the preview.
  discounts: {},
  // Free spelling & grammar check: the page images go to SMR's own server, which asks the AI model and sends back
  // what it found. Off in this preview (there's no server here), on for the live site.
  spellCheckLive: false,
  proofApi: '/shop/api.php?a=proofread',
  designService: { label: 'Design it for me', from: null, note: 'Our designer will contact you to agree the design and the price before anything is printed.' },
  // Postcode areas that couriers treat as remote (extra day, sometimes extra cost)
  remotePostcodes: /^(BT|HS|ZE|KW|IV|IM|GY|JE|PA(2[0-9]|[3-7][0-9])|PH(1[7-9]|[2-4][0-9]|50)|KA2[78]|TR2[1-5])/i
};
