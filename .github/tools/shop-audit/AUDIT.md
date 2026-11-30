# Print shop audit (money safety)

Run on 30 Nov 2026, with the page and server clocks fixed at **Monday 30 Nov 2026, 10:00**.
**107 of 107 products pass every check.** Anything that failed and couldn't be fixed for certain is left out of the shop (listed at the end).

## What was checked

| # | Check | How | Scope |
|---|---|---|---|
| 1 | Prices match the supplier list, and the cheapest supplier really wins | Every price in the shop's data was looked up by its price ID in the supplier price list (cost column). For at least 3–4 random spec + quantity combinations per product, all the supplier rows for that combination (every supplier, every speed) were compared, date by date, with what the shop keeps: the shop's cheapest price for each delivery date equals the cheapest supplier price + that supplier's delivery charge. The product page was then opened and the price shown under each date compared to the penny. | every price in every product (column "Prices checked"); 3–4 samples per product, every delivery date (column "Date checks") |
| 2 | Never below cost, VAT included, CPO +5% | Every price is above £0 and equals the cost column (SMR's cost inc VAT). For every price: where the supplier shows ex VAT, the cost = shown price × (1 + VAT rate); where it shows inc VAT, cost = shown price; every Cheapest Print Online row carries the +5% buffer. Delivery is added on top (instantprint £5.99 under £75 ex VAT, Banana Print £4.95 per order, Elegant Event Essentials £5 under £100). The preview shows cost prices (markup not set), and the markup can only round up. | every price |
| 3 | Cut-off times and arrival dates | Every price's working days and order-by time were checked against the rules in DELIVERY-RULES.md and the turnaround text in the supplier list (instantprint same day 1 day / 5pm, 1 WD 2 days / 6:30pm …; Cheapest Print Online 12pm / SOS 4pm; Solopress from its own receive-by date and order-by time; Banana Print Express 2pm next day, Standard by page; Elegant Event Essentials cautious 7 working days, 11am). | every price |
| 4 | No made-up options, no dropdown value without a price | Every number in every option value of the sampled combinations (sizes, gsm, pages, quantities) was found in the supplier's own spec text for that price (wording is put into one style when products are merged; sizes may be shown in mm, e.g. instantprint's "BC" = 85 x 55 mm, "1.5m" = 1500 mm). Every option combination in the data has at least one price; every dropdown value belongs to a priced combination. On the page, every value of every dropdown and every quantity was chosen: each one shows prices and an enabled Add to basket. | every product |
| 5 | Server price = page price | The server's own pricing (demo-lib/shop.php, shop_quote) was asked for every sampled combination and date; its cost + delivery equals the page price to the penny and the supplier it picks arrives in time. | every product, every sample |

Also: every product page loads with no JavaScript errors on a phone (390 px) and desktop (1280 px); one product from every category was added to the basket and shows its picture and price. Options are plain native dropdowns: on iPhone and Pixel emulation tapping one opens the phone's own picker and nothing of ours appears with it (48 px tall, 16 px text so iPhone doesn't zoom). Search: 20 realistic searches (synonyms such as "visiting cards", "roll up banner", "carbonless invoice book", "table cover"; spec searches such as "A5 flyers 130gsm silk", "85x55 business cards rounded corners"; uses such as "restaurant menus", "market stall gazebo") each put the right product first, and spec searches open the product with those options already chosen.

## Results by product

