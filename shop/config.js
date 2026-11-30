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
  // Supplier delivery charges to SMR (inc VAT, what SMR pays). The shop shows FREE delivery: each price carries its supplier's charge.
  // bundle: true = the supplier charges once per order (items ship together), confirmed from the supplier's own published rules.
  // bundle: false = not confirmed, so every item is costed as if it ships on its own (safe for SMR's margin).
  delivery: {
    IP:  { name: 'instantprint', fee: 5.99, freeOverExVat: 75, bundle: false, note: '£4.99 + VAT, free over £75 ex VAT. Per order or per item not confirmed: costed per item.' },
    SP:  { name: 'Solopress', fee: 0, bundle: false, note: 'Free UK mainland delivery' },
    CPO: { name: 'Cheapest Print Online', fee: 0, bundle: false, together: true, note: 'Delivery included. Items in one order must share one turnaround and arrive together.' },
    BP:  { name: 'Banana Print', fee: 4.95, bundle: true, together: true, note: '£4.95 per complete order, any number of items (their FAQ). Multiple items dispatch with the slowest item.' },
    EE:  { name: 'Elegant Event Essentials', fee: 5, freeOverIncVat: 100, bundle: true, together: true, note: '£5 per order, free over £100 inc VAT' },
    // Vinyl Banners Printing: not used by any product yet (size calculator only). Their page data lists delivery at £9.99, or £14.99 next day: the higher figure is used until the owner confirms from an invoice.
    VB:  { name: 'Vinyl Banners Printing', fee: 14.99, bundle: false, note: 'Delivery £9.99 standard / £14.99 next day (their page data). £14.99 used until confirmed.' }
  },
  freeDelivery: true,
  // Discount codes are managed in SMR Admin. Empty in the preview.
  discounts: {},
  // Free spelling & grammar check: the page images go to SMR's own server, which asks the AI model and sends back
  // what it found. Off in this preview (there's no server here), on for the live site.
  spellCheckLive: false,
  proofApi: '/shop/api.php?a=proofread',
  designService: { label: 'Design it for me', from: null, note: 'Our designer will contact you to agree the design and the price before anything is printed.' },
  // Mainland UK only for now (owner 30 Nov). Same rule as SHOP_BLOCK_PC in demo-lib/shop.php; tested on the formatted postcode ("LU1 1AA").
  blockPostcodes: /^(BT|HS|ZE|KW|IV|IM|GY|JE)\d|^PA(2\d|3\d|4[0-9]|6\d|7[0-8])\b|^PH(1[7-9]|2[0-6]|3\d|4[0-4]|49|50)\b|^KA2[78]\b|^TR2[1-5]\b/
};
