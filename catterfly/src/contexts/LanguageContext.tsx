// LOCATION: src/contexts/LanguageContext.tsx   (REPLACE the existing file)
// CHANGE: added tx() / useTx() + translatePhrase() so ALL on-screen text (not only t('key') text) switches to Tamil.
import { createContext, useContext, useState, useEffect, useMemo } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ReactNode } from 'react';
import { PATTERNS_TA, PHRASES_TA } from './phrasesTa';

/**
 * ---------------------------------------------------------------------------
 * Translation "backend"
 * ---------------------------------------------------------------------------
 * This is a lightweight, dependency-free i18n layer. It's structured so it's
 * trivial to swap in a real backend later (e.g. fetch translations from an
 * API, or replace the dictionary with files loaded per-locale) without
 * touching any component that calls `t()`.
 *
 * To add a new string: add the key once under `en`, then again under `ta`.
 * To add a new language: add a new top-level key to `translations` and to
 * `LANGUAGES` below — every screen picks it up automatically.
 */

export type LanguageCode = 'en' | 'ta';

export const LANGUAGES: { code: LanguageCode; label: string; nativeLabel: string }[] = [
  { code: 'en', label: 'English', nativeLabel: 'English' },
  { code: 'ta', label: 'Tamil', nativeLabel: 'தமிழ்' },
];