| Product | Category | Suppliers | Prices checked | Date checks (data) | Date checks (page) | Dropdown values tried | Desktop | Server checks | Result |
|---|---|---|---|---|---|---|---|---|---|
| 3D Pop Cards | Cards & invitations | Banana Print | 84 | 4 | 4 | 14 | pass | 4 | **PASS** |
| A-Boards | Signs & boards | instantprint, Solopress | 84 | 8 | 8 | 14 | pass | 8 | **PASS** |
| Appointment Cards | Business cards | Banana Print, Solopress | 363 | 8 | 8 | 42 | pass | 8 | **PASS** |
| Backing Cards | Packaging | Banana Print | 1,500 | 4 | 4 | 25 | pass | 4 | **PASS** |
| Bag Toppers | Packaging | Banana Print | 896 | 8 | 8 | 24 | pass | 8 | **PASS** |
| Belly Bands | Packaging | Banana Print | 1,000 | 8 | 8 | 24 | pass | 8 | **PASS** |
| Bollard Covers | Large format & banners | instantprint | 16 | 4 | 4 | 16 | pass | 4 | **PASS** |
| Bookmarks | Event & table | Banana Print, instantprint, Solopress | 1,797 | 8 | 8 | 59 | pass | 8 | **PASS** |
| Bottle Neck Tags | Packaging | Banana Print | 176 | 4 | 4 | 19 | pass | 4 | **PASS** |
| Box Sleeves | Packaging | Banana Print | 104 | 4 | 4 | 19 | pass | 4 | **PASS** |
| Boxes with Handles | Packaging | Banana Print | 264 | 4 | 4 | 20 | pass | 4 | **PASS** |
| Branded Chairs | Promotional & clothing | Solopress | 111 | 6 | 6 | 42 | pass | 6 | **PASS** |
| Branded Clothing (hoodies, sweatshirts, fleeces, gilets) | Promotional & clothing | Solopress | 70 | 4 | 4 | 32 | pass | 4 | **PASS** |
| Business Cards | Business cards | Banana Print, Cheapest Print Online, instantprint, Solopress | 6,802 | 8 | 8 | 63 | pass | 8 | **PASS** |
| Button Badges | Event & table | Banana Print, Solopress | 84 | 5 | 5 | 22 | pass | 5 | **PASS** |
| Café Barrier Banners | Large format & banners | instantprint | 55 | 4 | 4 | 17 | pass | 4 | **PASS** |
| Canvas Prints | Posters | Solopress | 75 | 12 | 12 | 21 | pass | 12 | **PASS** |
| Caps & Hats | Promotional & clothing | Solopress | 50 | 4 | 4 | 32 | pass | 4 | **PASS** |
| Certificates | Event & table | Banana Print, Cheapest Print Online, instantprint | 375 | 8 | 8 | 26 | pass | 8 | **PASS** |
| Christmas Cards | Cards & invitations | Banana Print, instantprint, Solopress | 2,335 | 7 | 7 | 50 | pass | 7 | **PASS** |
| Coasters & Beer Mats | Menus & hospitality | Banana Print, Solopress | 88 | 4 | 4 | 15 | pass | 4 | **PASS** |
| Coffee Cup Sleeves | Menus & hospitality | Banana Print | 1,500 | 4 | 4 | 23 | pass | 4 | **PASS** |
| Compliment Slips | Stationery | Banana Print, Cheapest Print Online, instantprint, Solopress | 425 | 8 | 8 | 30 | pass | 8 | **PASS** |
| Crowd Barrier Covers | Large format & banners | instantprint | 204 | 8 | 8 | 23 | pass | 8 | **PASS** |
| Cube Seats | Event & table | Solopress | 20 | 4 | 4 | 20 | pass | 4 | **PASS** |
| Cushions | Event & table | Solopress | 5 | 4 | 4 | 5 | pass | 4 | **PASS** |
| Custom Packaging Boxes | Packaging | Banana Print | 32 | 4 | 4 | 13 | pass | 4 | **PASS** |
| Desk Calendars | Stationery | Banana Print, instantprint, Solopress | 1,231 | 6 | 6 | 47 | pass | 6 | **PASS** |
| Desk Planners | Stationery | Solopress | 147 | 12 | 12 | 49 | pass | 12 | **PASS** |
| Diaries | Stationery | instantprint | 40 | 4 | 4 | 14 | pass | 4 | **PASS** |
| Door Hangers | Event & table | Banana Print, Solopress | 362 | 6 | 6 | 25 | pass | 6 | **PASS** |
| Envelopes | Stationery | Banana Print, Solopress | 80 | 4 | 4 | 47 | pass | 4 | **PASS** |
| Exhibition Replacement Graphics | Large format & banners | instantprint | 40 | 4 | 4 | 14 | pass | 4 | **PASS** |
| Exhibition Stands | Large format & banners | Solopress | 26 | 4 | 4 | 16 | pass | 4 | **PASS** |
| Fabric Displays | Large format & banners | instantprint, Solopress | 225 | 6 | 6 | 35 | pass | 6 | **PASS** |
| Flags | Large format & banners | instantprint, Solopress | 306 | 7 | 7 | 30 | pass | 7 | **PASS** |
| Floor Stickers | Stickers & labels | Solopress | 861 | 12 | 12 | 54 | pass | 12 | **PASS** |
| Flyers & Leaflets | Flyers & leaflets | Banana Print, Cheapest Print Online, instantprint, Solopress | 17,419 | 6 | 6 | 75 | pass | 6 | **PASS** |
| Foil Lined Paper Food Bags | Menus & hospitality | Banana Print | 13 | 4 | 4 | 13 | pass | 4 | **PASS** |
| Folded Leaflets | Folded leaflets | Cheapest Print Online, instantprint, Solopress | 8,581 | 7 | 7 | 51 | pass | 7 | **PASS** |
| Fridge Magnets | Event & table | Banana Print, Solopress | 137 | 7 | 7 | 22 | pass | 7 | **PASS** |
| Gazebos | Large format & banners | Solopress | 35 | 4 | 4 | 23 | pass | 4 | **PASS** |
| Gift Vouchers | Event & table | Banana Print, instantprint, Solopress | 1,961 | 8 | 8 | 86 | pass | 8 | **PASS** |
| Greeting Cards | Cards & invitations | Banana Print, instantprint, Solopress | 2,610 | 7 | 7 | 54 | pass | 7 | **PASS** |
| Hand Sanitiser Stations | Promotional & clothing | Solopress | 192 | 4 | 4 | 46 | pass | 4 | **PASS** |
| Heras Fence Covers | Large format & banners | instantprint | 945 | 8 | 8 | 29 | pass | 8 | **PASS** |
| Ice Scrapers | Promotional & clothing | Solopress | 21 | 4 | 4 | 21 | pass | 4 | **PASS** |
| Invitations | Cards & invitations | Banana Print, instantprint, Solopress | 2,565 | 9 | 9 | 60 | pass | 9 | **PASS** |
| Lanyards | Promotional & clothing | Solopress | 18 | 4 | 4 | 29 | pass | 4 | **PASS** |
| Letterheads | Stationery | Cheapest Print Online, instantprint, Solopress | 319 | 11 | 11 | 23 | pass | 11 | **PASS** |
| Light Boxes | Large format & banners | instantprint, Solopress | 108 | 4 | 4 | 33 | pass | 4 | **PASS** |
| Loyalty Cards | Business cards | Banana Print, instantprint | 386 | 8 | 8 | 23 | pass | 8 | **PASS** |
| Magnetic Calendars | Stationery | Banana Print | 14 | 4 | 4 | 14 | pass | 4 | **PASS** |
| Magnetic Signs | Signs & boards | instantprint | 292 | 12 | 12 | 33 | pass | 12 | **PASS** |
| Menus | Menus & hospitality | Banana Print, instantprint, Solopress | 6,487 | 7 | 7 | 49 | pass | 7 | **PASS** |
| Mouse Mats | Event & table | Banana Print, Solopress | 43 | 4 | 4 | 13 | pass | 4 | **PASS** |
| NCR Pads | Stationery | instantprint, Solopress | 134 | 8 | 8 | 28 | pass | 8 | **PASS** |
| New Address Cards | Business cards | Solopress | 69 | 4 | 4 | 27 | pass | 4 | **PASS** |
| Notebooks | Stationery | Banana Print, instantprint, Solopress | 1,507 | 4 | 4 | 71 | pass | 4 | **PASS** |
| Notepads | Stationery | Banana Print, instantprint, Solopress | 2,496 | 5 | 5 | 57 | pass | 5 | **PASS** |
| Orders of Service | Order of service | Banana Print, Cheapest Print Online, instantprint, Solopress | 1,069 | 10 | 10 | 64 | pass | 10 | **PASS** |
| PVC Banners | Large format & banners | Cheapest Print Online, instantprint, Solopress | 2,590 | 4 | 4 | 88 | pass | 4 | **PASS** |
| Paper Bags | Packaging | instantprint | 224 | 4 | 4 | 34 | pass | 4 | **PASS** |
| Paper Cups | Menus & hospitality | Solopress | 30 | 4 | 4 | 30 | pass | 4 | **PASS** |
| Parasol Bases | Large format & banners | Solopress | 5 | 4 | 4 | 5 | pass | 4 | **PASS** |
| Partition Screens | Large format & banners | Solopress | 17 | 4 | 4 | 17 | pass | 4 | **PASS** |
| Perfect Bound Booklets | Booklets & brochures | instantprint | 58,104 | 6 | 6 | 241 | pass | 6 | **PASS** |
| Perforated Leaflets & Sheets | Folded leaflets | instantprint | 700 | 4 | 4 | 28 | pass | 4 | **PASS** |
| Personalised Keyrings | Event & table | Banana Print | 32 | 8 | 8 | 10 | pass | 8 | **PASS** |
| Pillow Boxes | Packaging | Banana Print | 726 | 4 | 4 | 27 | pass | 4 | **PASS** |
| Pizza Boxes | Menus & hospitality | Banana Print | 88 | 4 | 4 | 17 | pass | 4 | **PASS** |
| Place Cards | Cards & invitations | instantprint, Solopress | 38 | 5 | 5 | 10 | pass | 5 | **PASS** |
| Placemats | Menus & hospitality | Solopress | 123 | 4 | 4 | 18 | pass | 4 | **PASS** |
| Postcards | Cards & invitations | Banana Print, instantprint, Solopress | 1,176 | 7 | 7 | 42 | pass | 7 | **PASS** |
| Posters | Posters | Banana Print, Cheapest Print Online, instantprint, Solopress | 3,883 | 9 | 9 | 72 | pass | 9 | **PASS** |
| Power Banks | Promotional & clothing | Solopress | 42 | 4 | 4 | 37 | pass | 4 | **PASS** |
| Presentation Folders | Stationery | Banana Print, instantprint, Solopress | 1,371 | 4 | 4 | 31 | pass | 4 | **PASS** |
| Printed Bags | Promotional & clothing | Elegant Event Essentials, Solopress | 90 | 4 | 4 | 25 | pass | 4 | **PASS** |
| Printed Mugs & Tumblers | Promotional & clothing | Banana Print, instantprint, Solopress | 790 | 6 | 6 | 73 | pass | 6 | **PASS** |
| Printed Parasols | Large format & banners | Solopress | 10 | 4 | 4 | 9 | pass | 4 | **PASS** |
| Printed T-Shirts | Promotional & clothing | Solopress | 64 | 4 | 4 | 27 | pass | 4 | **PASS** |
| Printed Umbrellas | Promotional & clothing | Solopress | 56 | 4 | 4 | 37 | pass | 4 | **PASS** |
| Printed Water Bottles | Promotional & clothing | Solopress | 135 | 4 | 4 | 56 | pass | 4 | **PASS** |
| Promotional Pens | Promotional & clothing | Solopress | 239 | 4 | 4 | 62 | pass | 4 | **PASS** |
| RSVP Cards | Cards & invitations | Banana Print, Solopress | 504 | 6 | 6 | 25 | pass | 6 | **PASS** |
| Rigid Signs (Foamex, Foam Board, Correx, Aluminium, Card) | Signs & boards | Cheapest Print Online, instantprint, Solopress | 3,375 | 10 | 10 | 40 | pass | 10 | **PASS** |
| Roller Banners | Large format & banners | Banana Print, Cheapest Print Online, instantprint, Solopress | 767 | 10 | 10 | 25 | pass | 10 | **PASS** |
| Save the Date Cards | Cards & invitations | Banana Print, instantprint, Solopress | 592 | 4 | 4 | 34 | pass | 4 | **PASS** |
| Selfie Frames | Signs & boards | instantprint, Solopress | 128 | 12 | 12 | 25 | pass | 12 | **PASS** |
| Snap Frames | Signs & boards | Solopress | 40 | 4 | 4 | 18 | pass | 4 | **PASS** |
| Stapled Booklets | Booklets & brochures | Banana Print, Cheapest Print Online, instantprint, Solopress | 52,347 | 5 | 5 | 114 | pass | 5 | **PASS** |
| Stickers & Labels | Stickers & labels | Banana Print, Cheapest Print Online, instantprint, Solopress | 105,385 | 8 | 8 | 111 | pass | 8 | **PASS** |
| Strut Cards | Signs & boards | instantprint, Solopress | 155 | 4 | 4 | 19 | pass | 4 | **PASS** |
| Sunglasses | Promotional & clothing | Solopress | 112 | 4 | 4 | 46 | pass | 4 | **PASS** |
| Sweets & Sachets | Menus & hospitality | Solopress | 51 | 8 | 8 | 21 | pass | 8 | **PASS** |
| Swing Tags & Gift Tags | Packaging | Banana Print, instantprint | 1,040 | 8 | 8 | 26 | pass | 8 | **PASS** |
| Table Talkers | Menus & hospitality | Banana Print, instantprint, Solopress | 110 | 6 | 6 | 17 | pass | 6 | **PASS** |
| Tablecloths & Table Runners | Event & table | Elegant Event Essentials, Solopress | 494 | 5 | 5 | 74 | pass | 5 | **PASS** |
| Tent Cards | Menus & hospitality | Banana Print, instantprint | 1,006 | 8 | 8 | 25 | pass | 8 | **PASS** |
| Tickets | Event & table | Solopress | 47 | 4 | 4 | 30 | pass | 4 | **PASS** |
| USB Sticks | Promotional & clothing | Solopress | 24 | 4 | 4 | 14 | pass | 4 | **PASS** |
| Wall Calendars | Stationery | Banana Print, instantprint, Solopress | 1,105 | 6 | 6 | 54 | pass | 6 | **PASS** |
| Wall Planners | Stationery | Banana Print, instantprint, Solopress | 281 | 10 | 10 | 18 | pass | 10 | **PASS** |
| Window Clings & Stickers | Stickers & labels | instantprint, Solopress | 306 | 5 | 5 | 38 | pass | 5 | **PASS** |
| Wire Bound Booklets | Booklets & brochures | Banana Print, instantprint | 126,560 | 6 | 6 | 317 | pass | 6 | **PASS** |
| Wireless Chargers | Promotional & clothing | Solopress | 27 | 4 | 4 | 25 | pass | 4 | **PASS** |
| Wrapping Paper | Packaging | instantprint, Solopress | 270 | 4 | 4 | 32 | pass | 4 | **PASS** |

