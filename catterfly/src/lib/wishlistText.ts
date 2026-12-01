// LOCATION: src/lib/wishlistText.ts   (NEW file)
// All Wishlist-screen strings in English + Tamil. Same pattern as lib/orderSummary.ts (useSummaryText),
// so LanguageContext.tsx does not need to change. Titles / "Add to Cart" / share toasts still reuse t() from LanguageContext.
import { useLanguage } from '../contexts/LanguageContext';

const en = {
  // tabs / header
  tabItems: 'Items',
  tabCollections: 'Collections',
  searchPlaceholder: 'Search your wishlist',
  savedCount: '{n} saved',
  allChip: 'All',
  newChip: 'New',

  // filter & sort sheet
  filterTitle: 'Filter & Sort',
  sortBy: 'Sort by',
  sortRecent: 'Recently added',
  sortPriceLow: 'Price: Low to High',
  sortPriceHigh: 'Price: High to Low',
  sortName: 'Name: A to Z',
  availability: 'Availability',
  all: 'All',
  available: 'Available',
  category: 'Category',
  price: 'Price',
  offers: 'Offers',
  onlyWithOffers: 'Only items with offers',
  reset: 'Reset',
  showItems: 'Show {n} items',
  clearFilters: 'Clear filters',

  // stock
  inStock: 'In Stock',
  fewLeft: 'Few left',
  outOfStock: 'Out of Stock',
  checkingStock: 'Checking stock…',

  // item card
  viewCart: 'View in Cart',
  actCollection: 'Collection',
  actShare: 'Share',
  actDelete: 'Delete',
  inCollections: 'In: {names}',
  removeTitle: 'Remove from wishlist?',
  removeMsg: '“{name}” will be removed from your wishlist and from all its collections.',
  itemRemoved: 'Removed from wishlist',

  // offers
  percentOff: '{n}% OFF',
  flatOff: '₹{n} OFF',
  freeDelivery: 'Free Delivery',
  endsIn: 'Ends in {time}',
  moreOffers: '+{n} more',
  withCode: 'with {code}',
  codeCopied: 'Code {code} copied',

  // collections
  newCollection: 'New Collection',
  renameCollection: 'Rename Collection',
  collectionName: 'Collection name',
  createNew: 'Create a new collection',
  quickAdd: 'Quick add',
  itemOne: '{n} item',
  itemMany: '{n} items',
  deleteCollectionTitle: 'Delete this collection?',
  deleteCollectionMsg: '“{name}” will be deleted. The designs stay in your wishlist.',
  addToCollectionTitle: 'Add to Collection',
  collectionCreated: 'Collection created',
  collectionRenamed: 'Collection renamed',
  collectionDeleted: 'Collection deleted',
  addedTo: 'Added to {name}',
  errEmpty: 'Please enter a name',
  errDuplicate: 'You already have a collection with this name',
  errLimit: 'You can create up to {n} collections',
  collectionEmpty: 'Nothing in this collection yet. Use “Collection” on any saved design to add it here.',
  collectionsEmptyTitle: 'No collections yet',
  collectionsEmptyHint: 'Group your saved designs for a wedding, the office, a party and more.',

  // empty / no results
  emptyHint: 'Tap the heart on any design to save it here.',
  browse: 'Browse Designs',
  noResults: 'No saved designs match your search or filters.',

  // buttons
  save: 'Save',
  cancel: 'Cancel',
  delete: 'Delete',
  done: 'Done',

  // quick-add collection names
  sugg1: 'My Favourite Designs',
  sugg2: 'Wedding Collection',
  sugg3: 'Office Wear',
  sugg4: 'Party Wear',
  sugg5: 'Future Purchases',
};

export type WishlistTextKey = keyof typeof en;