const translations = {
  en: {
    // Profile / nav
    myAccount: 'My Account',
    shopping: 'Shopping',
    more: 'More',
    myAddresses: 'My Addresses',
    paymentMethods: 'Payment Methods',
    myMeasurements: 'My Measurements',
    myOrders: 'My Orders',
    referEarn: 'Refer & Earn',
    catterflyPlus: 'Catterfly Plus',
    catterflyPlusMember: 'Catterfly Plus Member',
    aboutUs: 'About Us',
    settings: 'Settings',
    helpSupport: 'Help & Support',
    logout: 'Logout',

    // Settings page
    settingsSubtitle: 'Tailor your experience',
    language: 'Language',
    languageDescription: 'Choose the language you\u2019d like Catterfly to speak with you in.',
    languageSaved: 'Saved',
    notifications: 'Notifications',
    pushNotifications: 'Push Notifications',
    pushNotificationsDesc: 'Order updates, offers & drops',
    emailUpdates: 'Email Updates',
    emailUpdatesDesc: 'News and styling tips',
    privacy: 'Privacy & Security',
    changePassword: 'Change Password',
    privacySettings: 'Privacy Settings',
    account: 'Account',
    deleteAccount: 'Delete Account',
    appVersion: 'App Version',

    // Change Password page
    changePasswordSubtitle: 'Choose a strong, unique password to keep your account secure.',
    currentPasswordLabel: 'Current Password',
    currentPasswordPlaceholder: 'Enter current password',
    newPasswordLabel: 'New Password',
    newPasswordPlaceholder: 'Enter new password',
    confirmPasswordLabel: 'Confirm New Password',
    confirmPasswordPlaceholder: 'Re-enter new password',
    passwordRulesHint: 'Use at least 8 characters, with a mix of upper & lower case letters, a number, and a symbol.',
    passwordStrengthWeak: 'Weak password',
    passwordStrengthMedium: 'Medium strength',
    passwordStrengthStrong: 'Strong password',
    passwordTooShortError: 'Password must be at least 8 characters.',
    passwordMismatchError: 'New password and confirmation do not match.',
    logoutOtherDevices: 'Log out of other devices',
    logoutOtherDevicesDesc: 'Sign out everywhere else after changing your password',
    updatePasswordButton: 'Update Password',
    passwordUpdated: 'Password updated successfully',

    // Privacy Settings page
    privacySettingsSubtitle: 'Control what you share with Catterfly and who can see it.',
    profileVisibility: 'Profile Visibility',
    profileVisibilityDesc: 'Show your name & photo to assigned tailors',
    measurementDataVisibility: 'Measurement Data',
    measurementDataVisibilityDesc: 'Let tailors view your saved measurements',
    dataSharing: 'Personalization',
    dataSharingDesc: 'Use my activity for AI design recommendations',
    marketingCommunication: 'Marketing Communications',
    marketingCommunicationDesc: 'Receive promotional messages & offers',
    downloadMyData: 'Download My Data',
    downloadMyDataDesc: 'Get a copy of the information we hold about you',
    downloadRequested: "We'll email your data within 48 hours",
    privacyPolicyPrompt: 'For more details, read our',

    // Splash
    splashTagline: 'AI-Powered · Personalized Premium Tailoring',

    // Login
    loginWelcome: 'Welcome',
    loginSignInSubtitle: 'Sign in to continue to your account',
    loginNamePlaceholder: 'Your Name',
    loginMobilePlaceholder: 'Mobile Number',
    loginErrorName: 'Please enter your name',
    loginErrorMobile: 'Please enter a valid 10-digit mobile number',
    loginSendingOtp: 'Sending OTP...',
    loginContinueOtp: 'Continue with OTP',
    loginOrContinueWith: 'or continue with',
    loginContinueGoogle: 'Continue with Google',
    loginTermsPrefix: 'By continuing, you agree to our',
    loginAgreePrefix: 'I have read and agree to the',
    loginAnd: 'and the',
    loginErrorAgree: 'Please tick the box to agree to the Terms and Privacy Policy',
    loginOptionalNote: 'Photo use for AI development or promotion is separate and optional. You choose it later in the Privacy Centre.',
    loginTerms: 'Terms',
    loginPrivacyPolicy: 'Privacy Policy',
    loginTagline: 'Transform Into Confidence',

    // OTP Verify
    otpBackAria: 'Back',
    otpVerifyTitle: 'Verify OTP',
    otpEnterCode: 'Enter Verification Code',
    otpSubtitle: 'Enter the OTP sent to your mobile number',
    otpPlaceholder: 'OTP',
    otpError: 'Invalid OTP',
    otpVerifyButton: 'Verify & Continue',

    // Home
    homeHello: 'Hello',
    homeHeading: 'What are we creating today?',
    homeYourStyle: 'Your Style, Our Stitch',
    homeMadeForYou: 'Made for You',
    homeExploreDesigns: 'Explore Designs',
    homeSearchPlaceholder: 'Search blouse, kurti, bridal...',
    homeRecommended: 'Recommended for You',
    homeViewAll: 'View All',
    homeBridalCollection: 'Bridal Collection',
    homeBridalHeading: 'Made for your special day',
    homeExploreNow: 'Explore Now',
    qaNewOrder: 'New Order',
    qaMeasurements: 'Measurements',
    qaOffers: 'Offers',

    // Bottom nav
    navHome: 'Home',
    navDesigns: 'Designs',
    navOrders: 'Orders',

    // Side drawer
    drawerMyProfile: 'My Profile',
    drawerUploadReference: 'Upload Reference Design',
    drawerVirtualFitCheck: 'Virtual Fit Check',
    drawerService: 'Service',
    drawerBookAppointment: 'Book Appointment',
    drawerGuest: 'Guest',
    drawerStudioName: 'Catterfly Studio',
    drawerStudioAddressLine1: '13, Fourth Street, Anbu Nagar Extension,',
    drawerStudioAddressLine2: 'Sathuvachari, Vellore - 9',

    // About
    aboutDescription: 'Catterfly is a premium, AI-powered personalised fashion and tailoring studio built for the women of Madurai. From doorstep measurements to verified women tailors, every stitch is made to help you transform into confidence.',
    aboutFeature1Title: 'Verified Women Tailors',
    aboutFeature1Sub: 'Skilled, trusted, empowered',
    aboutFeature2Title: 'On-Time Delivery',
    aboutFeature2Sub: 'Tracked every step, in real-time',
    aboutFeature3Title: 'Secure Payments',
    aboutFeature3Sub: '100% safe, multiple options',
    aboutFeature4Title: 'Referral Rewards',
    aboutFeature4Sub: 'Refer friends & earn',

    // Saved measurements
    savedMeasurementsUpdatedOn: 'Updated on',
    savedMeasurementsEmpty: 'No saved measurements yet.',
    savedMeasurementsAddNew: 'Add New Measurement',

    // Orders
    ordersEmpty: 'No orders yet. Start with a design you love.',
    ordersPlacedOn: 'Placed',

    // Offers
    offersTitle: 'Offers & Rewards',
    offersFlat10: 'Flat 10% OFF',
    offersFirstOrder: 'on your first order · Code WELCOME10',
    offersAvailable: 'Available Offers',
    offersApplied: 'Applied',
    offersApply: 'Apply',
    offersCode: 'Code',

    // Notifications
    notificationsTitle: 'Messages',
    notificationsMarkAllRead: 'Mark all as read',
    notifPaymentPendingTitle: 'Payment pending',
    notifPaymentPendingBody: 'Your order #{id} ({design}) is ready. Pay ₹{amount} to start stitching.',
    notifPaymentReceivedTitle: 'Payment received',
    notifPaymentReceivedBody: '₹{amount} paid for order #{id}. We will start work on your outfit.',
    notifShippedTitle: 'Order shipped',
    notifShippedBody: 'Your Designer Blouse is out for delivery.',
    notifOfferTitle: 'Flat 10% OFF',
    notifOfferBody: 'Use code CAT10 on your next order.',
    notifMeasureConfirmedTitle: 'Measurement confirmed',
    notifMeasureConfirmedBody: 'Your doorstep appointment is booked for {date}.',
    notifVideoBookedTitle: 'Video call booked',
    notifVideoBookedBody: 'Your virtual fit check is confirmed for {date}, {slot}.',
    notifMeasureBookedTitle: 'Measurement appointment booked',
    notifApptRequestedTitle: 'Appointment request sent',
    notifApptRequestedBody: "We're checking your address for {date}, {slot}. We'll let you know once it's approved.",
    notifApptApprovedTitle: 'Appointment confirmed',
    notifApptRejectedTitle: 'Appointment not accepted',
    notifApptRejectedBody: "We couldn't accept your appointment for {date}, {slot}. Your fee will be refunded.",
    notifDoorstepBookedBody: 'Your doorstep measurement is confirmed for {date}, {slot}.',
    notifJustNow: 'Just now',
    notifHoursAgo: '{n}h ago',
    notifDaysAgo: '{n}d ago',

    // Serviceability
    serviceabilityTitle: 'Check Availability',
    serviceabilityOrdering: 'Ordering:',
    serviceabilityHeading: 'Is Catterfly in your area?',
    serviceabilitySubheading: 'We currently serve the Madurai region',
    serviceabilityPincodeLabel: 'Delivery Pincode',
    serviceabilityPincodePlaceholder: 'e.g. 625020',
    serviceabilityChecking: 'Checking serviceability…',
    serviceabilityServiceable: 'Serviceable in your area',
    serviceabilityUnserviceable: "Not yet serviceable — we're expanding soon",
    serviceabilityContinue: 'Continue',

    // AI Recommend
    aiRecommendTitle: 'AI Recommends',
    aiRecommendSubtitle: 'Designs picked just for you',
    aiRecommendBasedOn: 'Based on your style & preferences',
    aiRecommendMoreLikeThis: 'More like this',
    aiRecommendRefresh: 'Refresh',
    aiRecommendViewCollection: 'View Collection',

    // Subscription
    subscriptionTagline: 'Elevated tailoring, made effortless',
    subscriptionRenews: 'Renews on',
    perkFreeMeasurement: 'Free doorstep measurement, always',
    perkPriorityTailoring: 'Priority tailoring — 30% faster turnaround',
    perkEarlyAccess: 'Early access to bridal collections',
    perkFreeAlterations: '2 free alterations every year',
    perkStyleConsultant: 'Dedicated style consultant',
    subscriptionAnnualMembership: 'Annual Membership',
    subscriptionBilledYearly: 'Billed once a year',
    subscriptionCancel: 'Cancel Membership',
    subscriptionJoin: 'Join Catterfly Plus',

    // Order tracking
    orderTrackingTitle: 'Order Tracking',
    orderTrackingOrderId: 'Order ID',
    orderTrackingInProgress: 'In progress',
    orderTrackingExpectedDelivery: 'Expected Delivery:',
    orderTrackingDefaultDelivery: 'Within 6-8 days',
    orderTrackingSimulate: 'Simulate Next Update',
    orderTrackingConfirmDelivery: 'Confirm Delivery',

    // Delivery confirmation
    deliveryThankYou: 'Thank you',
    deliveryFeedbackHelps: 'Your feedback helps us stitch better, every time.',
    deliveryBackToOrders: 'Back to Orders',
    deliveryConfirmationTitle: 'Delivery Confirmation',
    deliveryOrderHash: 'Order #',
    deliveryEnterOtp: 'Enter Delivery OTP',
    deliveryOtpInstruction: 'Ask the delivery partner for the 4-digit code to confirm receipt.',
    deliveryVerify: 'Verify Delivery',
    deliveryHowWasExperience: 'How was your experience?',
    deliveryFeedbackPlaceholder: 'Tell us more (optional)',
    deliverySubmitFeedback: 'Submit Feedback',

    // Addresses
    addressesDefault: 'Default',
    addressesSetDefault: 'Set as default',
    addressesRemove: 'Remove',
    addressesLabelPlaceholder: 'Label (e.g. Home)',
    addressesLine1Placeholder: 'Address line',
    addressesPincodePlaceholder: 'Pincode',
    addressesCancel: 'Cancel',
    addressesSave: 'Save',
    addressesAddNew: 'Add New Address',

    // Design detail
    designDetailTitle: 'Design Details',
    designDetailAiRecommended: 'AI Recommended',
    designDetailTrending: 'Trending',
    designDetailDescription: 'Hand-finished by our verified women tailors, custom-fit to your measurements with premium fabric and detailing. Every piece is tailored just for you — from first stitch to final fitting.',
    designDetailOrderThis: 'Order This Design',
    addToCart: 'Add to Cart',
    addedToCart: 'Added to cart',
    linkCopied: 'Link copied to clipboard',
    shareFailed: 'Unable to share right now',

    // Cart page
    cartTitle: 'My Cart',
    cartEmpty: 'Your cart is empty.',
    cartOrderThis: 'Order This',
    cartPreview: 'Your design preview',
    cartYourChoices: 'Your choices',
    cartTapToView: 'Tap to view design',
    cartClose: 'Close',
    cartSubtotal: 'Subtotal',

    // Wishlist page
    wishlistTitle: 'My Wishlist',
    wishlistEmpty: 'You haven\u2019t saved anything yet.',

    // Self measurement
    selfMeasurementTitle: 'Self Measurement',
    selfMeasurementStep: 'Step',
    selfMeasurementOf: 'of',
    selfMeasurementBack: 'Back',
    selfMeasurementNext: 'Next',
    selfMeasurementSave: 'Save Measurements',
    fieldBust: 'Bust (in)',
    fieldBustHint: 'Wrap the tape around the fullest part of your bust, keeping it level across your back',
    fieldBustShort: 'Bust',
    fieldWaist: 'Waist (in)',
    fieldWaistHint: 'Measure around your natural waistline, just above your belly button',
    fieldWaistShort: 'Waist',
    fieldHip: 'Hip (in)',
    fieldHipHint: 'Measure around the fullest part of your hips, about 8" below your waist',
    fieldHipShort: 'Hip',
    fieldShoulder: 'Shoulder (in)',
    fieldShoulderHint: 'Measure straight across your back from one shoulder tip to the other',
    fieldShoulderShort: 'Shoulder',
    fieldSleeve: 'Sleeve Length (in)',
    fieldSleeveHint: 'Measure from the shoulder tip down to your desired sleeve end',
    fieldSleeveShort: 'Sleeve',
    fieldNeck: 'Neck (in)',
    fieldNeckHint: 'Wrap the tape around the base of your neck, where a collar would sit',
    fieldNeckShort: 'Neck',
    fieldArmhole: 'Armhole (in)',
    fieldArmholeHint: 'Measure around your armpit, from the shoulder seam under the arm and back up',
    fieldArmholeShort: 'Armhole',
    fieldLength: 'Length (in)',
    fieldLengthHint: 'Measure from the shoulder point straight down to where you want the garment to end',
    fieldLengthShort: 'Length',

    // Self measurement guide & size chart
    selfMeasurementGuideTitle: 'How to measure yourself',
    selfMeasurementGuideDesc: 'Use a soft measuring tape and keep it snug, not tight. Follow the highlighted line for each step.',
    selfMeasurementViewSizeChart: 'View standard size chart',
    sizeChartTitle: 'Standard Size Chart',
    sizeChartSubtitle: 'Compare your measurements to typical sizes (in inches) as a quick reference.',
    sizeChartSize: 'Size',
    sizeChartBust: 'Bust',
    sizeChartWaist: 'Waist',
    sizeChartHip: 'Hip',
    sizeChartNote: 'Sizes vary slightly by design. For the best fit, always go with your own measurements above.',
    sizeChartClose: 'Close',

    // Video call assistance (self-measurement help)
    selfMeasurementVideoCallTitle: 'Need help measuring?',
    selfMeasurementVideoCallDesc: 'Book a free video call and our expert will guide you through it live.',
    selfMeasurementVideoCallCta: 'Book Video Call',

    // Measurement choice
    measurementChoiceTitle: 'Measurement',
    measurementChoiceQuestion: 'How would you like to provide measurements?',
    optionMeasureHome: 'Measure at Home',
    optionMeasureHomeDesc: 'Use our step-by-step guide',
    optionUploadMeasurements: 'Upload Measurements',
    optionUploadMeasurementsDesc: 'Upload from your notes / images',
    optionBookMeasurement: 'Book Measurement',
    optionBookMeasurementDesc: 'Our representative will visit you',
    optionVideoCallAssist: 'Video Call Assistance',
    optionVideoCallAssistDesc: 'Get guided live by our expert over video',
    measurementChoiceSaved: 'Saved Measurements',

    // Referral
    referralGiveGet: 'Give ₹200, Get ₹200',
    referralInviteSubtitle: 'Invite friends to Catterfly and earn together',
    referralCopied: 'Copied',
    referralCopy: 'Copy',
    referralFriendsInvited: 'Friends Invited',
    referralRewardsEarned: 'Rewards Earned',
    referralFriendNamePlaceholder: "Friend's name",
    referralInviteButton: 'Invite',
    referralHistory: 'Referral History',

    // Order review
    orderReviewTitle: 'Order Review',
    orderReviewNoDesign: 'No design selected yet.',
    orderReviewBrowseDesigns: 'Browse Designs',
    orderReviewMeasurementBooked: 'Doorstep Measurement Booked',
    orderReviewMeasurementPending: 'Measurement pending',
    orderReviewEstDelivery: 'Estimated delivery in 6-8 days',
    orderReviewItemTotal: 'Item Total',
    orderReviewStitchingDelivery: 'Stitching & Delivery',
    orderReviewIncluded: 'Included',
    orderReviewTotal: 'Total',
    orderReviewProceedCheckout: 'Proceed to Checkout',

    // Checkout
    checkoutTitle: 'Secure Checkout',
    checkoutPaymentMethods: 'Payment Methods',
    methodUpi: 'UPI',
    methodCard: 'Credit / Debit Card',
    methodNetBanking: 'Net Banking',
    methodWallets: 'Wallets',
    checkoutPromoCode: 'Promo Code',
    checkoutEnterCode: 'Enter code',
    checkoutDiscount: 'Discount',
    checkoutTotalAmount: 'Total Amount',
    checkoutProcessing: 'Processing…',
    checkoutPaySecurely: 'Pay Securely',

    // Designs
    designsTitle: 'Designs',
    designsSearchPlaceholder: 'Search for designs, styles...',
    designsForYou: 'For You',
    designsNoMatch: 'No designs match your search.',
    customFullyCustom: 'FULLY CUSTOM',
    customKurtiTitle: 'Custom Kurti',
    customKurtiDesc: 'Fabric, pattern, neck, back, sleeve & pant — styled entirely by you, generated on a mannequin before you order.',
    customBlouseTitle: 'Custom Blouse',
    customBlouseDesc: 'Aari, Maggam, Zardosi, Mirror & more — each work matched to the fabric that carries it best.',
    startCustomizing: 'Start Customizing',

    // Color filter (Designs page + fabric step)
    filterColorTitle: 'Filter by Color',
    filterColorSubtitle: 'Select one or more colors to narrow your results.',
    filterFabricColorTitle: 'Filter Fabric by Color',
    filterClearAll: 'Clear All',
    filterApply: 'Show Results',
    fabricNoColorMatch: 'No fabrics match the selected filters.',
    filterTabColor: 'Colour',
    filterTabFabric: 'Fabric',

    // Design upload
    designUploadTitle: 'Design Reference',
    designUploadCuratedBy: 'Curated by Catterfly',
    designUploadIntroPart1: 'Upload a photo of a design you love — from Pinterest, a magazine, or your own idea — and our AI will match it to the closest',
    designUploadIntroHighlight: 'Catterfly style',
    designUploadAddPhoto: 'Add a photo',
    designUploadCamera: 'Camera',
    designUploadGallery: 'Gallery',
    designUploadPhotoSingular: 'photo',
    designUploadPhotoPlural: 'photos',
    designUploadAdded: 'added',
    designUploadReadyForAnalysis: 'Ready for analysis',
    designUploadAnalyzing: 'Analyzing your style…',
    designUploadRunAnalysis: 'Run AI Style Analysis',
    designUploadAiStyleAnalysis: 'AI Style Analysis',

    // Book measurement
    bookMeasurementTitle: 'Book Measurement',
    bookMeasurementHeading: "Let's schedule your fitting",
    bookMeasurementSubheading: 'A representative will visit you at your doorstep to take precise measurements.',
    bookMeasurementDeliveryAddress: 'Visit Address',
    bookMeasurementClientName: 'Client Name',
    bookMeasurementNamePlaceholder: 'Enter full name',
    bookMeasurementNameError: 'Please enter a valid name',
    bookMeasurementSelectDate: 'Select Date',
    bookMeasurementSelectTimeSlot: 'Select Time Slot',
    bookMeasurementDeliveryPincode: 'Delivery Pincode',
    bookMeasurementServiceable: 'Serviceable',
    bookMeasurementAppointmentSummary: 'Appointment Summary',
    bookMeasurementClient: 'Client',
    bookMeasurementDate: 'Date',
    bookMeasurementTime: 'Time',
    bookMeasurementConfirm: 'Confirm Appointment',

    // Video call assistance (booking page)
    videoCallTitle: 'Video Call Assistance',
    videoCallHeading: "Let's get you measured, together",
    videoCallSubheading: 'Book a live video call and our expert will walk you through every measurement step by step',
    videoCallClientName: 'Your Name',
    videoCallNamePlaceholder: 'Enter full name',
    videoCallNameError: 'Please enter a valid name',
    videoCallContactNumber: 'Contact Number',
    videoCallContactPlaceholder: 'Enter 10-digit mobile number',
    videoCallContactError: 'Please enter a valid 10-digit number',
    videoCallSelectDate: 'Select Date',
    videoCallSelectTimeSlot: 'Select Time Slot',
    videoCallHowItWorks: 'How it works',
    videoCallStep1: 'Pick a date and time that suits you',
    videoCallStep2: "We'll send a video call link to your number",
    videoCallStep3: 'Our expert measures you live, step by step',
    videoCallAppointmentSummary: 'Call Summary',
    videoCallClient: 'Name',
    videoCallContact: 'Contact',
    videoCallDate: 'Date',
    videoCallTime: 'Time',
    videoCallConfirm: 'Confirm Video Call',
    videoCallDoneTitle: 'Video Call Booked',
    videoCallDoneDesc: "We'll send the call link to your number shortly before your slot.",
    videoCallBackToMeasurements: 'Back to measurements',
    videoCallYourAppointments: 'Your Appointments',
    videoCallEditAppointment: 'Edit Appointment',
    videoCallSaveChanges: 'Save Changes',
    videoCallDeleteConfirm: 'Are you sure you want to delete this appointment? This cannot be undone.',
    backToHome: 'Back to Home',
    cancel: 'Cancel',
    delete: 'Delete',

    // Profile
    profileEditProfile: 'Edit Profile',
    profileYourDetails: 'Your details, your style',
    profileName: 'Name',
    profileNamePlaceholder: 'Your name',
    profileSaveChanges: 'Save Changes',
    profileChange: 'Change',

    // Custom Kurti flow
    kurtiReviewTitle: 'Review Your Design',
    kurtiMeasurementsTitle: 'Measurements',
    kurtiEditPrefix: 'Edit:',
    kurtiMeasureIntro: "Kurtis are made to fit — tell us how you'd like to share your measurements.",
    kurtiConfirmContinue: 'Confirm & Continue',
    kurtiSelectHowMeasure: 'Select how to measure',
    kurtiConfirmPrefix: 'Confirm',
    kurtiSelectOption: 'Select an option to continue',
    kurtiAiPreview: 'AI-GENERATED PREVIEW',
    kurtiCatalogFallback: 'CATALOGUE PREVIEW',
    kurtiAiFallbackNotice:
      "We couldn't reach the AI image generator, so we're showing a close catalogue reference instead. Try Regenerate again in a moment.",
    kurtiRegenerate: 'Regenerate',
    customOrderThis: 'Order This Design',
    customAddToCart: 'Add to Cart',
    customInCartView: 'Added to Cart · View Cart',
    kurtiBackToCustomKurti: 'Back to Custom Kurti',
    kurtiDraping: 'Draping your look on the mannequin…',
    kurtiGenerateLook: 'Generate My Look',
    kurtiViewFront: 'Front',
    kurtiViewBack: 'Back',
    kurtiViewSide: 'Side',
    kurtiGeneratingMore: 'Generating more angles…',
    kurtiDownload: 'Download',
    kurtiDownloadAll: 'Download all 3 views',
    kurtiShare: 'Share',
    kurtiSharing: 'Sharing…',
    kurtiShared: 'Shared!',
    kurtiShareText: 'Check out my custom design on Catterfly —',
    kurtiShareFallbackNotice: "Sharing isn't supported on this browser, so we've downloaded the image instead — you can send it from your files.",

    // Custom Blouse flow
    blouseChooseWork: 'Choose Your Work',
    blouseChooseFabric: 'Choose Your Fabric',
    blouseReview: 'Review Your Blouse',
    blouseTapPhoto: 'Tap a photo to browse angles. Tap "Select This Work" to choose that style.',
    blouseSelected: 'Selected',
    blouseSelectThisWork: 'Select This Work',
    blouseSelectWorkStyle: 'Select a work style to continue',
    blouseFabricsSuited: 'Fabrics best suited to',
    blouseSelectFabric: 'Select a fabric to continue',
    blouseMeasureIntro: "Blouses are made to fit — tell us how you'd like to share your measurements.",
    blouseBackToCustomBlouse: 'Back to Custom Blouse',
    blouseWorkType: 'Work Type',
    blouseFabric: 'Fabric',
  },
  ta: {
    // Profile / nav
    myAccount: 'எனது கணக்கு',
    shopping: 'ஷாப்பிங்',
    more: 'மேலும்',
    myAddresses: 'எனது முகவரிகள்',
    paymentMethods: 'கட்டண முறைகள்',
    myMeasurements: 'எனது அளவுகள்',
    myOrders: 'எனது ஆர்டர்கள்',
    referEarn: 'பரிந்துரைத்து சம்பாதிக்கவும்',
    catterflyPlus: 'கேட்டர்ஃப்ளை பிளஸ்',
    catterflyPlusMember: 'கேட்டர்ஃப்ளை பிளஸ் உறுப்பினர்',
    aboutUs: 'எங்களை பற்றி',
    settings: 'அமைப்புகள்',
    helpSupport: 'உதவி & ஆதரவு',
    logout: 'வெளியேறு',

    // Settings page
    settingsSubtitle: 'உங்கள் அனுபவத்தை தனிப்பயனாக்கவும்',
    language: 'மொழி',
    languageDescription: 'கேட்டர்ஃப்ளை உங்களுடன் பேச விரும்பும் மொழியை தேர்வுசெய்யவும்.',
    languageSaved: 'சேமிக்கப்பட்டது',
    notifications: 'அறிவிப்புகள்',
    pushNotifications: 'புஷ் அறிவிப்புகள்',
    pushNotificationsDesc: 'ஆர்டர் புதுப்பிப்புகள், சலுகைகள் & புதிய வரவுகள்',
    emailUpdates: 'மின்னஞ்சல் புதுப்பிப்புகள்',
    emailUpdatesDesc: 'செய்திகள் மற்றும் ஸ்டைலிங் குறிப்புகள்',
    privacy: 'தனியுரிமை & பாதுகாப்பு',
    changePassword: 'கடவுச்சொல்லை மாற்றவும்',
    privacySettings: 'தனியுரிமை அமைப்புகள்',
    account: 'கணக்கு',
    deleteAccount: 'கணக்கை நீக்கவும்',
    appVersion: 'ஆப் பதிப்பு',

    // Change Password page
    changePasswordSubtitle: 'உங்கள் கணக்கைப் பாதுகாக்க வலிமையான, தனித்துவமான கடவுச்சொல்லைத் தேர்ந்தெடுக்கவும்.',
    currentPasswordLabel: 'தற்போதைய கடவுச்சொல்',
    currentPasswordPlaceholder: 'தற்போதைய கடவுச்சொல்லை உள்ளிடவும்',
    newPasswordLabel: 'புதிய கடவுச்சொல்',
    newPasswordPlaceholder: 'புதிய கடவுச்சொல்லை உள்ளிடவும்',
    confirmPasswordLabel: 'புதிய கடவுச்சொல்லை உறுதிப்படுத்தவும்',
    confirmPasswordPlaceholder: 'புதிய கடவுச்சொல்லை மீண்டும் உள்ளிடவும்',
    passwordRulesHint: 'குறைந்தது 8 எழுத்துகள், பெரிய & சிறிய எழுத்துகள், ஒரு எண் மற்றும் ஒரு சின்னத்துடன் பயன்படுத்தவும்.',
    passwordStrengthWeak: 'பலவீனமான கடவுச்சொல்',
    passwordStrengthMedium: 'நடுத்தர வலிமை',
    passwordStrengthStrong: 'வலிமையான கடவுச்சொல்',
    passwordTooShortError: 'கடவுச்சொல் குறைந்தது 8 எழுத்துகள் இருக்க வேண்டும்.',
    passwordMismatchError: 'புதிய கடவுச்சொல்லும் உறுதிப்படுத்தலும் பொருந்தவில்லை.',
    logoutOtherDevices: 'மற்ற சாதனங்களில் இருந்து வெளியேறவும்',
    logoutOtherDevicesDesc: 'கடவுச்சொல்லை மாற்றிய பிறகு மற்ற இடங்களில் இருந்து வெளியேறவும்',
    updatePasswordButton: 'கடவுச்சொல்லை புதுப்பிக்கவும்',
    passwordUpdated: 'கடவுச்சொல் வெற்றிகரமாக புதுப்பிக்கப்பட்டது',

    // Privacy Settings page
    privacySettingsSubtitle: 'கேட்டர்ஃப்ளையுடன் நீங்கள் பகிர்வதையும், அதை யார் பார்க்கலாம் என்பதையும் கட்டுப்படுத்தவும்.',
    profileVisibility: 'சுயவிவர தெரிவுநிலை',
    profileVisibilityDesc: 'ஒதுக்கப்பட்ட தையல்காரர்களுக்கு உங்கள் பெயர் & புகைப்படத்தைக் காட்டவும்',
    measurementDataVisibility: 'அளவீட்டு தரவு',
    measurementDataVisibilityDesc: 'தையல்காரர்கள் உங்கள் சேமிக்கப்பட்ட அளவுகளை பார்க்க அனுமதிக்கவும்',
    dataSharing: 'தனிப்பயனாக்கம்',
    dataSharingDesc: 'AI டிசைன் பரிந்துரைகளுக்காக எனது செயல்பாட்டைப் பயன்படுத்தவும்',
    marketingCommunication: 'மார்க்கெட்டிங் தகவல்தொடர்பு',
    marketingCommunicationDesc: 'விளம்பர செய்திகள் & சலுகைகளைப் பெறவும்',
    downloadMyData: 'எனது தரவை பதிவிறக்கவும்',
    downloadMyDataDesc: 'உங்களைப் பற்றி நாங்கள் வைத்திருக்கும் தகவலின் நகலைப் பெறவும்',
    downloadRequested: '48 மணி நேரத்திற்குள் உங்கள் தரவை மின்னஞ்சல் செய்வோம்',
    privacyPolicyPrompt: 'மேலும் விவரங்களுக்கு, எங்கள்',

    // Splash
    splashTagline: 'AI-இயங்கும் · தனிப்பயனாக்கப்பட்ட பிரீமியம் தையல்',

    // Login
    loginWelcome: 'வரவேற்கிறோம்',
    loginSignInSubtitle: 'உங்கள் கணக்கைத் தொடர உள்நுழையவும்',
    loginNamePlaceholder: 'உங்கள் பெயர்',
    loginMobilePlaceholder: 'மொபைல் எண்',
    loginErrorName: 'உங்கள் பெயரை உள்ளிடவும்',
    loginErrorMobile: 'சரியான 10-இலக்க மொபைல் எண்ணை உள்ளிடவும்',
    loginSendingOtp: 'OTP அனுப்புகிறது...',
    loginContinueOtp: 'OTP மூலம் தொடரவும்',
    loginOrContinueWith: 'அல்லது இதன் மூலம் தொடரவும்',
    loginContinueGoogle: 'Google மூலம் தொடரவும்',
    loginTermsPrefix: 'தொடர்வதன் மூலம், நீங்கள் எங்கள்',
    loginAgreePrefix: 'நான் படித்து ஒப்புக்கொள்கிறேன்:',
    loginAnd: 'மற்றும்',
    loginErrorAgree: 'விதிமுறைகள் மற்றும் தனியுரிமைக் கொள்கையை ஏற்க பெட்டியைத் தேர்வு செய்யவும்',
    loginOptionalNote: 'AI மேம்பாடு அல்லது விளம்பரத்திற்கான புகைப்பட பயன்பாடு தனியானது, விருப்பத்திற்குரியது. அதை பின்னர் தனியுரிமை மையத்தில் தேர்வு செய்யலாம்.',
    loginTerms: 'விதிமுறைகள்',
    loginPrivacyPolicy: 'தனியுரிமைக் கொள்கையை',
    loginTagline: 'நம்பிக்கையாக மாறுங்கள்',

    // OTP Verify
    otpBackAria: 'பின்னால்',
    otpVerifyTitle: 'OTP சரிபார்க்கவும்',
    otpEnterCode: 'சரிபார்ப்புக் குறியீட்டை உள்ளிடவும்',
    otpSubtitle: 'உங்கள் மொபைல் எண்ணுக்கு அனுப்பப்பட்ட OTP-ஐ உள்ளிடவும்',
    otpPlaceholder: 'OTP',
    otpError: 'தவறான OTP',
    otpVerifyButton: 'சரிபார்த்து தொடரவும்',

    // Home
    homeHello: 'வணக்கம்',
    homeHeading: 'இன்று என்ன உருவாக்கலாம்?',
    homeYourStyle: 'உங்கள் ஸ்டைல், எங்கள் தையல்',
    homeMadeForYou: 'உங்களுக்காக செய்யப்பட்டது',
    homeExploreDesigns: 'டிசைன்களை பார்வையிடவும்',
    homeSearchPlaceholder: 'பிளவுஸ், குர்த்தி, பிரைடல்... தேடவும்',
    homeRecommended: 'உங்களுக்காக பரிந்துரைக்கப்பட்டவை',
    homeViewAll: 'அனைத்தையும் காண',
    homeBridalCollection: 'பிரைடல் தொகுப்பு',
    homeBridalHeading: 'உங்கள் சிறப்பு நாளுக்காக செய்யப்பட்டது',
    homeExploreNow: 'இப்போது பார்வையிடவும்',
    qaNewOrder: 'புதிய ஆர்டர்',
    qaMeasurements: 'அளவுகள்',
    qaOffers: 'சலுகைகள்',

    // Bottom nav
    navHome: 'முகப்பு',
    navDesigns: 'டிசைன்கள்',
    navOrders: 'ஆர்டர்கள்',

    // Side drawer
    drawerMyProfile: 'எனது சுயவிவரம்',
    drawerUploadReference: 'குறிப்பு டிசைனை பதிவேற்றவும்',
    drawerVirtualFitCheck: 'விர்ச்சுவல் ஃபிட் செக்',
    drawerService: 'சேவை',
    drawerBookAppointment: 'சந்திப்பை பதிவு செய்யவும்',
    drawerGuest: 'விருந்தினர்',
    drawerStudioName: 'கேட்டர்ஃப்ளை ஸ்டூடியோ',
    drawerStudioAddressLine1: '13, நான்காம் தெரு, அன்பு நகர் விரிவாக்கம்,',
    drawerStudioAddressLine2: 'சத்துவாச்சாரி, வேலூர் - 9',

    // About
    aboutDescription: 'கேட்டர்ஃப்ளை மதுரையின் பெண்களுக்காக உருவாக்கப்பட்ட ஒரு பிரீமியம், AI-இயங்கும் தனிப்பயனாக்கப்பட்ட ஃபேஷன் மற்றும் தையல் ஸ்டூடியோ ஆகும். வீட்டு வாசல் அளவீடுகள் முதல் சரிபார்க்கப்பட்ட பெண் தையல்காரர்கள் வரை, ஒவ்வொரு தையலும் நீங்கள் நம்பிக்கையாக மாற உதவும் வகையில் செய்யப்படுகிறது.',
    aboutFeature1Title: 'சரிபார்க்கப்பட்ட பெண் தையல்காரர்கள்',
    aboutFeature1Sub: 'திறமையான, நம்பகமான, அதிகாரமளிக்கப்பட்ட',
    aboutFeature2Title: 'சரியான நேரத்தில் டெலிவரி',
    aboutFeature2Sub: 'ஒவ்வொரு அடியும் நிகழ்நேரத்தில் கண்காணிக்கப்படுகிறது',
    aboutFeature3Title: 'பாதுகாப்பான கட்டணங்கள்',
    aboutFeature3Sub: '100% பாதுகாப்பானது, பல விருப்பங்கள்',
    aboutFeature4Title: 'பரிந்துரை வெகுமதிகள்',
    aboutFeature4Sub: 'நண்பர்களை பரிந்துரைத்து சம்பாதிக்கவும்',

    // Saved measurements
    savedMeasurementsUpdatedOn: 'புதுப்பிக்கப்பட்டது',
    savedMeasurementsEmpty: 'இதுவரை சேமிக்கப்பட்ட அளவுகள் இல்லை.',
    savedMeasurementsAddNew: 'புதிய அளவை சேர்க்கவும்',

    // Orders
    ordersEmpty: 'இதுவரை ஆர்டர்கள் இல்லை. நீங்கள் விரும்பும் ஒரு டிசைனுடன் தொடங்குங்கள்.',
    ordersPlacedOn: 'வைக்கப்பட்டது',

    // Offers
    offersTitle: 'சலுகைகள் & வெகுமதிகள்',
    offersFlat10: 'நேரடியாக 10% தள்ளுபடி',
    offersFirstOrder: 'உங்கள் முதல் ஆர்டரில் · குறியீடு WELCOME10',
    offersAvailable: 'கிடைக்கும் சலுகைகள்',
    offersApplied: 'பயன்படுத்தப்பட்டது',
    offersApply: 'பயன்படுத்தவும்',
    offersCode: 'குறியீடு',

    // Notifications
    notificationsTitle: 'செய்திகள்',
    notificationsMarkAllRead: 'அனைத்தையும் படித்ததாக குறிக்கவும்',
    notifPaymentPendingTitle: 'பணம் செலுத்த வேண்டியுள்ளது',
    notifPaymentPendingBody: 'உங்கள் ஆர்டர் #{id} ({design}) தயாராக உள்ளது. தையல் தொடங்க ₹{amount} செலுத்தவும்.',
    notifPaymentReceivedTitle: 'பணம் பெறப்பட்டது',
    notifPaymentReceivedBody: 'ஆர்டர் #{id}-க்கு ₹{amount} செலுத்தப்பட்டது. உங்கள் ஆடையின் வேலையை நாங்கள் தொடங்குவோம்.',
    notifShippedTitle: 'ஆர்டர் அனுப்பப்பட்டது',
    notifShippedBody: 'உங்கள் டிசைனர் பிளவுஸ் டெலிவரிக்காக வந்துகொண்டிருக்கிறது.',
    notifOfferTitle: 'பிளாட் 10% தள்ளுபடி',
    notifOfferBody: 'உங்கள் அடுத்த ஆர்டரில் CAT10 குறியீட்டைப் பயன்படுத்துங்கள்.',
    notifMeasureConfirmedTitle: 'அளவீடு உறுதி செய்யப்பட்டது',
    notifMeasureConfirmedBody: 'உங்கள் வீட்டு வாசல் அப்பாயிண்ட்மெண்ட் {date} அன்று பதிவு செய்யப்பட்டுள்ளது.',
    notifVideoBookedTitle: 'வீடியோ அழைப்பு பதிவு செய்யப்பட்டது',
    notifVideoBookedBody: 'உங்கள் விர்ச்சுவல் ஃபிட் செக் {date}, {slot} அன்று உறுதி செய்யப்பட்டுள்ளது.',
    notifMeasureBookedTitle: 'அளவீட்டு அப்பாயிண்ட்மெண்ட் பதிவு செய்யப்பட்டது',
    notifApptRequestedTitle: 'சந்திப்புக் கோரிக்கை அனுப்பப்பட்டது',
    notifApptRequestedBody: '{date}, {slot} க்கான உங்கள் முகவரியை சரிபார்க்கிறோம். ஒப்புதல் கிடைத்ததும் தெரிவிப்போம்.',
    notifApptApprovedTitle: 'சந்திப்பு உறுதிசெய்யப்பட்டது',
    notifApptRejectedTitle: 'சந்திப்பு ஏற்கப்படவில்லை',
    notifApptRejectedBody: '{date}, {slot} க்கான உங்கள் சந்திப்பை ஏற்க இயலவில்லை. உங்கள் கட்டணம் திருப்பிச் செலுத்தப்படும்.',
    notifDoorstepBookedBody: 'உங்கள் வீட்டு வாசல் அளவீடு {date}, {slot} அன்று உறுதி செய்யப்பட்டுள்ளது.',
    notifJustNow: 'இப்போதுதான்',
    notifHoursAgo: '{n} மணி நேரத்துக்கு முன்',
    notifDaysAgo: '{n} நாளுக்கு முன்',

    // Serviceability
    serviceabilityTitle: 'கிடைக்கும் தன்மையை சரிபார்க்கவும்',
    serviceabilityOrdering: 'ஆர்டர் செய்கிறது:',
    serviceabilityHeading: 'கேட்டர்ஃப்ளை உங்கள் பகுதியில் உள்ளதா?',
    serviceabilitySubheading: 'நாங்கள் தற்போது மதுரை பகுதிக்கு சேவை செய்கிறோம்',
    serviceabilityPincodeLabel: 'டெலிவரி பின்கோடு',
    serviceabilityPincodePlaceholder: 'எ.கா. 625020',
    serviceabilityChecking: 'சேவை கிடைப்பதை சரிபார்க்கிறது…',
    serviceabilityServiceable: 'உங்கள் பகுதியில் சேவை கிடைக்கிறது',
    serviceabilityUnserviceable: 'இன்னும் சேவை இல்லை — விரைவில் விரிவாக்குகிறோம்',
    serviceabilityContinue: 'தொடரவும்',

    // AI Recommend
    aiRecommendTitle: 'AI பரிந்துரைகள்',
    aiRecommendSubtitle: 'உங்களுக்காகவே தேர்ந்தெடுக்கப்பட்ட டிசைன்கள்',
    aiRecommendBasedOn: 'உங்கள் ஸ்டைல் & விருப்பங்களின் அடிப்படையில்',
    aiRecommendMoreLikeThis: 'இது போன்ற மேலும்',
    aiRecommendRefresh: 'புதுப்பிக்கவும்',
    aiRecommendViewCollection: 'தொகுப்பை காண்க',

    // Subscription
    subscriptionTagline: 'மேம்பட்ட தையல், முயற்சியின்றி',
    subscriptionRenews: 'புதுப்பிக்கப்படும் தேதி',
    perkFreeMeasurement: 'எப்போதும் இலவச வீட்டு வாசல் அளவீடு',
    perkPriorityTailoring: 'முன்னுரிமை தையல் — 30% வேகமான டர்ன்அரவுண்ட்',
    perkEarlyAccess: 'பிரைடல் தொகுப்புகளுக்கு முந்தைய அணுகல்',
    perkFreeAlterations: 'ஆண்டுக்கு 2 இலவச மாற்றங்கள்',
    perkStyleConsultant: 'அர்ப்பணிப்புள்ள ஸ்டைல் ஆலோசகர்',
    subscriptionAnnualMembership: 'ஆண்டு உறுப்பினர் சேவை',
    subscriptionBilledYearly: 'ஆண்டுக்கு ஒருமுறை பில் செய்யப்படும்',
    subscriptionCancel: 'உறுப்பினர் சேவையை ரத்து செய்யவும்',
    subscriptionJoin: 'கேட்டர்ஃப்ளை பிளஸில் இணையவும்',

    // Order tracking
    orderTrackingTitle: 'ஆர்டர் கண்காணிப்பு',
    orderTrackingOrderId: 'ஆர்டர் ஐடி',
    orderTrackingInProgress: 'செயல்பாட்டில் உள்ளது',
    orderTrackingExpectedDelivery: 'எதிர்பார்க்கப்படும் டெலிவரி:',
    orderTrackingDefaultDelivery: '6-8 நாட்களில்',
    orderTrackingSimulate: 'அடுத்த புதுப்பிப்பை உருவகப்படுத்தவும்',
    orderTrackingConfirmDelivery: 'டெலிவரியை உறுதிப்படுத்தவும்',

    // Delivery confirmation
    deliveryThankYou: 'நன்றி, பிரியா!',
    deliveryFeedbackHelps: 'உங்கள் கருத்து ஒவ்வொரு முறையும் சிறப்பாக தைக்க உதவுகிறது.',
    deliveryBackToOrders: 'ஆர்டர்களுக்கு திரும்பு',
    deliveryConfirmationTitle: 'டெலிவரி உறுதிப்படுத்தல்',
    deliveryOrderHash: 'ஆர்டர் #',
    deliveryEnterOtp: 'டெலிவரி OTP-ஐ உள்ளிடவும்',
    deliveryOtpInstruction: 'பெறுதலை உறுதிப்படுத்த டெலிவரி பார்ட்னரிடம் 4-இலக்க குறியீட்டைக் கேளுங்கள்.',
    deliveryVerify: 'டெலிவரியை சரிபார்க்கவும்',
    deliveryHowWasExperience: 'உங்கள் அனுபவம் எப்படி இருந்தது?',
    deliveryFeedbackPlaceholder: 'மேலும் சொல்லுங்கள் (விருப்பத்தேர்வு)',
    deliverySubmitFeedback: 'கருத்தை சமர்ப்பிக்கவும்',

    // Addresses
    addressesDefault: 'இயல்புநிலை',
    addressesSetDefault: 'இயல்புநிலையாக அமைக்கவும்',
    addressesRemove: 'அகற்று',
    addressesLabelPlaceholder: 'லேபிள் (எ.கா. வீடு)',
    addressesLine1Placeholder: 'முகவரி வரி',
    addressesPincodePlaceholder: 'பின்கோடு',
    addressesCancel: 'ரத்து செய்',
    addressesSave: 'சேமி',
    addressesAddNew: 'புதிய முகவரியை சேர்க்கவும்',

    // Design detail
    designDetailTitle: 'டிசைன் விவரங்கள்',
    designDetailAiRecommended: 'AI பரிந்துரைத்தது',
    designDetailTrending: 'டிரெண்டிங்',
    designDetailDescription: 'எங்கள் சரிபார்க்கப்பட்ட பெண் தையல்காரர்களால் கையால் முடிக்கப்பட்டு, பிரீமியம் துணி மற்றும் அலங்காரத்துடன் உங்கள் அளவுகளுக்கு ஏற்ப தனிப்பயனாக்கப்பட்டது. ஒவ்வொரு பொருளும் முதல் தையல் முதல் இறுதி பொருத்தம் வரை உங்களுக்காக மட்டுமே தைக்கப்படுகிறது.',
    designDetailOrderThis: 'இந்த டிசைனை ஆர்டர் செய்யவும்',
    addToCart: 'கார்ட்டில் சேர்க்கவும்',
    addedToCart: 'கார்ட்டில் சேர்க்கப்பட்டது',
    linkCopied: 'இணைப்பு நகலெடுக்கப்பட்டது',
    shareFailed: 'இப்போது பகிர முடியவில்லை',

    // Cart page
    cartTitle: 'எனது கார்ட்',
    cartEmpty: 'உங்கள் கார்ட் காலியாக உள்ளது.',
    cartOrderThis: 'இதை ஆர்டர் செய்யவும்',
    cartPreview: 'உங்கள் டிசைன் முன்னோட்டம்',
    cartYourChoices: 'உங்கள் தேர்வுகள்',
    cartTapToView: 'டிசைனைப் பார்க்க தொடவும்',
    cartClose: 'மூடு',
    cartSubtotal: 'மொத்த தொகை',

    // Wishlist page
    wishlistTitle: 'எனது விருப்பப்பட்டியல்',
    wishlistEmpty: 'நீங்கள் இதுவரை எதையும் சேமிக்கவில்லை.',

    // Self measurement
    selfMeasurementTitle: 'சுய அளவீடு',
    selfMeasurementStep: 'படி',
    selfMeasurementOf: '/',
    selfMeasurementBack: 'பின்னால்',
    selfMeasurementNext: 'அடுத்து',
    selfMeasurementSave: 'அளவுகளை சேமிக்கவும்',
    fieldBust: 'மார்பு (இன்)',
    fieldBustHint: 'உங்கள் மார்பின் முழு பகுதியை சுற்றி, முதுகில் சமமாக வைத்து அளவிடவும்',
    fieldBustShort: 'மார்பு',
    fieldWaist: 'இடுப்பு (இன்)',
    fieldWaistHint: 'தொப்புளுக்கு சற்று மேலே, உங்கள் இயற்கையான இடுப்பு கோட்டை சுற்றி அளவிடவும்',
    fieldWaistShort: 'இடுப்பு',
    fieldHip: 'இடை (இன்)',
    fieldHipHint: 'இடுப்புக்கு கீழே சுமார் 8" இடத்தில், உங்கள் இடையின் முழு பகுதியை சுற்றி அளவிடவும்',
    fieldHipShort: 'இடை',
    fieldShoulder: 'தோள் (இன்)',
    fieldShoulderHint: 'முதுகில் நேராக, தோள் நுனியிலிருந்து தோள் நுனி வரை அளவிடவும்',
    fieldShoulderShort: 'தோள்',
    fieldSleeve: 'கை நீளம் (இன்)',
    fieldSleeveHint: 'தோள் நுனியிலிருந்து விரும்பிய கை முடிவு வரை அளவிடவும்',
    fieldSleeveShort: 'கை நீளம்',
    fieldNeck: 'கழுத்து (இன்)',
    fieldNeckHint: 'காலர் அமையும் இடத்தில், கழுத்தின் அடிப்பகுதியை சுற்றி அளவிடவும்',
    fieldNeckShort: 'கழுத்து',
    fieldArmhole: 'கை வளையம் (இன்)',
    fieldArmholeHint: 'தோள் தையல் முதல் அக்குள் வழியாகச் சுற்றி அளவிடவும்',
    fieldArmholeShort: 'கை வளையம்',
    fieldLength: 'நீளம் (இன்)',
    fieldLengthHint: 'தோள் புள்ளியிலிருந்து நேராக ஆடை முடிய வேண்டிய இடம் வரை அளவிடவும்',
    fieldLengthShort: 'நீளம்',

    // Self measurement guide & size chart
    selfMeasurementGuideTitle: 'உங்களை எப்படி அளவிடுவது',
    selfMeasurementGuideDesc: 'மென்மையான அளவீட்டு நாடாவைப் பயன்படுத்தவும், இறுக்கமாக இல்லாமல் வசதியாக வைக்கவும். ஒவ்வொரு படிக்கும் தங்கநிற கோட்டைப் பின்பற்றவும்.',
    selfMeasurementViewSizeChart: 'நிலையான அளவு அட்டவணையை காண்க',
    sizeChartTitle: 'நிலையான அளவு அட்டவணை',
    sizeChartSubtitle: 'ஒரு விரைவு குறிப்புக்காக உங்கள் அளவுகளை வழக்கமான அளவுகளுடன் (இன்களில்) ஒப்பிடவும்.',
    sizeChartSize: 'அளவு',
    sizeChartBust: 'மார்பு',
    sizeChartWaist: 'இடுப்பு',
    sizeChartHip: 'இடை',
    sizeChartNote: 'டிசைனுக்கு ஏற்ப அளவுகள் சற்று மாறுபடும். சிறந்த பொருத்தத்திற்கு, எப்போதும் மேலே உள்ள உங்கள் சொந்த அளவுகளையே பயன்படுத்தவும்.',
    sizeChartClose: 'மூடு',

    // Video call assistance (self-measurement help)
    selfMeasurementVideoCallTitle: 'அளவிட உதவி வேண்டுமா?',
    selfMeasurementVideoCallDesc: 'இலவச வீடியோ கால் பதிவு செய்யுங்கள், எங்கள் நிபுணர் நேரடியாக வழிகாட்டுவார்.',
    selfMeasurementVideoCallCta: 'வீடியோ கால் பதிவு செய்யவும்',

    // Measurement choice
    measurementChoiceTitle: 'அளவீடு',
    measurementChoiceQuestion: 'நீங்கள் அளவுகளை எப்படி வழங்க விரும்புகிறீர்கள்?',
    optionMeasureHome: 'வீட்டில் அளவிடவும்',
    optionMeasureHomeDesc: 'எங்கள் படிப்படியான வழிகாட்டியைப் பயன்படுத்தவும்',
    optionUploadMeasurements: 'அளவுகளை பதிவேற்றவும்',
    optionUploadMeasurementsDesc: 'உங்கள் குறிப்புகள் / படங்களிலிருந்து பதிவேற்றவும்',
    optionBookMeasurement: 'அளவீட்டை பதிவு செய்யவும்',
    optionBookMeasurementDesc: 'எங்கள் பிரதிநிதி உங்களை சந்திப்பார்',
    optionVideoCallAssist: 'வீடியோ கால் உதவி',
    optionVideoCallAssistDesc: 'எங்கள் நிபுணரிடம் வீடியோ மூலம் நேரடி வழிகாட்டுதல் பெறுங்கள்',
    measurementChoiceSaved: 'சேமிக்கப்பட்ட அளவுகள்',

    // Referral
    referralGiveGet: '₹200 கொடுங்கள், ₹200 பெறுங்கள்',
    referralInviteSubtitle: 'நண்பர்களை கேட்டர்ஃப்ளைக்கு அழைத்து ஒன்றாக சம்பாதிக்கவும்',
    referralCopied: 'நகலெடுக்கப்பட்டது',
    referralCopy: 'நகலெடு',
    referralFriendsInvited: 'அழைக்கப்பட்ட நண்பர்கள்',
    referralRewardsEarned: 'சம்பாதித்த வெகுமதிகள்',
    referralFriendNamePlaceholder: 'நண்பரின் பெயர்',
    referralInviteButton: 'அழைக்கவும்',
    referralHistory: 'பரிந்துரை வரலாறு',

    // Order review
    orderReviewTitle: 'ஆர்டர் மதிப்பாய்வு',
    orderReviewNoDesign: 'இதுவரை டிசைன் தேர்ந்தெடுக்கப்படவில்லை.',
    orderReviewBrowseDesigns: 'டிசைன்களை உலாவவும்',
    orderReviewMeasurementBooked: 'வீட்டு வாசல் அளவீடு பதிவு செய்யப்பட்டது',
    orderReviewMeasurementPending: 'அளவீடு நிலுவையில் உள்ளது',
    orderReviewEstDelivery: '6-8 நாட்களில் டெலிவரி எதிர்பார்க்கப்படுகிறது',
    orderReviewItemTotal: 'பொருள் மொத்தம்',
    orderReviewStitchingDelivery: 'தையல் & டெலிவரி',
    orderReviewIncluded: 'சேர்க்கப்பட்டுள்ளது',
    orderReviewTotal: 'மொத்தம்',
    orderReviewProceedCheckout: 'செக்அவுட்டிற்கு தொடரவும்',

    // Checkout
    checkoutTitle: 'பாதுகாப்பான செக்அவுட்',
    checkoutPaymentMethods: 'கட்டண முறைகள்',
    methodUpi: 'UPI',
    methodCard: 'கிரெடிட் / டெபிட் கார்டு',
    methodNetBanking: 'நெட் பேங்கிங்',
    methodWallets: 'வாலெட்கள்',
    checkoutPromoCode: 'ப்ரோமோ குறியீடு',
    checkoutEnterCode: 'குறியீட்டை உள்ளிடவும்',
    checkoutDiscount: 'தள்ளுபடி',
    checkoutTotalAmount: 'மொத்த தொகை',
    checkoutProcessing: 'செயலாக்கம்…',
    checkoutPaySecurely: 'பாதுகாப்பாக செலுத்தவும்',

    // Designs
    designsTitle: 'டிசைன்கள்',
    designsSearchPlaceholder: 'டிசைன்கள், ஸ்டைல்கள்... தேடவும்',
    designsForYou: 'உங்களுக்காக',
    designsNoMatch: 'உங்கள் தேடலுக்கு பொருந்தும் டிசைன்கள் இல்லை.',
    customFullyCustom: 'முழுமையாக தனிப்பயனாக்கப்பட்டது',
    customKurtiTitle: 'தனிப்பயன் குர்த்தி',
    customKurtiDesc: 'துணி, பேட்டர்ன், நெக், பேக், கை & பேண்ட் — முழுவதுமாக உங்களால் வடிவமைக்கப்பட்டு, ஆர்டர் செய்வதற்கு முன் மேனிக்வினில் உருவாக்கப்படுகிறது.',
    customBlouseTitle: 'தனிப்பயன் பிளவுஸ்',
    customBlouseDesc: 'ஆரி, மாக்கம், ஜர்தோசி, மிரர் & மேலும் — ஒவ்வொரு வேலைப்பாடும் அதை சிறப்பாக தாங்கும் துணியுடன் பொருத்தப்படுகிறது.',
    startCustomizing: 'தனிப்பயனாக்க தொடங்கவும்',

    // Color filter (Designs page + fabric step)
    filterColorTitle: 'நிறத்தால் வடிகட்டவும்',
    filterColorSubtitle: 'உங்கள் முடிவுகளை குறுக்க ஒன்று அல்லது அதற்கு மேற்பட்ட நிறங்களைத் தேர்ந்தெடுக்கவும்.',
    filterFabricColorTitle: 'துணியை நிறத்தால் வடிகட்டவும்',
    filterClearAll: 'அனைத்தையும் அழி',
    filterApply: 'முடிவுகளைக் காட்டு',
    fabricNoColorMatch: 'தேர்ந்தெடுக்கப்பட்ட வடிகட்டிகளுக்கு பொருந்தும் துணிகள் இல்லை.',
    filterTabColor: 'நிறம்',
    filterTabFabric: 'துணி',

    // Design upload
    designUploadTitle: 'டிசைன் குறிப்பு',
    designUploadCuratedBy: 'கேட்டர்ஃப்ளையால் தேர்ந்தெடுக்கப்பட்டது',
    designUploadIntroPart1: 'நீங்கள் விரும்பும் ஒரு டிசைனின் புகைப்படத்தை பதிவேற்றவும் — பின்டெரெஸ்ட், பத்திரிகை, அல்லது உங்கள் சொந்த யோசனை — எங்கள் AI அதை நெருக்கமான',
    designUploadIntroHighlight: 'கேட்டர்ஃப்ளை ஸ்டைலுடன்',
    designUploadAddPhoto: 'ஒரு புகைப்படத்தை சேர்க்கவும்',
    designUploadCamera: 'கேமரா',
    designUploadGallery: 'கேலரி',
    designUploadPhotoSingular: 'புகைப்படம்',
    designUploadPhotoPlural: 'புகைப்படங்கள்',
    designUploadAdded: 'சேர்க்கப்பட்டது',
    designUploadReadyForAnalysis: 'பகுப்பாய்வுக்கு தயார்',
    designUploadAnalyzing: 'உங்கள் ஸ்டைலை பகுப்பாய்வு செய்கிறது…',
    designUploadRunAnalysis: 'AI ஸ்டைல் பகுப்பாய்வை இயக்கவும்',
    designUploadAiStyleAnalysis: 'AI ஸ்டைல் பகுப்பாய்வு',

    // Book measurement
    bookMeasurementTitle: 'அளவீட்டை பதிவு செய்யவும்',
    bookMeasurementHeading: 'உங்கள் பொருத்தத்தை திட்டமிடலாம்',
    bookMeasurementSubheading: 'துல்லியமான அளவுகளை எடுக்க எங்கள் பிரதிநிதி உங்கள் வீட்டு வாசலுக்கு வருகை தருவார்.',
    bookMeasurementDeliveryAddress: 'வருகை முகவரி',
    bookMeasurementClientName: 'வாடிக்கையாளர் பெயர்',
    bookMeasurementNamePlaceholder: 'முழு பெயரை உள்ளிடவும்',
    bookMeasurementNameError: 'சரியான பெயரை உள்ளிடவும்',
    bookMeasurementSelectDate: 'தேதியை தேர்ந்தெடுக்கவும்',
    bookMeasurementSelectTimeSlot: 'நேர இடைவெளியை தேர்ந்தெடுக்கவும்',
    bookMeasurementDeliveryPincode: 'டெலிவரி பின்கோடு',
    bookMeasurementServiceable: 'சேவை கிடைக்கிறது',
    bookMeasurementAppointmentSummary: 'சந்திப்பு சுருக்கம்',
    bookMeasurementClient: 'வாடிக்கையாளர்',
    bookMeasurementDate: 'தேதி',
    bookMeasurementTime: 'நேரம்',
    bookMeasurementConfirm: 'சந்திப்பை உறுதிப்படுத்தவும்',

    // Video call assistance (booking page)
    videoCallTitle: 'வீடியோ கால் உதவி',
    videoCallHeading: 'சேர்ந்தே அளவுகளை எடுப்போம்',
    videoCallSubheading: 'நேரடி வீடியோ கால் பதிவு செய்யுங்கள், எங்கள் நிபுணர் ஒவ்வொரு அளவையும் படிப்படியாக வழிகாட்டுவார்',
    videoCallClientName: 'உங்கள் பெயர்',
    videoCallNamePlaceholder: 'முழு பெயரை உள்ளிடவும்',
    videoCallNameError: 'சரியான பெயரை உள்ளிடவும்',
    videoCallContactNumber: 'தொடர்பு எண்',
    videoCallContactPlaceholder: '10-இலக்க மொபைல் எண்ணை உள்ளிடவும்',
    videoCallContactError: 'சரியான 10-இலக்க எண்ணை உள்ளிடவும்',
    videoCallSelectDate: 'தேதியை தேர்ந்தெடுக்கவும்',
    videoCallSelectTimeSlot: 'நேர இடைவெளியை தேர்ந்தெடுக்கவும்',
    videoCallHowItWorks: 'இது எப்படி வேலை செய்கிறது',
    videoCallStep1: 'உங்களுக்கு ஏற்ற தேதியையும் நேரத்தையும் தேர்ந்தெடுக்கவும்',
    videoCallStep2: 'உங்கள் எண்ணுக்கு வீடியோ கால் இணைப்பை அனுப்புவோம்',
    videoCallStep3: 'எங்கள் நிபுணர் நேரடியாக, படிப்படியாக அளவெடுப்பார்',
    videoCallAppointmentSummary: 'கால் சுருக்கம்',
    videoCallClient: 'பெயர்',
    videoCallContact: 'தொடர்பு',
    videoCallDate: 'தேதி',
    videoCallTime: 'நேரம்',
    videoCallConfirm: 'வீடியோ காலை உறுதிப்படுத்தவும்',
    videoCallDoneTitle: 'வீடியோ கால் பதிவு செய்யப்பட்டது',
    videoCallDoneDesc: 'உங்கள் நேரத்திற்கு சற்று முன் கால் இணைப்பை உங்கள் எண்ணுக்கு அனுப்புவோம்.',
    videoCallBackToMeasurements: 'அளவீடுகளுக்கு திரும்பு',
    videoCallYourAppointments: 'உங்கள் சந்திப்புகள்',
    videoCallEditAppointment: 'சந்திப்பை திருத்தவும்',
    videoCallSaveChanges: 'மாற்றங்களை சேமிக்கவும்',
    videoCallDeleteConfirm: 'இந்த சந்திப்பை நீக்க விரும்புகிறீர்களா? இதை மீட்டெடுக்க முடியாது.',
    backToHome: 'முகப்புக்கு திரும்பு',
    cancel: 'ரத்து செய்',
    delete: 'நீக்கு',

    // Profile
    profileEditProfile: 'சுயவிவரத்தை திருத்தவும்',
    profileYourDetails: 'உங்கள் விவரங்கள், உங்கள் ஸ்டைல்',
    profileName: 'பெயர்',
    profileNamePlaceholder: 'உங்கள் பெயர்',
    profileSaveChanges: 'மாற்றங்களை சேமிக்கவும்',
    profileChange: 'மாற்று',

    // Custom Kurti flow
    kurtiReviewTitle: 'உங்கள் டிசைனை மதிப்பாய்வு செய்யவும்',
    kurtiMeasurementsTitle: 'அளவுகள்',
    kurtiEditPrefix: 'திருத்து:',
    kurtiMeasureIntro: 'குர்த்திகள் பொருத்தமாக செய்யப்படுகின்றன — உங்கள் அளவுகளை எப்படி பகிர விரும்புகிறீர்கள் என்று சொல்லுங்கள்.',
    kurtiConfirmContinue: 'உறுதிப்படுத்தி தொடரவும்',
    kurtiSelectHowMeasure: 'எப்படி அளவிடுவது என்பதை தேர்ந்தெடுக்கவும்',
    kurtiConfirmPrefix: 'உறுதிப்படுத்து',
    kurtiSelectOption: 'தொடர ஒரு விருப்பத்தை தேர்ந்தெடுக்கவும்',
    kurtiAiPreview: 'AI-உருவாக்கிய முன்னோட்டம்',
    kurtiCatalogFallback: 'கேட்டலாக் முன்னோட்டம்',
    kurtiAiFallbackNotice:
      'AI பட உருவாக்கியை அணுக முடியவில்லை, எனவே அதற்கு பதிலாக ஒத்த கேட்டலாக் படத்தை காட்டுகிறோம். சிறிது நேரத்தில் மீண்டும் "மீண்டும் உருவாக்கவும்" முயற்சிக்கவும்.',
    kurtiRegenerate: 'மீண்டும் உருவாக்கவும்',
    customOrderThis: 'இந்த டிசைனை ஆர்டர் செய்யவும்',
    customAddToCart: 'கார்ட்டில் சேர்',
    customInCartView: 'கார்ட்டில் சேர்க்கப்பட்டது · கார்ட்டைப் பார்க்க',
    kurtiBackToCustomKurti: 'தனிப்பயன் குர்த்திக்கு திரும்பு',
    kurtiDraping: 'உங்கள் லுக்கை மேனிக்வினில் அணிவிக்கிறது…',
    kurtiGenerateLook: 'எனது லுக்கை உருவாக்கவும்',
    kurtiViewFront: 'முன்பக்கம்',
    kurtiViewBack: 'பின்பக்கம்',
    kurtiViewSide: 'பக்கவாட்டு',
    kurtiGeneratingMore: 'மேலும் கோணங்களை உருவாக்குகிறது…',
    kurtiDownload: 'பதிவிறக்கு',
    kurtiDownloadAll: 'மூன்று காட்சிகளையும் பதிவிறக்கு',
    kurtiShare: 'பகிர்',
    kurtiSharing: 'பகிர்கிறது…',
    kurtiShared: 'பகிரப்பட்டது!',
    kurtiShareText: 'Catterfly-இல் எனது தனிப்பயன் டிசைனைப் பாருங்கள் —',
    kurtiShareFallbackNotice: 'இந்த உலாவியில் பகிர்வு ஆதரிக்கப்படவில்லை, எனவே படத்தை பதிவிறக்கியுள்ளோம் — உங்கள் ஃபைல்களில் இருந்து அனுப்பலாம்.',

    // Custom Blouse flow
    blouseChooseWork: 'உங்கள் வேலைப்பாட்டை தேர்ந்தெடுக்கவும்',
    blouseChooseFabric: 'உங்கள் துணியை தேர்ந்தெடுக்கவும்',
    blouseReview: 'உங்கள் பிளவுஸை மதிப்பாய்வு செய்யவும்',
    blouseTapPhoto: 'கோணங்களை உலாவ ஒரு புகைப்படத்தை தட்டவும். அந்த ஸ்டைலை தேர்ந்தெடுக்க "இந்த வேலையை தேர்ந்தெடு" என்பதை தட்டவும்.',
    blouseSelected: 'தேர்ந்தெடுக்கப்பட்டது',
    blouseSelectThisWork: 'இந்த வேலையை தேர்ந்தெடு',
    blouseSelectWorkStyle: 'தொடர ஒரு வேலைப்பாட்டு ஸ்டைலை தேர்ந்தெடுக்கவும்',
    blouseFabricsSuited: 'இதற்கு மிகவும் பொருத்தமான துணிகள்',
    blouseSelectFabric: 'தொடர ஒரு துணியை தேர்ந்தெடுக்கவும்',
    blouseMeasureIntro: 'பிளவுஸ்கள் பொருத்தமாக செய்யப்படுகின்றன — உங்கள் அளவுகளை எப்படி பகிர விரும்புகிறீர்கள் என்று சொல்லுங்கள்.',
    blouseBackToCustomBlouse: 'தனிப்பயன் பிளவுஸிற்கு திரும்பு',
    blouseWorkType: 'வேலை வகை',
    blouseFabric: 'துணி',
  },
} as const;

