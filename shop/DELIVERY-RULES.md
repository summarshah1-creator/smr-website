# Delivery rules used by the shop (30 Nov 2026)

The shop shows free UK mainland delivery. Each price includes what SMR pays the supplier for delivery.

## Test baskets

Not done. Claude in Chrome wasn't connected (the owner was on the mobile app), so no test baskets could be run on the suppliers' sites. Bundling is only switched on where the supplier's own published wording says delivery is charged once per order.

## Per supplier

| Supplier | Charge to SMR | Bundling | Basis |
|---|---|---|---|
| instantprint (IP) | £5.99 inc VAT (£4.99 + VAT), free when the item is £75+ ex VAT | **Unconfirmed: off.** Every item is costed with its own £5.99 unless that item alone is over £75 ex VAT | Their pages give £4.99 standard delivery and free over £75, but don't say whether it's per order or per parcel/item. A test basket is needed. |
| Solopress (SP) | £0 | Not needed | Free mainland UK delivery on their products. |
| Cheapest Print Online (CPO) | £0 (included) | Not needed. Items ship together | Their terms say delivery is included to UK mainland. Their how-to-order page says that items in one order need the same turnaround because they deliver together. The shop puts every CPO item in an order on the fastest turnaround any of them needs, and shows one arrival date (the slowest). |
| Banana Print (BP) | £4.95 per complete order | **Confirmed (published): on** | FAQ: "£4.95 per complete order. For this you can have as many items in your order as you wish and still only pay the £4.95 charge once." Product pages: multiple items are dispatched with the product that has the longest turnaround, so a Banana parcel arrives on its slowest item's date. |
| Elegant Event Essentials (EE) | £5 per order, free over £100 inc VAT | Published as per order: on | Used by the four printed tablecloth / table runner products and the cotton tote bags. |
| Vinyl Banners Printing (VB) | £14.99 (next day) / £9.99 (their page data) | Off | Not used by any shop product yet: their prices come from a size calculator, not a price list. £14.99 is set in the config until the owner confirms from an invoice. |

## Banana Print turnaround (from each product page, 30 Nov)

| Product | Turnaround |
|---|---|
| Business cards, flyers, postcards, disposable menus | Standard: dispatched within 24 hours, delivered the next working day, ordered by midnight (2 working days). |
| Express / Express Plus | Order before 2pm for same-day dispatch, delivered the next working day (1 working day). |
| Presentation folders | Dispatched within 3 working days, so 4 working days to arrive. |
| Table talkers | Dispatched within 2 working days, so 3 working days to arrive. |
| Posters, compliment slips, stapled booklets | We couldn't read the page, so we use the cautious figure: 3 working days to dispatch + 1 for delivery = 4 working days. |

## Banana Print: other products (added 30 Nov with the full range)

| Turnaround text in the price list | Rule used |
|---|---|
| Express / Express Plus (same-day dispatch if ordered by 2pm) | 1 working day, order by 2pm |
| "48hr dispatch" (e.g. order of service) | 2 days to dispatch + 1 for delivery = 3 working days, order by midnight |
| "Proof Required (72hr Dispatch)" (backing cards) | 3 days to dispatch + 1 = 4 working days, order by midnight |
| Standard on any other page | the cautious figure: 4 working days, order by midnight |

## Elegant Event Essentials turnaround

Their site doesn't publish a standard production time for personalised linen, only next-day delivery (£9.95) if ordered by 11am. The shop uses a cautious **7 working days, order by 11am**, until the owner confirms the real time with them.

## To do before go-live
- Ask Elegant Event Essentials how long personalised tablecloths take as standard, and set it in the shop.
- Run the instantprint test baskets (one small item; small item + roller banner; two large items; just over £75). If delivery is charged once per order, set `bundle: true` for IP in config.js and in SHOP_DELIVERY in demo-lib/shop.php.
- Confirm Vinyl Banners Printing's delivery charge and VAT from an invoice.