## Duplicates merged into one product

The same product from several suppliers, or the same product in a different paper, finish or size, is now one listing; the difference is a dropdown option. Suppliers compete only on identical specs (after the wording is put into one style); a detail only one supplier states for its whole range is shown in a "Specification" option, and a detail a supplier doesn't state shows as "Standard".

| Product now | Merged in (old listing names) |
|---|---|
| Flyers & Leaflets | Flyers: Foil, Spot UV and Eco, Foil Flyers, Spot UV Flyers |
| Folded Leaflets | Double Parallel Fold Flyers & Leaflets, Eco-Friendly Folded Flyers & Leaflets, Map Fold Flyers & Leaflets |
| Stapled Booklets | Christmas Catalogues, Magazines, Stapled Magazines |
| Business Cards | Business Cards: Foil, Spot UV, Metallic and Eco, Business Cards: Specialist (Solopress), Foil Business Cards, Foil Business Cards (instantprint), Folded Business Cards, Folded Business Cards (instantprint), Mini Business Cards, Speciality Business Cards, Spot UV Business Cards, Spot UV Business Cards (instantprint), Square Business Cards |
| Postcards | Foil Postcards (instantprint), Postcards: Foil, Spot UV and Eco |
| Greeting Cards | Foil Greeting Cards, Greeting Cards (Solopress), Note Cards, Thank You Cards |
| Posters | Backlit Posters (instantprint), Day Glo Posters, Eco-Friendly Posters |
| Roller Banners | Desktop Banners, Desktop Roller Banners (instantprint), Double Sided Roller Banners (instantprint), Roller Banners: Style, Talent, Trend, L and Specialist |
| PVC Banners | PVC Banners |
| Menus | Outdoor Menus, Wall Menus, Waterproof Menus, Wedding Menus, Wedding Menus (instantprint) |
| Swing Tags & Gift Tags | Christmas Gift Tags, Swing Tag Printing |
| Perforated Leaflets & Sheets | C-Fold Perforated Leaflets, Centre Perforated Sheets, Perforated Ticket Sheets |
| Appointment Cards | Appointment Cards |
| Loyalty Cards | Loyalty Card Printing, Loyalty Cards |
| Bookmarks | Bookmarks, Bookmarks (Solopress), Eco Bookmarks |
| Button Badges | Button Badges, Button Badges (Solopress) |
| Certificates | Certificate Printing, Certificates, Certificates (Cheapest Print Online) |
| Christmas Cards | Christmas Cards, Christmas Cards (Solopress), Christmas Cards (instantprint), Eco-Friendly Christmas Cards |
| Door Hangers | Door Hangers |
| Orders of Service | Funeral Orders of Service, Funeral Orders of Service (Cheapest Print Online), Order of Service, Orders of Service (Solopress), Orders of Service (instantprint) |
| Gift Vouchers | Christmas Gift Vouchers, Gift Vouchers, Vouchers |
| Invitations | Foil Invitations (instantprint), Invitations, Invitations (Solopress), Wedding Invitations |
| Mouse Mats | Mouse Mats, Mouse Mats (Solopress) |
| Printed Mugs & Tumblers | Personalised Mugs, Printed Mugs & Tumblers (Solopress), Printed Mugs (instantprint) |
| Notebooks | Notebooks, Notebooks (Solopress), Notebooks (instantprint) |
| Notepads | Desk Pads, Glued Notepads (instantprint), Memo Pads, Notepads, Notepads (Solopress), To-Do List Pads |
| RSVP Cards | RSVP Cards |
| Save the Date Cards | Save The Dates, Save the Date Cards (Solopress), Save the Date Cards (instantprint) |
| Place Cards | Place Cards, Place Name Cards |
| Selfie Frames | Selfie Frames (Solopress), Selfie Frames (instantprint) |
| Strut Cards | Strut Cards, Strut Cards (instantprint) |
| Tent Cards | Tent Cards, Tent Cards (instantprint) |
| Wall Calendars | Calendars (Solopress), Double Page Calendars, Wall Calendars |
| Desk Calendars | Calendars (Solopress), Desk Calendars, Desktop Calendars, Tent Calendars |
| Wall Planners | Folded Wall Planners, Wall Planners, Wall Planners (instantprint) |
| Coasters & Beer Mats | Beer Mats, Disposable Coasters, Personalised Coasters |
| Placemats | Eco-Friendly Placemats, Placemats |
| Envelopes | Colompac Envelope Printing, Envelopes |
| Rigid Signs (Foamex, Foam Board, Correx, Aluminium, Card) | Aluminium Signs, Cardboard Signs, Correx Signs (instantprint), Foam Board Signs, Foamboard Signs, Rigid Signs (Foamex, Correx, Dibond) |
| A-Boards | A-Boards, A-Frame Poster Stands |
| Window Clings & Stickers | Window & Wall Clings, Window Clings (instantprint), Window Stickers |
| Stickers & Labels | Clear Stickers, Decal Stickers, Die Cut & Kiss Cut Stickers, Envelope Seals, Labels & Stickers, Metallic Stickers, Sticker Sheets, Stickers (Cheapest Print Online), Stickers - Labels, Transparent Stickers, Vegan Stickers |
| Fridge Magnets | Custom Magnets, Fridge Magnets, Personalised Magnets |
| Tablecloths & Table Runners | Custom Table Runner (printed with your logo), Fitted Tablecloth (printed with your logo), Printed Logo Polyester Tablecloth, Spandex Tablecloth (printed with your logo), Tablecloths & Table Runners |
| Wrapping Paper | Folded Wrapping Paper, Wrapping Paper Rolls, Wrapping Paper Sheets |
| Paper Bags | Paper Bags with Handles, Paper Bags without Handles |
| Printed Bags | Cotton Tote Shopping Bags, Printed Bags |
| Flags | Feather Flags (instantprint), Flags (feather, teardrop, edge, crest, desktop, hand), Teardrop Flags (instantprint) |
| Light Boxes | Light Box Displays, Light Boxes |
| Fabric Displays | Fabric Displays (snake, wave, bannerbow, stretch), Stretch Fabric Banners, Stretch Fabric Display Walls |
| Wire Bound Booklets | Wire Bound Booklets, Wiro Bound Booklets |