export type TranslationKey = keyof typeof translations['en'];

/* ---------------------------------------------------------------------------
 * Phrase translation (for text written directly in screens)
 * ---------------------------------------------------------------------------
 * Many screens contain English text directly in the JSX (e.g. "Shop Materials").
 * Instead of editing every screen, <Txt> / <Field> call translatePhrase() on the
 * text they are about to draw. English is looked up in ./phrasesTa.ts and the
 * Tamil is shown when the language is Tamil; unknown text (names, numbers) is
 * left exactly as it is.
 */
const normalizePhrase = (s: string) => s.replace(/\s+/g, ' ').trim();

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const COMPILED_PATTERNS = PATTERNS_TA.map(([en, ta]) => {
  const names: string[] = [];
  const source = en
    .split(/\{(\w+)\}/)
    .map((part, i) => {
      if (i % 2 === 1) {
        names.push(part);
        return '(.+?)';
      }
      return escapeRegExp(part);
    })
    .join('');
  return { re: new RegExp(`^${source}$`), names, ta };
});

const phraseCache = new Map<string, string>();

function lookupTamil(text: string, depth = 0): string | undefined {
  const exact = PHRASES_TA[text];
  if (exact !== undefined) return exact;
  for (const { re, names, ta } of COMPILED_PATTERNS) {
    const m = re.exec(text);
    if (!m) continue;
    return ta.replace(/\{(\w+)\}/g, (_, name) => {
      const raw = m[names.indexOf(name) + 1] ?? '';
      // values such as a garment or tier name can be translated too
      return depth < 2 ? lookupTamil(normalizePhrase(raw), depth + 1) ?? raw : raw;
    });
  }
  return undefined;
}

