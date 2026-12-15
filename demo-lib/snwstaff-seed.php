<?php
if (!defined('SMR_DEMO')) { http_response_code(404); exit; }
return json_decode(<<<'JSON'
[
{
"name": "Beef mince (smash patties)",
"cat": "chilled",
"supplier": "Malik Butchers",
"location": "Fridge",
"notes": "Used in: All smash burgers",
"pack": "per kg",
"brand": "Fresh beef mince",
"size": 1.0,
"unit": "kg",
"halal": "Yes"
},
{
"name": "Chicken breast (tenders, fillets)",
"cat": "chilled",
"supplier": "MS Foods / Tayyab",
"location": "Fridge",
"notes": "Used in: Tenders, chicken burgers",
"pack": "",
"brand": "Current",
"size": 1.0,
"unit": "kg",
"halal": "Yes"
},
{
"name": "Chicken wings (raw)",
"cat": "chilled",
"supplier": "MS Foods / Tayyab",
"location": "Fridge",
"notes": "Used in: Wings",
"pack": "",
"brand": "Current",
"size": 1.0,
"unit": "kg",
"halal": "Yes"
},
{
"name": "Chicken nuggets",
"cat": "frozen",
"supplier": "MS Foods",
"location": "Freezer",
"notes": "Used in: Kids / sides",
"pack": "1KG",
"brand": "Ceekays Halal Battered Chicken Nuggets 6 x 1kg",
"size": 6.0,
"unit": "kg",
"halal": "Yes"
},
{
"name": "Steak burgers",
"cat": "frozen",
"supplier": "MS Foods",
"location": "Freezer",
"notes": "Used in: Burgers",
"pack": "48",
"brand": "Halal MS Foods 4oz Beefburgers x 48",
"halal": "Yes"
},
{
"name": "Lamb bacon",
"cat": "chilled",
"supplier": "Tayyab Foods",
"location": "Fridge",
"notes": "Used in: Burgers",
"pack": "",
"brand": "Current",
"size": 1.0,
"unit": "kg",
"halal": "Yes"
},
{
"name": "Pepperoni (halal)",
"cat": "chilled",
"supplier": "Tayyab Foods",
"location": "Fridge",
"notes": "Used in: Pizza items",
"pack": "",
"brand": "Current",
"size": 1.0,
"unit": "kg",
"halal": "Yes"
},
{
"name": "Cod",
"cat": "frozen",
"supplier": "Booker",
"location": "Freezer",
"notes": "Used in: Fish",
"pack": "1.68kg",
"brand": "Chef's Larder 12 Medium Battered Cod Fillets",
"halal": "Fish – check batter"
},
{
"name": "Shrimp skewers",
"cat": "frozen",
"supplier": "Farm Foods",
"location": "Freezer",
"notes": "Used in: Shrimp",
"halal": "Check"
},
{
"name": "Veggie burger",
"cat": "frozen",
"supplier": "Booker",
"location": "Freezer",
"notes": "Used in: Veggie",
"halal": "Check"
},
{
"name": "Butter chicken",
"cat": "frozen",
"supplier": "Iceland",
"location": "Freezer",
"notes": "Used in: Butter chicken tenders",
"halal": "Check"
},
{
"name": "Martin's potato rolls",
"cat": "dry",
"supplier": "MS Foods",
"location": "Dry store",
"notes": "Used in: Burgers",
"pack": "60",
"brand": "Martins 4'' Potato Buns x 60",
"halal": "Check"
},
{
"name": "Brioche baguette (St Pierre)",
"cat": "dry",
"supplier": "Booker",
"location": "Dry store",
"notes": "Used in: Chopped cheese",
"pack": "4pk",
"brand": "St Pierre 4 Brioche Baguettes",
"size": 4.0,
"unit": "units",
"halal": "Check"
},
{
"name": "French toast loaf",
"cat": "dry",
"supplier": "Carnival Cartel",
"location": "Dry store",
"notes": "Used in: French toast. Keep – no alternatives",
"halal": "Check"
},
{
"name": "American cheese slices",
"cat": "chilled",
"supplier": "Booker",
"location": "Fridge",
"notes": "Used in: Burgers",
"pack": "1.4kg",
"brand": "Chef's Essentials 112 Burger Slices",
"halal": "Vegetarian"
},
{
"name": "Mozzarella/cheddar grated blend",
"cat": "chilled",
"supplier": "Booker",
"location": "Fridge",
"notes": "Used in: Loaded items",
"pack": "2kg",
"brand": "Chef's Larder Grated Mozzarella & Cheddar",
"size": 2.0,
"unit": "kg",
"halal": "Check rennet"
},
{
"name": "Parmigiano Reggiano",
"cat": "chilled",
"supplier": "Lidl",
"location": "Fridge",
"notes": "Used in: Parmesan dunk sauce",
"halal": "Check"
},
{
"name": "Double cream",
"cat": "chilled",
"supplier": "",
"location": "Fridge",
"notes": "Used in: Parmesan dunk sauce",
"halal": "Check"
},
{
"name": "Unsalted butter",
"cat": "chilled",
"supplier": "Farm Foods",
"location": "Fridge",
"notes": "Used in: Cooking",
"halal": "Check"
},
{
"name": "Milk",
"cat": "chilled",
"supplier": "Booker / MS Foods",
"location": "Fridge",
"notes": "Used in: Shakes, drinks",
"pack": "12L",
"brand": "Lakeland Dairies Whole Milk – 12 x 1L",
"size": 12.0,
"unit": "L",
"halal": "Dairy"
},
{
"name": "Eggs",
"cat": "chilled",
"supplier": "MS Foods",
"location": "Fridge",
"notes": "Used in: Batter",
"halal": "Check"
},
{
"name": "Ice cream",
"cat": "frozen",
"supplier": "Booker / Farm Foods / Lidl",
"location": "Freezer",
"notes": "Used in: Shakes, desserts",
"pack": "10L",
"brand": "Chef's Essentials Soft Scoop Vanilla",
"size": 10.0,
"unit": "L",
"halal": "Check emulsifiers"
},
{
"name": "Whipped cream",
"cat": "chilled",
"supplier": "Booker",
"location": "Fridge",
"notes": "Used in: Desserts",
"pack": "500g",
"brand": "Arla Whipped Cream (aerosol)",
"halal": "Dairy"
},
{
"name": "Condensed milk",
"cat": "dry",
"supplier": "Lidl",
"location": "Dry store",
"notes": "Used in: Desserts",
"halal": "Check"
},
{
"name": "Fries",
"cat": "frozen",
"supplier": "Booker",
"location": "Freezer",
"notes": "Used in: Fries, loaded fries",
"pack": "10kg",
"brand": "Chef's Menu Crispy Skin-On Straight Cut Chips – case 4 x 2.5kg",
"size": 10.0,
"unit": "kg",
"halal": "Vegan"
},
{
"name": "Onion rings",
"cat": "frozen",
"supplier": "Booker",
"location": "Freezer",
"notes": "Used in: Sides",
"pack": "750g",
"brand": "Chef's Larder Battered Onion Rings",
"size": 0.75,
"unit": "kg",
"halal": "Vegetarian"
},
{
"name": "Mac & cheese",
"cat": "frozen",
"supplier": "Farm Foods",
"location": "Freezer",
"notes": "Used in: Mac & cheese",
"halal": "Check"
},
{
"name": "Mayonnaise 10L",
"cat": "sauce",
"supplier": "Booker",
"location": "Dry store",
"notes": "Used in: Sauces base",
"pack": "10L",
"brand": "Chef's Essentials Mayonnaise",
"size": 10.0,
"unit": "L",
"halal": "Vegetarian"
},
{
"name": "Ketchup (bulk)",
"cat": "sauce",
"supplier": "Booker",
"location": "Dry store",
"notes": "Used in: Sauces",
"halal": "Check"
},
{
"name": "Ketchup sachets",
"cat": "sauce",
"supplier": "Booker",
"location": "Dry store",
"notes": "Used in: Sauces",
"halal": "Check"
},
{
"name": "Garlic mayo",
"cat": "sauce",
"supplier": "",
"location": "Dry store",
"notes": "Used in: Cluckster",
"halal": "Check"
},
{
"name": "Algerian sauce 10L",
"cat": "sauce",
"supplier": "Grand Bazaar Luton",
"location": "Dry store",
"notes": "Used in: Cluckster",
"halal": "Check"
},
{
"name": "Sriracha",
"cat": "sauce",
"supplier": "",
"location": "Dry store",
"notes": "Used in: Smash sauce",
"halal": "Check"
},
{
"name": "Frank's hot sauce",
"cat": "sauce",
"supplier": "Booker",
"location": "Dry store",
"notes": "Used in: Wings",
"pack": "3.78L",
"brand": "Frank's RedHot Original",
"size": 3.78,
"unit": "L",
"halal": "Vegan"
},
{
"name": "Sweet chilli (Tiger)",
"cat": "sauce",
"supplier": "Booker",
"location": "Dry store",
"notes": "Used in: Dips",
"pack": "1L",
"brand": "Chef's Menu Sweet Chilli Sauce",
"size": 1.0,
"unit": "L",
"halal": ""
},
{
"name": "Tartar sauce",
"cat": "sauce",
"supplier": "Booker",
"location": "Dry store",
"notes": "Used in: Fish",
"pack": "2.27L",
"brand": "Chef's Larder Tartare Sauce",
"size": 2.27,
"unit": "L",
"halal": ""
},
{
"name": "Béchamel",
"cat": "sauce",
"supplier": "Booker",
"location": "Dry store",
"notes": "Used in: Sauces",
"pack": "2kg",
"brand": "Chef's Larder Béchamel Sauce Mix",
"size": 2.0,
"unit": "kg",
"halal": ""
},
{
"name": "Chipotle (6-pack)",
"cat": "sauce",
"supplier": "Booker",
"location": "Dry store",
"notes": "Used in: Sauces",
"pack": "6L",
"brand": "Chef's Menu Chipotle Sauce – case 6 x 1L",
"size": 6.0,
"unit": "L",
"halal": ""
},
{
"name": "Hot honey",
"cat": "sauce",
"supplier": "Booker",
"location": "Dry store",
"notes": "Used in: Hot honey items",
"pack": "1L",
"brand": "Chef's Menu Scotch Bonnet Hot Honey",
"size": 1.0,
"unit": "L",
"halal": ""
},
{
"name": "Naga sauce 5L",
"cat": "sauce",
"supplier": "Chefs",
"location": "Dry store",
"notes": "Used in: Naga items. Keep – no alternatives",
"halal": "Check"
},
{
"name": "Carnival Cartel BBQ sauce",
"cat": "sauce",
"supplier": "Carnival Cartel",
"location": "Dry store",
"notes": "Used in: Wings, tenders. Keep – no alternatives",
"halal": "Check"
},
{
"name": "Carnival Cartel lemon pepper sauce",
"cat": "sauce",
"supplier": "Carnival Cartel",
"location": "Dry store",
"notes": "Used in: Wings, tenders. Keep – no alternatives",
"halal": "Check"
},
{
"name": "Carnival Cartel Nashville sauce",
"cat": "sauce",
"supplier": "Carnival Cartel",
"location": "Dry store",
"notes": "Used in: Wings, tenders. Keep – no alternatives",
"halal": "Check"
},
{
"name": "Carnival Cartel dynamite sauce",
"cat": "sauce",
"supplier": "Carnival Cartel",
"location": "Dry store",
"notes": "Used in: Wings, tenders. Keep – no alternatives",
"halal": "Check"
},
{
"name": "Carnival Cartel mango habanero sauce",
"cat": "sauce",
"supplier": "Carnival Cartel",
"location": "Dry store",
"notes": "Used in: Wings, tenders. Keep – no alternatives",
"halal": "Check"
},
{
"name": "Carnival Cartel spicy dip",
"cat": "sauce",
"supplier": "Carnival Cartel",
"location": "Dry store",
"notes": "Used in: Wings, tenders. Keep – no alternatives",
"halal": "Check"
},
{
"name": "SFC breading",
"cat": "dry",
"supplier": "MS Foods",
"location": "Dry store",
"notes": "Used in: Wings, tenders",
"pack": "",
"brand": "SFC Chicken Breading 16kg",
"size": 16.0,
"unit": "kg",
"halal": "Check"
},
{
"name": "Cornstarch",
"cat": "dry",
"supplier": "MS Foods",
"location": "Dry store",
"notes": "Used in: Breading",
"halal": "Check"
},
{
"name": "Golden breadcrumbs",
"cat": "dry",
"supplier": "Tayyab Foods / Booker",
"location": "Dry store",
"notes": "Used in: Coating",
"pack": "2.75kg",
"brand": "Chef's Menu Golden Breadcrumbs",
"size": 2.75,
"unit": "kg",
"halal": ""
},
{
"name": "Garlic powder",
"cat": "dry",
"supplier": "MS Foods",
"location": "Dry store",
"notes": "Used in: Seasoning",
"pack": "",
"brand": "Heera Garlic Powder 1kg",
"size": 1.0,
"unit": "kg",
"halal": "Check"
},
{
"name": "Peri salt",
"cat": "dry",
"supplier": "MS Foods",
"location": "Dry store",
"notes": "Used in: Fries",
"pack": "",
"brand": "SFC Piri Piri Salt 2kg",
"size": 2.0,
"unit": "kg",
"halal": "Check"
},
{
"name": "Salt",
"cat": "dry",
"supplier": "Booker",
"location": "Dry store",
"notes": "Used in: Everything. Find a better supplier",
"halal": "Check"
},
{
"name": "Black pepper",
"cat": "dry",
"supplier": "Booker",
"location": "Dry store",
"notes": "Used in: Everything. Find a better supplier",
"halal": "Check"
},
{
"name": "Chilli flakes",
"cat": "dry",
"supplier": "Booker",
"location": "Dry store",
"notes": "Used in: Seasoning",
"pack": "1.5kg",
"brand": "Kerala Crushed Chillies",
"size": 1.5,
"unit": "kg",
"halal": ""
},
{
"name": "Cinnamon",
"cat": "dry",
"supplier": "Booker",
"location": "Dry store",
"notes": "Used in: Desserts",
"pack": "430g",
"brand": "Chef's Menu Ground Sweet Cinnamon",
"size": 0.43,
"unit": "kg",
"halal": ""
},
{
"name": "Waffle / crêpe mix",
"cat": "dry",
"supplier": "Booker",
"location": "Dry store",
"notes": "Used in: Desserts",
"pack": "3.5kg",
"brand": "Middleton Foods Waffle Mix",
"size": 3.5,
"unit": "kg",
"halal": ""
},
{
"name": "Frosted flakes",
"cat": "dry",
"supplier": "Booker",
"location": "Dry store",
"notes": "Used in: Coating / desserts",
"halal": "Check"
},
{
"name": "Onions",
"cat": "chilled",
"supplier": "Booker",
"location": "Fridge",
"notes": "Used in: Burgers",
"halal": "Check"
},
{
"name": "Lettuce",
"cat": "chilled",
"supplier": "Booker",
"location": "Fridge",
"notes": "Used in: Burgers",
"pack": "6",
"brand": "Farm Fresh Iceberg Lettuce",
"size": 6.0,
"unit": "units",
"halal": ""
},
{
"name": "Jalapeños",
"cat": "dry",
"supplier": "Booker",
"location": "Dry store",
"notes": "Used in: Toppings",
"pack": "2.95kg",
"brand": "Chef's Menu Sliced Green Jalapeños",
"size": 2.95,
"unit": "kg",
"halal": "Vegan"
},
{
"name": "Gherkins",
"cat": "dry",
"supplier": "Booker",
"location": "Dry store",
"notes": "Used in: Burgers",
"pack": "2kg",
"brand": "Chef's Larder Gherkin Slices",
"size": 2.0,
"unit": "kg",
"halal": ""
},
{
"name": "Piquant peppers",
"cat": "dry",
"supplier": "Booker",
"location": "Dry store",
"notes": "Used in: Toppings",
"pack": "3kg",
"brand": "Peppadew Sweet Piquanté Peppers Mild Whole",
"size": 3.0,
"unit": "kg",
"halal": ""
},
{
"name": "Crispy onions",
"cat": "dry",
"supplier": "Booker",
"location": "Dry store",
"notes": "Used in: Toppings",
"pack": "400g",
"brand": "KTC Crispy Fried Onions",
"size": 0.4,
"unit": "kg",
"halal": ""
},
{
"name": "Coleslaw",
"cat": "chilled",
"supplier": "Booker",
"location": "Fridge",
"notes": "Used in: Sides",
"pack": "2kg",
"brand": "Chef's Larder Coleslaw",
"size": 2.0,
"unit": "kg",
"halal": ""
},
{
"name": "Red cabbage",
"cat": "chilled",
"supplier": "Booker",
"location": "Fridge",
"notes": "Used in: Slaw",
"pack": "1",
"brand": "Jack's Red Cabbage (whole)",
"size": 1.0,
"unit": "units",
"halal": ""
},
{
"name": "Parsley",
"cat": "chilled",
"supplier": "Booker",
"location": "Fridge",
"notes": "Used in: Mac & cheese garnish",
"pack": "100g",
"brand": "Farm Fresh Flat Parsley",
"size": 0.1,
"unit": "kg",
"halal": ""
},
{
"name": "Bullet / bird's eye chillies",
"cat": "chilled",
"supplier": "",
"location": "Fridge",
"notes": "Used in: Smash & chilli sauce",
"halal": "Check"
},
{
"name": "Mint",
"cat": "chilled",
"supplier": "Tayyab Foods",
"location": "Fridge",
"notes": "Used in: Mojitos",
"halal": "Check"
},
{
"name": "Limes",
"cat": "chilled",
"supplier": "Tayyab Foods",
"location": "Fridge",
"notes": "Used in: Mojitos",
"halal": "Check"
},
{
"name": "Strawberries",
"cat": "chilled",
"supplier": "Farm Foods",
"location": "Fridge",
"notes": "Used in: Desserts, shakes",
"halal": "Check"
},
{
"name": "Oreo biscuits",
"cat": "dry",
"supplier": "Booker",
"location": "Dry store",
"notes": "Used in: Shakes, desserts",
"halal": "Check"
},
{
"name": "Ferrero Rocher",
"cat": "dry",
"supplier": "Booker",
"location": "Dry store",
"notes": "Used in: Shakes, desserts",
"halal": "Check"
},
{
"name": "Biscoff biscuits / spread",
"cat": "dry",
"supplier": "Booker",
"location": "Dry store",
"notes": "Used in: Shakes, desserts",
"halal": "Check"
},
{
"name": "Matilda cake",
"cat": "frozen",
"supplier": "Booker",
"location": "Freezer",
"notes": "Used in: Desserts",
"pack": "14",
"brand": "Chef's Menu Luxury Chocolate Fudge Cake (14 slices) – alternative",
"halal": "Check gelatine"
},
{
"name": "Custard",
"cat": "dry",
"supplier": "Booker",
"location": "Dry store",
"notes": "Used in: Desserts",
"pack": "1L",
"brand": "Chef's Larder Devon Custard",
"size": 1.0,
"unit": "L",
"halal": ""
},
{
"name": "Reese's",
"cat": "dry",
"supplier": "Booker",
"location": "Dry store",
"notes": "Used in: Shakes",
"halal": "Check"
},
{
"name": "Skittles",
"cat": "dry",
"supplier": "Booker",
"location": "Dry store",
"notes": "Used in: Shakes",
"halal": "Check"
},
{
"name": "Kinder chocolate",
"cat": "dry",
"supplier": "Booker",
"location": "Dry store",
"notes": "Used in: Shakes",
"halal": "Check"
},
{
"name": "Jammie Dodgers",
"cat": "dry",
"supplier": "Booker",
"location": "Dry store",
"notes": "Used in: Desserts",
"halal": "Check"
},
{
"name": "Shortbread",
"cat": "dry",
"supplier": "Booker",
"location": "Dry store",
"notes": "Used in: Desserts",
"halal": "Check"
},
{
"name": "Raspberry sauce",
"cat": "dry",
"supplier": "Booker",
"location": "Dry store",
"notes": "Used in: Desserts",
"halal": "Check"
},
{
"name": "Pistachio cream",
"cat": "dry",
"supplier": "Tayyab Foods / Costco",
"location": "Dry store",
"notes": "Used in: Pistachio items",
"pack": "600g",
"brand": "Scyavuru Pistachio Cream Spread, 600g",
"size": 0.6,
"unit": "kg",
"halal": ""
},
{
"name": "Pistachios",
"cat": "dry",
"supplier": "Grand Bazaar Luton",
"location": "Dry store",
"notes": "Used in: Pistachio items",
"halal": "Check"
},
{
"name": "Cookie dough (halal)",
"cat": "frozen",
"supplier": "Online",
"location": "Freezer",
"notes": "Used in: Cookie dough dessert",
"halal": "Check"
},
{
"name": "Sponge & sprinkle cakes",
"cat": "dry",
"supplier": "Home baker",
"location": "Dry store",
"notes": "Used in: Desserts",
"halal": "Check"
},
{
"name": "Buldak dumplings",
"cat": "frozen",
"supplier": "Grand Bazaar Luton",
"location": "Freezer",
"notes": "Used in: Sides",
"halal": "Check"
},
{
"name": "Canned drinks (mixed)",
"cat": "drinks",
"supplier": "FR Packaging",
"location": "Drinks fridge / store",
"notes": "Used in: Drinks",
"halal": "Check"
},
{
"name": "Bottled water",
"cat": "drinks",
"supplier": "FR Packaging",
"location": "Drinks fridge / store",
"notes": "Used in: Drinks",
"halal": "Check"
},
{
"name": "Red Bull",
"cat": "drinks",
"supplier": "Farm Foods",
"location": "Drinks fridge / store",
"notes": "Used in: Drinks",
"halal": "Check"
},
{
"name": "Fruit Shoot",
"cat": "drinks",
"supplier": "Farm Foods",
"location": "Drinks fridge / store",
"notes": "Used in: Kids",
"halal": "Check"
},
{
"name": "White lemonade 3L",
"cat": "drinks",
"supplier": "Farm Foods",
"location": "Drinks fridge / store",
"notes": "Used in: Mojitos",
"halal": "Check"
},
{
"name": "Mango pulp",
"cat": "drinks",
"supplier": "Booker",
"location": "Drinks fridge / store",
"notes": "Used in: Mango drinks",
"pack": "850g",
"brand": "KTC Sweetened Kesar Mango Pulp",
"size": 0.85,
"unit": "kg",
"halal": ""
},
{
"name": "Strawberry syrup",
"cat": "drinks",
"supplier": "Booker",
"location": "Drinks fridge / store",
"notes": "Used in: Mojitos",
"halal": "Check"
},
{
"name": "Passion fruit syrup",
"cat": "drinks",
"supplier": "Booker",
"location": "Drinks fridge / store",
"notes": "Used in: Mojitos",
"halal": "Check"
},
{
"name": "Blue Lagoon syrup",
"cat": "drinks",
"supplier": "Booker",
"location": "Drinks fridge / store",
"notes": "Used in: Mojitos",
"halal": "Check"
},
{
"name": "Lychee syrup",
"cat": "drinks",
"supplier": "Booker",
"location": "Drinks fridge / store",
"notes": "Used in: Mojitos",
"halal": "Check"
},
{
"name": "Watermelon syrup",
"cat": "drinks",
"supplier": "Grand Bazaar Luton",
"location": "Drinks fridge / store",
"notes": "Used in: Mojitos",
"halal": "Check"
},
{
"name": "Mojito syrup",
"cat": "drinks",
"supplier": "Online",
"location": "Drinks fridge / store",
"notes": "Used in: Mojitos",
"halal": "Check"
},
{
"name": "Matcha",
"cat": "drinks",
"supplier": "Online",
"location": "Drinks fridge / store",
"notes": "Used in: Matcha drinks",
"halal": "Check"
},
{
"name": "Tea bags (PG Tips)",
"cat": "drinks",
"supplier": "Booker",
"location": "Drinks fridge / store",
"notes": "Used in: Hot drinks",
"halal": "Check"
},
{
"name": "Coffee",
"cat": "drinks",
"supplier": "Booker",
"location": "Drinks fridge / store",
"notes": "Used in: Hot drinks",
"halal": "Check"
},
{
"name": "Sugar",
"cat": "drinks",
"supplier": "Booker",
"location": "Drinks fridge / store",
"notes": "Used in: Hot drinks",
"halal": "Check"
},
{
"name": "Sweetener",
"cat": "drinks",
"supplier": "Booker",
"location": "Drinks fridge / store",
"notes": "Used in: Hot drinks",
"halal": "Check"
},
{
"name": "Caramel syrup",
"cat": "drinks",
"supplier": "Booker",
"location": "Drinks fridge / store",
"notes": "Used in: Hot drinks",
"halal": "Check"
},
{
"name": "Vanilla syrup",
"cat": "drinks",
"supplier": "Booker",
"location": "Drinks fridge / store",
"notes": "Used in: Hot drinks",
"halal": "Check"
},
{
"name": "Frying oil 20L (KTC)",
"cat": "dry",
"supplier": "FR Packaging",
"location": "Dry store",
"notes": "Used in: Fryers",
"pack": "20",
"brand": "KTC Oil 20Ltr",
"size": 20.0,
"unit": "L",
"halal": "Vegan"
},
{
"name": "Burger / food boxes",
"cat": "pack",
"supplier": "FR Packaging",
"location": "Packaging shelf",
"notes": "Used in: All",
"pack": "500",
"brand": "Bagasse Burger Box 6 Inch X 500Pcs"
},
{
"name": "2oz dip pots",
"cat": "pack",
"supplier": "FR Packaging",
"location": "Packaging shelf",
"notes": "Used in: Dips",
"pack": "1000",
"brand": "Hinged Plastic Sauce Cups 2oz/50ML x1000pcs"
},
{
"name": "4oz tubs",
"cat": "pack",
"supplier": "FR Packaging",
"location": "Packaging shelf",
"notes": "Used in: Desserts",
"pack": "1000",
"brand": "Plastic Sauce Cups 4oz / 120ML x1000pcs"
},
{
"name": "1000ml kraft bowls",
"cat": "pack",
"supplier": "FR Packaging",
"location": "Packaging shelf",
"notes": "Used in: Loaded items",
"pack": "300",
"brand": "Round Kraft Paper Deli Bowls 1000ML X300pcs"
},
{
"name": "Black 7\" pizza boxes",
"cat": "pack",
"supplier": "FR Packaging",
"location": "Packaging shelf",
"notes": "Used in: Pizza items",
"pack": "90",
"brand": "Black 7 Inch Plain Pizza Boxes x90pcs"
},
{
"name": "Cold cups",
"cat": "pack",
"supplier": "FR Packaging",
"location": "Packaging shelf",
"notes": "Used in: Drinks"
},
{
"name": "Cold cup lids",
"cat": "pack",
"supplier": "FR Packaging",
"location": "Packaging shelf",
"notes": "Used in: Drinks"
},
{
"name": "Straws",
"cat": "pack",
"supplier": "FR Packaging",
"location": "Packaging shelf",
"notes": "Used in: Drinks"
},
{
"name": "Hot drink cups",
"cat": "pack",
"supplier": "FR Packaging",
"location": "Packaging shelf",
"notes": "Used in: Hot drinks"
},
{
"name": "Stirrers",
"cat": "pack",
"supplier": "FR Packaging",
"location": "Packaging shelf",
"notes": "Used in: Hot drinks"
},
{
"name": "Carrier bags medium",
"cat": "pack",
"supplier": "FR Packaging",
"location": "Packaging shelf",
"notes": "Used in: All"
},
{
"name": "Carrier bags large",
"cat": "pack",
"supplier": "FR Packaging",
"location": "Packaging shelf",
"notes": "Used in: All"
},
{
"name": "Napkins",
"cat": "paper",
"supplier": "FR Packaging",
"location": "Counter / store",
"notes": "Used in: All"
},
{
"name": "Wooden cutlery",
"cat": "pack",
"supplier": "FR Packaging",
"location": "Packaging shelf",
"notes": "Used in: All"
},
{
"name": "Till rolls",
"cat": "paper",
"supplier": "FR Packaging",
"location": "Counter / store",
"notes": "Used in: All"
},
{
"name": "Nitrile gloves",
"cat": "clean",
"supplier": "FR Packaging",
"location": "Cleaning cupboard",
"notes": "Used in: Kitchen"
},
{
"name": "Hairnets",
"cat": "clean",
"supplier": "FR Packaging",
"location": "Cleaning cupboard",
"notes": "Used in: Kitchen"
},
{
"name": "Cling film",
"cat": "pack",
"supplier": "FR Packaging",
"location": "Packaging shelf",
"notes": "Used in: Kitchen"
},
{
"name": "Foil",
"cat": "pack",
"supplier": "FR Packaging",
"location": "Packaging shelf",
"notes": "Used in: Kitchen"
},
{
"name": "Baking paper",
"cat": "pack",
"supplier": "FR Packaging",
"location": "Packaging shelf",
"notes": "Used in: Kitchen"
},
{
"name": "Food labels / day dots",
"cat": "paper",
"supplier": "FR Packaging",
"location": "Counter / store",
"notes": "Used in: Kitchen"
},
{
"name": "Blue roll",
"cat": "paper",
"supplier": "FR Packaging",
"location": "Counter / store",
"notes": "Used in: Cleaning"
},
{
"name": "Degreaser",
"cat": "clean",
"supplier": "FR Packaging",
"location": "Cleaning cupboard",
"notes": "Used in: Cleaning"
},
{
"name": "Sanitiser spray",
"cat": "clean",
"supplier": "FR Packaging",
"location": "Cleaning cupboard",
"notes": "Used in: Cleaning"
},
{
"name": "Bin bags",
"cat": "clean",
"supplier": "FR Packaging",
"location": "Cleaning cupboard",
"notes": "Used in: Cleaning"
},
{
"name": "Wing boxes",
"cat": "pack",
"location": "Packaging shelf",
"supplier": "",
"notes": ""
},
{
"name": "Chip boxes / scoops",
"cat": "pack",
"location": "Packaging shelf",
"supplier": "",
"notes": ""
},
{
"name": "Paper bags (small)",
"cat": "pack",
"location": "Packaging shelf",
"supplier": "",
"notes": ""
},
{
"name": "Burger wrap paper",
"cat": "pack",
"location": "Packaging shelf",
"supplier": "",
"notes": ""
},
{
"name": "Foil containers + lids",
"cat": "pack",
"location": "Packaging shelf",
"supplier": "",
"notes": ""
},
{
"name": "2oz dip pot lids",
"cat": "pack",
"location": "Packaging shelf",
"supplier": "",
"notes": ""
},
{
"name": "Sticker labels (brand)",
"cat": "pack",
"location": "Packaging shelf",
"supplier": "",
"notes": ""
},
{
"name": "Milkshake cups + dome lids",
"cat": "pack",
"location": "Packaging shelf",
"supplier": "",
"notes": ""
},
{
"name": "Dessert tubs lids",
"cat": "pack",
"location": "Packaging shelf",
"supplier": "",
"notes": ""
},
{
"name": "Pizza box liners",
"cat": "pack",
"location": "Packaging shelf",
"supplier": "",
"notes": ""
},
{
"name": "Washing-up liquid",
"cat": "clean",
"location": "Cleaning cupboard",
"supplier": "",
"notes": ""
},
{
"name": "Bleach",
"cat": "clean",
"location": "Cleaning cupboard",
"supplier": "",
"notes": ""
},
{
"name": "Floor cleaner",
"cat": "clean",
"location": "Cleaning cupboard",
"supplier": "",
"notes": ""
},
{
"name": "Oven / grill cleaner",
"cat": "clean",
"location": "Cleaning cupboard",
"supplier": "",
"notes": ""
},
{
"name": "Glass cleaner",
"cat": "clean",
"location": "Cleaning cupboard",
"supplier": "",
"notes": ""
},
{
"name": "Hand soap",
"cat": "clean",
"location": "Cleaning cupboard",
"supplier": "",
"notes": ""
},
{
"name": "Sponges & scourers",
"cat": "clean",
"location": "Cleaning cupboard",
"supplier": "",
"notes": ""
},
{
"name": "Cleaning cloths (colour-coded)",
"cat": "clean",
"location": "Cleaning cupboard",
"supplier": "",
"notes": ""
},
{
"name": "Mop heads",
"cat": "clean",
"location": "Cleaning cupboard",
"supplier": "",
"notes": ""
},
{
"name": "Dishwasher detergent",
"cat": "clean",
"location": "Cleaning cupboard",
"supplier": "",
"notes": ""
},
{
"name": "Rinse aid",
"cat": "clean",
"location": "Cleaning cupboard",
"supplier": "",
"notes": ""
},
{
"name": "Fryer oil filter paper",
"cat": "clean",
"location": "Cleaning cupboard",
"supplier": "",
"notes": ""
},
{
"name": "Antibacterial wipes",
"cat": "clean",
"location": "Cleaning cupboard",
"supplier": "",
"notes": ""
},
{
"name": "Paper hand towels",
"cat": "clean",
"location": "Cleaning cupboard",
"supplier": "",
"notes": ""
},
{
"name": "Card machine rolls",
"cat": "paper",
"location": "Counter / store",
"supplier": "",
"notes": ""
},
{
"name": "Kitchen printer rolls",
"cat": "paper",
"location": "Counter / store",
"supplier": "",
"notes": ""
},
{
"name": "Order tickets / pads",
"cat": "paper",
"location": "Counter / store",
"supplier": "",
"notes": ""
},
{
"name": "Pens & markers",
"cat": "paper",
"location": "Counter / store",
"supplier": "",
"notes": ""
},
{
"name": "Coca-Cola cans",
"cat": "drinks",
"location": "Drinks fridge / store",
"supplier": "",
"notes": ""
},
{
"name": "Diet Coke cans",
"cat": "drinks",
"location": "Drinks fridge / store",
"supplier": "",
"notes": ""
},
{
"name": "Pepsi cans",
"cat": "drinks",
"location": "Drinks fridge / store",
"supplier": "",
"notes": ""
},
{
"name": "Fanta cans",
"cat": "drinks",
"location": "Drinks fridge / store",
"supplier": "",
"notes": ""
},
{
"name": "7UP cans",
"cat": "drinks",
"location": "Drinks fridge / store",
"supplier": "",
"notes": ""
},
{
"name": "Rubicon cans",
"cat": "drinks",
"location": "Drinks fridge / store",
"supplier": "",
"notes": ""
},
{
"name": "Milk (shakes)",
"cat": "drinks",
"location": "Drinks fridge / store",
"supplier": "",
"notes": ""
},
{
"name": "Fryer (twin tank)",
"cat": "equip",
"aliases": "deep fat fryer",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Fryer baskets",
"cat": "small",
"aliases": "basket",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Flat-top griddle",
"cat": "equip",
"aliases": "grill plate hot plate",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Smash burger press",
"cat": "small",
"aliases": "smasher burger press",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Burger smash spatula",
"cat": "small",
"aliases": "smasher spatula",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Burger turner / flipper",
"cat": "small",
"aliases": "spatula",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Griddle scraper",
"cat": "small",
"aliases": "",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Bun toaster",
"cat": "equip",
"aliases": "toaster",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Heat lamp / hot holding unit",
"cat": "equip",
"aliases": "hot hold pass",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Microwave",
"cat": "equip",
"aliases": "",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Oven",
"cat": "equip",
"aliases": "pizza oven",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Waffle maker",
"cat": "equip",
"aliases": "",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Crêpe maker",
"cat": "equip",
"aliases": "crepe",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Milkshake blender / mixer",
"cat": "equip",
"aliases": "shake machine spindle",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Blender jugs",
"cat": "small",
"aliases": "shake cups",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Coffee machine",
"cat": "equip",
"aliases": "espresso",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Hot water dispenser",
"cat": "equip",
"aliases": "urn boiler",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Kettle",
"cat": "equip",
"aliases": "",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Upright fridge",
"cat": "equip",
"aliases": "fridge",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Under-counter fridge",
"cat": "equip",
"aliases": "fridge",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Prep fridge / saladette",
"cat": "equip",
"aliases": "topping fridge",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Drinks fridge (display)",
"cat": "equip",
"aliases": "can fridge",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Chest freezer",
"cat": "equip",
"aliases": "freezer",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Upright freezer",
"cat": "equip",
"aliases": "freezer",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Ice cream freezer",
"cat": "equip",
"aliases": "freezer",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Extractor hood / canopy",
"cat": "equip",
"aliases": "extraction fan",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Dishwasher / glass washer",
"cat": "equip",
"aliases": "",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Hand-wash sink",
"cat": "equip",
"aliases": "basin",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Pot wash sink",
"cat": "equip",
"aliases": "",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Water heater / boiler",
"cat": "equip",
"aliases": "",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Prep tables (stainless)",
"cat": "equip",
"aliases": "bench",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Shelving units",
"cat": "equip",
"aliases": "racking",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Sauce dispensers / pumps",
"cat": "small",
"aliases": "sauce pump",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Kitchen scales",
"cat": "equip",
"aliases": "weighing scales",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Probe thermometer",
"cat": "equip",
"aliases": "temperature probe",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Probe wipes",
"cat": "clean",
"aliases": "",
"equip": 1,
"location": "Cleaning cupboard",
"supplier": "",
"notes": ""
},
{
"name": "Fridge / freezer thermometers",
"cat": "small",
"aliases": "",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Till / EPOS",
"cat": "equip",
"aliases": "till screen",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Card machine",
"cat": "equip",
"aliases": "pdq",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Receipt printer",
"cat": "equip",
"aliases": "till printer",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Kitchen printer",
"cat": "equip",
"aliases": "order printer",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Delivery app tablets",
"cat": "equip",
"aliases": "uber eats just eat deliveroo tablet",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Menu screens / TVs",
"cat": "equip",
"aliases": "tv",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "CCTV",
"cat": "equip",
"aliases": "camera",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Fly killer",
"cat": "equip",
"aliases": "insect killer",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Fire extinguisher (wet chemical)",
"cat": "equip",
"aliases": "fire",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Fire extinguisher (CO2)",
"cat": "equip",
"aliases": "fire",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Fire extinguisher (foam / powder)",
"cat": "equip",
"aliases": "fire",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Fire blanket",
"cat": "equip",
"aliases": "fire",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "First aid kit",
"cat": "equip",
"aliases": "plasters",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Burns kit",
"cat": "small",
"aliases": "",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Tongs",
"cat": "small",
"aliases": "",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Chef's knives",
"cat": "small",
"aliases": "knife",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Bread knife",
"cat": "small",
"aliases": "knife",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Paring knife",
"cat": "small",
"aliases": "knife",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Knife sharpener",
"cat": "small",
"aliases": "",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Chopping board – red (raw meat)",
"cat": "small",
"aliases": "cutting board",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Chopping board – blue (raw fish)",
"cat": "small",
"aliases": "cutting board",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Chopping board – yellow (cooked meat)",
"cat": "small",
"aliases": "cutting board",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Chopping board – green (salad & fruit)",
"cat": "small",
"aliases": "cutting board",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Chopping board – brown (veg)",
"cat": "small",
"aliases": "cutting board",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Chopping board – white (dairy & bakery)",
"cat": "small",
"aliases": "cutting board",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Chopping board – purple (allergen-free)",
"cat": "small",
"aliases": "cutting board",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Fry scoops",
"cat": "small",
"aliases": "chip scoop",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Ladles",
"cat": "small",
"aliases": "",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Ice cream scoops",
"cat": "small",
"aliases": "",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Squeeze bottles",
"cat": "small",
"aliases": "sauce bottles",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Sauce bottles (table)",
"cat": "small",
"aliases": "",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Gastronorm trays 1/1",
"cat": "small",
"aliases": "gn tray",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Gastronorm trays 1/3",
"cat": "small",
"aliases": "gn tray",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Gastronorm trays 1/6",
"cat": "small",
"aliases": "gn tray",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Gastronorm lids",
"cat": "small",
"aliases": "",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Mixing bowls",
"cat": "small",
"aliases": "",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Whisks",
"cat": "small",
"aliases": "",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Serving spoons",
"cat": "small",
"aliases": "spoon",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Teaspoons",
"cat": "small",
"aliases": "spoon",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Dessert spoons",
"cat": "small",
"aliases": "spoon",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Measuring jugs",
"cat": "small",
"aliases": "",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Milk jugs",
"cat": "small",
"aliases": "",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Can opener",
"cat": "small",
"aliases": "",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Peeler",
"cat": "small",
"aliases": "",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Grater",
"cat": "small",
"aliases": "",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Food storage containers + lids",
"cat": "small",
"aliases": "tubs",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Serving trays",
"cat": "small",
"aliases": "",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Oven gloves",
"cat": "small",
"aliases": "",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Aprons",
"cat": "small",
"aliases": "uniform",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Caps / hats",
"cat": "small",
"aliases": "uniform",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Mops & buckets (colour-coded)",
"cat": "small",
"aliases": "mop",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Brooms & dustpans",
"cat": "small",
"aliases": "brush",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Kitchen bins",
"cat": "small",
"aliases": "bin",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Recycling bins",
"cat": "small",
"aliases": "bin",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Grease trap",
"cat": "equip",
"aliases": "",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Fryer oil drum / disposal tub",
"cat": "small",
"aliases": "",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
},
{
"name": "Step ladder",
"cat": "small",
"aliases": "",
"equip": 1,
"location": "Kitchen",
"supplier": "",
"notes": ""
}
]
JSON, true);