## Left out of the shop, and why

| Reason | Supplier rows |
|---|---|
| same prices as the Labels & Stickers page (food-hospitality) | 152,688 |
| every price is also on the Labels & Stickers page | 121,052 |
| leftover specs of a supplier page already used by a hand-built product (only the specs that match across suppliers are sold) | 10,302 |
| instantprint test page | 4,356 |
| CPO Folded menus: owner dropped CPO menus | 2,391 |
| CPO Greeting cards: owner dropped CPO greeting cards | 2,376 |
| CPO Christmas cards: envelopes not stated (same reason the owner dropped CPO greeting cards) | 2,232 |
| Banana Print /greeting-cards/: printed sides not stated | 1,500 |
| paid add-on rows (PDF proof, extra copies, timed delivery, numbering): standard version only | 1,477 |
| next-day copies of the main product pages (their same-day speeds are already on the main pages) | 539 |
| Banana Print /ncr-pads/: sets per pad not stated | 528 |
| blank product or no cost | 240 |
| overview page that repeats the packaging paper-bag pages | 224 |
| CPO NCR pads: sets per pad not stated | 180 |
| Banana Print /folded-leaflets/: no size or fold in the data | 120 |
| Banana Print /letterheads/: printed sides not stated (left out of Letterheads earlier for the same reason) | 90 |
| duplicate of the mugs page (cross-sell copy) | 48 |
| CPO Document printing: no spec at all (pages, paper and size are not stated) | 24 |
| Banana Print /wooden-business-card-holder/: no spec in the data | 5 |
| Banana Print /roller-banners/: no height in the data | 5 |
| Banana Print /freebusinesscards/: free cards carry Banana Print branding / promotional only | 2 |
| Vinyl Banners Printing: prices come from a size calculator, not a size × price list, so nothing could be priced for certain | all |

## Things to confirm before go-live
- instantprint: whether delivery is charged once per order (bundling stays off until a test basket shows it).
- Vinyl Banners Printing: VAT and delivery from an invoice (not used by any product yet).
- Elegant Event Essentials: standard production time for personalised linen (the shop uses a cautious 7 working days).
- NCR pads from instantprint are described in their own words ("200 pages per pad"); the earlier "50 sets per pad" was worked out, not stated, so it was replaced.
- Products with no standard print size (pens, mugs, clothing, bags and similar) can't have their artwork size checked automatically; the proof says the team checks it by hand.