/** Translate one piece of on-screen text. Returns the input unchanged when there is no translation. */
export function translatePhrase(text: string, language: LanguageCode): string {
  if (language === 'en' || !text) return text;
  const cached = phraseCache.get(text);
  if (cached !== undefined) return cached;

  const lead = text.match(/^\s*/)?.[0] ?? '';
  const trail = text.match(/\s*$/)?.[0] ?? '';
  const core = normalizePhrase(text);
  let out = text;
  if (core) {
    const ta = lookupTamil(core);
    if (ta !== undefined) {
      let result = ta;
      // keep an intentional line break (e.g. "Boat\nNeck") when the Tamil has more than one word
      if (/\n/.test(text.trim()) && result.includes(' ')) result = result.replace(' ', '\n');
      out = lead + result + trail;
    }
  }
  if (phraseCache.size > 3000) phraseCache.clear();
  phraseCache.set(text, out);
  return out;
}

export const hasTamilScript = (s: string) => /[஀-௿]/.test(s);

interface LanguageContextValue {
  language: LanguageCode;
  setLanguage: (code: LanguageCode) => void;
  t: (key: TranslationKey, params?: Record<string, string | number>) => string;
  /** Translate text that is written directly in a screen (looked up in phrasesTa.ts). */
  tx: (text: string) => string;
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

const STORAGE_KEY = 'catterfly:language';

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<LanguageCode>('en');
  const [loaded, setLoaded] = useState(false);

