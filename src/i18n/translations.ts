import type { Language } from '../types/database';

export interface FaqItem {
  question: string;
  answer: string;
}

export interface TranslationDictionary {
  meta: {
    siteTitle: string;
    siteTagline: string;
  };
  nav: {
    home: string;
    products: string;
    contact: string;
    admin: string;
    orderTelegram: string;
    browseCatalog: string;
    openMenu: string;
    closeMenu: string;
    switchLanguage: string;
    account: string;
    myOrders: string;
    myGifts: string;
    signIn: string;
    register: string;
    signOut: string;
  };
  previewNotice: {
    label: string;
    description: string;
  };
  hero: {
    eyebrow: string;
    headline: string;
    subheadline: string;
    searchPlaceholder: string;
    searchButton: string;
    primaryCta: string;
    secondaryCta: string;
    trustItems: { label: string; value: string }[];
  };
  home: {
    categoriesTitle: string;
    categoriesSubtitle: string;
    viewAllCategories: string;
    itemsCount: string;
    featuredTitle: string;
    featuredSubtitle: string;
    bestSellersTitle: string;
    bestSellersSubtitle: string;
    latestTitle: string;
    latestSubtitle: string;
    viewAllProducts: string;
    whyTitle: string;
    whySubtitle: string;
    whyCards: {
      title: string;
      description: string;
    }[];
    faqTitle: string;
    faqSubtitle: string;
    faqs: FaqItem[];
    ctaBannerTitle: string;
    ctaBannerSubtitle: string;
    ctaBannerButton: string;
    betaAnnouncement: {
      badge: string;
      title: string;
      intro: string;
      paymentTitle: string;
      paymentDescription: string;
      productsTitle: string;
      productsDescription: string;
      giftsTitle: string;
      giftsDescription: string;
      primaryCta: string;
      telegramCta: string;
    };
    welcomeGiftCta: {
      badge: string;
      title: string;
      description: string;
      button: string;
    };
  };
  catalog: {
    pageTitle: string;
    pageSubtitle: string;
    allCategories: string;
    searchPlaceholder: string;
    sortLabel: string;
    sortFeatured: string;
    sortPopular: string;
    sortPriceAsc: string;
    sortPriceDesc: string;
    sortLatest: string;
    resultsCount: string;
    emptyTitle: string;
    emptyDescription: string;
    resetFilters: string;
    errorTitle: string;
    retry: string;
    stockInStock: string;
    stockLimited: string;
    stockOutOfStock: string;
    viewDetails: string;
    orderNow: string;
    startingFrom: string;
    savePercent: string;
    featuredLabel: string;
    previousPage: string;
    nextPage: string;
    pageOf: string;
  };
  productDetail: {
    backToCatalog: string;
    notFoundTitle: string;
    notFoundDescription: string;
    selectDuration: string;
    quantity: string;
    totalPrice: string;
    availability: string;
    productIdLabel: string;
    fulfillmentLabel: string;
    fulfillmentValue: string;
    featuresTitle: string;
    orderViaTelegram: string;
    outOfStockButton: string;
    manualOrderNotice: string;
    previewMessageToggle: string;
    hideMessageToggle: string;
    copyMessage: string;
    copiedMessage: string;
    relatedTitle: string;
    howItWorksTitle: string;
    howItWorksSteps: string[];
    customerNoteLabel: string;
    customerNotePlaceholder: string;
    placeOrderButton: string;
    placingOrder: string;
    signInToOrder: string;
    registerToOrderPrompt: string;
    orderConfirmedTitle: string;
    orderConfirmedSubtitle: string;
    orderNumberLabel: string;
    serverTotalLabel: string;
    orderStatusLabel: string;
    contactTelegramWithOrder: string;
    viewOrderHistory: string;
    placeAnotherOrder: string;
    directTelegramFallback: string;
  };
  contact: {
    pageTitle: string;
    pageSubtitle: string;
    telegramCardTitle: string;
    telegramCardDescription: string;
    telegramButton: string;
    supportHoursTitle: string;
    responseTimeLabel: string;
    responseTimeValue: string;
    orderProcessTitle: string;
    orderProcessSubtitle: string;
    steps: {
      title: string;
      description: string;
    }[];
    faqTitle: string;
  };
  footer: {
    description: string;
    marketplaceHeading: string;
    categoriesHeading: string;
    supportHeading: string;
    officialTelegram: string;
    rightsReserved: string;
    manualFulfillmentNote: string;
  };
  admin: {
    title: string;
    subtitle: string;
    backToStore: string;
    signOut: string;
    loginTitle: string;
    loginSubtitle: string;
    emailLabel: string;
    passwordLabel: string;
    signInButton: string;
    signingIn: string;
    noPublicRegistration: string;
    unauthorizedTitle: string;
    unauthorizedDescription: string;
    notConfiguredTitle: string;
    notConfiguredDescription: string;
    openPreviewMode: string;
    exitPreviewMode: string;
    previewBannerTitle: string;
    previewBannerText: string;
    tabs: {
      overview: string;
      products: string;
      categories: string;
      orders: string;
      gifts: string;
      customers: string;
      settings: string;
    };
    metrics: {
      totalProducts: string;
      activeProducts: string;
      lowOrOutStock: string;
      activeCategories: string;
      recordedOrders: string;
      registeredCustomers: string;
    };
    overview: {
      dataSourceLabel: string;
      liveSupabase: string;
      localPreview: string;
      fulfillmentModeLabel: string;
      fulfillmentModeValue: string;
      roadmapTitle: string;
      roadmapSubtitle: string;
      roadmapItems: { name: string; status: string }[];
    };
    products: {
      heading: string;
      addButton: string;
      searchPlaceholder: string;
      colProduct: string;
      colCategory: string;
      colPrice: string;
      colDuration: string;
      colStock: string;
      colOrder: string;
      colStatus: string;
      colActions: string;
      active: string;
      hidden: string;
      empty: string;
      modalTitle: string;
      editModalTitle: string;
      saveProduct: string;
      updateProduct: string;
      cancel: string;
      editAction: string;
      deleteAction: string;
      deleteConfirmTitle: string;
      deleteConfirmMessage: string;
      confirmDelete: string;
      readOnlyNotice: string;
      uploadImage: string;
      replaceImage: string;
      removeImage: string;
      uploadingImage: string;
    };
    categories: {
      heading: string;
      addButton: string;
      editModalTitle: string;
      createModalTitle: string;
      saveCategory: string;
      colNameEn: string;
      colNameAr: string;
      colSlug: string;
      colOrder: string;
      colStatus: string;
      colActions: string;
      deleteConfirmTitle: string;
      deleteConfirmMessage: string;
      empty: string;
    };
    orders: {
      heading: string;
      subtitle: string;
      emptyTitle: string;
      emptyDescription: string;
      colOrderNumber: string;
      colCustomer: string;
      colChannel: string;
      colPayment: string;
      colTotal: string;
      colStatus: string;
      colDate: string;
    };
    customers: {
      heading: string;
      subtitle: string;
      emptyTitle: string;
      emptyDescription: string;
      colName: string;
      colTelegram: string;
      colEmail: string;
      colLanguage: string;
      colCreated: string;
    };
    settings: {
      heading: string;
      subtitle: string;
      storeName: string;
      telegramHandle: string;
      announcementEn: string;
      announcementAr: string;
      currency: string;
      defaultLanguage: string;
      saveSettings: string;
      savedNotice: string;
      futureFlagsTitle: string;
      usdtFlag: string;
      autoDeliveryFlag: string;
      plannedLabel: string;
    };
    connection: {
      testButton: string;
      testing: string;
      connected: string;
      failed: string;
    };
    ordersManager: {
      heading: string;
      subtitle: string;
      searchPlaceholder: string;
      allStatuses: string;
      colOrderNumber: string;
      colCustomer: string;
      colItems: string;
      colTotal: string;
      colStatus: string;
      colDate: string;
      colActions: string;
      manageButton: string;
      emptyTitle: string;
      emptyDescription: string;
      modalTitle: string;
      customerSection: string;
      customerName: string;
      customerEmail: string;
      customerPhone: string;
      customerId: string;
      noProfileValue: string;
      copyButton: string;
      copiedLabel: string;
      itemsSection: string;
      customerNoteLabel: string;
      noCustomerNote: string;
      adminNoteLabel: string;
      adminNotePlaceholder: string;
      statusLabel: string;
      saveChanges: string;
      saving: string;
      savedNotice: string;
      subtotalLabel: string;
      totalLabel: string;
    };
  };
  orderStatuses: {
    pending_confirmation: string;
    awaiting_payment: string;
    payment_submitted: string;
    paid: string;
    processing: string;
    fulfilled: string;
    cancelled: string;
    rejected: string;
  };
  account: {
    title: string;
    subtitle: string;
    navProfile: string;
    navOrders: string;
    navGifts: string;
    loginTitle: string;
    loginSubtitle: string;
    registerTitle: string;
    registerSubtitle: string;
    resetTitle: string;
    resetSubtitle: string;
    newPasswordTitle: string;
    newPasswordSubtitle: string;
    emailLabel: string;
    passwordLabel: string;
    confirmPasswordLabel: string;
    fullNameLabel: string;
    phoneLabel: string;
    phoneOptionalHint: string;
    signInButton: string;
    signingIn: string;
    registerButton: string;
    registering: string;
    forgotPasswordLink: string;
    sendResetButton: string;
    sendingReset: string;
    updatePasswordButton: string;
    updatingPassword: string;
    resetEmailSentTitle: string;
    resetEmailSentBody: string;
    passwordUpdatedNotice: string;
    passwordMismatchError: string;
    passwordLengthError: string;
    noAccountPrompt: string;
    createAccountLink: string;
    haveAccountPrompt: string;
    signInLink: string;
    backToLogin: string;
    emailConfirmTitle: string;
    emailConfirmBody: string;
    redirectNotice: string;
    notConfiguredTitle: string;
    notConfiguredBody: string;
    profileHeading: string;
    profileSubtitle: string;
    accountEmailLabel: string;
    accountEmailHint: string;
    saveProfileButton: string;
    savingProfile: string;
    profileSavedNotice: string;
    memberSinceLabel: string;
    ordersHeading: string;
    ordersSubtitle: string;
    ordersEmptyTitle: string;
    ordersEmptyBody: string;
    browseProductsCta: string;
    orderDateLabel: string;
    orderTotalLabel: string;
    orderItemsHeading: string;
    viewDetails: string;
    hideDetails: string;
    quantityLabel: string;
    unitPriceLabel: string;
    lineTotalLabel: string;
    yourNoteLabel: string;
    contactSupportOrder: string;
    manualProcessReminder: string;
    loadingAccount: string;
    gmailOnlyHint: string;
    gmailOnlyError: string;
    invalidEmailError: string;
    fullNameRequiredError: string;
    emailAlreadyRegisteredError: string;
    emailNotConfirmedError: string;
    invalidCredentialsError: string;
    rateLimitError: string;
    canonicalEmailUsedNote: string;
    resendConfirmButton: string;
    resendingConfirm: string;
    resendConfirmSuccess: string;
    resendCooldownHint: string;
    secondsShort: string;
  };
  giftStatuses: {
    short: {
      pending: string;
      processing: string;
      invitation_sent: string;
      activated: string;
      rejected: string;
    };
    customer: {
      pending: string;
      processing: string;
      invitation_sent: string;
      activated: string;
      rejected: string;
    };
  };
  gifts: {
    customer: {
      heading: string;
      subtitle: string;
      availableOffersHeading: string;
      myRequestsHeading: string;
      emptyOffersTitle: string;
      emptyOffersBody: string;
      emptyRequestsTitle: string;
      emptyRequestsBody: string;
      processingTimeLabel: string;
      hoursUnit: string;
      benefitLabel: string;
      requestGiftButton: string;
      viewDetailsButton: string;
      viewMyRequestButton: string;
      alreadyRequestedBadge: string;
      submitRequestButton: string;
      submittingRequest: string;
      requestFormHeading: string;
      requiredFieldError: string;
      invalidEmailFieldError: string;
      fieldTooLongError: string;
      alreadyRequestedError: string;
      maxRequestsReachedError: string;
      offerInactiveError: string;
      confirmEmailRequiredError: string;
      genericSubmitError: string;
      successMessageTemplate: string;
      submittedOnLabel: string;
      submittedDetailsLabel: string;
      requestRefLabel: string;
      statusLabel: string;
      processedAtLabel: string;
      invitationSentAtLabel: string;
      activatedAtLabel: string;
      closeModal: string;
      refreshButton: string;
    };
    admin: {
      heading: string;
      subtitle: string;
      subTabOffers: string;
      subTabRequests: string;
      addOfferButton: string;
      emptyOffers: string;
      colOffer: string;
      colBenefit: string;
      colFields: string;
      colProcessing: string;
      colMaxRequests: string;
      colOrder: string;
      colStatus: string;
      colActions: string;
      unlimitedLabel: string;
      fieldsCountSuffix: string;
      deleteOfferConfirmTitle: string;
      deleteOfferConfirmMessage: string;
      offerModalCreateTitle: string;
      offerModalEditTitle: string;
      saveOfferButton: string;
      updateOfferButton: string;
      offerImageSectionTitle: string;
      offerImageHelper: string;
      offerImagePlaceholder: string;
      nameEnLabel: string;
      nameArLabel: string;
      descriptionEnLabel: string;
      descriptionArLabel: string;
      benefitEnLabel: string;
      benefitArLabel: string;
      processingHoursLabel: string;
      maxRequestsLabel: string;
      maxRequestsPlaceholder: string;
      sortOrderLabel: string;
      isActiveLabel: string;
      formFieldsSectionTitle: string;
      formFieldsSectionSubtitle: string;
      addFieldButton: string;
      noFieldsHint: string;
      fieldKeyLabel: string;
      fieldTypeLabel: string;
      fieldTypeEmail: string;
      fieldTypeText: string;
      fieldRequiredLabel: string;
      fieldLabelEn: string;
      fieldLabelAr: string;
      fieldPlaceholderEn: string;
      fieldPlaceholderAr: string;
      removeFieldButton: string;
      requestsSearchPlaceholder: string;
      allOffersFilter: string;
      allStatusesFilter: string;
      sortNewest: string;
      sortOldest: string;
      colRequestId: string;
      colGift: string;
      colCustomer: string;
      colAccountEmail: string;
      colRequestData: string;
      colDate: string;
      colRequestStatus: string;
      colAdminNote: string;
      emptyRequestsTitle: string;
      emptyRequestsBody: string;
      manageRequestButton: string;
      copyButton: string;
      copiedLabel: string;
      requestModalTitle: string;
      customerSection: string;
      submittedDataSection: string;
      noSubmittedData: string;
      timestampsSection: string;
      createdAtLabel: string;
      updatedAtLabel: string;
      processedAtLabel: string;
      invitationSentAtLabel: string;
      activatedAtLabel: string;
      notYetLabel: string;
      adminNoteLabel: string;
      adminNotePlaceholder: string;
      saveRequestButton: string;
      savingRequest: string;
      requestSavedNotice: string;
    };
  };
}