// Typed against `en` so a missing Tamil key is a compile error.
const ta: Record<WishlistTextKey, string> = {
  tabItems: 'பொருட்கள்',
  tabCollections: 'கலெக்ஷன்கள்',
  searchPlaceholder: 'விருப்பப்பட்டியலில் தேடவும்',
  savedCount: '{n} சேமிக்கப்பட்டவை',
  allChip: 'அனைத்தும்',
  newChip: 'புதியது',

  filterTitle: 'வடிகட்டி & வரிசை',
  sortBy: 'வரிசைப்படுத்து',
  sortRecent: 'சமீபத்தில் சேர்த்தவை',
  sortPriceLow: 'விலை: குறைவு முதல் அதிகம்',
  sortPriceHigh: 'விலை: அதிகம் முதல் குறைவு',
  sortName: 'பெயர்: A முதல் Z',
  availability: 'கிடைக்கும் நிலை',
  all: 'அனைத்தும்',
  available: 'கிடைக்கும்',
  category: 'வகை',
  price: 'விலை',
  offers: 'சலுகைகள்',
  onlyWithOffers: 'சலுகை உள்ள பொருட்கள் மட்டும்',
  reset: 'மீட்டமை',
  showItems: '{n} பொருட்களைக் காட்டு',
  clearFilters: 'வடிகட்டிகளை அழி',

  inStock: 'ஸ்டாக்கில் உள்ளது',
  fewLeft: 'சில மட்டுமே உள்ளன',
  outOfStock: 'ஸ்டாக் இல்லை',
  checkingStock: 'ஸ்டாக் சரிபார்க்கப்படுகிறது…',

  viewCart: 'கார்ட்டில் பார்க்க',
  actCollection: 'கலெக்ஷன்',
  actShare: 'பகிர்',
  actDelete: 'நீக்கு',
  inCollections: 'கலெக்ஷன்: {names}',
  removeTitle: 'விருப்பப்பட்டியலிலிருந்து நீக்கவா?',
  removeMsg: '“{name}” உங்கள் விருப்பப்பட்டியலிலிருந்தும் அனைத்து கலெக்ஷன்களிலிருந்தும் நீக்கப்படும்.',
  itemRemoved: 'விருப்பப்பட்டியலிலிருந்து நீக்கப்பட்டது',

  percentOff: '{n}% தள்ளுபடி',
  flatOff: '₹{n} தள்ளுபடி',
  freeDelivery: 'இலவச டெலிவரி',
  endsIn: 'முடிய {time}',
  moreOffers: '+{n} மேலும்',
  withCode: '{code} உடன்',
  codeCopied: 'குறியீடு {code} நகலெடுக்கப்பட்டது',

  newCollection: 'புதிய கலெக்ஷன்',
  renameCollection: 'கலெக்ஷன் பெயர் மாற்று',
  collectionName: 'கலெக்ஷன் பெயர்',
  createNew: 'புதிய கலெக்ஷனை உருவாக்கு',
  quickAdd: 'விரைவாகச் சேர்க்க',
  itemOne: '{n} பொருள்',
  itemMany: '{n} பொருட்கள்',
  deleteCollectionTitle: 'இந்த கலெக்ஷனை நீக்கவா?',
  deleteCollectionMsg: '“{name}” நீக்கப்படும். டிசைன்கள் உங்கள் விருப்பப்பட்டியலில் அப்படியே இருக்கும்.',
  addToCollectionTitle: 'கலெக்ஷனில் சேர்க்க',
  collectionCreated: 'கலெக்ஷன் உருவாக்கப்பட்டது',
  collectionRenamed: 'பெயர் மாற்றப்பட்டது',
  collectionDeleted: 'கலெக்ஷன் நீக்கப்பட்டது',
  addedTo: '{name} இல் சேர்க்கப்பட்டது',
  errEmpty: 'பெயரை உள்ளிடவும்',
  errDuplicate: 'இந்தப் பெயரில் ஏற்கனவே கலெக்ஷன் உள்ளது',
  errLimit: 'அதிகபட்சம் {n} கலெக்ஷன்கள் உருவாக்கலாம்',
  collectionEmpty: 'இந்த கலெக்ஷனில் இன்னும் எதுவும் இல்லை. சேமித்த டிசைனில் “கலெக்ஷன்” தட்டி இங்கே சேர்க்கவும்.',
  collectionsEmptyTitle: 'இன்னும் கலெக்ஷன்கள் இல்லை',
  collectionsEmptyHint: 'திருமணம், அலுவலகம், பார்ட்டி போன்றவற்றுக்கு உங்கள் டிசைன்களை குழுவாக்குங்கள்.',

  emptyHint: 'எந்த டிசைனிலும் இதய ஐகானைத் தட்டி இங்கே சேமிக்கவும்.',
  browse: 'டிசைன்களைப் பார்க்க',
  noResults: 'உங்கள் தேடல் அல்லது வடிகட்டிகளுக்குப் பொருந்தும் டிசைன்கள் இல்லை.',

  save: 'சேமி',
  cancel: 'ரத்து',
  delete: 'நீக்கு',
  done: 'முடிந்தது',

  sugg1: 'எனது பிடித்த டிசைன்கள்',
  sugg2: 'திருமண கலெக்ஷன்',
  sugg3: 'அலுவலக உடைகள்',
  sugg4: 'பார்ட்டி உடைகள்',
  sugg5: 'எதிர்கால வாங்குதல்கள்',
};

const TEXT = { en, ta } as const;

export const SUGGESTION_KEYS = ['sugg1', 'sugg2', 'sugg3', 'sugg4', 'sugg5'] as const;

export type WishlistText = (key: WishlistTextKey, params?: Record<string, string | number>) => string;

export function useWishlistText(): WishlistText {
  const { language } = useLanguage();
  const dict: Record<string, string> = TEXT[language === 'ta' ? 'ta' : 'en'];
  return (key, params) => {
    const text = dict[key] ?? en[key];
    return params ? text.replace(/\{(\w+)\}/g, (m, name: string) => (name in params ? String(params[name]) : m)) : text;
  };
}