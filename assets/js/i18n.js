/* MotoMart — English / Nigerian Pidgin strings. */
window.MM = window.MM || {};

MM.I18N = {
  en: {
    tagline: 'Cars, spare parts & accessories you can trust',
    search_ph: 'Search Camry 2012, brake pads, tyres…',
    home: 'Home', search: 'Search', sell: 'Sell', chats: 'Chats', account: 'Account',
    cars: 'Cars', parts: 'Spare Parts', accessories: 'Accessories', all: 'All',
    featured: 'Featured listings', newest: 'Just listed', near_you: 'Near you',
    explore_lga: 'Explore by LGA', see_all: 'See all', results: 'results',
    filters: 'Filters', apply: 'Show results', reset: 'Reset', sort: 'Sort',
    sort_relevance: 'Best match', sort_newest: 'Newest', sort_low: 'Price: low to high', sort_high: 'Price: high to low',
    verified_only: 'Verified sellers only', safepay_only: 'Safe Pay available', delivery_only: 'Delivery available',
    fits_my_car: 'Fits my car', save_search: 'Save search & get alerts', saved_searches: 'Saved searches',
    chat: 'Chat', whatsapp: 'WhatsApp', call: 'Call', make_offer: 'Make offer', buy_safepay: 'Buy with Safe Pay',
    book_inspection: 'Book inspection', vin_check: 'VIN history check', report: 'Report this ad',
    is_available: 'Is this still available?', last_price: 'What is your last price?', where_located: 'Where exactly are you located?', can_deliver: 'Can you deliver to me?',
    favourites: 'Favourites', my_garage: 'My Garage', dashboard: 'Seller dashboard', orders: 'Orders', notifications: 'Notifications',
    verify: 'Verify', verified: 'Verified', trust_score: 'Trust score', reviews: 'Reviews',
    safety_title: 'Stay safe', safety_1: 'Never pay outside Safe Pay before you see the item.', safety_2: 'Meet in a busy public place or a MotoMart Safe Spot.', safety_3: 'Inspect the car and check the VIN before you pay.',
    post_ad: 'Post an ad', continue: 'Continue', back: 'Back', publish: 'Publish ad', cancel: 'Cancel', send: 'Send', done: 'Done',
    price: 'Price', location: 'Location', condition: 'Condition', delivery: 'Delivery', pickup: 'Pickup', description: 'Description',
    no_results: 'No listings match your filters yet.', language: 'Language', my_location: 'My location',
    empty_chats: 'No chats yet. Find something you like and say hello.',
    welcome_title: 'Welcome to MotoMart', welcome_body: 'Buy and sell cars, spare parts and accessories across Lagos, Ogun and Oyo — with verified sellers and Safe Pay escrow.'
  },
  pcm: {
    tagline: 'Motor, spare parts and accessories wey you fit trust',
    search_ph: 'Find Camry 2012, brake pad, tyre…',
    home: 'Home', search: 'Find am', sell: 'Sell', chats: 'Chats', account: 'My side',
    cars: 'Motor', parts: 'Spare Parts', accessories: 'Accessories', all: 'Everything',
    featured: 'Hot ads', newest: 'Fresh ads', near_you: 'For your area',
    explore_lga: 'Check by LGA', see_all: 'See all', results: 'ads',
    filters: 'Filter', apply: 'Show me', reset: 'Clear am', sort: 'Arrange',
    sort_relevance: 'Wetin match pass', sort_newest: 'Latest', sort_low: 'Cheap first', sort_high: 'Costly first',
    verified_only: 'Only verified sellers', safepay_only: 'Safe Pay dey', delivery_only: 'Dem fit deliver',
    fits_my_car: 'E go fit my motor', save_search: 'Save am, alert me', saved_searches: 'Searches wey I save',
    chat: 'Chat', whatsapp: 'WhatsApp', call: 'Call', make_offer: 'Price am', buy_safepay: 'Buy with Safe Pay',
    book_inspection: 'Book person to check am', vin_check: 'Check VIN history', report: 'Report this ad',
    is_available: 'E still dey?', last_price: 'Wetin be your last price?', where_located: 'Where exactly you dey?', can_deliver: 'You fit bring am come meet me?',
    favourites: 'Wetin I like', my_garage: 'My Garage', dashboard: 'Seller dashboard', orders: 'My orders', notifications: 'Alerts',
    verify: 'Verify', verified: 'Verified', trust_score: 'Trust score', reviews: 'Wetin people talk',
    safety_title: 'Shine your eye', safety_1: 'No pay outside Safe Pay before you see the thing.', safety_2: 'Meet for public place wey people dey, or MotoMart Safe Spot.', safety_3: 'Check the motor well and run VIN before you pay.',
    post_ad: 'Post ad', continue: 'Next', back: 'Back', publish: 'Post am', cancel: 'Leave am', send: 'Send', done: 'Finish',
    price: 'Price', location: 'Location', condition: 'Condition', delivery: 'Delivery', pickup: 'Come carry am', description: 'Details',
    no_results: 'Nothing match wetin you dey find for now.', language: 'Language', my_location: 'Where I dey',
    empty_chats: 'You never chat anybody. Find wetin you like, talk hello.',
    welcome_title: 'Welcome to MotoMart', welcome_body: 'Buy and sell motor, spare parts and accessories for Lagos, Ogun and Oyo — verified sellers and Safe Pay wey hold your money safe.'
  }
};

MM.t = function (key) {
  var lang = (MM.store && MM.store.state && MM.store.state.user && MM.store.state.user.lang) || 'en';
  return (MM.I18N[lang] && MM.I18N[lang][key]) || MM.I18N.en[key] || key;
};