export const translations: Record<Language, TranslationDictionary> = {
  en: {
    meta: {
      siteTitle: 'BuraqFlow — Digital Products & Subscriptions',
      siteTagline: 'Verified Digital Licenses & Subscriptions',
    },
    nav: {
      home: 'Home',
      products: 'Catalog',
      contact: 'Contact',
      admin: 'Admin',
      orderTelegram: 'Order on Telegram',
      browseCatalog: 'Browse Catalog',
      openMenu: 'Open menu',
      closeMenu: 'Close menu',
      switchLanguage: 'العربية',
      account: 'My Account',
      myOrders: 'My Orders',
      myGifts: 'My Gifts',
      signIn: 'Sign In',
      register: 'Register',
      signOut: 'Sign Out',
    },
    previewNotice: {
      label: 'Local Preview Catalog',
      description:
        'Supabase environment variables are not configured. Displaying local preview data — connect Supabase to load live inventory.',
    },
    hero: {
      eyebrow: 'Digital Subscriptions Marketplace',
      headline: 'Premium digital tools and verified subscriptions, delivered cleanly.',
      subheadline:
        'Curated AI assistants, creative suites, video production plans, and cloud workspaces with transparent durations and direct fulfillment through our official Telegram desk.',
      searchPlaceholder: 'Search AI tools, Adobe, CapCut, Notion, cloud storage...',
      searchButton: 'Search',
      primaryCta: 'Explore Catalog',
      secondaryCta: 'Contact @BURAQFLOW',
      trustItems: [
        { label: 'Fulfillment Channel', value: 'Official @BURAQFLOW' },
        { label: 'Catalog Coverage', value: '5 Core Categories' },
        { label: 'Subscription Terms', value: '1 to 12 Months' },
        { label: 'Support Languages', value: 'English & Arabic' },
      ],
    },
    home: {
      categoriesTitle: 'Shop by Category',
      categoriesSubtitle: 'Structured across five core digital toolsets for creators, engineers, and teams.',
      viewAllCategories: 'View full catalog',
      itemsCount: 'items',
      featuredTitle: 'Featured Subscriptions',
      featuredSubtitle: 'Hand-selected plans offering the strongest value across creative and AI workflows.',
      bestSellersTitle: 'Best-Selling Plans',
      bestSellersSubtitle: 'Most requested subscriptions ordered by individuals and studios.',
      latestTitle: 'Latest Additions',
      latestSubtitle: 'Newly added digital licenses and updated duration tiers.',
      viewAllProducts: 'View all products',
      whyTitle: 'Why Professionals Choose BuraqFlow',
      whySubtitle: 'Direct, verifiable digital fulfillment without hidden fees or opaque third-party resellers.',
      whyCards: [
        {
          title: 'Verified Account Activation',
          description:
            'Every license and subscription is provisioned cleanly with clear instructions for personal email upgrades or private access.',
        },
        {
          title: 'Direct Telegram Fulfillment',
          description:
            'Communicate directly with our official desk at @BURAQFLOW to confirm stock, duration, and activation status in real time.',
        },
        {
          title: 'Transparent Duration Pricing',
          description:
            'Compare 1-month, quarterly, and annual tiers upfront before initiating your order — zero surprise renewal charges.',
        },
        {
          title: 'Full-Term Coverage',
          description:
            'Active warranty support throughout your selected subscription window with responsive bilingual assistance.',
        },
      ],
      faqTitle: 'Frequently Asked Questions',
      faqSubtitle: 'Clear answers on how ordering, activation, and support work on BuraqFlow.',
      faqs: [
        {
          question: 'How do I place an order on BuraqFlow?',
          answer:
            'Select your product, choose your preferred subscription duration and quantity, then click Order via Telegram. This opens a pre-filled draft message to our official account @BURAQFLOW. Send the message manually to confirm availability and complete your order.',
        },
        {
          question: 'Are orders paid or delivered automatically on the website?',
          answer:
            'No. During our current phase, all orders are confirmed and fulfilled manually through our official Telegram desk (@BURAQFLOW). Clicking the order button prepares your message without recording or charging a payment automatically.',
        },
        {
          question: 'How long does subscription activation take?',
          answer:
            'Most orders are confirmed and activated within 10 to 30 minutes during support hours (09:00 – 23:00 UTC daily).',
        },
        {
          question: 'Do subscriptions work on my personal account?',
          answer:
            'Many plans such as Creative Cloud, Canva Pro, Microsoft 365, and cloud storage upgrades activate directly on your personal email. Private-account plans are clearly labeled on each product page.',
        },
        {
          question: 'What happens if I need assistance during my subscription term?',
          answer:
            'Reach out anytime to @BURAQFLOW on Telegram with your order details. Every active plan includes full-term support and replacement coverage when applicable.',
        },
      ],
      ctaBannerTitle: 'Need a custom team plan or volume licensing?',
      ctaBannerSubtitle:
        'Message our fulfillment desk directly on Telegram for multi-seat pricing, annual renewals, or custom software requests.',
      ctaBannerButton: 'Message @BURAQFLOW',
      betaAnnouncement: {
        badge: 'STORE IN BETA',
        title: 'Welcome to BuraqFlow!',
        intro:
          "We're continuously improving your experience and expanding our digital services.",
        paymentTitle: 'Payment Methods',
        paymentDescription:
          'Orders, confirmation, and payment are currently coordinated manually through our official Telegram support. Multiple payment methods are coming soon.',
        productsTitle: 'New Products Coming Soon',
        productsDescription:
          "We're working on adding more digital subscriptions and services to our catalog.",
        giftsTitle: 'Complimentary Welcome Gifts!',
        giftsDescription:
          'Create your free account and enjoy the complimentary gifts available to BuraqFlow members.',
        primaryCta: 'Create Free Account',
        telegramCta: 'Contact Us on Telegram',
      },
      welcomeGiftCta: {
        badge: '🎁 FREE WELCOME GIFT',
        title: 'Sign Up Now & Get Your Free Gift!',
        description:
          'Join BuraqFlow and enjoy the complimentary gifts available to our members.',
        button: 'Sign Up Now',
      },
    },
    catalog: {
      pageTitle: 'Digital Catalog',
      pageSubtitle: 'Browse verified subscriptions, creative suites, and productivity licenses.',
      allCategories: 'All Categories',
      searchPlaceholder: 'Search by product name, SKU, or category...',
      sortLabel: 'Sort by',
      sortFeatured: 'Featured',
      sortPopular: 'Most Popular',
      sortPriceAsc: 'Price: Low to High',
      sortPriceDesc: 'Price: High to Low',
      sortLatest: 'Latest Added',
      resultsCount: 'products',
      emptyTitle: 'No matching products found',
      emptyDescription: 'Try clearing your search term or selecting a different category filter.',
      resetFilters: 'Reset filters',
      errorTitle: 'Unable to load catalog',
      retry: 'Try again',
      stockInStock: 'In Stock',
      stockLimited: 'Limited Stock',
      stockOutOfStock: 'Out of Stock',
      viewDetails: 'Details',
      orderNow: 'Order',
      startingFrom: 'From',
      savePercent: 'Save',
      featuredLabel: 'Featured',
      previousPage: 'Previous',
      nextPage: 'Next',
      pageOf: 'Page',
    },
    productDetail: {
      backToCatalog: 'Back to catalog',
      notFoundTitle: 'Product not found',
      notFoundDescription: 'This product may have been removed or is currently unavailable.',
      selectDuration: 'Subscription Duration',
      quantity: 'Quantity',
      totalPrice: 'Displayed Total',
      availability: 'Availability',
      productIdLabel: 'Product ID',
      fulfillmentLabel: 'Fulfillment',
      fulfillmentValue: 'Manual via Official Telegram (@BURAQFLOW)',
      featuresTitle: 'Included in This Plan',
      orderViaTelegram: 'Order via Telegram',
      outOfStockButton: 'Currently Out of Stock',
      manualOrderNotice:
        'Opens Telegram with a pre-filled draft message. You must manually send the message to @BURAQFLOW to request fulfillment. No payment is processed on this site.',
      previewMessageToggle: 'Preview prepared Telegram message',
      hideMessageToggle: 'Hide message preview',
      copyMessage: 'Copy message',
      copiedMessage: 'Copied',
      relatedTitle: 'Related Subscriptions',
      howItWorksTitle: 'Manual Order Process',
      howItWorksSteps: [
        'Choose your quantity above and submit your order request while signed into your customer account.',
        'Your order is recorded with status Pending Confirmation and assigned an official order number.',
        'Message @BURAQFLOW on Telegram with your order number to confirm availability, payment, and manual delivery.',
      ],
      customerNoteLabel: 'Order Note (Optional)',
      customerNotePlaceholder:
        'Optional details such as preferred activation email, Telegram handle, or timing...',
      placeOrderButton: 'Place Order',
      placingOrder: 'Submitting order...',
      signInToOrder: 'Sign In to Place Order',
      registerToOrderPrompt: 'New to BuraqFlow? Create a customer account',
      orderConfirmedTitle: 'Order Request Submitted',
      orderConfirmedSubtitle:
        'Your order has been submitted successfully! To confirm and continue your order, click the Telegram button below to contact our team. Our team will assist you with the manual processing. No payment will be collected automatically.',
      orderNumberLabel: 'Order Number',
      serverTotalLabel: 'Confirmed Total',
      orderStatusLabel: 'Current Status',
      contactTelegramWithOrder: 'Contact our team on Telegram',
      viewOrderHistory: 'View My Orders',
      placeAnotherOrder: 'Order Another Quantity',
      directTelegramFallback: 'Ask a question on Telegram',
    },
    contact: {
      pageTitle: 'Contact & Support',
      pageSubtitle: 'Direct communication with the BuraqFlow fulfillment and customer support team.',
      telegramCardTitle: 'Official Telegram Desk',
      telegramCardDescription:
        'All orders, stock confirmations, activation follow-ups, and custom requests are handled exclusively through our verified Telegram handle @BURAQFLOW.',
      telegramButton: 'Open @BURAQFLOW on Telegram',
      supportHoursTitle: 'Support Schedule',
      responseTimeLabel: 'Typical Response',
      responseTimeValue: '10 – 30 minutes during active hours',
      orderProcessTitle: 'How Ordering Works',
      orderProcessSubtitle: 'Simple, transparent manual fulfillment from selection to activation.',
      steps: [
        {
          title: '01. Select Your Product',
          description: 'Browse the catalog and pick the subscription duration and quantity that match your workflow.',
        },
        {
          title: '02. Send the Draft on Telegram',
          description: 'Use the Order via Telegram button to open @BURAQFLOW with your exact product details pre-filled, then send it manually.',
        },
        {
          title: '03. Verify & Activate',
          description: 'Our team confirms availability, shares payment steps, and delivers your activation directly in Telegram.',
        },
      ],
      faqTitle: 'Support FAQ',
    },
    footer: {
      description:
        'Curated digital products, AI workspaces, and creative software subscriptions backed by direct bilingual fulfillment.',
      marketplaceHeading: 'Marketplace',
      categoriesHeading: 'Categories',
      supportHeading: 'Support & Channel',
      officialTelegram: 'Official Telegram',
      rightsReserved: 'All rights reserved.',
      manualFulfillmentNote: 'Manual order fulfillment via @BURAQFLOW.',
    },
    admin: {
      title: 'Admin Console',
      subtitle: 'Manage products, stock quantities, categories, and storage assets',
      backToStore: 'Storefront',
      signOut: 'Sign Out',
      loginTitle: 'Administrator Sign In',
      loginSubtitle:
        'Restricted to verified BuraqFlow administrators listed in admin_users via Supabase Auth and Row Level Security.',
      emailLabel: 'Admin Email',
      passwordLabel: 'Password',
      signInButton: 'Sign In to Dashboard',
      signingIn: 'Verifying credentials...',
      noPublicRegistration:
        'Public admin registration is disabled. Administrator accounts must exist in Supabase Auth and have their user_id listed in admin_users.',
      unauthorizedTitle: 'Administrator Access Required',
      unauthorizedDescription:
        'Your account is signed in, but its user_id is not present in admin_users. Dashboard access and database mutations are blocked.',
      notConfiguredTitle: 'Supabase Connection Required for Live Admin Access',
      notConfiguredDescription:
        'Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to authenticate administrators against your existing Supabase project.',
      openPreviewMode: 'Inspect Admin Layout (Read-Only Preview)',
      exitPreviewMode: 'Exit Read-Only Preview',
      previewBannerTitle: 'Read-Only Preview Mode',
      previewBannerText:
        'No Supabase backend is connected. Authentication and write operations are disabled until live credentials are configured.',
      tabs: {
        overview: 'Overview',
        products: 'Products',
        categories: 'Categories',
        orders: 'Orders',
        gifts: 'Gift Center',
        customers: 'Customers',
        settings: 'Settings',
      },
      metrics: {
        totalProducts: 'Total Products',
        activeProducts: 'Active Products',
        lowOrOutStock: 'Low / Out of Stock',
        activeCategories: 'Active Categories',
        recordedOrders: 'Database Orders',
        registeredCustomers: 'Customers',
      },
      overview: {
        dataSourceLabel: 'Active Data Source',
        liveSupabase: 'Live Supabase PostgreSQL',
        localPreview: 'Local Preview Dataset (Read-Only)',
        fulfillmentModeLabel: 'Fulfillment Mode',
        fulfillmentModeValue: 'Manual via Telegram (@BURAQFLOW)',
        roadmapTitle: 'Future-Ready Architecture Modules',
        roadmapSubtitle: 'Database schema columns and service boundaries prepared for upcoming phases.',
        roadmapItems: [
          { name: 'Direct USDT / Binance BEP20 Verification', status: 'Schema Ready' },
          { name: 'Automated Digital Inventory & Key Vault', status: 'Schema Ready' },
          { name: 'Telegram Bot Order Notifications', status: 'Planned Phase' },
          { name: 'Customer Accounts & Order History Portal', status: 'RLS Prepared' },
          { name: 'Distributor API Fulfillment Hooks', status: 'Schema Ready' },
        ],
      },
      products: {
        heading: 'Products Catalog',
        addButton: 'Add Product',
        searchPlaceholder: 'Filter products...',
        colProduct: 'Product',
        colCategory: 'Category',
        colPrice: 'Price',
        colDuration: 'Duration',
        colStock: 'Stock Qty',
        colOrder: 'Order',
        colStatus: 'Visibility',
        colActions: 'Actions',
        active: 'Active',
        hidden: 'Hidden',
        empty: 'No products found in catalog.',
        modalTitle: 'Create Product',
        editModalTitle: 'Edit Product',
        saveProduct: 'Save Product',
        updateProduct: 'Update Product',
        cancel: 'Cancel',
        editAction: 'Edit',
        deleteAction: 'Delete',
        deleteConfirmTitle: 'Delete Product',
        deleteConfirmMessage:
          'Are you sure you want to permanently delete this product and any uploaded product-images asset?',
        confirmDelete: 'Delete Permanently',
        readOnlyNotice: 'Connect Supabase and sign in as an admin to create, edit, or delete products.',
        uploadImage: 'Upload Image',
        replaceImage: 'Replace Image',
        removeImage: 'Remove',
        uploadingImage: 'Uploading to product-images...',
      },
      categories: {
        heading: 'Product Categories',
        addButton: 'Add Category',
        createModalTitle: 'Create Category',
        editModalTitle: 'Edit Category',
        saveCategory: 'Save Category',
        colNameEn: 'English Name',
        colNameAr: 'Arabic Name',
        colSlug: 'Slug',
        colOrder: 'Order',
        colStatus: 'Status',
        colActions: 'Actions',
        deleteConfirmTitle: 'Delete Category',
        deleteConfirmMessage:
          'Delete this category? Categories assigned to existing products cannot be deleted until products are reassigned.',
        empty: 'No categories found.',
      },
      orders: {
        heading: 'Orders Ledger',
        subtitle: 'Structured for manual Telegram fulfillment and future automated USDT / BEP20 order workflows.',
        emptyTitle: 'No database orders recorded yet',
        emptyDescription:
          'Initial storefront orders are sent directly by customers on Telegram (@BURAQFLOW) and are not auto-recorded until the backend order workflow phase is enabled.',
        colOrderNumber: 'Order #',
        colCustomer: 'Telegram / Customer',
        colChannel: 'Channel',
        colPayment: 'Payment',
        colTotal: 'Total',
        colStatus: 'Status',
        colDate: 'Created',
      },
      customers: {
        heading: 'Customers Directory',
        subtitle: 'Prepared for CRM tracking and future authenticated customer accounts.',
        emptyTitle: 'No customers recorded yet',
        emptyDescription:
          'Customer profiles will populate here once orders or customer accounts are stored in Supabase.',
        colName: 'Full Name',
        colTelegram: 'Telegram',
        colEmail: 'Email',
        colLanguage: 'Language',
        colCreated: 'Joined',
      },
      settings: {
        heading: 'Store Configuration',
        subtitle: 'Manage storefront identity, announcement copy, and channel settings.',
        storeName: 'Store Name',
        telegramHandle: 'Official Telegram Handle',
        announcementEn: 'Announcement Bar (English)',
        announcementAr: 'Announcement Bar (Arabic)',
        currency: 'Default Currency',
        defaultLanguage: 'Default Language',
        saveSettings: 'Save Settings',
        savedNotice: 'Settings saved to Supabase.',
        futureFlagsTitle: 'Future Automation Flags',
        usdtFlag: 'USDT / BEP20 Direct Payment Verification',
        autoDeliveryFlag: 'Automated Digital Inventory Delivery',
        plannedLabel: 'Not enabled in initial phase',
      },
      connection: {
        testButton: 'Test Live Connection',
        testing: 'Testing connection...',
        connected: 'Connected to Supabase',
        failed: 'Connection failed',
      },
      ordersManager: {
        heading: 'Customer Orders',
        subtitle:
          'Review submitted customer orders, update fulfillment statuses manually, and record internal admin notes.',
        searchPlaceholder: 'Search by order number or customer...',
        allStatuses: 'All Statuses',
        colOrderNumber: 'Order #',
        colCustomer: 'Customer',
        colItems: 'Items',
        colTotal: 'Total',
        colStatus: 'Status',
        colDate: 'Created',
        colActions: 'Actions',
        manageButton: 'Inspect / Update',
        emptyTitle: 'No matching orders found',
        emptyDescription:
          'Customer orders submitted through the storefront will appear here for manual confirmation and fulfillment.',
        modalTitle: 'Manage Order',
        customerSection: 'Customer Information',
        customerName: 'Full Name',
        customerEmail: 'BuraqFlow Account Email',
        customerPhone: 'Phone',
        customerId: 'Customer User ID',
        noProfileValue: 'Not provided',
        copyButton: 'Copy',
        copiedLabel: 'Copied',
        itemsSection: 'Ordered Items (Price Snapshots)',
        customerNoteLabel: 'Customer Note',
        noCustomerNote: 'No customer note provided.',
        adminNoteLabel: 'Internal Admin Note',
        adminNotePlaceholder: 'Payment verification reference, delivery notes, or internal remarks...',
        statusLabel: 'Order Status',
        saveChanges: 'Save Order Update',
        saving: 'Saving...',
        savedNotice: 'Order status and admin note updated.',
        subtotalLabel: 'Subtotal',
        totalLabel: 'Order Total',
      },
    },
    orderStatuses: {
      pending_confirmation: 'Pending Confirmation',
      awaiting_payment: 'Awaiting Payment',
      payment_submitted: 'Payment Submitted',
      paid: 'Paid',
      processing: 'Processing',
      fulfilled: 'Fulfilled',
      cancelled: 'Cancelled',
      rejected: 'Rejected',
    },
    account: {
      title: 'Customer Account',
      subtitle: 'Manage your profile details and track your manual orders.',
      navProfile: 'Profile',
      navOrders: 'Order History',
      navGifts: 'My Gifts',
      loginTitle: 'Customer Sign In',
      loginSubtitle: 'Sign in to place orders and track your BuraqFlow order history.',
      registerTitle: 'Create Customer Account',
      registerSubtitle: 'Register to submit orders and follow their confirmation status.',
      resetTitle: 'Reset Password',
      resetSubtitle: 'Enter your account email to receive a password reset link.',
      newPasswordTitle: 'Set New Password',
      newPasswordSubtitle: 'Enter a new password for your BuraqFlow customer account.',
      emailLabel: 'Email Address',
      passwordLabel: 'Password',
      confirmPasswordLabel: 'Confirm Password',
      fullNameLabel: 'Full Name',
      phoneLabel: 'Phone Number',
      phoneOptionalHint: 'Optional',
      signInButton: 'Sign In',
      signingIn: 'Signing in...',
      registerButton: 'Create Account',
      registering: 'Creating account...',
      forgotPasswordLink: 'Forgot password?',
      sendResetButton: 'Send Reset Link',
      sendingReset: 'Sending reset link...',
      updatePasswordButton: 'Update Password',
      updatingPassword: 'Updating password...',
      resetEmailSentTitle: 'Password Reset Email Sent',
      resetEmailSentBody:
        'If an account exists for that email address, a password reset link has been sent. Open the link to set a new password.',
      passwordUpdatedNotice: 'Your password has been updated. You can continue to your account.',
      passwordMismatchError: 'Passwords do not match.',
      passwordLengthError: 'Password must be at least 6 characters long.',
      noAccountPrompt: "Don't have a customer account?",
      createAccountLink: 'Create one',
      haveAccountPrompt: 'Already have an account?',
      signInLink: 'Sign in',
      backToLogin: 'Back to Sign In',
      emailConfirmTitle: 'Verify Your Email Address',
      emailConfirmBody:
        'Your account has been created. Please check your inbox and click the confirmation link before signing in.',
      redirectNotice: 'Sign in or register to continue ordering your selected product.',
      notConfiguredTitle: 'Supabase Connection Required',
      notConfiguredBody:
        'Customer authentication requires VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to be configured.',
      profileHeading: 'Profile Details',
      profileSubtitle: 'Update your contact information used for order communication.',
      accountEmailLabel: 'Account Email',
      accountEmailHint: 'Managed via Supabase Authentication',
      saveProfileButton: 'Save Profile',
      savingProfile: 'Saving...',
      profileSavedNotice: 'Profile changes saved.',
      memberSinceLabel: 'Member Since',
      ordersHeading: 'Order History',
      ordersSubtitle: 'Track every order submitted from your account and check its current status.',
      ordersEmptyTitle: 'No orders yet',
      ordersEmptyBody:
        'Once you submit an order from the catalog, your order number, items, and status updates will appear here.',
      browseProductsCta: 'Browse Catalog',
      orderDateLabel: 'Placed On',
      orderTotalLabel: 'Total',
      orderItemsHeading: 'Ordered Items',
      viewDetails: 'View Details',
      hideDetails: 'Hide Details',
      quantityLabel: 'Qty',
      unitPriceLabel: 'Unit Price',
      lineTotalLabel: 'Line Total',
      yourNoteLabel: 'Your Note',
      contactSupportOrder: 'Message @BURAQFLOW About This Order',
      manualProcessReminder:
        'All orders are confirmed, paid, and delivered manually through @BURAQFLOW on Telegram.',
      loadingAccount: 'Loading your account...',
      gmailOnlyHint: 'Gmail addresses (@gmail.com) only',
      gmailOnlyError:
        'Only @gmail.com email addresses are accepted. Outlook, Yahoo, and other email domains are not allowed.',
      invalidEmailError:
        'Please enter a valid Gmail address (example: name@gmail.com).',
      fullNameRequiredError: 'Full name is required.',
      emailAlreadyRegisteredError:
        'An account for this Gmail address already exists. Please sign in or reset your password.',
      emailNotConfirmedError:
        'Your email address has not been confirmed yet. Please open your Gmail inbox and click the confirmation link before signing in.',
      invalidCredentialsError:
        'Incorrect email or password. Please check your credentials and try again.',
      rateLimitError:
        'Too many attempts. Please wait a moment before trying again.',
      canonicalEmailUsedNote: 'Registered under your unified Gmail address:',
      resendConfirmButton: 'Resend Confirmation Email',
      resendingConfirm: 'Sending confirmation email...',
      resendConfirmSuccess:
        'A new confirmation email has been sent. Please check your Gmail inbox and Spam folder.',
      resendCooldownHint: 'You can resend again in',
      secondsShort: 's',
    },
    giftStatuses: {
      short: {
        pending: 'Pending',
        processing: 'Processing',
        invitation_sent: 'Invitation Sent',
        activated: 'Activated',
        rejected: 'Rejected',
      },
      customer: {
        pending: 'Your request has been received.',
        processing: 'Your request is being processed.',
        invitation_sent: 'An invitation has been sent to you.',
        activated: 'Your gift has been activated.',
        rejected: 'Your request could not be approved.',
      },
    },
    gifts: {
      customer: {
        heading: 'My Gifts',
        subtitle:
          'Explore available digital gifts for BuraqFlow members and track the status of your gift requests.',
        availableOffersHeading: 'Available Gifts',
        myRequestsHeading: 'My Gift Requests',
        emptyOffersTitle: 'No active gifts right now',
        emptyOffersBody:
          'Check back soon for new member gifts and exclusive digital benefits.',
        emptyRequestsTitle: 'No gift requests yet',
        emptyRequestsBody:
          'When you request an available gift above, you can follow its processing and activation status here.',
        processingTimeLabel: 'Processing Time',
        hoursUnit: 'hours',
        benefitLabel: 'Benefit',
        requestGiftButton: 'Request Gift',
        viewDetailsButton: 'View Details & Request',
        viewMyRequestButton: 'View Request Status',
        alreadyRequestedBadge: 'Requested',
        submitRequestButton: 'Submit Gift Request',
        submittingRequest: 'Submitting request...',
        requestFormHeading: 'Gift Request Details',
        requiredFieldError: 'This field is required.',
        invalidEmailFieldError: 'Please enter a valid email address.',
        fieldTooLongError: 'Value exceeds the maximum allowed length.',
        alreadyRequestedError:
          'You have already submitted a request for this gift from your account.',
        maxRequestsReachedError:
          'This gift offer has reached its maximum number of requests.',
        offerInactiveError: 'This gift offer is no longer active.',
        confirmEmailRequiredError:
          'Please confirm your email address before submitting a gift request.',
        genericSubmitError: 'Unable to submit your gift request. Please try again.',
        successMessageTemplate:
          'Your request has been received successfully. It will be processed within a maximum of {hours} hours. You will receive the gift invitation from the service provider—please check your email inbox.',
        submittedOnLabel: 'Submitted On',
        submittedDetailsLabel: 'Submitted Details',
        requestRefLabel: 'Request ID',
        statusLabel: 'Status',
        processedAtLabel: 'Processed',
        invitationSentAtLabel: 'Invitation Sent',
        activatedAtLabel: 'Activated',
        closeModal: 'Close',
        refreshButton: 'Refresh',
      },
      admin: {
        heading: 'Gift Center',
        subtitle:
          'Create and manage member gift offers with dynamic request forms and track manual gift fulfillment.',
        subTabOffers: 'Manage Offers',
        subTabRequests: 'Gift Requests',
        addOfferButton: 'Add Gift Offer',
        emptyOffers: 'No gift offers have been created yet.',
        colOffer: 'Gift Offer',
        colBenefit: 'Benefit',
        colFields: 'Form Fields',
        colProcessing: 'Processing',
        colMaxRequests: 'Limit',
        colOrder: 'Order',
        colStatus: 'Visibility',
        colActions: 'Actions',
        unlimitedLabel: 'Unlimited',
        fieldsCountSuffix: 'fields',
        deleteOfferConfirmTitle: 'Delete Gift Offer',
        deleteOfferConfirmMessage:
          'Permanently delete this gift offer? Offers that already have customer requests cannot be deleted—deactivate them instead.',
        offerModalCreateTitle: 'Create Gift Offer',
        offerModalEditTitle: 'Edit Gift Offer',
        saveOfferButton: 'Save Gift Offer',
        updateOfferButton: 'Update Gift Offer',
        offerImageSectionTitle: 'Gift Image (Optional)',
        offerImageHelper:
          'Upload to product-images bucket (JPG, PNG, WebP, AVIF up to 5 MB) or paste an HTTPS image URL.',
        offerImagePlaceholder: 'gifts/... or https://example.com/gift.webp',
        nameEnLabel: 'Gift Name (English)',
        nameArLabel: 'Gift Name (Arabic)',
        descriptionEnLabel: 'Description (English)',
        descriptionArLabel: 'Description (Arabic)',
        benefitEnLabel: 'Benefit Details (English)',
        benefitArLabel: 'Benefit Details (Arabic)',
        processingHoursLabel: 'Processing Time (Hours)',
        maxRequestsLabel: 'Max Requests (Optional)',
        maxRequestsPlaceholder: 'Leave blank for unlimited',
        sortOrderLabel: 'Display Order',
        isActiveLabel: 'Active for customers (is_active)',
        formFieldsSectionTitle: 'Dynamic Request Form Fields',
        formFieldsSectionSubtitle:
          'Define the inputs customers must complete when requesting this gift (e.g., Canva email). Never ask for passwords or verification codes.',
        addFieldButton: 'Add Field',
        noFieldsHint:
          'No custom form fields configured. Customers will submit directly using their account email.',
        fieldKeyLabel: 'Field Key (snake_case)',
        fieldTypeLabel: 'Field Type',
        fieldTypeEmail: 'Email (email)',
        fieldTypeText: 'Text (text)',
        fieldRequiredLabel: 'Required',
        fieldLabelEn: 'Label (English)',
        fieldLabelAr: 'Label (Arabic)',
        fieldPlaceholderEn: 'Placeholder (English)',
        fieldPlaceholderAr: 'Placeholder (Arabic)',
        removeFieldButton: 'Remove',
        requestsSearchPlaceholder: 'Search by customer, email, gift, or form data...',
        allOffersFilter: 'All Gift Offers',
        allStatusesFilter: 'All Statuses',
        sortNewest: 'Newest First',
        sortOldest: 'Oldest First',
        colRequestId: 'Request #',
        colGift: 'Gift',
        colCustomer: 'Customer',
        colAccountEmail: 'Account Email',
        colRequestData: 'Submitted Data',
        colDate: 'Date',
        colRequestStatus: 'Status',
        colAdminNote: 'Admin Note',
        emptyRequestsTitle: 'No matching gift requests',
        emptyRequestsBody:
          'Customer gift requests submitted from My Gifts will appear here for manual fulfillment.',
        manageRequestButton: 'Inspect / Update',
        copyButton: 'Copy',
        copiedLabel: 'Copied',
        requestModalTitle: 'Manage Gift Request',
        customerSection: 'Customer Account',
        submittedDataSection: 'Submitted Form Data',
        noSubmittedData: 'No form fields were submitted with this request.',
        timestampsSection: 'Status Timeline',
        createdAtLabel: 'Created',
        updatedAtLabel: 'Updated',
        processedAtLabel: 'Processed',
        invitationSentAtLabel: 'Invitation Sent',
        activatedAtLabel: 'Activated',
        notYetLabel: '—',
        adminNoteLabel: 'Internal Admin Note',
        adminNotePlaceholder:
          'Invitation details, verification note, or internal fulfillment remarks...',
        saveRequestButton: 'Save Request Update',
        savingRequest: 'Saving...',
        requestSavedNotice: 'Gift request status and timestamps updated.',
      },
    },
  },
  ar: {
    meta: {
      siteTitle: 'BuraqFlow — المنتجات والاشتراكات الرقمية المتميزة',
      siteTagline: 'تراخيص واشتراكات رقمية موثقة',
    },
    nav: {
      home: 'الرئيسية',
      products: 'المنتجات',
      contact: 'تواصل معنا',
      admin: 'الإدارة',
      orderTelegram: 'اطلب عبر تيليجرام',
      browseCatalog: 'تصفح المنتجات',
      openMenu: 'فتح القائمة',
      closeMenu: 'إغلاق القائمة',
      switchLanguage: 'English',
      account: 'حسابي',
      myOrders: 'طلباتي',
      myGifts: 'هداياي',
      signIn: 'تسجيل الدخول',
      register: 'إنشاء حساب',
      signOut: 'تسجيل الخروج',
    },
    previewNotice: {
      label: 'بيانات معاينة محلية',
      description:
        'متغيرات Supabase غير مُعدّة حالياً. يتم عرض بيانات معاينة محلية — اربط قاعدة بيانات Supabase لتحميل المخزون الفعلي.',
    },
    hero: {
      eyebrow: 'متجر الاشتراكات والمنتجات الرقمية',
      headline: 'أدوات رقمية احترافية واشتراكات موثقة بتجربة تسليم سلسة.',
      subheadline:
        'مجموعة مختارة من أدوات الذكاء الاصطناعي، وبرامج التصميم، ومونتاج الفيديو، ومساحات الإنتاجية السحابية بمدد شفافة وتنفيذ مباشر عبر حساب تيليجرام الرسمي.',
      searchPlaceholder: 'ابحث عن أدوات الذكاء الاصطناعي، Adobe، CapCut، Notion...',
      searchButton: 'بحث',
      primaryCta: 'استكشف الكتالوج',
      secondaryCta: 'تواصل عبر @BURAQFLOW',
      trustItems: [
        { label: 'قناة التنفيذ الرسمية', value: 'حساب @BURAQFLOW' },
        { label: 'تغطية الأقسام', value: '5 أقسام رئيسية' },
        { label: 'مدد الاشتراك', value: 'من شهر حتى 12 شهراً' },
        { label: 'لغات الدعم', value: 'العربية والإنجليزية' },
      ],
    },
    home: {
      categoriesTitle: 'تسوق حسب القسم',
      categoriesSubtitle: 'منظمة عبر خمس فئات رقمية أساسية للمبدعين والمطورين وفرق العمل.',
      viewAllCategories: 'عرض جميع المنتجات',
      itemsCount: 'منتج',
      featuredTitle: 'الاشتراكات المميزة',
      featuredSubtitle: 'باقات مختارة بعناية تمنحك أعلى قيمة لأعمال التصميم والذكاء الاصطناعي.',
      bestSellersTitle: 'الأكثر مبيعاً',
      bestSellersSubtitle: 'الاشتراكات الأكثر طلباً من قبل الأفراد والاستوديوهات.',
      latestTitle: 'أحدث الإضافات',
      latestSubtitle: 'تراخيص رقمية مضافة حديثاً وخيارات مدد اشتراك محدثة.',
      viewAllProducts: 'عرض كافة المنتجات',
      whyTitle: 'لماذا يختار المحترفون BuraqFlow',
      whySubtitle: 'تسليم رقمي مباشر وموثوق بدون رسوم مخفية أو وسطاء غير معروفين.',
      whyCards: [
        {
          title: 'تفعيل موثوق ونظيف',
          description:
            'يتم توفير كل ترخيص واشتراك بتعليمات واضحة سواء عبر الترقية على بريدك الشخصي أو عبر حساب خاص مخصص.',
        },
        {
          title: 'تنفيذ مباشر عبر تيليجرام',
          description:
            'تواصل مباشرة مع مكتب التنفيذ الرسمي @BURAQFLOW لتأكيد التوفر والمدة وحالة التفعيل بشكل فوري.',
        },
        {
          title: 'تسعير شفاف حسب المدة',
          description:
            'قارن بوضوح بين الباقات الشهرية والربع سنوية والسنوية قبل بدء الطلب دون أي تجديد تلقائي مفاجئ.',
        },
        {
          title: 'ضمان طوال مدة الاشتراك',
          description:
            'دعم مستمر وضمان فعّال طوال مدة الباقة المختارة مع خدمة عملاء سريعة باللغتين العربية والإنجليزية.',
        },
      ],
      faqTitle: 'الأسئلة الشائعة',
      faqSubtitle: 'إجابات واضحة حول آلية الطلب والتفعيل والدعم الفني في BuraqFlow.',
      faqs: [
        {
          question: 'كيف أطلب منتجاً من متجر BuraqFlow؟',
          answer:
            'اختر المنتج المطلوب وحدد مدة الاشتراك والكمية، ثم اضغط على زر «اطلب عبر تيليجرام». سيتم فتح محادثة مع الحساب الرسمي @BURAQFLOW برسالة جاهزة تتضمن تفاصيل طلبك لتقوم بإرسالها يدوياً وتأكيد التوفر.',
        },
        {
          question: 'هل يتم الدفع أو التسليم تلقائياً داخل الموقع؟',
          answer:
            'لا. في المرحلة الحالية يتم تأكيد الطلبات وتنفيذها يدوياً عبر حسابنا الرسمي على تيليجرام (@BURAQFLOW). الضغط على زر الطلب يجهّز الرسالة فقط ولا يقوم بخصم أي مبلغ أو تسجيل طلب تلقائياً.',
        },
        {
          question: 'كم يستغرق تفعيل الاشتراك بعد التأكيد؟',
          answer:
            'يتم تأكيد وتفعيل أغلب الطلبات خلال 10 إلى 30 دقيقة أثناء ساعات العمل اليومية (من 09:00 صباحاً حتى 11:00 مساءً بتوقيت UTC).',
        },
        {
          question: 'هل تعمل الاشتراكات على حسابي الشخصي؟',
          answer:
            'العديد من الباقات مثل Adobe Creative Cloud و Canva Pro و Microsoft 365 وترقيات التخزين السحابي تُفعّل مباشرة على بريدك الإلكتروني الشخصي، كما نوضح نوع التفعيل بدقة في صفحة كل منتج.',
        },
        {
          question: 'ماذا أفعل إذا واجهت مشكلة أثناء مدة الاشتراك؟',
          answer:
            'تواصل معنا في أي وقت عبر @BURAQFLOW على تيليجرام مع تفاصيل طلبك، حيث يشمل كل اشتراك نشط دعماً فنياً وضماناً طوال المدة المحددة.',
        },
      ],
      ctaBannerTitle: 'هل تحتاج باقات لفرق العمل أو طلبات خاصة؟',
      ctaBannerSubtitle:
        'راسل فريق التنفيذ مباشرة على تيليجرام للحصول على تسعير خاص للمقاعد المتعددة أو التجديدات السنوية أو البرامج غير المدرجة.',
      ctaBannerButton: 'تواصل مع @BURAQFLOW',
      betaAnnouncement: {
        badge: 'المتجر في المرحلة التجريبية',
        title: 'مرحباً بك في BuraqFlow!',
        intro: 'نعمل باستمرار على تطوير تجربتك وتوسيع خدماتنا الرقمية.',
        paymentTitle: 'وسائل الدفع',
        paymentDescription:
          'حالياً يتم تنسيق الطلبات والتأكيد والدفع يدوياً عبر تيليجرام الرسمي. وسائل دفع متعددة ستتوفر قريباً.',
        productsTitle: 'منتجات جديدة قريباً',
        productsDescription:
          'نعمل على إضافة المزيد من الاشتراكات والخدمات الرقمية إلى متجرنا.',
        giftsTitle: 'هدايا ترحيبية مجانية!',
        giftsDescription:
          'أنشئ حسابك واستفد من الهدايا المجانية المتاحة لأعضاء BuraqFlow.',
        primaryCta: 'إنشاء حساب مجاني',
        telegramCta: 'التواصل عبر تيليجرام',
      },
      welcomeGiftCta: {
        badge: '🎁 هدية ترحيبية مجانية',
        title: 'سجّل الآن واحصل على هديتك مجاناً!',
        description: 'انضم إلى BuraqFlow واستفد من الهدايا المجانية المتاحة لأعضائنا.',
        button: 'سجّل الآن',
      },
    },
    catalog: {
      pageTitle: 'كتالوج المنتجات الرقمية',
      pageSubtitle: 'تصفح الاشتراكات الموثقة وبرامج التصميم وأدوات الذكاء الاصطناعي والإنتاجية.',
      allCategories: 'جميع الأقسام',
      searchPlaceholder: 'ابحث باسم المنتج أو الرمز أو القسم...',
      sortLabel: 'ترتيب حسب',
      sortFeatured: 'المميزة',
      sortPopular: 'الأكثر طلباً',
      sortPriceAsc: 'السعر: من الأقل إلى الأعلى',
      sortPriceDesc: 'السعر: من الأعلى إلى الأقل',
      sortLatest: 'الأحدث إضافة',
      resultsCount: 'منتج',
      emptyTitle: 'لا توجد منتجات مطابقة',
      emptyDescription: 'جرّب تعديل عبارة البحث أو اختيار قسم آخر لعرض المنتجات المتاحة.',
      resetFilters: 'إعادة ضبط الفلاتر',
      errorTitle: 'تعذر تحميل المنتجات',
      retry: 'إعادة المحاولة',
      stockInStock: 'متوفر',
      stockLimited: 'كمية محدودة',
      stockOutOfStock: 'غير متوفر',
      viewDetails: 'التفاصيل',
      orderNow: 'اطلب',
      startingFrom: 'ابتداءً من',
      savePercent: 'وفر',
      featuredLabel: 'مميز',
      previousPage: 'السابق',
      nextPage: 'التالي',
      pageOf: 'صفحة',
    },
    productDetail: {
      backToCatalog: 'العودة إلى المنتجات',
      notFoundTitle: 'المنتج غير موجود',
      notFoundDescription: 'قد يكون هذا المنتج قد أُزيل أو أنه غير متاح حالياً في المتجر.',
      selectDuration: 'مدة الاشتراك',
      quantity: 'الكمية',
      totalPrice: 'الإجمالي المعروض',
      availability: 'حالة التوفر',
      productIdLabel: 'معرّف المنتج',
      fulfillmentLabel: 'طريقة التنفيذ',
      fulfillmentValue: 'تنفيذ يدوي عبر تيليجرام الرسمي (@BURAQFLOW)',
      featuresTitle: 'مميزات هذه الباقة',
      orderViaTelegram: 'اطلب عبر تيليجرام',
      outOfStockButton: 'غير متوفر حالياً',
      manualOrderNotice:
        'يفتح هذا الزر محادثة تيليجرام برسالة جاهزة. يجب إرسال الرسالة يدوياً إلى @BURAQFLOW لتأكيد الطلب، ولا يتم تحصيل أي دفع تلقائي على الموقع.',
      previewMessageToggle: 'معاينة رسالة الطلب الجاهزة',
      hideMessageToggle: 'إخفاء معاينة الرسالة',
      copyMessage: 'نسخ الرسالة',
      copiedMessage: 'تم النسخ',
      relatedTitle: 'منتجات ذات صلة',
      howItWorksTitle: 'خطوات الطلب اليدوي',
      howItWorksSteps: [
        'حدد الكمية المطلوبة أعلاه وأرسل طلبك بعد تسجيل الدخول إلى حساب العميل.',
        'يُحفظ طلبك بحالة «بانتظار التأكيد» مع رقم طلب رسمي وحساب السعر من الخادم.',
        'تواصل معنا عبر تيليجرام @BURAQFLOW مع رقم الطلب لتأكيد التوفر والدفع والتسليم اليدوي.',
      ],
      customerNoteLabel: 'ملاحظة على الطلب (اختياري)',
      customerNotePlaceholder:
        'تفاصيل اختيارية مثل البريد المطلوب للتفعيل أو معرّف تيليجرام أو أي ملاحظة...',
      placeOrderButton: 'تأكيد الطلب',
      placingOrder: 'جارٍ إرسال الطلب...',
      signInToOrder: 'سجّل الدخول لإتمام الطلب',
      registerToOrderPrompt: 'جديد في BuraqFlow؟ أنشئ حساب عميل الآن',
      orderConfirmedTitle: 'تم استلام طلبك بنجاح',
      orderConfirmedSubtitle:
        'تم تسجيل طلبك بنجاح! لإتمام التأكيد ومتابعة طلبك، اضغط على زر التواصل مع فريقنا عبر تيليجرام أسفل هذه الرسالة. سيساعدك فريقنا في استكمال الطلب يدوياً. لن يتم تحصيل أي مبلغ تلقائياً.',
      orderNumberLabel: 'رقم الطلب',
      serverTotalLabel: 'الإجمالي المؤكد',
      orderStatusLabel: 'الحالة الحالية',
      contactTelegramWithOrder: 'التواصل مع فريقنا عبر تيليجرام',
      viewOrderHistory: 'عرض سجل طلباتي',
      placeAnotherOrder: 'إنشاء طلب إضافي',
      directTelegramFallback: 'استفسر عبر تيليجرام',
    },
    contact: {
      pageTitle: 'التواصل والدعم الفني',
      pageSubtitle: 'تواصل مباشر مع فريق التنفيذ وخدمة العملاء في متجر BuraqFlow.',
      telegramCardTitle: 'حساب تيليجرام الرسمي',
      telegramCardDescription:
        'تُدار جميع الطلبات واستفسارات التوفر ومتابعة التفعيل والطلبات الخاصة حصرياً عبر حسابنا الرسمي الموثق @BURAQFLOW.',
      telegramButton: 'افتح @BURAQFLOW على تيليجرام',
      supportHoursTitle: 'ساعات الدعم',
      responseTimeLabel: 'متوسط وقت الرد',
      responseTimeValue: 'من 10 إلى 30 دقيقة خلال ساعات العمل',
      orderProcessTitle: 'آلية إتمام الطلب',
      orderProcessSubtitle: 'خطوات بسيطة وشفافة من اختيار الباقة وحتى التفعيل الكامل.',
      steps: [
        {
          title: '01. اختر المنتج والمدة',
          description: 'تصفح الكتالوج وحدد الباقة والمدة والكمية التي تناسب احتياجك بدقة.',
        },
        {
          title: '02. أرسل الرسالة الجاهزة عبر تيليجرام',
          description: 'اضغط على زر الطلب لفتح محادثة @BURAQFLOW بتفاصيل المنتج مجهزة مسبقاً ثم أرسلها يدوياً.',
        },
        {
          title: '03. التأكيد والتفعيل المباشر',
          description: 'يؤكد فريقنا التوفر ويشارك تفاصيل الدفع ويسلمك التفعيل مباشرة عبر تيليجرام.',
        },
      ],
      faqTitle: 'الأسئلة المتكررة للدعم',
    },
    footer: {
      description:
        'متجر متخصص في المنتجات الرقمية وأدوات الذكاء الاصطناعي وبرامج الإبداع بدعم وتنفيذ مباشر باللغتين العربية والإنجليزية.',
      marketplaceHeading: 'المتجر',
      categoriesHeading: 'الأقسام',
      supportHeading: 'الدعم والقناة الرسمية',
      officialTelegram: 'تيليجرام الرسمي',
      rightsReserved: 'جميع الحقوق محفوظة.',
      manualFulfillmentNote: 'التنفيذ اليدوي للطلبات عبر @BURAQFLOW.',
    },
    admin: {
      title: 'لوحة الإدارة',
      subtitle: 'إدارة المنتجات والمخزون والأقسام وصور المنتجات',
      backToStore: 'المتجر',
      signOut: 'تسجيل الخروج',
      loginTitle: 'تسجيل دخول المدير',
      loginSubtitle:
        'الوصول محصور بالمدراء المعتمدين في جدول admin_users عبر Supabase Auth وسياسات أمان الصفوف (RLS).',
      emailLabel: 'البريد الإلكتروني للمدير',
      passwordLabel: 'كلمة المرور',
      signInButton: 'الدخول إلى لوحة الإدارة',
      signingIn: 'جارٍ التحقق من الصلاحيات...',
      noPublicRegistration:
        'التسجيل العام لحسابات الإدارة معطّل. يجب وجود حساب المدير في Supabase Auth وإدراج user_id الخاص به في جدول admin_users.',
      unauthorizedTitle: 'صلاحيات المدير مطلوبة',
      unauthorizedDescription:
        'تم تسجيل دخول حسابك ولكن معرّف المستخدم (user_id) غير موجود في جدول admin_users. الوصول والتعديل محظوران.',
      notConfiguredTitle: 'يلزم ربط Supabase لتفعيل لوحة الإدارة الحية',
      notConfiguredDescription:
        'أضف متغيرات VITE_SUPABASE_URL و VITE_SUPABASE_ANON_KEY لتفعيل تسجيل دخول المدير والاتصال بمشروع Supabase الخاص بك.',
      openPreviewMode: 'استعراض هيكل لوحة الإدارة (معاينة للقراءة فقط)',
      exitPreviewMode: 'إغلاق وضع المعاينة',
      previewBannerTitle: 'وضع المعاينة للقراءة فقط',
      previewBannerText:
        'قاعدة بيانات Supabase غير مرتبطة حالياً. عمليات المصادقة والتعديل معطلة لحين إعداد مفاتيح الاتصال الفعلية.',
      tabs: {
        overview: 'نظرة عامة',
        products: 'المنتجات',
        categories: 'الأقسام',
        orders: 'الطلبات',
        gifts: 'إدارة الهدايا',
        customers: 'العملاء',
        settings: 'الإعدادات',
      },
      metrics: {
        totalProducts: 'إجمالي المنتجات',
        activeProducts: 'المنتجات النشطة',
        lowOrOutStock: 'مخزون منخفض / نافد',
        activeCategories: 'الأقسام النشطة',
        recordedOrders: 'الطلبات المسجلة',
        registeredCustomers: 'العملاء',
      },
      overview: {
        dataSourceLabel: 'مصدر البيانات الحالي',
        liveSupabase: 'قاعدة بيانات Supabase الحية',
        localPreview: 'بيانات معاينة محلية (للقراءة فقط)',
        fulfillmentModeLabel: 'آلية التنفيذ',
        fulfillmentModeValue: 'يدوي عبر تيليجرام (@BURAQFLOW)',
        roadmapTitle: 'جاهزية البنية للمراحل المستقبلية',
        roadmapSubtitle: 'أعمدة قاعدة البيانات وبنية الخدمات مجهزة للتوسع دون إعادة بناء.',
        roadmapItems: [
          { name: 'التحقق المباشر من مدفوعات USDT / Binance BEP20', status: 'البنية جاهزة' },
          { name: 'إدارة المخزون الرقمي والتسليم التلقائي', status: 'البنية جاهزة' },
          { name: 'إشعارات الطلبات التلقائية عبر بوت تيليجرام', status: 'مرحلة قادمة' },
          { name: 'حسابات العملاء وسجل الطلبات', status: 'سياسات RLS جاهزة' },
          { name: 'تكامل واجهة برمجة الموزعين (Distributor API)', status: 'البنية جاهزة' },
        ],
      },
      products: {
        heading: 'إدارة المنتجات',
        addButton: 'إضافة منتج',
        searchPlaceholder: 'تصفية المنتجات...',
        colProduct: 'المنتج',
        colCategory: 'القسم',
        colPrice: 'السعر',
        colDuration: 'المدة',
        colStock: 'المخزون',
        colOrder: 'الترتيب',
        colStatus: 'الظهور',
        colActions: 'إجراءات',
        active: 'نشط',
        hidden: 'مخفي',
        empty: 'لا توجد منتجات في الكتالوج.',
        modalTitle: 'إضافة منتج جديد',
        editModalTitle: 'تعديل المنتج',
        saveProduct: 'حفظ المنتج',
        updateProduct: 'تحديث المنتج',
        cancel: 'إلغاء',
        editAction: 'تعديل',
        deleteAction: 'حذف',
        deleteConfirmTitle: 'حذف المنتج',
        deleteConfirmMessage:
          'هل أنت متأكد من حذف هذا المنتج نهائياً مع صورته المرفوعة في التخزين السحابي؟',
        confirmDelete: 'تأكيد الحذف',
        readOnlyNotice: 'اربط Supabase وسجّل الدخول كمدير لإضافة أو تعديل أو حذف المنتجات.',
        uploadImage: 'رفع صورة',
        replaceImage: 'استبدال الصورة',
        removeImage: 'إزالة',
        uploadingImage: 'جارٍ الرفع إلى product-images...',
      },
      categories: {
        heading: 'أقسام المنتجات',
        addButton: 'إضافة قسم',
        createModalTitle: 'إنشاء قسم جديد',
        editModalTitle: 'تعديل القسم',
        saveCategory: 'حفظ القسم',
        colNameEn: 'الاسم بالإنجليزية',
        colNameAr: 'الاسم بالعربية',
        colSlug: 'المعرّف النصي',
        colOrder: 'الترتيب',
        colStatus: 'الحالة',
        colActions: 'إجراءات',
        deleteConfirmTitle: 'حذف القسم',
        deleteConfirmMessage:
          'هل تريد حذف هذا القسم؟ لا يمكن حذف قسم مرتبط بمنتجات حالية قبل نقلها لقسم آخر.',
        empty: 'لا توجد أقسام حالياً.',
      },
      orders: {
        heading: 'سجل الطلبات',
        subtitle: 'مجهز لطلبات تيليجرام اليدوية ومسارات الدفع التلقائي المستقبلية عبر USDT / BEP20.',
        emptyTitle: 'لا توجد طلبات مسجلة في قاعدة البيانات بعد',
        emptyDescription:
          'تُرسل الطلبات في المرحلة الأولى مباشرة من العملاء عبر تيليجرام (@BURAQFLOW) ولا تُسجل تلقائياً حتى تفعيل مسار الطلبات الخلفي.',
        colOrderNumber: 'رقم الطلب',
        colCustomer: 'تيليجرام / العميل',
        colChannel: 'القناة',
        colPayment: 'الدفع',
        colTotal: 'الإجمالي',
        colStatus: 'الحالة',
        colDate: 'التاريخ',
      },
      customers: {
        heading: 'دليل العملاء',
        subtitle: 'مهيأ لمتابعة العملاء وحسابات المستخدمين المستقبلية.',
        emptyTitle: 'لا يوجد عملاء مسجلون بعد',
        emptyDescription:
          'ستظهر بيانات العملاء هنا فور البدء بحفظ الطلبات أو تفعيل حسابات العملاء في Supabase.',
        colName: 'الاسم الكامل',
        colTelegram: 'تيليجرام',
        colEmail: 'البريد الإلكتروني',
        colLanguage: 'اللغة',
        colCreated: 'تاريخ الإضافة',
      },
      settings: {
        heading: 'إعدادات المتجر',
        subtitle: 'إدارة هوية المتجر وشريط الإعلانات وقنوات التواصل الرسمية.',
        storeName: 'اسم المتجر',
        telegramHandle: 'معرّف تيليجرام الرسمي',
        announcementEn: 'شريط الإعلانات (بالإنجليزية)',
        announcementAr: 'شريط الإعلانات (بالعربية)',
        currency: 'العملة الافتراضية',
        defaultLanguage: 'اللغة الافتراضية',
        saveSettings: 'حفظ الإعدادات',
        savedNotice: 'تم حفظ الإعدادات في Supabase.',
        futureFlagsTitle: 'خصائص المراحل المستقبلية',
        usdtFlag: 'التحقق المباشر لمدفوعات USDT / BEP20',
        autoDeliveryFlag: 'التسليم التلقائي للمخزون الرقمي',
        plannedLabel: 'غير مفعّلة في المرحلة الأولى',
      },
      connection: {
        testButton: 'اختبار الاتصال الحي',
        testing: 'جارٍ الاختبار...',
        connected: 'متصل بقاعدة بيانات Supabase',
        failed: 'تعذر الاتصال',
      },
      ordersManager: {
        heading: 'طلبات العملاء',
        subtitle:
          'استعرض جميع طلبات العملاء، وحدّث حالات التنفيذ يدوياً، وأضف ملاحظات الإدارة الداخلية.',
        searchPlaceholder: 'ابحث برقم الطلب أو اسم العميل...',
        allStatuses: 'جميع الحالات',
        colOrderNumber: 'رقم الطلب',
        colCustomer: 'العميل',
        colItems: 'المنتجات',
        colTotal: 'الإجمالي',
        colStatus: 'الحالة',
        colDate: 'التاريخ',
        colActions: 'إجراءات',
        manageButton: 'عرض / تحديث',
        emptyTitle: 'لا توجد طلبات مطابقة',
        emptyDescription:
          'ستظهر طلبات العملاء المُرسلة من المتجر هنا للمراجعة والتأكيد والتنفيذ اليدوي.',
        modalTitle: 'إدارة الطلب',
        customerSection: 'بيانات العميل',
        customerName: 'الاسم الكامل',
        customerEmail: 'بريد حساب BuraqFlow',
        customerPhone: 'رقم الهاتف',
        customerId: 'معرّف المستخدم',
        noProfileValue: 'Not provided',
        copyButton: 'نسخ',
        copiedLabel: 'تم النسخ',
        itemsSection: 'المنتجات المطلوبة (لقطات الأسعار)',
        customerNoteLabel: 'ملاحظة العميل',
        noCustomerNote: 'لا توجد ملاحظة من العميل.',
        adminNoteLabel: 'ملاحظة الإدارة الداخلية',
        adminNotePlaceholder: 'مرجع تأكيد الدفع أو ملاحظات التسليم أو تعليقات داخلية...',
        statusLabel: 'حالة الطلب',
        saveChanges: 'حفظ تحديث الطلب',
        saving: 'جارٍ الحفظ...',
        savedNotice: 'تم تحديث حالة الطلب وملاحظة الإدارة.',
        subtotalLabel: 'المجموع الفرعي',
        totalLabel: 'إجمالي الطلب',
      },
    },
    orderStatuses: {
      pending_confirmation: 'بانتظار التأكيد',
      awaiting_payment: 'بانتظار الدفع',
      payment_submitted: 'تم إرسال إثبات الدفع',
      paid: 'مدفوع',
      processing: 'قيد التنفيذ',
      fulfilled: 'مكتمل التسليم',
      cancelled: 'ملغي',
      rejected: 'مرفوض',
    },
    account: {
      title: 'حساب العميل',
      subtitle: 'أدر بيانات ملفك الشخصي وتابع حالة طلباتك اليدوية.',
      navProfile: 'الملف الشخصي',
      navOrders: 'سجل الطلبات',
      navGifts: 'هداياي',
      loginTitle: 'تسجيل دخول العميل',
      loginSubtitle: 'سجّل الدخول لتقديم الطلبات ومتابعة سجل طلباتك في BuraqFlow.',
      registerTitle: 'إنشاء حساب عميل',
      registerSubtitle: 'أنشئ حساباً لتقديم الطلبات ومتابعة تأكيدها وتسليمها.',
      resetTitle: 'إعادة تعيين كلمة المرور',
      resetSubtitle: 'أدخل بريدك الإلكتروني لاستلام رابط إعادة تعيين كلمة المرور.',
      newPasswordTitle: 'تعيين كلمة مرور جديدة',
      newPasswordSubtitle: 'أدخل كلمة مرور جديدة لحساب العميل الخاص بك في BuraqFlow.',
      emailLabel: 'البريد الإلكتروني',
      passwordLabel: 'كلمة المرور',
      confirmPasswordLabel: 'تأكيد كلمة المرور',
      fullNameLabel: 'الاسم الكامل',
      phoneLabel: 'رقم الهاتف',
      phoneOptionalHint: 'اختياري',
      signInButton: 'تسجيل الدخول',
      signingIn: 'جارٍ تسجيل الدخول...',
      registerButton: 'إنشاء الحساب',
      registering: 'جارٍ إنشاء الحساب...',
      forgotPasswordLink: 'نسيت كلمة المرور؟',
      sendResetButton: 'إرسال رابط إعادة التعيين',
      sendingReset: 'جارٍ إرسال الرابط...',
      updatePasswordButton: 'تحديث كلمة المرور',
      updatingPassword: 'جارٍ تحديث كلمة المرور...',
      resetEmailSentTitle: 'تم إرسال رابط إعادة التعيين',
      resetEmailSentBody:
        'إذا كان هناك حساب مرتبط بهذا البريد الإلكتروني، فقد تم إرسال رابط إعادة تعيين كلمة المرور. افتح الرابط لتعيين كلمة مرور جديدة.',
      passwordUpdatedNotice: 'تم تحديث كلمة المرور بنجاح. يمكنك المتابعة إلى حسابك.',
      passwordMismatchError: 'كلمتا المرور غير متطابقتين.',
      passwordLengthError: 'يجب أن تتكون كلمة المرور من 6 أحرف على الأقل.',
      noAccountPrompt: 'ليس لديك حساب عميل بعد؟',
      createAccountLink: 'أنشئ حساباً الآن',
      haveAccountPrompt: 'لديك حساب بالفعل؟',
      signInLink: 'سجّل الدخول',
      backToLogin: 'العودة لتسجيل الدخول',
      emailConfirmTitle: 'تأكيد بريدك الإلكتروني',
      emailConfirmBody:
        'تم إنشاء حسابك بنجاح. يرجى فتح بريدك الإلكتروني والضغط على رابط التأكيد قبل تسجيل الدخول.',
      redirectNotice: 'سجّل الدخول أو أنشئ حساباً لمتابعة طلب المنتج الذي اخترته.',
      notConfiguredTitle: 'يلزم ربط Supabase',
      notConfiguredBody:
        'تتطلب مصادقة العملاء تهيئة متغيرات VITE_SUPABASE_URL و VITE_SUPABASE_ANON_KEY.',
      profileHeading: 'البيانات الشخصية',
      profileSubtitle: 'حدّث بيانات التواصل الخاصة بك لمتابعة الطلبات.',
      accountEmailLabel: 'البريد الإلكتروني للحساب',
      accountEmailHint: 'مُدار عبر Supabase Authentication',
      saveProfileButton: 'حفظ التعديلات',
      savingProfile: 'جارٍ الحفظ...',
      profileSavedNotice: 'تم حفظ بيانات الملف الشخصي بنجاح.',
      memberSinceLabel: 'عضو منذ',
      ordersHeading: 'سجل الطلبات',
      ordersSubtitle: 'تابع جميع الطلبات المُرسلة من حسابك وحالتها الحالية.',
      ordersEmptyTitle: 'لا توجد طلبات حتى الآن',
      ordersEmptyBody:
        'بمجرد تقديم طلب من الكتالوج، ستظهر هنا أرقام طلباتك والمنتجات وحالة التنفيذ.',
      browseProductsCta: 'تصفح المنتجات',
      orderDateLabel: 'تاريخ الطلب',
      orderTotalLabel: 'الإجمالي',
      orderItemsHeading: 'المنتجات المطلوبة',
      viewDetails: 'عرض التفاصيل',
      hideDetails: 'إخفاء التفاصيل',
      quantityLabel: 'الكمية',
      unitPriceLabel: 'سعر الوحدة',
      lineTotalLabel: 'المجموع',
      yourNoteLabel: 'ملاحظتك',
      contactSupportOrder: 'تواصل مع @BURAQFLOW بخصوص هذا الطلب',
      manualProcessReminder:
        'جميع الطلبات تُؤكد وتُدفع وتُسلّم يدوياً عبر حساب تيليجرام الرسمي @BURAQFLOW.',
      loadingAccount: 'جارٍ تحميل حسابك...',
      gmailOnlyHint: 'عناوين Gmail فقط (@gmail.com)',
      gmailOnlyError:
        'يُقبل البريد الإلكتروني المنتهي بـ @gmail.com فقط. لا يُسمح بعناوين Outlook أو Yahoo أو أي نطاق آخر.',
      invalidEmailError:
        'يرجى إدخال عنوان بريد Gmail صحيح (مثال: name@gmail.com).',
      fullNameRequiredError: 'الاسم الكامل مطلوب.',
      emailAlreadyRegisteredError:
        'يوجد حساب مسجل مسبقاً لهذا البريد الإلكتروني. يرجى تسجيل الدخول أو استعادة كلمة المرور.',
      emailNotConfirmedError:
        'لم يتم تأكيد بريدك الإلكتروني بعد. يرجى فتح صندوق بريد Gmail والضغط على رابط التأكيد قبل تسجيل الدخول.',
      invalidCredentialsError:
        'البريد الإلكتروني أو كلمة المرور غير صحيحة. يرجى التحقق والمحاولة مرة أخرى.',
      rateLimitError:
        'محاولات كثيرة متتالية. يرجى الانتظار قليلاً ثم المحاولة مرة أخرى.',
      canonicalEmailUsedNote: 'تم تسجيل الحساب باستخدام عنوان Gmail الموحّد:',
      resendConfirmButton: 'إعادة إرسال رسالة التأكيد',
      resendingConfirm: 'جارٍ إعادة إرسال رسالة التأكيد...',
      resendConfirmSuccess:
        'تم إرسال رسالة تأكيد جديدة. يرجى التحقق من بريدك الوارد أو مجلد الرسائل غير المرغوب فيها في Gmail.',
      resendCooldownHint: 'يمكنك إعادة الإرسال بعد',
      secondsShort: 'ث',
    },
    giftStatuses: {
      short: {
        pending: 'تم الاستلام',
        processing: 'قيد المعالجة',
        invitation_sent: 'تم إرسال الدعوة',
        activated: 'تم التفعيل',
        rejected: 'مرفوض',
      },
      customer: {
        pending: 'تم استلام طلبك.',
        processing: 'طلبك قيد المعالجة.',
        invitation_sent: 'تم إرسال الدعوة إليك.',
        activated: 'تم تفعيل هديتك.',
        rejected: 'تعذر قبول طلبك.',
      },
    },
    gifts: {
      customer: {
        heading: 'هداياي',
        subtitle:
          'استعرض الهدايا الرقمية المتاحة لأعضاء BuraqFlow وتابع حالة طلبات الهدايا الخاصة بك.',
        availableOffersHeading: 'الهدايا المتاحة',
        myRequestsHeading: 'سجل طلبات الهدايا',
        emptyOffersTitle: 'لا توجد هدايا متاحة حالياً',
        emptyOffersBody:
          'تابع هذه الصفحة قريباً للاطلاع على أحدث الهدايا والمزايا الرقمية لأعضاء المتجر.',
        emptyRequestsTitle: 'لا توجد طلبات هدايا بعد',
        emptyRequestsBody:
          'عند طلب أي هدية متاحة أعلاه، ستظهر تفاصيل الطلب وحالة معالجته وتفعيله هنا.',
        processingTimeLabel: 'مدة المعالجة',
        hoursUnit: 'ساعة',
        benefitLabel: 'المنفعة',
        requestGiftButton: 'طلب الهدية',
        viewDetailsButton: 'عرض التفاصيل والطلب',
        viewMyRequestButton: 'عرض حالة طلبي',
        alreadyRequestedBadge: 'تم الطلب',
        submitRequestButton: 'إرسال طلب الهدية',
        submittingRequest: 'جارٍ إرسال الطلب...',
        requestFormHeading: 'بيانات طلب الهدية',
        requiredFieldError: 'هذا الحقل مطلوب.',
        invalidEmailFieldError: 'يرجى إدخال عنوان بريد إلكتروني صحيح.',
        fieldTooLongError: 'القيمة تتجاوز الحد الأقصى المسموح به.',
        alreadyRequestedError:
          'لقد قمت بتقديم طلب لهذه الهدية مسبقاً من هذا الحساب.',
        maxRequestsReachedError:
          'وصل هذا العرض إلى الحد الأقصى المسموح به من الطلبات.',
        offerInactiveError: 'هذه الهدية غير متاحة للطلب حالياً.',
        confirmEmailRequiredError:
          'يرجى تأكيد بريدك الإلكتروني أولاً قبل تقديم طلب هدية.',
        genericSubmitError: 'تعذر إرسال طلب الهدية. يرجى المحاولة مرة أخرى.',
        successMessageTemplate:
          'تم استلام طلبك بنجاح. ستتم معالجة طلبك خلال مدة أقصاها {hours} ساعة. ستصلك دعوة الهدية عبر الجهة المقدمة للخدمة، يرجى مراجعة بريدك الإلكتروني.',
        submittedOnLabel: 'تاريخ التقديم',
        submittedDetailsLabel: 'البيانات المُدخلة',
        requestRefLabel: 'رقم الطلب',
        statusLabel: 'الحالة',
        processedAtLabel: 'تاريخ المعالجة',
        invitationSentAtLabel: 'تاريخ إرسال الدعوة',
        activatedAtLabel: 'تاريخ التفعيل',
        closeModal: 'إغلاق',
        refreshButton: 'تحديث',
      },
      admin: {
        heading: 'إدارة الهدايا',
        subtitle:
          'أنشئ عروض الهدايا وتحكم في نماذجها الديناميكية وتابع طلبات الزبائن وتحديث حالاتها يدوياً.',
        subTabOffers: 'إدارة العروض',
        subTabRequests: 'طلبات الهدايا',
        addOfferButton: 'إضافة هدية',
        emptyOffers: 'لم يتم إنشاء أي عروض هدايا حتى الآن.',
        colOffer: 'الهدية',
        colBenefit: 'المنفعة',
        colFields: 'الحقول',
        colProcessing: 'المعالجة',
        colMaxRequests: 'الحد الأقصى',
        colOrder: 'الترتيب',
        colStatus: 'الحالة',
        colActions: 'إجراءات',
        unlimitedLabel: 'بدون حد',
        fieldsCountSuffix: 'حقول',
        deleteOfferConfirmTitle: 'حذف عرض الهدية',
        deleteOfferConfirmMessage:
          'هل تريد حذف هذا العرض نهائياً؟ لا يمكن حذف العروض المرتبطة بطلبات زبائن؛ يمكنك إيقاف تفعيلها بدلاً من ذلك.',
        offerModalCreateTitle: 'إضافة هدية جديدة',
        offerModalEditTitle: 'تعديل بيانات الهدية',
        saveOfferButton: 'حفظ الهدية',
        updateOfferButton: 'تحديث الهدية',
        offerImageSectionTitle: 'صورة الهدية (اختياري)',
        offerImageHelper:
          'ارفع صورة إلى product-images (بحد أقصى 5 ميجابايت) أو أدخل رابط صورة HTTPS مباشر.',
        offerImagePlaceholder: 'gifts/... أو https://example.com/gift.webp',
        nameEnLabel: 'اسم الهدية (إنجليزي)',
        nameArLabel: 'اسم الهدية (عربي)',
        descriptionEnLabel: 'وصف الهدية (إنجليزي)',
        descriptionArLabel: 'وصف الهدية (عربي)',
        benefitEnLabel: 'تفاصيل المنفعة (إنجليزي)',
        benefitArLabel: 'تفاصيل المنفعة (عربي)',
        processingHoursLabel: 'مدة المعالجة (بالساعات)',
        maxRequestsLabel: 'الحد الأقصى للطلبات (اختياري)',
        maxRequestsPlaceholder: 'اتركه فارغاً ليكون بدون حد',
        sortOrderLabel: 'ترتيب العرض',
        isActiveLabel: 'متاحة للطلب في حسابات الزبائن (is_active)',
        formFieldsSectionTitle: 'حقول النموذج الديناميكي للزبون',
        formFieldsSectionSubtitle:
          'حدد الحقول التي يملؤها الزبون عند طلب هذه الهدية (مثل بريد Canva). لا تطلب كلمات المرور أو رموز التحقق أبداً.',
        addFieldButton: 'إضافة حقل',
        noFieldsHint:
          'لا توجد حقول إضافية محددة. سيتم تقديم الطلب مباشرة باستخدام بريد حساب الزبون.',
        fieldKeyLabel: 'مفتاح الحقل (بالإنجليزية مثل canva_email)',
        fieldTypeLabel: 'نوع الحقل',
        fieldTypeEmail: 'بريد إلكتروني (email)',
        fieldTypeText: 'نص (text)',
        fieldRequiredLabel: 'حقل مطلوب',
        fieldLabelEn: 'العنوان (إنجليزي)',
        fieldLabelAr: 'العنوان (عربي)',
        fieldPlaceholderEn: 'النص التوضيحي (إنجليزي)',
        fieldPlaceholderAr: 'النص التوضيحي (عربي)',
        removeFieldButton: 'حذف',
        requestsSearchPlaceholder: 'ابحث بالاسم أو البريد أو الهدية أو بيانات الطلب...',
        allOffersFilter: 'جميع الهدايا',
        allStatusesFilter: 'جميع الحالات',
        sortNewest: 'الأحدث أولاً',
        sortOldest: 'الأقدم أولاً',
        colRequestId: 'رقم الطلب',
        colGift: 'الهدية',
        colCustomer: 'الزبون',
        colAccountEmail: 'بريد الحساب',
        colRequestData: 'بيانات الطلب',
        colDate: 'التاريخ',
        colRequestStatus: 'الحالة',
        colAdminNote: 'ملاحظة الإدارة',
        emptyRequestsTitle: 'لا توجد طلبات هدايا مطابقة',
        emptyRequestsBody:
          'ستظهر هنا طلبات الهدايا التي يرسلها الزبائن من صفحة هداياي لمعالجتها يدوياً.',
        manageRequestButton: 'عرض / تحديث',
        copyButton: 'نسخ',
        copiedLabel: 'تم النسخ',
        requestModalTitle: 'إدارة طلب الهدية',
        customerSection: 'بيانات حساب الزبون',
        submittedDataSection: 'بيانات الطلب المُدخلة',
        noSubmittedData: 'لا توجد بيانات نموذج مرفقة مع هذا الطلب.',
        timestampsSection: 'السجل الزمني للحالة',
        createdAtLabel: 'تاريخ التقديم',
        updatedAtLabel: 'آخر تحديث',
        processedAtLabel: 'تاريخ المعالجة',
        invitationSentAtLabel: 'تاريخ إرسال الدعوة',
        activatedAtLabel: 'تاريخ التفعيل',
        notYetLabel: '—',
        adminNoteLabel: 'ملاحظة إدارية داخلية',
        adminNotePlaceholder:
          'تفاصيل الدعوة أو ملاحظات التحقق أو تعليقات داخلية للإدارة...',
        saveRequestButton: 'حفظ التحديث',
        savingRequest: 'جارٍ الحفظ...',
        requestSavedNotice: 'تم تحديث حالة الطلب والتواريخ المرتبطة بها.',
      },
    },
  },
};