  // Restore the saved language once on launch (AsyncStorage is async on native).
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((stored) => {
        if (stored === 'ta' || stored === 'en') setLanguageState(stored);
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  useEffect(() => {
    if (loaded) AsyncStorage.setItem(STORAGE_KEY, language).catch(() => {});
  }, [language, loaded]);

  const setLanguage = (code: LanguageCode) => setLanguageState(code);

  const t = useMemo(() => {
    const dict = translations[language];
    return (key: TranslationKey, params?: Record<string, string | number>) => {
      const text: string = (dict as Record<string, string>)[key] ?? translations.en[key] ?? key;
      if (!params) return text;
      return text.replace(/\{(\w+)\}/g, (m, name) => (name in params ? String(params[name]) : m));
    };
  }, [language]);

  const tx = useMemo(() => (text: string) => translatePhrase(text, language), [language]);

  const value = useMemo(() => ({ language, setLanguage, t, tx }), [language, t, tx]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within a LanguageProvider');
  return ctx;
}

/**
 * Safe version used by shared UI (Txt, Field): works even outside the provider
 * and returns the current language plus a text translator.
 */
export function useTx(): { language: LanguageCode; tx: (text: string) => string } {
  const ctx = useContext(LanguageContext);
  return ctx ? { language: ctx.language, tx: ctx.tx } : { language: 'en', tx: (x: string) => x };
}