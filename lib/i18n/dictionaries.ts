import type { Locale } from "./config";

type Dict = {
  brand: string;
  nav: {
    home: string;
    catalog: string;
    offers: string;
    cart: string;
    contact: string;
    admin: string;
    story: string;
    traders: string;
    shipping: string;
    primaryAria: string;
    mobileAria: string;
    languageAria: string;
    /** Supports `{n}` placeholder for the item count. */
    cartAria: string;
  };
  home: {
    headline: string;
    sub: string;
    heroLabel: string;
    ctaCatalog: string;
    ctaOffers: string;
    ctaStory: string;
    handoffTitle: string;
    handoffStep1: string;
    handoffStep2: string;
    handoffStep3: string;
    traderBandTitle: string;
    traderBandLead: string;
    traderBandCta: string;
    latestPieces: string;
    viewCollection: string;
    introEyebrow: string;
    introTitle: string;
    introBody: string;
    featuredEyebrow: string;
    featuredTitle: string;
    featuredIntro: string;
    featuredLead: string;
    featuredEmpty: string;
    available: string;
    unavailable: string;
    categoriesEyebrow: string;
    categoriesTitle: string;
    categoriesIntro: string;
    categoriesCta: string;
    categoryDescInstruments: string;
    categoryDescAccessories: string;
    categoryDescEconomy: string;
    categoryDescMid: string;
    categoryDescProfessional: string;
    categoryDescVip: string;
    oudEyebrow: string;
    oudTitle: string;
    oudBody: string;
    oudDetail: string;
    discoveryEyebrow: string;
    discoveryTitle: string;
    discoverySub: string;
    discoveryEmpty: string;
    discoveryCta: string;
    principlesEyebrow: string;
    principlesTitle: string;
    principleRare: string;
    principleSelected: string;
    principleAuthentic: string;
    principleConsidered: string;
    heroFeatRare: string;
    heroFeatSelected: string;
    heroFeatAuthentic: string;
    heroFeatConsidered: string;
    finalCtaTitle: string;
    finalCtaSub: string;
    finalCtaButton: string;
    finalCtaSecondary: string;
    viewProduct: string;
    footerTagline: string;
    footerRights: string;
    footerNewTab: string;
    footerExplore: string;
    search: string;
    searchPlaceholder: string;
    searchEmpty: string;
    searchResults: string;
    closeSearch: string;
    shortcutCatalog: string;
    shortcutAvailable: string;
    shortcutLatest: string;
    shortcutOffers: string;
    shortcutCategories: string;
    pieces: string;
    featuredInstrumentEyebrow: string;
    mosaicEyebrow: string;
    mosaicTitle: string;
    curatedRailEyebrow: string;
    curatedRailTitle: string;
    latestRailEyebrow: string;
    latestRailTitle: string;
    secondaryRailEyebrow: string;
    secondaryRailTitle: string;
    attributeEyebrow: string;
    attributeTitle: string;
    attributeAll: string;
    filterAvailable: string;
    filterUnavailable: string;
    quickView: string;
    quickViewClose: string;
    viewDetails: string;
    compare: string;
    compareAdd: string;
    compareRemove: string;
    compareTitle: string;
    compareEmpty: string;
    compareClear: string;
    compareMax: string;
    price: string;
    requestPiece: string;
    featuredOfferEyebrow: string;
    featuredOfferCta: string;
  };
  catalog: {
    title: string;
    empty: string;
    emptyHint: string;
    search: string;
    filters: string;
    allCategories: string;
    lead: string;
    photoCaption: string;
    filtersTitle: string;
    typeLabel: string;
    priceLabel: string;
    priceMin: string;
    priceMax: string;
    /** Hint shown beside price inputs (currency is commercially open). */
    priceCurrencyHint: string;
    /** Short adornment inside min/max fields. */
    priceCurrencyShort: string;
    showResultsForms: {
      zero: string;
      one: string;
      two: string;
      few: string;
      many: string;
      other: string;
    };
    priceApply: string;
    sortLabel: string;
    sortNew: string;
    sortPriceAsc: string;
    sortPriceDesc: string;
    clearAll: string;
    clearFilters: string;
    activeFilters: string;
    removeFilter: string;
    noResults: string;
    noResultsHint: string;
    resultsUpdated: string;
    showResults: string;
    loadMore: string;
    showing: string;
    quickAdd: string;
    quickAdded: string;
    priceFrom: string;
    priceTo: string;
    searchLabel: string;
  };
  offers: {
    title: string;
    sub: string;
    empty: string;
    back: string;
    relatedProduct: string;
    viewOffer: string;
    eyebrow: string;
    askAbout: string;
  };
  product: {
    addToCart: string;
    unavailable: string;
    specs: string;
    priceOnRequest: string;
    available: string;
    unavailableReason: string;
    contactUs: string;
    added: string;
    description: string;
    related: string;
    breadcrumb: string;
    addedToast: string;
    viewCart: string;
    galleryLabel: string;
    galleryShowImage: string;
    galleryEnlarge: string;
    galleryPrev: string;
    galleryNext: string;
    galleryCounter: string;
    galleryPhoto: string;
    galleryVideo: string;
    galleryAudio: string;
    galleryPlayVideo: string;
    galleryPauseVideo: string;
    galleryListen: string;
    priceWas: string;
    priceNow: string;
    onSale: string;
    extras: string;
    aboutThisPiece: string;
    featureBullets: string;
    craftStory: string;
    craftStoryBody: string;
    soundStory: string;
    soundStoryBody: string;
    trustNoPayment: string;
    trustHandoff: string;
    trustUnique: string;
    trustWhatsApp: string;
    qtyLabel: string;
    oudSpecs: {
      title: string;
      wood: string;
      measures: string;
      details: string;
      back: string;
      face: string;
      pegs: string;
      fingerboard: string;
      bridge: string;
      bridgeMount: string;
      faceWidth: string;
      faceDepth: string;
      faceLength: string;
      neckLength: string;
      stringLength: string;
      standardNeck: string;
      standardNeckYes: string;
      standardNeckNo: string;
      finish: string;
      mm: string;
      bridgeMountFixed: string;
      bridgeMountFloating: string;
    };
  };
  cart: {
    title: string;
    empty: string;
    continue: string;
    remove: string;
    emptyTitle: string;
    emptyBody: string;
    listLabel: string;
    /** `{n}` = total pieces. */
    itemsCount: string;
    /** `{name}` placeholder. */
    qtyLabel: string;
    /** `{name}` placeholder. */
    removeAria: string;
    increase: string;
    decrease: string;
    unitPrice: string;
    lineTotal: string;
    summaryTitle: string;
    summaryTotal: string;
    summaryNote: string;
    /** `{n}` = max stock units. */
    stockMax: string;
  };
  request: {
    title: string;
    name: string;
    phone: string;
    phonePlaceholder: string;
    phoneHelper: string;
    notes: string;
    country: string;
    shippingNote: string;
    submit: string;
    success: string;
    openWhatsApp: string;
    handoffHint: string;
    messagePreview: string;
    listEmpty: string;
    /** Contains a `{link}` placeholder replaced by the privacy link. */
    privacyConsent: string;
    privacyLink: string;
    successTitle: string;
    referenceLabel: string;
    copyReference: string;
    copyMessage: string;
    copied: string;
    copyFailed: string;
    nextStep: string;
    emptyTitle: string;
    emptyBody: string;
    summaryTitle: string;
    backToCart: string;
    submitting: string;
    opening: string;
  };
  returns: {
    title: string;
    daysBadge: string;
    noChangeOfMind: string;
    excludedTitle: string;
    defectTitle: string;
    changeOfMindTitle: string;
    remedyTitle: string;
    termsTitle: string;
    misuseTitle: string;
    expertTitle: string;
    forceMajeureTitle: string;
    conditionTitle: string;
    packagingTitle: string;
    accessoriesTitle: string;
    shippingTitle: string;
    slaTitle: string;
    requestCta: string;
    formTitle: string;
    orderReference: string;
    name: string;
    phone: string;
    email: string;
    claimKind: string;
    claimChangeOfMind: string;
    claimDefect: string;
    claimNotAsDescribed: string;
    reason: string;
    detail: string;
    photos: string;
    confirmCondition: string;
    confirmPackaging: string;
    confirmAccessories: string;
    submit: string;
    submitting: string;
    successTitle: string;
    successBody: string;
    openWhatsApp: string;
    referenceLabel: string;
    pageTitle: string;
    pageLead: string;
    tiersTitle: string;
    daysUnit: string;
    noReturnsBand: string;
    learnMore: string;
    /** Quiet mark label — never shout “return policy” on the surface. */
    assuranceMark: string;
    assuranceHint: string;
    assuranceOpen: string;
    assuranceClose: string;
    aftercareTitle: string;
    aftercareLead: string;
    legalRightsNote: string;
    errOrder: string;
    errMismatch: string;
    errVerify: string;
    errDelivery: string;
    errWindow: string;
    errRate: string;
    errGeneric: string;
    /** WA-first handoff (no public verify). */
    waHandoffTitle: string;
    waHandoffLead: string;
    waHandoffCta: string;
    waHandoffOpening: string;
    waHandoffIntent: string;
    waHandoffNote: string;
    waHandoffUnavailable: string;
    trackPageTitle: string;
    trackPageLead: string;
    trackNotFound: string;
    trackRateLimited: string;
  };
  admin: {
    login: string;
    dashboard: string;
    products: string;
    categories: string;
    customers: string;
    requests: string;
    inbox: string;
    logout: string;
    traders: string;
    deals: string;
    wholesale: string;
    brokerage: string;
    shipping: string;
    returns: string;
    offers: string;
    promos: string;
    kpiRetail: string;
    kpiDeals: string;
    kpiWholesale: string;
    kpiBrokerage: string;
    kpiWaitingTotal: string;
    kpiUnread: string;
    kpiIdle: string;
    recentRequests: string;
    actionQueue: string;
    activityFeed: string;
    actionOpen: string;
    actionEmpty: string;
    activityEmpty: string;
    activityShowMore: string;
    activityShowLess: string;
    nextActorAdmin: string;
    lastConnected: string;
    neverConnected: string;
    reauthenticate: string;
    viewAll: string;
    openInbox: string;
    noRequests: string;
    newProduct: string;
    edit: string;
    publishedCount: string;
    connection: string;
    outbound: string;
    colThumb: string;
    colSlug: string;
    colName: string;
    colStatus: string;
    colAvailability: string;
    colPrice: string;
    colCategory: string;
    imagesTitle: string;
    imagesEmpty: string;
    imagesLimits: string;
    imagesAdd: string;
    imagesFileLabel: string;
    imagesKindVideo: string;
    imagesKindAudio: string;
    imagesAfterSaveHint: string;
    imagesAltAr: string;
    imagesAltEn: string;
    imagesPrimary: string;
    imagesRemove: string;
    imagesMoveEarlier: string;
    imagesMoveLater: string;
    imagesUploading: string;
    imagesErrorType: string;
    imagesErrorSize: string;
    imagesErrorDim: string;
    imagesErrorMax: string;
    imagesErrorGeneric: string;
    quickProduct: string;
    quickOffer: string;
    quickTrader: string;
    waitingToday: string;
    waitingTodayZero: string;
    filterAll: string;
    filterRetail: string;
    filterDeals: string;
    filterWholesale: string;
    trendUp: string;
    trendDown: string;
    trendFlat: string;
    contentHealth: string;
    contentHealthRatio: string;
    contentHealthMissing: string;
    contentHealthComplete: string;
    pipeline: string;
    pipelineLegend: string;
    domainMixTitle: string;
    requestsOverDays: string;
    requestsOverDaysTotal: string;
    requestsOverDaysDay: string;
    firstUseTitle: string;
    firstUseBody: string;
    firstUseAction: string;
    whatsappNoun: string;
    whatsappLastMessage: string;
    whatsappNoMessage: string;
    piecesCount: string;
    commandSearch: string;
    commandPlaceholder: string;
    commandEmpty: string;
    commandSearching: string;
    commandQuickActions: string;
    commandNavigate: string;
    quickCreate: string;
    manageHub: string;
    settings: string;
    team: string;
    savedToast: string;
  };
  /** AD-02 dashboard, round 2 (owner reference-driven rebuild, 2026-11-08). */
  ad2: {
    breadcrumbAdmin: string;
    searchPlaceholder: string;
    export: string;
    create: string;
    newProduct: string;
    newOffer: string;
    newTrader: string;
    exportCsv: string;
    notifications: string;
    collapseMenu: string;
    expandMenu: string;
    needsAction: string;
    awaitingYouSuffix: string;
    kpiRetailNew: string;
    kpiWholesale: string;
    deltaVsLastWeek: string;
    deltaFlat: string;
    tabAll: string;
    listFooter: string;
    viewAll: string;
    emptyQueueTitle: string;
    emptyQueueBody: string;
    openRow: string;
    chartTitle: string;
    rangeDays: string;
    waTitle: string;
    waConnected: string;
    waConnecting: string;
    waReconnecting: string;
    waDisconnected: string;
    waAuthRequired: string;
    waError: string;
    waDescriptionZero: string;
    waOpenInbox: string;
    activityTitle: string;
    kpiWeek: string;
    kpiWeekNone: string;
    kpiVsPrev: string;
    kpiOpen: string;
    chartHint: string;
    chartDayEmpty: string;
    chartLegend: string;
    actCreatedRetail: string;
    actCreatedDeal: string;
    actCreatedWholesale: string;
    actCreatedTrader: string;
    actTimes: string;
    actBy: string;
    exportName: string;
    exportEmpty: string;
    kpiBrokerage: string;
    userRole: string;
    paletteSearchPlaceholder: string;
    paletteEmpty: string;
    paletteNavGroup: string;
    paletteActionsGroup: string;
    paletteNav: string;
    paletteOpen: string;
    paletteClose: string;
    pendingZero: string;
    pendingOne: string;
    pendingTwo: string;
    pendingFew: string;
    pendingMany: string;
    pendingOther: string;
    waUnreadZero: string;
    waUnreadOne: string;
    waUnreadTwo: string;
    waUnreadFew: string;
    waUnreadMany: string;
    waUnreadOther: string;
    chartCaptionZero: string;
    chartCaptionOne: string;
    chartCaptionTwo: string;
    chartCaptionFew: string;
    chartCaptionMany: string;
    chartCaptionOther: string;
    rowRequestZero: string;
    rowRequestOne: string;
    rowRequestTwo: string;
    rowRequestFew: string;
    rowRequestMany: string;
    rowRequestOther: string;
    menuLabel: string;
    moreTab: string;
    skipToContent: string;
    statusNew: string;
    statusAwaitingReply: string;
    statusInProgress: string;
    statusReady: string;
    pieceSuffixRetail: string;
  };
  /** Admin inbox, round 3 (owner reference-driven rebuild, 2026-11-09). */
  ib: {
    searchPlaceholder: string;
    searchLabel: string;
    filterAll: string;
    filterUnread: string;
    filterLinked: string;
    filterUnlinked: string;
    connConnected: string;
    connOutboundOff: string;
    connDisconnected: string;
    connReconnecting: string;
    emptyListTitle: string;
    emptyListBody: string;
    noResultsTitle: string;
    noResultsBody: string;
    selectConvTitle: string;
    selectConvBody: string;
    selectConvHintBefore: string;
    selectConvHintAfter: string;
    previewNoText: string;
    threadEmptyTitle: string;
    threadEmptyBody: string;
    newMessagesZero: string;
    newMessagesOne: string;
    newMessagesTwo: string;
    newMessagesFew: string;
    newMessagesMany: string;
    newMessagesOther: string;
    bannerOutboundOff: string;
    bannerKillSwitch: string;
    bannerReconnecting: string;
    bannerDisconnected: string;
    bannerPairAction: string;
    composerReplyTab: string;
    composerNoteTab: string;
    composerReplyPlaceholder: string;
    composerNotePlaceholder: string;
    composerDisabledOutboundOff: string;
    composerDisabledDisconnected: string;
    composerSendHint: string;
    sendButton: string;
    saveNoteButton: string;
    attachLabel: string;
    emojiPickerLabel: string;
    quickRepliesLabel: string;
    noteSystemLabel: string;
    contextUnlinkLabel: string;
    contextLinkLabel: string;
    linkedRecordsHeading: string;
    noLinkedRecords: string;
    quickActionsHeading: string;
    createRequestFromConv: string;
    openNewDeal: string;
    pinConversation: string;
    notesHeading: string;
    notesEmpty: string;
    addNotePlaceholder: string;
    addNoteButton: string;
    tagsHeading: string;
    noTags: string;
    addTagLabel: string;
    addTagPlaceholder: string;
    backToList: string;
    connSheetTitle: string;
    connSheetClose: string;
    connSheetConnectedBody: string;
    connSheetOutboundOffBody: string;
    connSheetReconnectingBody: string;
    connSheetDisconnectedBody: string;
    connSheetHeartbeatLabel: string;
    connSheetLinkedNumberLabel: string;
    connSheetDisconnectButton: string;
    connSheetDisconnectConfirmTitle: string;
    connSheetDisconnectConfirmBody: string;
    connSheetDisconnectDone: string;
    connSheetDisconnectError: string;
    connSheetStep1: string;
    connSheetStep2: string;
    connSheetStep3: string;
    connSheetPhoneLabel: string;
    connSheetShowQrButton: string;
    connSheetNoSendNotice: string;
    pairShowQr: string;
    pairWaitingWorker: string;
    pairCodeLabel: string;
    pairCodeHint: string;
    pairInvalidPhone: string;
    pairFailed: string;
    reconnectSaved: string;
    reconnectPending: string;
    reconnectHint: string;
    killActivePill: string;
    killSheetBody: string;
    killEngageLabel: string;
    killResumeLabel: string;
    killConfirmTitle: string;
    killConfirmBody: string;
    killConfirmAction: string;
    killCancel: string;
    killResumeConfirmTitle: string;
    killResumeConfirmBody: string;
    killEngageDone: string;
    killResumeDone: string;
    killSwitchError: string;
    killMeta: string;
    killStoppedBy: string;
    killReasonPrefix: string;
    killReasonLabel: string;
    killReasonPlaceholder: string;
    retrySend: string;
    rateLimitLabel: string;
    rateLimitSave: string;
    rateLimitSaved: string;
    rateLimitSaveError: string;
    navHint: string;
    searchHint: string;
    escHint: string;
    searchInThread: string;
    moreInfo: string;
    moreActions: string;
    readSent: string;
    readDelivered: string;
    readRead: string;
    profileTab: string;
    qr1Title: string;
    qr1Body: string;
    qr2Title: string;
    qr2Body: string;
    qr3Title: string;
    qr3Body: string;
    previewSticker: string;
    previewImage: string;
    previewVideo: string;
    previewAudio: string;
    previewDocument: string;
    previewLocation: string;
    previewContact: string;
    previewReaction: string;
    previewUnsupported: string;
    previewEmpty: string;
    markUnread: string;
    archiveConversation: string;
    unarchiveConversation: string;
    mute8h: string;
    unmute: string;
    copyPhone: string;
    phoneCopied: string;
    revealPhone: string;
    phoneRevealed: string;
    revealPhoneFailed: string;
    blockContact: string;
    unblockContact: string;
    openLinkedRecord: string;
    unlinkRecord: string;
    unlinkDone: string;
    actionFailed: string;
    archivedDone: string;
    unarchivedDone: string;
    mutedDone: string;
    unmutedDone: string;
    blockedDone: string;
    unblockedDone: string;
    markedUnreadDone: string;
    threadSearchPlaceholder: string;
    threadSearchPrev: string;
    threadSearchNext: string;
    threadSearchClose: string;
    threadSearchCount: string;
    threadSearchEmpty: string;
    attachPhotoVideo: string;
    attachDocument: string;
    attachCamera: string;
    mediaPreviewTitle: string;
    mediaCaptionPlaceholder: string;
    mediaSend: string;
    mediaCancel: string;
    mediaTooLarge: string;
    mediaBadType: string;
    mediaSendFailed: string;
    dropToAttach: string;
    voiceRecord: string;
    voiceStop: string;
    voiceCancel: string;
    voiceSend: string;
    voiceMicDenied: string;
    voiceMicNoDevice: string;
    voiceMicPolicyBlocked: string;
    voiceMicSecureRequired: string;
    voiceMicTest: string;
    voiceMicTestOk: string;
    voiceRecording: string;
    /** Near-silent recording blocked before upload. */
    voiceSilent: string;
    voiceChecking: string;
    /** Explains the timer next to preview (browser duration can be 0:00 on some codecs). */
    voiceDurationHint: string;
    qrSearchPlaceholder: string;
    qrManage: string;
    qrAdd: string;
    qrEdit: string;
    qrDelete: string;
    qrSave: string;
    qrTitleAr: string;
    qrTitleEn: string;
    qrBodyAr: string;
    qrBodyEn: string;
    qrEmpty: string;
    qrVarsHint: string;
    qrDeleted: string;
    qrSaved: string;
    replyToMessage: string;
    cancelReply: string;
    copyMessage: string;
    messageCopied: string;
    hideForMe: string;
    hiddenForMe: string;
    jumpToLatest: string;
    openMap: string;
    downloadMedia: string;
    lightboxClose: string;
    mediaDuration: string;
    docSize: string;
  };
  adminUi: {
    colReference: string;
    colCustomer: string;
    colCountry: string;
    colTotal: string;
    colTrader: string;
    colTitle: string;
    colKind: string;
    colEntries: string;
    colMode: string;
    colLines: string;
    colPhone: string;
    colNotes: string;
    colRequests: string;
    colCreated: string;
    colLastEvent: string;
    colItems: string;
    colHandoff: string;
    colLastRequest: string;
    colShipping: string;
    colEmail: string;
    colDeals: string;
    colDeal: string;
    handoffOpened: string;
    handoffPrepared: string;
    handoffNone: string;
    shippingPlaceholder: string;
    waitingOnYou: string;
    actionView: string;
    actionNegotiate: string;
    actionReview: string;
    requestsLead: string;
    dealsLead: string;
    wholesaleLead: string;
    customersLead: string;
    tradersLead: string;
    traderDetailLead: string;
    colWholesale: string;
    colBrokerage: string;
    traderBack: string;
    traderActivity: string;
    traderRecentDeals: string;
    traderRecentWholesale: string;
    traderRecentBrokerage: string;
    traderNoActivity: string;
    traderInterests: string;
    categoriesLead: string;
    offersLead: string;
    newOffer: string;
    promosLead: string;
    newPromo: string;
    deletePromo: string;
    promoStatus: Record<string, string>;
    promoTone: Record<string, string>;
    searchPlaceholder: string;
    searchRequests: string;
    searchDeals: string;
    searchWholesale: string;
    searchProducts: string;
    search: string;
    filterTabs: string;
    filterAll: string;
    filterWaiting: string;
    viewTable: string;
    viewGallery: string;
    viewKanban: string;
    publishNow: string;
    unpublish: string;
    completenessAr: string;
    completenessEn: string;
    livePreview: string;
    settingsHubTitle: string;
    settingsHubLead: string;
    settingsWhatsApp: string;
    settingsWhatsAppLead: string;
    settingsBrand: string;
    settingsBrandLead: string;
    settingsSecurity: string;
    settingsSecurityLead: string;
    notificationsTitle: string;
    notificationsLead: string;
    notificationsEmpty: string;
    notificationsUnreadInbox: string;
    notificationsWaOutage: string;
    notificationsWaRecovered: string;
    notificationsDiskAlert: string;
    notificationsAwaiting: string;
    kanbanConfirmTitle: string;
    kanbanConfirmBody: string;
    shippingTracker: string;
    shipStepOpen: string;
    shipStepQuoted: string;
    shipStepShipped: string;
    shipStepDelivered: string;
    negotiationThread: string;
    emptyTitle: string;
    emptyBody: string;
    sortNewestFirst: string;
    sortOldestFirst: string;
    moreProducts: string;
    listPaginationSummary: string;
    noResultsForQuery: string;
    noResultsHint: string;
    onRequestPrice: string;
    requestsEmptyTitle: string;
    requestsEmptyBody: string;
    showPhone: string;
    hidePhone: string;
    dealsEmptyTitle: string;
    dealsEmptyBody: string;
    dealsEmptyFilteredTitle: string;
    dealsEmptyFilteredBody: string;
    wholesaleEmptyTitle: string;
    wholesaleEmptyBody: string;
    wholesaleEmptyFilteredTitle: string;
    wholesaleEmptyFilteredBody: string;
    newTrader: string;
    traderCreateTitle: string;
    traderCreateLead: string;
    traderEmail: string;
    traderEmailAuto: string;
    traderPassword: string;
    traderDisplayName: string;
    traderCompany: string;
    traderPhone: string;
    traderNotes: string;
    traderCreateSubmit: string;
    traderCreated: string;
    traderTempPasswordTitle: string;
    traderTempPasswordLead: string;
    traderTempPasswordCopy: string;
    traderTempPasswordCopied: string;
    traderTempPasswordAck: string;
    traderTempPasswordClose: string;
    traderActivate: string;
    traderDisable: string;
    traderDisableTitle: string;
    traderDisableBody: string;
    traderResetPassword: string;
    traderResetPasswordConfirmTitle: string;
    traderResetPasswordConfirmBody: string;
    traderResetPasswordConfirmLabel: string;
    categorySave: string;
    categoryNameAr: string;
    categoryNameEn: string;
    categorySortOrder: string;
    resultsLabel: string;
    categorySlug: string;
    categoryProducts: string;
    categoryActions: string;
    categoryCreate: string;
    categoryEdit: string;
    categoryDelete: string;
    categoryDeleteConfirm: string;
    categoryDeleteBlocked: string;
    categoryDeleteLaunch: string;
    categorySlugExists: string;
    categoryInvalid: string;
    categorySaved: string;
    customerWaTitle: string;
    customerWaEmpty: string;
    customerWaOpen: string;
    customerNotesSave: string;
    customerNotesSaved: string;
    customerNotesFailed: string;
    customerNotesInvalid: string;
    customerNotesHelper: string;
    customersFilterWithRequests: string;
    customersFilterNoRequests: string;
    customersKpiAll: string;
    customersKpiWithRequests: string;
    customersKpiNew: string;
    customersKpiNewHint: string;
    searchCustomers: string;
    colLastActivity: string;
    colWa: string;
    customerEditTitle: string;
    customerName: string;
    customerEditSave: string;
    customerEditSaved: string;
    customerEditFailed: string;
    customerOpenRequests: string;
    customerOpenWa: string;
    tradersFilterActive: string;
    tradersFilterDisabled: string;
    tradersKpiActive: string;
    tradersKpiDisabled: string;
    tradersKpiOpenDeals: string;
    searchTraders: string;
    traderEditTitle: string;
    traderEditSave: string;
    traderEditSaved: string;
    traderEditFailed: string;
    traderInterestNotes: string;
    traderWaTitle: string;
    traderWaEmpty: string;
    notificationsFilterAction: string;
    notificationsFilterInbox: string;
    notificationsFilterTrade: string;
    notificationsSectionAction: string;
    notificationsSectionInbox: string;
    notificationsSectionTrade: string;
    notificationsDomainRetail: string;
    notificationsDomainDeal: string;
    notificationsDomainWholesale: string;
    settingsProfile: string;
    settingsProfileLead: string;
    settingsWaConnected: string;
    settingsWaDisconnected: string;
    settingsWaOther: string;
    settings2faOn: string;
    /** Short pill label when 2FA is off (settings/security). */
    settings2faOffShort: string;
    settings2faOff: string;
    teamTitle: string;
    teamLead: string;
    teamTabTeam: string;
    teamTabAudit: string;
    teamInviteNote: string;
    teamAuditFilter: string;
    teamAuditExport: string;
    teamAuditCount: string;
    teamAuditMeta: string;
    teamAuditIp: string;
    teamColName: string;
    teamColEmail: string;
    teamColSince: string;
    teamSecurityLink: string;
    kindCatalog: string;
    kindNonCatalog: string;
    modeRequestQuote: string;
    modeProposePrice: string;
    status: {
      retail: Record<string, string>;
      deal: Record<string, string>;
      wholesale: Record<string, string>;
      trader: Record<string, string>;
      offer: Record<string, string>;
    };
    /** Catalog product status (draft / published / archived). */
    productStatus: Record<string, string>;
    /** Retail availability flag (available / unavailable). */
    availability: Record<string, string>;
    /** Detail page headings, field labels and stepper copy. */
    detail: {
      retailEvent: Record<string, string>;
      actor: Record<string, string>;
      langAr: string;
      langEn: string;
      locale: string;
      destination: string;
      shippingMethod: string;
      shippingUnconfirmed: string;
      subtotal: string;
      handoffPrepared: string;
      handoffOpened: string;
      lines: string;
      qty: string;
      customerNotes: string;
      linkedConversation: string;
      linkedConversationOpen: string;
      linkedConversationNone: string;
      storedMessage: string;
      handoffPayload: string;
      auditEvents: string;
      noEvents: string;
      traderNotes: string;
      productReference: string;
      nonCatalogNoProduct: string;
      commercialSnapshot: string;
      conditions: string;
      negotiationHistory: string;
      terms: string;
      publicOfferTitle: string;
      publicOfferBody: string;
      createDraftOffer: string;
      linesSnapshot: string;
      proposedPrice: string;
      noProposedPrice: string;
      quotedUnit: string;
      catalogRetailRef: string;
      wholesaleRequestTitle: string;
      editOffer: string;
      newOfferTitle: string;
      newOfferLead: string;
      newProductTitle: string;
      stepperLabel: string;
      stepDone: string;
      stepCurrent: string;
      stepUpcoming: string;
      stepEnded: string;
    };
    /** Control forms (request / wholesale / offer / product). */
    form: {
      operations: string;
      operationsHint: string;
      moveTo: string;
      note: string;
      noteOptional: string;
      applyTransition: string;
      apply: string;
      statusUpdated: string;
      terminalNoTransitions: string;
      retrigger: string;
      handoffRegenerated: string;
      openHandoff: string;
      handoffMarkedOpened: string;
      adminOperations: string;
      terminalStatus: string;
      blockedUntilQuote: string;
      provideQuote: string;
      quoteHint: string;
      quoteCurrency: string;
      quotedUnitPrice: string;
      quoteMessage: string;
      saveQuote: string;
      quoteSaved: string;
      shippingTitle: string;
      carrier: string;
      trackingReference: string;
      saveShipping: string;
      shippingSaved: string;
      slug: string;
      slugAutoHint: string;
      slugLockedHint: string;
      translateDraftHint: string;
      translateSuggest: string;
      translatePending: string;
      translateFailed: string;
      titleAr: string;
      titleEn: string;
      summaryAr: string;
      summaryEn: string;
      bodyAr: string;
      bodyEn: string;
      ctaLabelAr: string;
      ctaLabelEn: string;
      href: string;
      hrefHelp: string;
      tone: string;
      imagePath: string;
      startsAt: string;
      endsAt: string;
      savePromo: string;
      linkedDeal: string;
      linkedProduct: string;
      none: string;
      sortOrder: string;
      offerAudience: string;
      offerAudienceHelp: string;
      offerAudiencePublic: string;
      offerAudienceTrader: string;
      offerAudienceBoth: string;
      offerSortHelp: string;
      offerSortEarlier: string;
      offerSortLater: string;
      offerGallery: string;
      offerGalleryHelp: string;
      offerCover: string;
      offerPlateNote: string;
      saveOffer: string;
      createDraft: string;
      offerCurrentStatus: string;
      offerPublishNote: string;
      plateAck: string;
      plateAckHelp: string;
      publishNeedsTitleAr: string;
      publishNeedsSummaryAr: string;
      publishNeedsProductOrPlate: string;
      publishNeedsNameAr: string;
      publishNeedsImage: string;
      modelMarkRequired: string;
      publishRulesHint: string;
      setStatusTo: string;
      productNameAr: string;
      productNameEn: string;
      descriptionAr: string;
      descriptionEn: string;
      specsAr: string;
      specsEn: string;
      specsHelp: string;
      oudSpecsTitle: string;
      oudSpecsHint: string;
      oudWoodTitle: string;
      oudModelWoodTitle: string;
      oudModelWoodHint: string;
      oudModelWoodBowl: string;
      oudModelWoodFace: string;
      oudModelWoodDepth: string;
      oudModelWoodAuto: string;
      oudMeasuresTitle: string;
      oudDetailsTitle: string;
      oudWoodBack: string;
      oudWoodFace: string;
      oudWoodPegs: string;
      oudWoodFingerboard: string;
      oudWoodBridge: string;
      modelNameAr: string;
      modelNameEn: string;
      modelNumber: string;
      modelNumberHelp: string;
      oudFaceWidth: string;
      oudFaceDepth: string;
      oudFaceLength: string;
      oudNeckLength: string;
      oudStringLength: string;
      oudRosesTitle: string;
      oudRosesHint: string;
      oudRoseShape: string;
      oudRoseShapeRound: string;
      oudRoseShapeOval: string;
      oudRoseMainY: string;
      oudRoseMainD: string;
      oudRoseMainH: string;
      oudRoseSmallY: string;
      oudRoseSmallX: string;
      oudRoseSmallD: string;
      oudRoseSmallH: string;
      oudBridgeMount: string;
      oudBridgeMountFixed: string;
      oudBridgeMountFloating: string;
      oudAuto: string;
      oudStandardNeck: string;
      oudStandardNeckUnset: string;
      oudStandardNeckYes: string;
      oudStandardNeckNo: string;
      oudFinish: string;
      oudMm: string;
      oudAr: string;
      oudEn: string;
      category: string;
      retailPrice: string;
      compareAtPrice: string;
      compareAtHelp: string;
      currency: string;
      currencyHelp: string;
      currencyPlaceholder: string;
      currencyUsd: string;
      currencySyp: string;
      statusLabel: string;
      availabilityLabel: string;
      availabilityHelp: string;
      wholesaleEligible: string;
      wholesaleEligibleHelp: string;
      returnsExcluded: string;
      returnsExcludedHelp: string;
      storeBadges: string;
      storeBadgesHelp: string;
      badgeNew: string;
      badgeFeatured: string;
      badgeSale: string;
      mediaPresentation: string;
      mediaPresentationHelp: string;
      mediaPresentationDefault: string;
      mediaPresentationBrand: string;
      mediaPresentationDepth: string;
      previewStorefront: string;
      saveProduct: string;
      saving: string;
    };
  };
  trader: {
    brand: string;
    overview: string;
    deals: string;
    newDeal: string;
    wholesale: string;
    wholesaleRequests: string;
    brokerage: string;
    newBrokerage: string;
    taskBrokerageTitle: string;
    taskBrokerageBody: string;
    offers: string;
    profile: string;
    logout: string;
    welcome: string;
    waitingToday: string;
    waitingTodayZero: string;
    /** Arabic plural: 1 أمر واحد / 2 أمران / 3–10 أمور / 11+ أمراً */
    waitingTodayOne: string;
    waitingTodayTwo: string;
    waitingTodayFew: string;
    waitingTodayMany: string;
    waitingTodayOther: string;
    lead: string;
    homeTasksTitle: string;
    taskDealTitle: string;
    taskDealBody: string;
    taskWholesaleTitle: string;
    taskWholesaleBody: string;
    homeStatsTitle: string;
    homeStatDeals: string;
    homeStatWholesale: string;
    homeStatBrokerage: string;
    homeStatOpen: string;
    dealSuccessTitle: string;
    dealSuccessBody: string;
    dealSuccessContinue: string;
    wholesaleSuccessTitle: string;
    wholesaleSuccessBody: string;
    wholesaleSuccessContinue: string;
    brokerageSuccessTitle: string;
    brokerageSuccessBody: string;
    brokerageSuccessContinue: string;
    offersViewDetails: string;
    notificationsFilterAll: string;
    notificationsFilterDeal: string;
    notificationsFilterWholesale: string;
    notificationsFilterBrokerage: string;
    brokerageWizardTitle: string;
    brokerageExplainerTitle: string;
    brokerageExplainerBody: string;
    brokerageStepWhat: string;
    brokerageStepWhere: string;
    brokerageStepExpectations: string;
    brokerageStepReview: string;
    brokerageFieldDescription: string;
    brokerageFieldCategory: string;
    brokerageFieldQuantity: string;
    brokerageFieldCity: string;
    brokerageFieldPlace: string;
    brokerageFieldSeller: string;
    brokerageFieldSource: string;
    brokerageFieldBudgetMin: string;
    brokerageFieldBudgetMax: string;
    brokerageFieldNotes: string;
    brokerageSubmit: string;
    brokerageSubmitting: string;
    brokerageQuoteAwaiting: string;
    brokerageApprove: string;
    brokerageDecline: string;
    brokerageConfirmApproveTitle: string;
    brokerageConfirmApproveBody: string;
    brokerageConfirmDeclineTitle: string;
    brokerageConfirmDeclineBody: string;
    brokerageListTitle: string;
    brokerageListSubtitle: string;
    brokerageNewCta: string;
    brokerageStatTotal: string;
    brokerageStatInProgress: string;
    brokerageStatNeedsYou: string;
    brokerageStatNeedsYouHint: string;
    brokerageStatClosed: string;
    brokerageEmptyTitle: string;
    brokerageEmptyBody: string;
    brokerageNeedsYouChip: string;
    brokerageMyRequests: string;
    brokerageYourRequest: string;
    brokeragePath: string;
    brokerageYourPhotos: string;
    brokerageNoPhotos: string;
    brokerageInfoNeeded: string;
    brokerageQuoteTitle: string;
    brokerageGoodsValue: string;
    brokerageCommission: string;
    brokerageShipping: string;
    brokerageQuoteTotal: string;
    brokerageInspectionReport: string;
    brokerageGrade: string;
    brokerageInspectionPhotos: string;
    brokerageTimeline: string;
    brokeragePiecePhotos: string;
    myDeals: string;
    waitingTitle: string;
    waitingIdle: string;
    openRecord: string;
    offersNow: string;
    viewAllOffers: string;
    /* P6b/c — trader portal polish */
    dealStatus: Record<string, string>;
    wholesaleStatus: Record<string, string>;
    requestMode: Record<string, string>;
    dealKind: Record<string, string>;
    actorRole: Record<string, string>;
    dealAction: Record<string, string>;
    wholesaleEvent: Record<string, string>;
    accountStatus: Record<string, string>;
    unknownStatus: string;
    waitingOnYou: string;
    waitingOnAdmin: string;
    dealsTitle: string;
    dealsLead: string;
    dealsEmpty: string;
    dealsEmptyBody: string;
    dealsTabList: string;
    dealsTabAll: string;
    dealsTabOpen: string;
    dealsTabPayment: string;
    dealsTabDone: string;
    dealsActionWaiting: string;
    /** @deprecated use dealsActionWaiting — kept for older call sites */
    dealsTabWaiting: string;
    dealsTabNegotiating: string;
    dealsTabClosed: string;
    wsTabList: string;
    wsTabAll: string;
    wsTabWaiting: string;
    wsTabOpen: string;
    wsTabClosed: string;
    accountRequestHelp: string;
    entriesCount: string;
    colReference: string;
    colTitle: string;
    colKind: string;
    colStatus: string;
    colUpdated: string;
    colAmount: string;
    colMessages: string;
    colEntries: string;
    newDealTitle: string;
    newDealLead: string;
    sectionType: string;
    sectionTerms: string;
    sectionMessage: string;
    sectionReview: string;
    wizardStepOf: string;
    wizardBack: string;
    wizardNext: string;
    wizardEdit: string;
    wizardLeaveConfirm: string;
    wizardNeedTitle: string;
    wizardNeedProduct: string;
    wizardNeedModel: string;
    wizardNeedPrice: string;
    wizardNeedCurrency: string;
    recentActivity: string;
    recentActivityEmpty: string;
    activityDeal: string;
    activityWholesale: string;
    maxQtyPerPiece: string;
    wsPickerSearch: string;
    wsPickerAllCategories: string;
    wsSelectedCount: string;
    wsReviewSend: string;
    wsReviewTitle: string;
    wsAddPiece: string;
    wsRemovePiece: string;
    wsQtyFor: string;
    wsQtyIncrease: string;
    wsQtyDecrease: string;
    dealTypeLabel: string;
    dealTitleLabel: string;
    productLabel: string;
    productPlaceholder: string;
    nonCatalogNote: string;
    modelNumberLabel: string;
    priceOptional: string;
    currencyLabel: string;
    currencyUsd: string;
    currencySyp: string;
    quantityLabel: string;
    conditionsLabel: string;
    initialMessageLabel: string;
    submitProposal: string;
    submitting: string;
    dealPayTitle: string;
    dealPayBody: string;
    dealPayOpenWa: string;
    dealPayUnavailable: string;
    dealPayConfirmed: string;
    wsHandoffTitle: string;
    wsHandoffBody: string;
    wsHandoffOpenWa: string;
    wsHandoffUnavailable: string;
    brokeragePayTitle: string;
    brokeragePayBody: string;
    negCounterPriceLocked: string;
    dealProduct: string;
    dealNonCatalog: string;
    dealSnapshot: string;
    dealTotal: string;
    dealQtyShort: string;
    dealConditions: string;
    dealHistory: string;
    dealTerms: string;
    dealClosed: string;
    dealWaitingBanner: string;
    dealWaitingAdmin: string;
    dealRejected: string;
    dealRejectedWithReason: string;
    negTitle: string;
    negHint: string;
    negAction: string;
    negMessage: string;
    negRejectReason: string;
    negRejectReasonHint: string;
    conflictWarningTitle: string;
    negPrice: string;
    negCurrency: string;
    negQty: string;
    negConditions: string;
    negRecorded: string;
    negSubmit: string;
    wsTitle: string;
    wsLead: string;
    wsMyRequests: string;
    wsNewRequest: string;
    wsEmpty: string;
    wsEmptyBody: string;
    wsColReference: string;
    wsColMode: string;
    wsColStatus: string;
    wsColLines: string;
    wsLinesCount: string;
    wsDetailTitle: string;
    wsYourNotes: string;
    wsLines: string;
    wsQty: string;
    wsProposed: string;
    wsQuoted: string;
    wsRetailRef: string;
    wsQuoteTitle: string;
    wsQuotedAt: string;
    wsQuoteCurrency: string;
    wsQuoteMessage: string;
    wsQuoteLines: string;
    wsQuoteBanner: string;
    wsHistory: string;
    wsTraderResponse: string;
    wsModeLabel: string;
    wsFormHint: string;
    wsColProduct: string;
    wsColRetail: string;
    wsColQty: string;
    wsColUnitPrice: string;
    wsColCurrency: string;
    wsNoProducts: string;
    wsNotes: string;
    wsSubmit: string;
    wsActions: string;
    wsReviewQuote: string;
    wsNoteOptional: string;
    wsAccept: string;
    wsDecline: string;
    wsResponseRecorded: string;
    wsCancel: string;
    wsCancelled: string;
    wsNoActions: string;
    profileTitle: string;
    profileName: string;
    profileEmail: string;
    profileCompany: string;
    profilePhone: string;
    profileStatus: string;
    profileNote: string;
    profileAppearanceDesc: string;
    profileLanguageCurrent: string;
    profileLanguageSwitch: string;
    profileLinesLabel: string;
    prefsTitle: string;
    prefsLead: string;
    prefsCategories: string;
    prefsCategoriesHint: string;
    prefsNotes: string;
    prefsSave: string;
    prefsSaved: string;
    notifications: string;
    notificationsTitle: string;
    notificationsLead: string;
    notificationsEmpty: string;
    notificationsEmptyBody: string;
    notificationsMarkAll: string;
    notificationsMarkRead: string;
    notificationsOpen: string;
    notificationsShowMore: string;
    notificationsGroupedCount: string;
    messagesTitle: string;
    messagesLead: string;
    messagesEmpty: string;
    messagesEmptyBody: string;
    messagesPlaceholder: string;
    messagesSend: string;
    messagesSending: string;
    messagesChannelWhatsapp: string;
    messagesChannelPlatform: string;
    messagesErrorEmpty: string;
    messagesErrorTooLong: string;
    messagesErrorRateLimited: string;
    messagesErrorGeneric: string;
    messagesWhatsappMediaUnavailable: string;
    offersTitle: string;
    offersLead: string;
    offersEmpty: string;
    /** Back link on trader offer detail (stays in /trader). */
    offersBack: string;
    offersRelatedProduct: string;
    offersStartDeal: string;
    confirmCancel: string;
    negConfirmAcceptTitle: string;
    negConfirmAcceptBody: string;
    negConfirmCloseTitle: string;
    negConfirmCloseBody: string;
    negConfirmRejectTitle: string;
    negConfirmRejectBody: string;
    wsConfirmAcceptTitle: string;
    wsConfirmAcceptBody: string;
    wsConfirmDeclineTitle: string;
    wsConfirmDeclineBody: string;
    wsConfirmCancelTitle: string;
    wsConfirmCancelBody: string;
    actionErrorUnauthorized: string;
    actionErrorNotAllowed: string;
    actionErrorInvalid: string;
    actionErrorGeneric: string;
    actionError: Record<string, string>;
  };
  inbox: {
    title: string;
    subtitle: string;
    empty: string;
    backToList: string;
    lastMessage: string;
    unread: string;
    connection: string;
    outboundDisabled: string;
    outboundEnabled: string;
    replyPlaceholder: string;
    send: string;
    sending: string;
    inbound: string;
    outbound: string;
    statusPending: string;
    statusSent: string;
    statusFailed: string;
    statusReceived: string;
    unsupported: string;
    sendFailed: string;
    sendBlocked: string;
    sendSuccess: string;
    notLinked: string;
    healthDisconnected: string;
    healthConnecting: string;
    healthConnected: string;
    healthReconnecting: string;
    healthAuthRequired: string;
    healthError: string;
    openConversation: string;
    noMessages: string;
    refresh: string;
    statusSending: string;
    businessContext: string;
    linkType: string;
    linkRecordId: string;
    linkSave: string;
    linkClear: string;
    linkChange: string;
    linkedAs: string;
    linkHistory: string;
    linkAuditSet: string;
    linkAuditChange: string;
    linkAuditClear: string;
    linkConfirmHint: string;
    openLinkedRecord: string;
    typeRetail: string;
    typeDeal: string;
    typeWholesale: string;
    contextStatus: string;
    contextUpdated: string;
    contextIdentity: string;
    contextTitle: string;
    contextDealKind: string;
    contextRequestMode: string;
    contextProduct: string;
    contextLines: string;
    contextLatestNegotiation: string;
    contextReference: string;
    linkErrorUnsupported: string;
    linkErrorNotFound: string;
    linkErrorUnauthorized: string;
    linkSuccess: string;
    unlinkSuccess: string;
    conversations: string;
    selectConversation: string;
    selectConversationHint: string;
    /** A13 filter tabs */
    tabAll: string;
    tabUnread: string;
    tabLinked: string;
    tabUnlinked: string;
    searchPlaceholder: string;
    /** A18 / composer disabled reasons (dict only — no technical text) */
    connected: string;
    connecting: string;
    disconnected: string;
    authRequired: string;
    error: string;
    sendingPaused: string;
    platformFallbackNotice: string;
    rateLimited: string;
    linkAccount: string;
    reconnect: string;
    nonText: string;
    retry: string;
    statusDelivered: string;
    statusRead: string;
    channelPlatform: string;
    channelWhatsApp: string;
    composerWillUsePlatform: string;
    composerNoChannel: string;
    composerNoChannelPlaceholder: string;
    composerNoChannelToast: string;
    composerWillUseWhatsApp: string;
    mediaRequiresWhatsApp: string;
    linkedTraderChip: string;
    phoneConflictChip: string;
    returnsChip: string;
    newMessages: string;
    linkRecord: string;
    unlinkConfirm: string;
    pickRecord: string;
    quickRepliesLabel: string;
    quickReplyGreeting: string;
    quickReplyFollowUp: string;
    quickReplyThanks: string;
    typeBrokerage: string;
    searchRecords: string;
    openContext: string;
    confirmLink: string;
    confirmUnlink: string;
    lengthNearLimit: string;
    msgLocation: string;
    msgContact: string;
    attachFile: string;
    attachCaption: string;
    voiceRecord: string;
    voiceRecording: string;
    voiceStop: string;
    voiceCancel: string;
    voiceDenied: string;
    crmParty: string;
    crmSuggest: string;
    crmSuggestSharedPhone: string;
    crmMergeConfirmTitle: string;
    crmMergeConfirmBody: string;
    crmMergeConfirm: string;
    crmLinkCustomer: string;
    crmLinkTrader: string;
    crmClear: string;
    crmNone: string;
    emptyThread: string;
    /** WhatsApp account pairing panel (admin link account) */
    pairingTitle: string;
    pairingHint: string;
    pairingPhone: string;
    pairingSubmit: string;
    pairingAwaiting: string;
    pairingCodeLabel: string;
    pairingQrOptional: string;
    pairingConnected: string;
    pairingNotLinked: string;
    pairingError: string;
    pairingLogout: string;
  };
  common: {
    language: string;
    loading: string;
    save: string;
    cancel: string;
    edit: string;
    create: string;
    menu: string;
    close: string;
    email: string;
    password: string;
    signIn: string;
    errorTitle: string;
    errorBody: string;
    errorRetry: string;
    errorNotFound: string;
    errorForbidden: string;
    errorSession: string;
    errorOffline: string;
    backOnline: string;
    toastDismiss: string;
    skipLink: string;
    themeLight: string;
    themeDark: string;
    themeGroup: string;
    navLabelAdmin: string;
    navLabelTrader: string;
    goToPortal: string;
    signOut: string;
    navOps: string;
    navCatalog: string;
    navPeople: string;
    navSystem: string;
    adminBrandSub: string;
    switchOn: string;
    switchOff: string;
    paginationPrevious: string;
    paginationNext: string;
    /** Supports `{page}` and `{pages}` placeholders. */
    paginationPageOf: string;
    timelineLabel: string;
    greetingMorning: string;
    greetingAfternoon: string;
    greetingEvening: string;
    greetingNamed: string;
  };
  contact: {
    title: string;
    lead: string;
    whatsapp: string;
    hours: string;
    location: string;
    missingNumber: string;
  };
  privacy: {
    title: string;
    updated: string;
    body: string;
    tocLabel: string;
    placeholderBanner: string;
    s1Title: string;
    s1Body: string;
    s2Title: string;
    s2Body: string;
    s3Title: string;
    s3Body: string;
  };
  terms: {
    title: string;
    fallbackBody: string;
  };
  auth: {
    adminTitle: string;
    traderTitle: string;
    traderHint: string;
    roleAdmin: string;
    roleTrader: string;
    tagline: string;
    headline: string;
    adminSubtitle: string;
    traderSubtitle: string;
    capsLockOn: string;
    rateLimitFooter: string;
    forgotPassword: string;
    forgotTitle: string;
    forgotSubtitle: string;
    forgotWhatsApp: string;
    forgotWhatsAppMessage: string;
    backToSignIn: string;
    loginError: string;
    loginLocked: string;
    totpLabel: string;
    totpRequired: string;
    totpInvalid: string;
    totpEnrollRequired: string;
    accountDisabled: string;
    totpEnrollButton: string;
    totpResetButton: string;
    totpDisableButton: string;
    totpDisableDone: string;
    totpCancelEnroll: string;
    totpEnrollHint: string;
    showPassword: string;
    hidePassword: string;
    sessionInvalidatedNotice: string;
    profileTitle: string;
    profileSubtitle: string;
    /** Appearance section lead — distinct from profileSubtitle. */
    appearanceLead: string;
    profileTab: string;
    securityTab: string;
    profileName: string;
    profileEmail: string;
    profileRole: string;
    profileRoleAdmin: string;
    profileSecurityNote: string;
    profileOpenSecurity: string;
    sessionsTab: string;
    activeSessions: string;
    activeSessionsDesc: string;
    currentSession: string;
    signOutOthers: string;
    signOutOthersTitle: string;
    signOutOthersDesc: string;
    signedOutOthers: string;
    avatarUnavailable: string;
  };
  forcePasswordChange: {
    title: string;
    subtitle: string;
    explanation: string;
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
    mismatch: string;
    submit: string;
    strengthLabel: string;
    strengthWeak: string;
    strengthFair: string;
    strengthGood: string;
    strengthStrong: string;
    strengthVeryStrong: string;
    ruleLength: string;
    ruleLetterDigit: string;
    ruleNotTemp: string;
    ruleNotEmail: string;
    errorCurrentWrong: string;
    errorWeak: string;
    errorSameAsTemp: string;
    errorSameAsEmail: string;
    success: string;
    signOut: string;
    showPassword: string;
    hidePassword: string;
  };
  changePassword: {
    sectionTitle: string;
    sectionLead: string;
    /** Label for voluntary password change (not the forced-temp flow). */
    currentPassword: string;
    submit: string;
    success: string;
  };
  seo: {
    catalogDescription: string;
    productFallbackDescription: string;
    privacyDescription: string;
  };
};

const ar: Dict = {
  brand: "RARE OUD",
  nav: {
    home: "الرئيسية",
    catalog: "الكتالوج",
    offers: "عروض مختارة",
    cart: "قائمة الطلب",
    contact: "تواصل",
    admin: "الإدارة",
    story: "قصتنا",
    traders: "التجّار",
    shipping: "الشحن",
    primaryAria: "التنقل الرئيسي",
    mobileAria: "قائمة الجوال",
    languageAria: "التبديل إلى الإنجليزية",
    cartAria: "قائمة الطلب ({n} قطعة)",
  },
  home: {
    /** Hero H1 — light tashkeel so marks stay attached in Amiri */
    headline: "عودٌ نادر صُنع ليبقى",
    sub: "قطع مختارة بعناية تُصنع بيد حرفيّ وتُسلَّم بما يليق بها.",
    heroLabel: "RARE OUD",
    ctaCatalog: "استكشف المجموعة",
    ctaOffers: "عروض مختارة",
    ctaStory: "قصتنا",
    handoffTitle: "كيف يتم الطلب؟",
    handoffStep1: "أضف القطع إلى قائمة الطلب",
    handoffStep2: "أدخل بيانات التواصل",
    handoffStep3: "افتح واتساب لإرسال الطلب للفريق",
    traderBandTitle: "للتجّار",
    traderBandLead: "اقترح صفقة وفاوض ونشحن لك من مخزون RARE OUD.",
    traderBandCta: "دخول التجّار",
    latestPieces: "أحدث القطع",
    viewCollection: "عرض المجموعة",
    introEyebrow: "البيت",
    introTitle: "عمق ثقافي ودقة معاصرة",
    introBody:
      "RARE OUD تجمع بين إحساس البيت الثقافي الرفيع ومنصة رقمية هادئة حيث تُقدَّم المادة والندرة والحضور لا كسلعة عابرة.",
    featuredEyebrow: "المختارات",
    featuredTitle: "قطع تستحق الانتباه",
    featuredIntro: "اختيار منسّق من الكتالوج المنشور بتراتبية بصرية لا بشبكة متماثلة.",
    featuredLead: "القطعة الأبرز",
    featuredEmpty: "لا توجد منتجات منشورة للعرض حالياً.",
    available: "متوفر",
    unavailable: "غير متوفر",
    categoriesEyebrow: "المجموعات",
    categoriesTitle: "مساران في كون واحد",
    categoriesIntro: "فئتان قائمتان في المنصة عالمان بصريان ضمن هوية RARE OUD.",
    categoriesCta: "استكشف",
    categoryDescInstruments: "اكتشف المجموعة الأولى من الكتالوج.",
    categoryDescAccessories: "إكسسوارات مختارة للسفر والعزف اليومي.",
    categoryDescEconomy: "عود ورشة للممارسة والعزف اليومي.",
    categoryDescMid: "عود متوازن للاستخدام المنتظم والاستوديو.",
    categoryDescProfessional: "عود حفلات بنبرة أوضح واستجابة سريعة.",
    categoryDescVip: "قطع نادرة بأخشاب مختارة وتشطيب أتيليه.",
    oudEyebrow: "الندرة",
    oudTitle: "مادة نادرة واختيار واعٍ",
    oudBody:
      "العود والخشب النادر يُفهمان هنا كمادة وحضور لا كزخرفة. نختار بهدوء ونقدّم بدقة.",
    oudDetail: "محتوى تحريري قابل للاستبدال عند اعتماد النصوص النهائية.",
    discoveryEyebrow: "اكتشاف",
    discoveryTitle: "اختيار منسّق",
    discoverySub: "عروض وتنسيقات تنشرها RARE OUD بعناية وليست قوائم بائعين.",
    discoveryEmpty: "لا توجد عروض منشورة حالياً. تصفّح الكتالوج للاطلاع على المجموعة.",
    discoveryCta: "عرض العروض",
    principlesEyebrow: "المبادئ",
    principlesTitle: "ما نلتزم به",
    principleRare: "نادر",
    principleSelected: "مختار",
    principleAuthentic: "أصيل",
    principleConsidered: "متأنٍّ",
    heroFeatRare: "قطع لا تتكرر في المخزون",
    heroFeatSelected: "انتقاء يدوي بهدوء ودقة",
    heroFeatAuthentic: "مادة وحرفة بمعايير البيت",
    heroFeatConsidered: "تقديم بلا استعجال تجاري",
    finalCtaTitle: "أكمل رحلة الاكتشاف",
    finalCtaSub: "انتقل إلى الكتالوج أو العروض المختارة وابدأ طلباً يُجهَّز للنقاش مع فريق RARE OUD.",
    finalCtaButton: "إلى الكتالوج",
    finalCtaSecondary: "عروض مختارة",
    viewProduct: "عرض المنتج",
    footerTagline: "عود وخشب نادر بذوق ثقافي معاصر.",
    footerRights: "جميع الحقوق محفوظة.",
    footerNewTab: "يفتح في نافذة جديدة",
    footerExplore: "استكشف",
    search: "بحث",
    searchPlaceholder: "ابحث في الكتالوج…",
    searchEmpty: "لا نتائج مطابقة.",
    searchResults: "نتائج",
    closeSearch: "إغلاق البحث",
    shortcutCatalog: "الكتالوج",
    shortcutAvailable: "المتاح الآن",
    shortcutLatest: "الأحدث",
    shortcutOffers: "عروض مختارة",
    shortcutCategories: "المجموعات",
    pieces: "قطعة",
    featuredInstrumentEyebrow: "قطعة مميزة",
    mosaicEyebrow: "اكتشاف",
    mosaicTitle: "استكشاف المجموعة",
    curatedRailEyebrow: "مختارات",
    curatedRailTitle: "عروض منشورة",
    latestRailEyebrow: "حديثاً",
    latestRailTitle: "أحدث المنشورات",
    secondaryRailEyebrow: "مجموعة",
    secondaryRailTitle: "مزيد من القطع",
    attributeEyebrow: "تصفية",
    attributeTitle: "اكتشف حسب الفئة والتوفر",
    attributeAll: "الكل",
    filterAvailable: "متوفر",
    filterUnavailable: "غير متوفر",
    quickView: "نظرة سريعة",
    quickViewClose: "إغلاق",
    viewDetails: "التفاصيل الكاملة",
    compare: "مقارنة",
    compareAdd: "أضف للمقارنة",
    compareRemove: "إزالة",
    compareTitle: "مقارنة القطع",
    compareEmpty: "اختر قطعاً للمقارنة.",
    compareClear: "مسح",
    compareMax: "حد أقصى 3 قطع",
    price: "السعر",
    requestPiece: "أضف إلى الطلب",
    featuredOfferEyebrow: "عرض مختار",
    featuredOfferCta: "تفاصيل العرض",
  },
  catalog: {
    title: "الكتالوج",
    empty: "لا قطع هنا الآن",
    emptyHint: "جرّب تصنيفاً آخر، أو اسألنا عن قطعة تبحث عنها عبر واتساب.",
    search: "بحث",
    filters: "تصفية",
    allCategories: "كل الفئات",
    lead: "أربع درجات من العود — اقتصادي، متوسط، احترافي، VIP — مع إكسسوارات مختارة. اختر القطعة التي تلفت نظرك وأضفها إلى قائمة الطلب.",
    photoCaption: "الصورة قيد التصوير",
    filtersTitle: "تصفية وترتيب",
    typeLabel: "النوع",
    priceLabel: "السعر",
    priceMin: "الحد الأدنى",
    priceMax: "الحد الأقصى",
    priceCurrencyHint: "عملة الكتالوج: دولار أو ليرة سورية",
    priceCurrencyShort: "عملة",
    showResultsForms: {
      zero: "عرض {n} قطعة",
      one: "عرض قطعة واحدة",
      two: "عرض قطعتين",
      few: "عرض {n} قطع",
      many: "عرض {n} قطعة",
      other: "عرض {n} قطعة",
    },
    priceApply: "تطبيق",
    sortLabel: "الترتيب",
    sortNew: "الأحدث",
    sortPriceAsc: "السعر: من الأقل إلى الأعلى",
    sortPriceDesc: "السعر: من الأعلى إلى الأقل",
    clearAll: "مسح الكل",
    clearFilters: "مسح الفلاتر",
    activeFilters: "الفلاتر المطبّقة",
    removeFilter: "إزالة الفلتر: {label}",
    noResults: "لا نتائج مطابقة",
    noResultsHint: "جرّب تغيير الفلاتر أو مسحها لعرض كل القطع.",
    resultsUpdated: "تم تحديث النتائج: {n}",
    showResults: "عرض {n} قطعة",
    loadMore: "عرض المزيد",
    showing: "عرض {shown} من {total}",
    quickAdd: "إضافة سريعة إلى الطلب",
    quickAdded: "تمت إضافة {name} إلى قائمة الطلب",
    priceFrom: "من {value}",
    priceTo: "إلى {value}",
    searchLabel: "ابحث في المجموعة",
  },
  offers: {
    title: "عروض مختارة",
    sub: "عروض تنشرها RARE OUD بعناية وليست متاجر تجّار ولا قوائم بائعين.",
    empty: "لا توجد عروض منشورة حالياً.",
    back: "كل العروض",
    relatedProduct: "منتج من الكتالوج",
    viewOffer: "عرض التفاصيل",
    eyebrow: "مختارات RARE OUD",
    askAbout: "اسأل عن هذا العرض",
  },
  product: {
    addToCart: "أضف إلى قائمة الطلب",
    unavailable: "غير متوفر حالياً",
    specs: "المواصفات",
    priceOnRequest: "السعر عند الطلب",
    available: "متوفر",
    unavailableReason: "هذه القطعة غير متاحة للطلب حالياً.",
    contactUs: "تحدث معنا",
    added: "تمت الإضافة",
    description: "الوصف",
    related: "قطع ذات صلة",
    breadcrumb: "مسار التنقل",
    addedToast: "تمت إضافة {name} إلى قائمة الطلب",
    viewCart: "عرض القائمة",
    galleryLabel: "وسائط القطعة",
    galleryShowImage: "عرض الوسائط {n}",
    galleryEnlarge: "تكبير العرض",
    galleryPrev: "السابق",
    galleryNext: "التالي",
    galleryCounter: "{current} من {total}",
    galleryPhoto: "صورة",
    galleryVideo: "فيديو",
    galleryAudio: "صوت",
    galleryPlayVideo: "تشغيل الفيديو",
    galleryPauseVideo: "إيقاف الفيديو",
    galleryListen: "استمع للعينة",
    priceWas: "كان",
    priceNow: "الآن",
    onSale: "سعر مخفّض",
    extras: "ميزات إضافية",
    aboutThisPiece: "عن هذه القطعة",
    featureBullets: "أبرز المزايا",
    craftStory: "حرفة الورشة",
    craftStoryBody:
      "كل عود يُختار ويُعرض كقطعة مستقلة — الخشب، الوجه، والتشطيب جزء من هويته لا من كتالوج عام.",
    soundStory: "صوت وحضور",
    soundStoryBody:
      "الصور التحريرية هنا مؤقتة للعرض. القطعة الحقيقية تُراجع عبر مسار الطلب وواتساب قبل أي التزام.",
    trustNoPayment: "لا دفع إلكتروني — الطلب يُكمَل عبر واتساب.",
    trustHandoff: "نستلم طلبك ونرد بتفاصيل القطعة والتوفر.",
    trustUnique: "قطع محدودة؛ التوفر يظهر على الصفحة.",
    trustWhatsApp: "محادثة مباشرة بعد إرسال الطلب.",
    qtyLabel: "الكمية",
    oudSpecs: {
      title: "مواصفات العود",
      wood: "نوع الخشب",
      measures: "مقاسات العود",
      details: "المواصفات",
      back: "الظهر",
      face: "الوجه",
      pegs: "المفاتيح",
      fingerboard: "لوحة الأصابع",
      bridge: "مربط الأوتار",
      bridgeMount: "الفرس",
      bridgeMountFixed: "ثابت",
      bridgeMountFloating: "متحرك",
      faceWidth: "عرض الوجه",
      faceDepth: "عمق الظهر",
      faceLength: "طول الوجه",
      neckLength: "طول الزند",
      stringLength: "طول الوتر",
      standardNeck: "الزند عياري",
      standardNeckYes: "عياري",
      standardNeckNo: "غير عياري",
      finish: "نوع الطلاء",
      mm: "مم",
    },
  },
  cart: {
    title: "قائمة الطلب",
    empty: "قائمة الطلب فارغة.",
    continue: "متابعة الطلب",
    remove: "إزالة",
    emptyTitle: "قائمة الطلب فارغة",
    emptyBody:
      "أضف قطعاً من الكتالوج لتبدأ طلبك، ثم أرسله إلى فريق RARE OUD عبر واتساب.",
    listLabel: "القطع في قائمة الطلب",
    itemsCount: "{n} قطعة",
    qtyLabel: "الكمية: {name}",
    removeAria: "إزالة {name} من قائمة الطلب",
    increase: "زيادة الكمية",
    decrease: "إنقاص الكمية",
    unitPrice: "سعر القطعة",
    lineTotal: "الإجمالي",
    summaryTitle: "ملخص الطلب",
    summaryTotal: "المجموع المرجعي",
    summaryNote:
      "المجموع مرجعي وليس فاتورة — لا يوجد دفع على الموقع. يُؤكَّد السعر والشحن مع الفريق.",
    stockMax: "المتاح حالياً: {n}",
  },
  request: {
    title: "تفاصيل الطلب",
    name: "الاسم",
    phone: "الهاتف",
    phonePlaceholder: "+963…",
    phoneHelper: "مع رمز الدولة",
    notes: "ملاحظات",
    country: "بلد الوجهة",
    shippingNote:
      "خيارات الشحن تعتمد على الوجهة. إن لم تُعرض طريقة، سيُؤكَّد الشحن مع فريق RARE OUD.",
    submit: "تجهيز الطلب للتسليم",
    success: "تم تجهيز طلبك. مرجعك:",
    openWhatsApp: "فتح واتساب للتواصل",
    handoffHint:
      "هذه ليست عملية دفع. افتح واتساب لإرسال تفاصيل الطلب لفريق RARE OUD.",
    messagePreview: "نص الرسالة المعدّة:",
    listEmpty: "قائمة الطلب فارغة.",
    privacyConsent:
      "بتجهيز الطلب فإنك توافق على استخدام بياناتك للرد على طلبك أو استفسارك (بما في ذلك عبر واتساب عند الحاجة)، وفق {link}. تحديثات حالة الشحن عبر واتساب اختيارية ولا تُفعَّل إلا إذا وضعت علامة في الخانة أعلاه.",
    privacyLink: "سياسة الخصوصية",
    successTitle: "تم تجهيز طلبك",
    referenceLabel: "المرجع",
    copyReference: "نسخ المرجع",
    copyMessage: "نسخ نص الرسالة",
    copied: "تم النسخ",
    copyFailed: "تعذّر النسخ",
    nextStep: "الخطوة التالية: افتح واتساب وأرسل الرسالة المعدّة إلى فريق RARE OUD.",
    emptyTitle: "لا توجد قطع في طلبك",
    emptyBody: "أضف قطعاً من الكتالوج أولاً، ثم عُد لإكمال الطلب.",
    summaryTitle: "قطع الطلب",
    backToCart: "العودة إلى قائمة الطلب",
    submitting: "جارٍ التجهيز…",
    opening: "جارٍ الفتح…",
  },
  returns: {
    title: "الإرجاع والاستبدال",
    daysBadge: "إرجاع خلال {n} يوماً",
    noChangeOfMind: "لا إرجاع بتغيير الرأي على هذه القطعة — التلف وعدم المطابقة مغطّيان دائماً",
    excludedTitle: "لا تُرجَع بتغيير الرأي — التلف وعدم المطابقة مغطّيان دائماً",
    defectTitle: "إن وصلت تالفة أو غير مطابقة",
    changeOfMindTitle: "إن غيّرت رأيك",
    remedyTitle: "ما نقدّمه",
    termsTitle: "الشروط الدقيقة",
    misuseTitle: "سوء الاستخدام والحفظ",
    expertTitle: "قرار الخبراء",
    forceMajeureTitle: "الكوارث والأحداث",
    conditionTitle: "الحالة الأصلية",
    packagingTitle: "التغليف",
    accessoriesTitle: "الملحقات",
    shippingTitle: "شحن العودة",
    slaTitle: "مهلة الرد",
    requestCta: "ابدأ طلباً",
    formTitle: "أرسل طلب العناية",
    orderReference: "رقم طلب التجزئة",
    name: "الاسم الكامل",
    phone: "رقم واتساب المسجّل على الطلب",
    email: "البريد (إن وُجد على الطلب)",
    claimKind: "نوع الطلب",
    claimChangeOfMind: "تغيير رأي",
    claimDefect: "تالف عند الاستلام",
    claimNotAsDescribed: "غير مطابق للوصف",
    reason: "السبب",
    detail: "تفاصيل إضافية",
    photos: "صور (اختيارية — مهمة للتلف)",
    confirmCondition: "أؤكّد أن القطعة بحالتها الأصلية",
    confirmPackaging: "أؤكّد التغليف الآمن/الأصلي",
    confirmAccessories: "أؤكّد إرجاع كل الملحقات",
    submit: "إرسال الطلب",
    submitting: "جارٍ الإرسال…",
    successTitle: "وصلنا طلبك",
    successBody: "أكمل المحادثة عبر واتساب لنؤكد الاستبدال بقطعة مطابقة.",
    openWhatsApp: "افتح واتساب",
    referenceLabel: "رقم الطلب",
    pageTitle: "الإرجاع والاستبدال",
    pageLead:
      "غطاء للتالف وعدم المطابقة دائماً، ونافذة اختيارية تتدرّج حسب السعر المدفوع من لحظة تأكيد التسليم.",
    tiersTitle: "مدة الإرجاع بتغيير الرأي",
    daysUnit: "{n} يوم",
    noReturnsBand: "التلف وعدم المطابقة فقط",
    learnMore: "سياسة الإرجاع كاملة",
    assuranceMark: "الإرجاع والاستبدال",
    assuranceHint: "اضغط لمعرفة ما يغطيه الإرجاع لهذه القطعة.",
    assuranceOpen: "إظهار التفاصيل",
    assuranceClose: "طيّ التفاصيل",
    aftercareTitle: "طمأنينة بعد الباب",
    aftercareLead: "رمز هادئ للعناية — التفاصيل تظهر عند الطلب، كما في بيوت الصنعة الراقية.",
    legalRightsNote:
      "مدد الإرجاع التجارية هذه لا تمنع حقوق المستهلك القانونية في بلدك؛ إن منحَك القانون مدة أطول أو حماية أوسع تبقى سارية.",
    errOrder: "تعذّر التحقق من الطلب. راجع الرقم والهاتف المسجّل.",
    errMismatch: "تعذّر التحقق من الطلب. راجع الرقم والهاتف المسجّل.",
    errVerify: "تعذّر التحقق من الطلب. راجع الرقم والهاتف المسجّل.",
    errDelivery: "مدة الإرجاع تبدأ بعد تأكيد التسليم.",
    errWindow: "انتهت مدة الإرجاع.",
    errRate: "محاولات كثيرة — حاول لاحقاً.",
    errGeneric: "تعذّر الإرسال. حاول مجدداً.",
    waHandoffTitle: "ابدأ طلب إرجاع",
    waHandoffLead:
      "اختر نوع الطلب واكتب رقم طلبك إن كان معك، ثم نفتح لك واتساب برسالة جاهزة. يكمل الفريق معك هناك.",
    waHandoffCta: "ابدأ عبر واتساب",
    waHandoffOpening: "جارٍ تجهيز الرابط…",
    waHandoffIntent: "نوع الطلب",
    waHandoffNote: "ملاحظة قصيرة (اختياري)",
    waHandoffUnavailable: "واتساب غير متاح حالياً. تواصل معنا لاحقاً.",
    trackPageTitle: "تتبّع طلب الإرجاع",
    trackPageLead: "أين وصل طلبك، وما الخطوة التالية.",
    trackNotFound: "الرابط غير صالح أو منتهٍ.",
    trackRateLimited: "طلبات كثيرة، حاول بعد قليل.",
  },
  admin: {
    login: "تسجيل دخول الإدارة",
    dashboard: "لوحة التحكم",
    products: "المنتجات",
    categories: "الفئات",
    customers: "العملاء",
    requests: "طلبات التجزئة",
    inbox: "صندوق واتساب",
    logout: "خروج",
    traders: "التجّار",
    deals: "الصفقات",
    wholesale: "الجملة",
    brokerage: "فحص الجودة",
    shipping: "الشحن",
    returns: "الإرجاع",
    offers: "العروض",
    promos: "الترويج",
    kpiRetail: "طلبات تجزئة جديدة",
    kpiDeals: "صفقات بانتظار الرد",
    kpiWholesale: "طلبات جملة",
    kpiBrokerage: "فحص جودة نشط",
    kpiWaitingTotal: "إجمالي بانتظارك",
    kpiUnread: "محادثات غير مقروءة",
    kpiIdle: "لا شيء بانتظارك",
    recentRequests: "أحدث طلبات التجزئة",
    actionQueue: "بانتظار إجراءك",
    activityFeed: "آخر النشاط",
    actionOpen: "فتح",
    actionEmpty: "لا شيء بانتظارك",
    activityEmpty: "لا أحداث بعد.",
    activityShowMore: "عرض المزيد",
    activityShowLess: "عرض أقل",
    nextActorAdmin: "بانتظار الإدارة",
    lastConnected: "آخر اتصال",
    neverConnected: "لم يُسجَّل اتصال بعد",
    reauthenticate: "إعادة المصادقة",
    viewAll: "عرض الكل",
    openInbox: "فتح الصندوق",
    noRequests: "لا طلبات بعد.",
    newProduct: "إضافة منتج",
    edit: "تعديل",
    publishedCount: "منتجات منشورة",
    connection: "حالة واتساب",
    outbound: "الإرسال",
    colThumb: "صورة",
    colSlug: "المعرّف",
    colName: "الاسم",
    colStatus: "الحالة",
    colAvailability: "التوفر",
    colPrice: "السعر",
    colCategory: "الفئة",
    imagesTitle: "صور وفيديو وصوت المنتج",
    imagesEmpty: "لا وسائط بعد — ارفع صورة أو فيديو أو صوتاً أعلاه.",
    imagesLimits:
      "5 قوالب صور (وجه · ظهر · جانب · تفاصيل · كامل) + فيديو + صوت · تُضغط الصور تلقائياً إلى WebP · الضلع ≥ 600 بكسل · فيديو ≤ 48 ميغابايت · صوت ≤ 16 ميغابايت",
    imagesAdd: "رفع صورة أو فيديو أو صوت",
    imagesFileLabel: "اختر صورة أو فيديو أو صوتاً",
    imagesKindVideo: "فيديو",
    imagesKindAudio: "صوت",
    imagesAfterSaveHint:
      "احفظ بيانات المنتج أولاً — بعدها ستُفتح صفحة التعديل لرفع الصور والفيديو والصوت.",
    imagesAltAr: "النص البديل (عربي)",
    imagesAltEn: "النص البديل (إنجليزي)",
    imagesPrimary: "الرئيسية",
    imagesRemove: "حذف",
    imagesMoveEarlier: "تحريك للأمام",
    imagesMoveLater: "تحريك للخلف",
    imagesUploading: "جارٍ الرفع…",
    imagesErrorType:
      "نوع الملف غير مدعوم. استخدم صورة JPEG/PNG/WebP أو فيديو MP4/WebM أو صوت MP3/OGG.",
    imagesErrorSize:
      "الملف أكبر من الحد المسموح (8 ميغابايت للصورة، 48 للفيديو، 16 للصوت).",
    imagesErrorDim: "للصور: الضلع الأطول يجب أن يكون 600 بكسل على الأقل.",
    imagesErrorMax: "وصلت إلى الحد الأقصى (8 ملفات).",
    imagesErrorGeneric: "تعذّر رفع الملف.",
    quickProduct: "منتج",
    quickOffer: "عرض",
    quickTrader: "حساب تاجر",
    waitingToday: "{n} أمور بانتظارك اليوم · {date}",
    waitingTodayZero: "لا شيء بانتظارك اليوم · {date}",
    filterAll: "الكل {n}",
    filterRetail: "تجزئة",
    filterDeals: "صفقات",
    filterWholesale: "جملة",
    trendUp: "+{n} عن أمس",
    trendDown: "−{n} عن أمس",
    trendFlat: "بلا تغيير",
    contentHealth: "صحة المحتوى",
    contentHealthRatio: "{have} من {total}",
    contentHealthMissing: "{n} قطع تنتظر صوراً خاصة بها",
    contentHealthComplete: "كل القطع المنشورة لها صور",
    pipeline: "مسار الطلبات",
    pipelineLegend: "جديد · متابعة · فُتح · مكتمل",
    domainMixTitle: "توزيع المسارات",
    requestsOverDays: "الطلبات خلال 14 يوماً",
    requestsOverDaysTotal: "المجموع",
    requestsOverDaysDay: "اليوم {n}",
    firstUseTitle: "ابدأ من هنا",
    firstUseBody:
      "أضف منتجاً منشوراً، أو أنشئ تاجراً، أو انتظر أول طلب — لوحة التحكم تمتلئ تلقائياً.",
    firstUseAction: "إضافة منتج",
    whatsappNoun: "واتساب",
    whatsappLastMessage: "آخر رسالة {relative}",
    whatsappNoMessage: "لا رسائل بعد",
    piecesCount: "{n} قطع",
    commandSearch: "بحث أو أمر",
    commandPlaceholder: "ابحث عن طلب أو منتج أو تاجر…",
    commandEmpty: "لا نتائج",
    commandSearching: "جاري البحث…",
    commandQuickActions: "إجراءات سريعة",
    commandNavigate: "الانتقال إلى",
    quickCreate: "إنشاء سريع",
    manageHub: "إدارة",
    settings: "الأمان",
    team: "الفريق",
    savedToast: "تم الحفظ.",
  },
  ad2: {
    breadcrumbAdmin: "الإدارة",
    searchPlaceholder: "بحث أو أمر…",
    export: "تصدير",
    create: "إنشاء",
    newProduct: "إنشاء منتج جديد",
    newOffer: "إنشاء عرض",
    newTrader: "إضافة تاجر",
    exportCsv: "تصدير الطلبات (CSV)",
    notifications: "الإشعارات",
    collapseMenu: "طيّ القائمة",
    expandMenu: "توسعة القائمة",
    needsAction: "يحتاج إجراءً",
    awaitingYouSuffix: "بانتظارك",
    kpiRetailNew: "طلبات التجزئة الجديدة",
    kpiWholesale: "طلبات الجملة",
    deltaVsLastWeek: "عن الأسبوع الماضي",
    deltaFlat: "دون تغيّر",
    tabAll: "الكل",
    listFooter: "يُعرض {shown} من {total}",
    viewAll: "عرض الكل",
    emptyQueueTitle: "لا شيء بانتظارك هنا",
    emptyQueueBody: "كل شيء في هذا القسم تمّت متابعته.",
    openRow: "فتح",
    chartTitle: "الطلبات",
    rangeDays: "{n} يوماً",
    waTitle: "اتصال واتساب",
    waConnected: "متصل",
    waConnecting: "جاري الاتصال",
    waReconnecting: "إعادة الاتصال",
    waDisconnected: "غير متصل",
    waAuthRequired: "يحتاج توثيقاً",
    waError: "خطأ في الاتصال",
    waDescriptionZero: "الإرسال غير مفعّل حالياً.",
    waOpenInbox: "فتح الصندوق",
    activityTitle: "آخر النشاط",
    kpiWeek: "{n} هذا الأسبوع",
    kpiWeekNone: "لا جديد هذا الأسبوع",
    kpiVsPrev: "{d} عن الأسبوع الماضي",
    kpiOpen: "افتح القائمة",
    chartHint: "اضغط على يوم لعرض طلباته",
    chartDayEmpty: "لا طلبات في هذا اليوم",
    chartLegend: "إظهار أو إخفاء النوع",
    actCreatedRetail: "طلب تجزئة جديد",
    actCreatedDeal: "صفقة جديدة",
    actCreatedWholesale: "طلب جملة جديد",
    actCreatedTrader: "انضم تاجر جديد",
    actTimes: "× {n}",
    actBy: "بواسطة",
    exportName: "طلبات-آخر-30-يوماً",
    exportEmpty: "لا طلبات في آخر 30 يوماً للتصدير",
    kpiBrokerage: "فحص جودة نشط",
    userRole: "مدير النظام",
    paletteSearchPlaceholder: "ابحث عن طلب أو عميل أو منتج، أو اكتب أمراً…",
    paletteEmpty: "لا نتائج لـ «{q}»",
    paletteNavGroup: "الانتقال إلى",
    paletteActionsGroup: "إجراءات سريعة",
    paletteNav: "تنقّل",
    paletteOpen: "فتح",
    paletteClose: "إغلاق",
    pendingZero: "لا شيء",
    pendingOne: "أمر واحد",
    pendingTwo: "أمران",
    pendingFew: "{n} أمور",
    pendingMany: "{n} أمراً",
    pendingOther: "{n} أمر",
    waUnreadZero: "لا محادثات غير مقروءة بانتظارك في الصندوق.",
    waUnreadOne: "لديك محادثة واحدة غير مقروءة بانتظارك في الصندوق.",
    waUnreadTwo: "لديك محادثتان غير مقروءتان بانتظارك في الصندوق.",
    waUnreadFew: "لديك {n} محادثات غير مقروءة بانتظارك في الصندوق.",
    waUnreadMany: "لديك {n} محادثة غير مقروءة بانتظارك في الصندوق.",
    waUnreadOther: "لديك {n} محادثة غير مقروءة بانتظارك في الصندوق.",
    chartCaptionZero: "لا طلبات",
    chartCaptionOne: "طلب واحد",
    chartCaptionTwo: "طلبان",
    chartCaptionFew: "{n} طلبات",
    chartCaptionMany: "{n} طلباً",
    chartCaptionOther: "{n} طلب",
    rowRequestZero: "لا قطع",
    rowRequestOne: "قطعة واحدة",
    rowRequestTwo: "قطعتان",
    rowRequestFew: "{n} قطع",
    rowRequestMany: "{n} قطعة",
    rowRequestOther: "{n} قطعة",
    menuLabel: "القائمة",
    moreTab: "المزيد",
    skipToContent: "تخطَّ إلى المحتوى",
    statusNew: "جديد",
    statusAwaitingReply: "بانتظار ردّك",
    statusInProgress: "قيد المتابعة",
    statusReady: "جاهز",
    pieceSuffixRetail: "طلب تجزئة",
  },
  ib: {
    searchPlaceholder: "ابحث بالاسم أو رقم الطلب أو النص…",
    searchLabel: "بحث في المحادثات",
    filterAll: "الكل",
    filterUnread: "غير مقروء",
    filterLinked: "مرتبط",
    filterUnlinked: "غير مرتبط",
    connConnected: "متصل",
    connOutboundOff: "الإرسال متوقف",
    connDisconnected: "غير متصل",
    connReconnecting: "جارٍ إعادة الاتصال",
    emptyListTitle: "لا محادثات بعد",
    emptyListBody: "ستظهر هنا رسائل العملاء الواردة عبر واتساب فور وصولها.",
    noResultsTitle: "لا نتائج",
    noResultsBody: "جرّب كلمة أخرى أو غيّر التصفية.",
    selectConvTitle: "اختر محادثة",
    selectConvBody: "اختر محادثة من القائمة لعرض الرسائل. استخدم J وK للتنقل بين المحادثات.",
    selectConvHintBefore: "اختر محادثة من القائمة لعرض الرسائل. استخدم",
    selectConvHintAfter: "للتنقل بين المحادثات.",
    previewNoText: "لا رسائل نصية",
    threadEmptyTitle: "لا رسائل في هذه المحادثة بعد",
    threadEmptyBody: "عندما تصل رسالة أو تُرسل رداً، ستظهر هنا.",
    newMessagesZero: "لا رسائل جديدة",
    newMessagesOne: "رسالة جديدة واحدة",
    newMessagesTwo: "رسالتان جديدتان",
    newMessagesFew: "{n} رسائل جديدة",
    newMessagesMany: "{n} رسالة جديدة",
    newMessagesOther: "{n} رسالة جديدة",
    bannerOutboundOff:
      "الإرسال من الصندوق متوقف حالياً. تصلك الرسائل وتستطيع إضافة ملاحظات داخلية، لكن الرد يُحفظ هنا وقد يحتاج متابعة من هاتفك.",
    bannerKillSwitch: "الإرسال موقوف طارئاً",
    bannerReconnecting: "جارٍ إعادة الاتصال بواتساب… قد تتأخر الرسائل الجديدة.",
    bannerDisconnected: "واتساب غير متصل. لن تصل رسائل جديدة قبل إعادة الربط.",
    bannerPairAction: "ربط الحساب",
    composerReplyTab: "رد",
    composerNoteTab: "ملاحظة داخلية",
    composerReplyPlaceholder: "اكتب رداً…",
    composerNotePlaceholder: "اكتب ملاحظة داخلية لفريقك…",
    composerDisabledOutboundOff: "الرد متوقف حالياً — استخدم ملاحظة داخلية",
    composerDisabledDisconnected: "غير متاح أثناء انقطاع الاتصال",
    composerSendHint: "Enter إرسال · Shift+Enter سطر جديد",
    sendButton: "إرسال",
    saveNoteButton: "حفظ الملاحظة",
    attachLabel: "إرفاق",
    emojiPickerLabel: "إيموجي",
    quickRepliesLabel: "ردود جاهزة",
    noteSystemLabel: "ملاحظة داخلية · لا يراها العميل",
    contextUnlinkLabel: "فك الربط",
    contextLinkLabel: "ربط بعميل",
    linkedRecordsHeading: "السجلات المرتبطة",
    noLinkedRecords: "لا توجد سجلات مرتبطة بهذا الرقم بعد.",
    quickActionsHeading: "إجراءات سريعة",
    createRequestFromConv: "إنشاء طلب من المحادثة",
    openNewDeal: "فتح صفقة جديدة",
    pinConversation: "تثبيت المحادثة",
    notesHeading: "ملاحظات",
    notesEmpty: "لا توجد ملاحظات بعد.",
    addNotePlaceholder: "أضف ملاحظة داخلية…",
    addNoteButton: "إضافة",
    tagsHeading: "الوسوم",
    noTags: "لا وسوم",
    addTagLabel: "+ وسم",
    addTagPlaceholder: "اسم الوسم…",
    backToList: "رجوع",
    connSheetTitle: "اتصال واتساب",
    connSheetClose: "إغلاق",
    connSheetConnectedBody: "الحساب مرتبط ويستقبل الرسائل. الإرسال من الصندوق مفعّل.",
    connSheetOutboundOffBody:
      "الحساب مرتبط ويستقبل الرسائل، لكن الإرسال من الصندوق غير مفعّل من إعدادات الخادم.",
    connSheetReconnectingBody:
      "جلسة الربط موجودة ويجري استعادة الاتصال. إن طال الانتظار أو فشل مراراً، افصل الحساب ثم اربط من جديد.",
    connSheetDisconnectedBody: "لا توجد جلسة ربط نشطة. اربط رقم المؤسسة لاستقبال الرسائل.",
    connSheetHeartbeatLabel: "آخر نبضة اتصال قبل {s} ثانية",
    connSheetLinkedNumberLabel: "الرقم المرتبط",
    connSheetDisconnectButton: "فصل الحساب",
    connSheetDisconnectConfirmTitle: "فصل حساب واتساب؟",
    connSheetDisconnectConfirmBody:
      "يُنهى الربط وتُمسح الجلسة المحفوظة على الخادم. لن تصل رسائل جديدة حتى تعيد الربط. لا يُرسل شيء للعملاء بهذا الإجراء.",
    connSheetDisconnectDone: "تم فصل الحساب. يمكنك الربط من جديد عند الحاجة.",
    connSheetDisconnectError: "تعذّر فصل الحساب. حاول مرة أخرى.",
    connSheetStep1: "افتح واتساب على هاتف المؤسسة",
    connSheetStep2: "الأجهزة المرتبطة ← ربط جهاز",
    connSheetStep3: "امسح الرمز الذي سيظهر هنا",
    connSheetPhoneLabel: "رقم هاتف المؤسسة مع رمز الدولة",
    connSheetShowQrButton: "إظهار رمز الربط",
    connSheetNoSendNotice: "لن يُرسل أي شيء إلى عملائك أثناء الربط.",
    pairShowQr: "عرض رمز QR بدلاً من ذلك",
    pairWaitingWorker: "جارٍ طلب الرمز من واتساب… يظهر هنا خلال ثوانٍ.",
    pairCodeLabel: "رمز الربط",
    pairCodeHint:
      "في واتساب: الأجهزة المرتبطة ← ربط جهاز ← الربط برقم الهاتف، ثم أدخل هذا الرمز.",
    pairInvalidPhone: "أدخل الرقم كاملاً مع رمز الدولة (مثال: 963912345678).",
    pairFailed: "تعذّر تنفيذ الطلب. حاول مرة أخرى.",
    reconnectSaved: "إعادة الاتصال بالجلسة المحفوظة",
    reconnectPending: "جارٍ إعادة الاتصال…",
    reconnectHint:
      "جرّب هذا أولاً إن كان الرقم مربوطاً من قبل. إن لم ينجح خلال دقيقة، اربط من جديد بالرمز أدناه.",
    killActivePill: "إيقاف طارئ",
    killSheetBody:
      "الإرسال من الصندوق موقوف طارئاً من لوحة الإدارة. الرسائل الواردة تصل، والملاحظات الداخلية متاحة، ولن يغادر أي رد واتساب حتى يُرفع الإيقاف.",
    killEngageLabel: "إيقاف طارئ للإرسال",
    killResumeLabel: "استئناف الإرسال",
    killConfirmTitle: "تأكيد الإيقاف الطارئ",
    killConfirmBody:
      "سيُمنع كل إرسال واتساب من الصندوق فوراً دون إعادة تشغيل. يمكن التراجع لاحقاً من هنا.",
    killConfirmAction: "إيقاف الإرسال الآن",
    killCancel: "إلغاء",
    killResumeConfirmTitle: "استئناف الإرسال؟",
    killResumeConfirmBody:
      "سيُسمح مجدداً بإرسال الردود من الصندوق وفق إعدادات الخادم وحدود المعدّل.",
    killEngageDone: "تم تفعيل الإيقاف الطارئ",
    killResumeDone: "تم استئناف الإرسال",
    killSwitchError: "تعذّر تحديث الإيقاف الطارئ",
    killMeta: "بواسطة {by} · {when}",
    killStoppedBy: "أوقفه",
    killReasonPrefix: "السبب",
    killReasonLabel: "السبب (اختياري)",
    killReasonPlaceholder: "مثال: اشتباه حظر / صيانة",
    retrySend: "إعادة المحاولة",
    rateLimitLabel: "الحد العام للإرسال (رسالة/دقيقة)",
    rateLimitSave: "حفظ",
    rateLimitSaved: "تم حفظ حد الإرسال",
    rateLimitSaveError: "تعذّر حفظ حد الإرسال",
    navHint: "تنقّل",
    searchHint: "بحث",
    escHint: "إغلاق/رجوع",
    searchInThread: "بحث في المحادثة",
    moreInfo: "معلومات العميل",
    moreActions: "المزيد",
    readSent: "أُرسلت",
    readDelivered: "وصلت",
    readRead: "قُرئت",
    profileTab: "الملف",
    qr1Title: "تفاصيل التوصيل",
    qr1Body: "التوصيل إلى المحافظات خلال ٣–٥ أيام عمل، والكلفة تُحدد حسب الوجهة.",
    qr2Title: "طريقة الدفع",
    qr2Body: "الدفع بالتحويل، وسنرسل لك بيانات الحساب بعد تأكيد الطلب.",
    qr3Title: "تأكيد الاستلام",
    qr3Body: "وصلتنا رسالتك، سيتابع معك أحد فريقنا خلال دقائق.",
    previewSticker: "ملصق",
    previewImage: "صورة",
    previewVideo: "فيديو",
    previewAudio: "مقطع صوتي",
    previewDocument: "ملف",
    previewLocation: "موقع",
    previewContact: "جهة اتصال",
    previewReaction: "تفاعل",
    previewUnsupported: "رسالة غير مدعومة",
    previewEmpty: "—",
    markUnread: "تعليم كغير مقروءة",
    archiveConversation: "أرشفة المحادثة",
    unarchiveConversation: "إلغاء الأرشفة",
    mute8h: "كتم الإشعارات ٨ ساعات",
    unmute: "إلغاء الكتم",
    copyPhone: "نسخ الرقم المقنّع",
    phoneCopied: "تم نسخ الرقم",
    revealPhone: "إظهار الرقم الكامل",
    phoneRevealed: "تم نسخ الرقم الكامل (مسجّل في التدقيق)",
    revealPhoneFailed: "تعذّر إظهار الرقم",
    blockContact: "حظر الإرسال لهذا الرقم",
    unblockContact: "رفع الحظر",
    openLinkedRecord: "فتح السجل المرتبط",
    unlinkRecord: "فك الربط",
    unlinkDone: "تم فك الربط",
    actionFailed: "تعذّر تنفيذ الإجراء",
    archivedDone: "تمت أرشفة المحادثة",
    unarchivedDone: "أُخرجت المحادثة من الأرشيف",
    mutedDone: "تم كتم الإشعارات ٨ ساعات",
    unmutedDone: "أُلغي الكتم",
    blockedDone: "تم حظر الإرسال",
    unblockedDone: "رُفع الحظر",
    markedUnreadDone: "وُسِمت كغير مقروءة",
    threadSearchPlaceholder: "ابحث في الرسائل…",
    threadSearchPrev: "السابق",
    threadSearchNext: "التالي",
    threadSearchClose: "إغلاق",
    threadSearchCount: "{current} / {total}",
    threadSearchEmpty: "لا نتائج",
    attachPhotoVideo: "صورة أو فيديو",
    attachDocument: "مستند",
    attachCamera: "الكاميرا",
    mediaPreviewTitle: "معاينة المرفق",
    mediaCaptionPlaceholder: "تعليق (اختياري)…",
    mediaSend: "إرسال المرفق",
    mediaCancel: "إلغاء",
    mediaTooLarge: "الملف أكبر من الحد المسموح",
    mediaBadType: "نوع الملف غير مدعوم",
    mediaSendFailed: "تعذّر إرسال المرفق",
    dropToAttach: "أفلت الملف هنا للإرفاق",
    voiceRecord: "تسجيل صوتي",
    voiceStop: "إيقاف التسجيل",
    voiceCancel: "إلغاء التسجيل",
    voiceSend: "إرسال التسجيل",
    voiceMicDenied:
      "الميكروفون مرفوض. اضغط أيقونة القفل بجانب العنوان ← الميكروفون ← سماح، ثم أعد التحميل.",
    voiceMicNoDevice: "لم يُعثر على ميكروفون متصل بهذا الجهاز.",
    voiceMicPolicyBlocked:
      "الموقع يمنع الميكروفون عبر ترويسة Permissions-Policy. راجع إعدادات الخادم.",
    voiceMicSecureRequired: "التسجيل يحتاج HTTPS أو localhost.",
    voiceMicTest: "اختبار الميكروفون",
    voiceMicTestOk: "الميكروفون يعمل",
    voiceRecording: "جارٍ التسجيل…",
    voiceSilent:
      "لم يُلتقط صوت واضح من الميكروفون. تأكد من اختيار الميكروفون الصحيح وصلاحية الموقع، ثم سجّل من جديد قبل الإرسال.",
    voiceChecking: "جارٍ التحقق من التسجيل…",
    voiceDurationHint: "مدة التسجيل من ساعة الإيقاف (قد يعرض المشغّل 0:00 لبعض الصيغ)",
    qrSearchPlaceholder: "ابحث في الردود الجاهزة…",
    qrManage: "إدارة الردود",
    qrAdd: "إضافة رد",
    qrEdit: "تعديل",
    qrDelete: "حذف",
    qrSave: "حفظ",
    qrTitleAr: "العنوان (عربي)",
    qrTitleEn: "العنوان (إنجليزي)",
    qrBodyAr: "النص (عربي)",
    qrBodyEn: "النص (إنجليزي)",
    qrEmpty: "لا ردود جاهزة",
    qrVarsHint: "المتغيرات: {name} و {request_ref}",
    qrDeleted: "تم حذف الرد",
    qrSaved: "تم حفظ الرد",
    replyToMessage: "رد على الرسالة",
    cancelReply: "إلغاء الرد",
    copyMessage: "نسخ النص",
    messageCopied: "تم نسخ الرسالة",
    hideForMe: "إخفاء عندي",
    hiddenForMe: "أُخفيت الرسالة",
    jumpToLatest: "أحدث الرسائل",
    openMap: "فتح الخريطة",
    downloadMedia: "تنزيل",
    lightboxClose: "إغلاق المعاينة",
    mediaDuration: "{time}",
    docSize: "{size}",
  },
  adminUi: {
    colReference: "المرجع",
    colCustomer: "العميل",
    colCountry: "الدولة",
    colTotal: "الإجمالي",
    colTrader: "التاجر",
    colTitle: "العنوان",
    colKind: "النوع",
    colEntries: "الإدخالات",
    colMode: "الوضع",
    colLines: "البنود",
    colPhone: "الهاتف",
    colNotes: "ملاحظات",
    colRequests: "الطلبات",
    colCreated: "تاريخ الإنشاء",
    colLastEvent: "آخر حدث",
    colItems: "البنود",
    colHandoff: "التحويل",
    colLastRequest: "آخر طلب",
    colShipping: "الشحن",
    colEmail: "البريد الإلكتروني",
    colDeals: "الصفقات",
    colDeal: "الصفقة",
    handoffOpened: "فُتح",
    handoffPrepared: "جاهز",
    handoffNone: "—",
    shippingPlaceholder: "—",
    waitingOnYou: "بانتظارك",
    actionView: "عرض",
    actionNegotiate: "تفاوض",
    actionReview: "مراجعة",
    requestsLead: "طلبات التجزئة الواردة من المتجر، الأحدث أولاً.",
    dealsLead:
      "مساحة التفاوض مع التجّار: اقتراح، متابعة، عرض مقابل، قبول، إغلاق. منفصلة عن طلبات التجزئة.",
    wholesaleLead:
      "طلبات الجملة من التجّار، منفصلة عن طلبات التجزئة والصفقات. عرض سعر وتأكيد وإكمال فقط.",
    customersLead:
      "جهات الاتصال الناتجة عن طلبات التجزئة. يمكن البحث بالهاتف وهو ليس هوية فريدة.",
    tradersLead: "حسابات التجّار تُنشأ من الإدارة فقط. لا تسجيل عام.",
    traderDetailLead: "ملف التاجر، نشاطه عبر المسارات الثلاثة، والملاحظات الإدارية.",
    colWholesale: "الجملة",
    colBrokerage: "فحص الجودة",
    traderBack: "العودة للتجّار",
    traderActivity: "ملخص النشاط",
    traderRecentDeals: "أحدث الصفقات",
    traderRecentWholesale: "أحدث طلبات الجملة",
    traderRecentBrokerage: "أحدث طلبات فحص الجودة",
    traderNoActivity: "لا سجلات بعد في هذا المسار.",
    traderInterests: "اهتمامات التصنيف",
    categoriesLead:
      "إدارة فئات الكتالوج: إنشاء وتعديل الأسماء والترتيب. لا يمكن حذف فئة تحتوي على منتجات.",
    offersLead: "عروض منشورة من RARE OUD فقط — ليست واجهات متاجر للتجّار.",
    newOffer: "عرض جديد",
    promosLead:
      "شرائط ترويجية للصفحة الرئيسية — تظهر فقط عندما تكون منشورة وضمن الفترة إن وُجدت.",
    newPromo: "شريط ترويجي جديد",
    deletePromo: "حذف الشريط",
    promoStatus: {
      draft: "مسودة",
      published: "منشور",
    },
    promoTone: {
      ink: "حبر",
      plum: "برقوقي",
      sand: "رملي",
    },
    searchPlaceholder: "ابحث بالاسم أو الهاتف",
    searchRequests: "ابحث بالمرجع أو العميل",
    searchDeals: "ابحث بالمرجع أو التاجر",
    searchWholesale: "ابحث بالمرجع أو التاجر",
    searchProducts: "ابحث بالاسم أو التصنيف",
    search: "بحث",
    filterTabs: "تصفية القائمة",
    filterAll: "الكل",
    filterWaiting: "بانتظارك",
    viewTable: "جدول",
    viewGallery: "معرض",
    viewKanban: "كانبان",
    publishNow: "نشر",
    unpublish: "إلغاء النشر",
    completenessAr: "اكتمال العربية",
    completenessEn: "اكتمال الإنجليزية",
    livePreview: "معاينة البطاقة",
    settingsHubTitle: "الإعدادات",
    settingsHubLead: "واتساب، بيانات العلامة، والأمان — من مكان واحد.",
    settingsWhatsApp: "واتساب",
    settingsWhatsAppLead: "حالة الاتصال وإعادة الربط وإيقاف الإرسال من صندوق الوارد.",
    settingsBrand: "العلامة والتواصل",
    settingsBrandLead: "رقم واتساب والبريد الظاهران للزبائن يضبطهما فريق الدعم الفني عند الطلب.",
    settingsSecurity: "الأمان",
    settingsSecurityLead: "كلمة المرور والتحقق بخطوتين لهذا الحساب.",
    notificationsTitle: "مركز التنبيهات",
    notificationsLead: "ما ينتظر إجراءك الآن — من الطوابير وصندوق واتساب.",
    notificationsEmpty: "لا تنبيهات عاجلة الآن.",
    notificationsUnreadInbox: "محادثات غير مقروءة",
    notificationsWaOutage: "انقطاع واتساب",
    notificationsWaRecovered: "عودة اتصال واتساب",
    notificationsDiskAlert: "مساحة القرص منخفضة",
    notificationsAwaiting: "بانتظار الإدارة",
    kanbanConfirmTitle: "نقل الطلب؟",
    kanbanConfirmBody: "سيُطبَّق الانتقال فقط إن كان مسموحاً في مسار الحالات.",
    shippingTracker: "تتبع الشحن",
    shipStepOpen: "مفتوح",
    shipStepQuoted: "عرض جاهز",
    shipStepShipped: "أُرسل",
    shipStepDelivered: "وُصّل / أُغلق",
    negotiationThread: "سجل التفاوض",
    emptyTitle: "لا يوجد شيء هنا بعد",
    emptyBody: "ستظهر السجلات هنا عند إنشائها.",
    sortNewestFirst: "الأحدث أولاً",
    sortOldestFirst: "الأقدم أولاً",
    moreProducts: "+{n} منتجات أخرى",
    listPaginationSummary: "عرض {from}–{to} من {total}",
    noResultsForQuery: "لا نتائج لـ «{q}»",
    noResultsHint: "تحقق من الإملاء أو أزل بعض عوامل التصفية.",
    onRequestPrice: "عند الطلب",
    requestsEmptyTitle: "لا طلبات بعد",
    requestsEmptyBody:
      "ستظهر هنا طلبات العملاء القادمة من الموقع وواتساب فور وصولها.",
    showPhone: "إظهار",
    hidePhone: "إخفاء",
    dealsEmptyTitle: "لا صفقات بعد",
    dealsEmptyBody:
      "عندما يقترح تاجر صفقة تظهر هنا لمتابعة التفاوض والقبول والإغلاق — بمعزل تام عن طلبات التجزئة.",
    dealsEmptyFilteredTitle: "لا نتائج لهذا التصفية",
    dealsEmptyFilteredBody:
      "جرّب تبويباً آخر أو امسح البحث لعرض كل الصفقات.",
    wholesaleEmptyTitle: "لا طلبات جملة بعد",
    wholesaleEmptyBody:
      "طلبات الجملة من التجّار تظهر هنا لعرض السعر والتأكيد والإكمال — مسار منفصل عن التجزئة والصفقات.",
    wholesaleEmptyFilteredTitle: "لا نتائج لهذا التصفية",
    wholesaleEmptyFilteredBody:
      "جرّب تبويباً آخر أو امسح البحث لعرض كل طلبات الجملة.",
    newTrader: "إضافة تاجر",
    traderCreateTitle: "إنشاء حساب تاجر",
    traderCreateLead:
      "حسابات تُنشأ من الإدارة فقط. تُولَّد كلمة مرور مؤقتة وتُعرض مرة واحدة بعد الإنشاء.",
    traderEmail: "البريد الإلكتروني",
    traderEmailAuto: "يُنشأ تلقائياً من الاسم، ولا يتكرر. هو اسم الدخول للتاجر.",
    traderPassword: "كلمة مرور مؤقتة (8 أحرف على الأقل)",
    traderDisplayName: "الاسم المعروض",
    traderCompany: "الشركة (اختياري)",
    traderPhone: "الهاتف (اختياري)",
    traderNotes: "ملاحظات الإدارة",
    traderCreateSubmit: "إنشاء التاجر",
    traderCreated: "تم الإنشاء.",
    traderTempPasswordTitle: "كلمة المرور المؤقتة",
    traderTempPasswordLead:
      "انسخ كلمة المرور الآن — لن تُعرض مرة أخرى بعد الإغلاق.",
    traderTempPasswordCopy: "نسخ",
    traderTempPasswordCopied: "تم النسخ",
    traderTempPasswordAck: "لقد نسختُ كلمة المرور وسأسلّمها للتاجر بأمان.",
    traderTempPasswordClose: "تم — إغلاق",
    traderActivate: "تفعيل",
    traderDisable: "تعطيل",
    traderResetPassword: "إعادة تعيين كلمة المرور",
    traderResetPasswordConfirmTitle: "إعادة تعيين كلمة مرور التاجر؟",
    traderResetPasswordConfirmBody:
      "ستُنشأ كلمة مرور مؤقتة جديدة، والقديمة لن تعمل بعد الآن. سيُطلب من التاجر تغييرها فوراً عند دخوله.",
    traderResetPasswordConfirmLabel: "إعادة تعيين",
    traderDisableTitle: "تعطيل حساب التاجر؟",
    traderDisableBody: "لن يستطيع التاجر الدخول حتى يُعاد تفعيله. سجلاته تبقى ظاهرة.",
    categorySave: "حفظ التسميات",
    categoryNameAr: "الاسم (عربي)",
    categoryNameEn: "الاسم (إنجليزي)",
    categorySortOrder: "ترتيب العرض",
    resultsLabel: "نتيجة",
    categorySlug: "المعرّف (slug)",
    categoryProducts: "المنتجات",
    categoryActions: "إجراءات",
    categoryCreate: "فئة جديدة",
    categoryEdit: "تعديل الفئة",
    categoryDelete: "حذف",
    categoryDeleteConfirm: "حذف هذه الفئة؟ تُحفظ في سلة الاستعادة ويمكن للدعم الفني إعادتها.",
    categoryDeleteBlocked: "لا يمكن حذف فئة تحتوي على منتجات. انقل المنتجات أو احذفها أولاً.",
    categoryDeleteLaunch: "فئات الإطلاق الأساسية لا تُحذف.",
    categorySlugExists: "هذا المعرّف مستخدم بالفعل.",
    categoryInvalid: "بيانات الفئة غير صالحة.",
    categorySaved: "تم الحفظ.",
    customerWaTitle: "محادثات واتساب",
    customerWaEmpty: "لا توجد محادثات واتساب مرتبطة برقم هذا العميل.",
    customerWaOpen: "فتح المحادثة",
    customerNotesSave: "حفظ الملاحظات",
    customerNotesSaved: "تم حفظ الملاحظات.",
    customerNotesFailed: "تعذّر حفظ الملاحظات.",
    customerNotesInvalid: "الملاحظة أطول من المسموح.",
    customerNotesHelper:
      "ملاحظات داخلية للإدارة فقط. لا تغيّر حالة الطلب ولا محادثة واتساب.",
    customersFilterWithRequests: "لديهم طلبات",
    customersFilterNoRequests: "بلا طلبات",
    customersKpiAll: "الكل",
    customersKpiWithRequests: "مع طلبات",
    customersKpiNew: "جدد",
    customersKpiNewHint: "آخر 7 أيام",
    searchCustomers: "ابحث بالاسم أو الهاتف",
    colLastActivity: "آخر نشاط",
    colWa: "واتساب",
    customerEditTitle: "تعديل جهة الاتصال",
    customerName: "الاسم",
    customerEditSave: "حفظ البيانات",
    customerEditSaved: "تم حفظ البيانات.",
    customerEditFailed: "تعذّر حفظ البيانات.",
    customerOpenRequests: "عرض الطلبات",
    customerOpenWa: "فتح واتساب",
    tradersFilterActive: "نشط",
    tradersFilterDisabled: "معطّل",
    tradersKpiActive: "نشط",
    tradersKpiDisabled: "معطّل",
    tradersKpiOpenDeals: "صفقات مفتوحة",
    searchTraders: "ابحث بالاسم أو البريد أو الهاتف",
    traderEditTitle: "تعديل ملف التاجر",
    traderEditSave: "حفظ الملف",
    traderEditSaved: "تم حفظ الملف.",
    traderEditFailed: "تعذّر حفظ الملف.",
    traderInterestNotes: "ملاحظات الاهتمام",
    traderWaTitle: "محادثات واتساب",
    traderWaEmpty: "لا توجد محادثات واتساب مرتبطة بهذا التاجر.",
    notificationsFilterAction: "يحتاج إجراء",
    notificationsFilterInbox: "صندوق وارد",
    notificationsFilterTrade: "تجارة",
    notificationsSectionAction: "يحتاج إجراءك",
    notificationsSectionInbox: "صندوق واتساب",
    notificationsSectionTrade: "صفقات وجملة",
    notificationsDomainRetail: "تجزئة",
    notificationsDomainDeal: "صفقة",
    notificationsDomainWholesale: "جملة",
    settingsProfile: "الملف الشخصي",
    settingsProfileLead: "الاسم والبريد ومظهر الواجهة لهذا الحساب.",
    settingsWaConnected: "متصل",
    settingsWaDisconnected: "غير متصل",
    settingsWaOther: "حالة أخرى",
    settings2faOn: "التحقق بخطوتين مفعّل",
    settings2faOff: "التحقق بخطوتين غير مفعّل",
    settings2faOffShort: "غير مفعّل",
    teamTitle: "الفريق والأمان",
    teamLead:
      "حسابات الإدارة وأدوارها: مالك، مدير، دعم فني. التحقق بخطوتين من صفحة الأمان.",
    teamTabTeam: "الفريق",
    teamTabAudit: "سجل الأمان",
    teamInviteNote:
      "إنشاء الحسابات وتغيير الأدوار وخطة الدعم من صلاحية الدعم الفني (الشركة المطوّرة). المالك والمدير يملكان باقي صفحات الإدارة كاملة.",
    teamAuditFilter: "تصفية حسب الإجراء…",
    teamAuditExport: "تصدير CSV",
    teamAuditCount: "{n} حدثاً",
    teamAuditMeta: "تفاصيل",
    teamAuditIp: "IP",
    teamColName: "الاسم",
    teamColEmail: "البريد",
    teamColSince: "منذ",
    teamSecurityLink: "أمان حسابي",
    kindCatalog: "من الكتالوج",
    kindNonCatalog: "خارج الكتالوج",
    modeRequestQuote: "طلب عرض سعر",
    modeProposePrice: "اقتراح سعر",
    status: {
      retail: {
        draft: "مسودة",
        ready_for_handoff: "جاهز للتحويل",
        handoff_opened: "فُتح واتساب",
        in_follow_up: "قيد المتابعة",
        completed: "مكتمل",
        cancelled: "ملغى",
      },
      deal: {
        proposed: "مقترحة",
        negotiating: "قيد التفاوض",
        accepted: "مقبولة",
        awaiting_payment: "بانتظار الدفع",
        payment_confirmed: "تأكيد الدفع",
        rejected: "مرفوضة",
        closed: "مغلقة",
      },
      wholesale: {
        submitted: "مُقدَّم",
        under_review: "قيد المراجعة",
        quote_provided: "تم تقديم عرض السعر",
        confirmed: "مؤكد",
        completed: "مكتمل",
        cancelled: "ملغى",
      },
      trader: {
        active: "نشط",
        disabled: "معطّل",
      },
      offer: {
        draft: "مسودة",
        published: "منشور",
        unpublished: "غير منشور",
      },
    },
    productStatus: {
      draft: "مسودة",
      published: "منشور",
      archived: "مؤرشف",
    },
    availability: {
      available: "متوفر",
      unavailable: "غير متوفر",
    },
    detail: {
      retailEvent: {
        prepared: "تحضير التحويل",
        opened: "فتح التحويل",
        status_changed: "تغيير الحالة",
        retriggered: "إعادة توليد التحويل",
      },
      actor: { customer: "العميل", admin: "الإدارة", trader: "التاجر" },
      langAr: "العربية",
      langEn: "الإنجليزية",
      locale: "لغة الطلب",
      destination: "بلد الوجهة",
      shippingMethod: "طريقة الشحن",
      shippingUnconfirmed: "غير محددة — يُؤكَّد مع الفريق",
      subtotal: "المجموع الفرعي",
      handoffPrepared: "تحضير التحويل",
      handoffOpened: "فتح التحويل",
      lines: "البنود",
      qty: "الكمية",
      customerNotes: "ملاحظات العميل",
      linkedConversation: "محادثة واتساب المرتبطة",
      linkedConversationOpen: "فتح في الصندوق",
      linkedConversationNone:
        "لا محادثة مرتبطة بعد — اربط المحادثة من صندوق الوارد عند اكتمال اتصال واتساب.",
      storedMessage: "رسالة واتساب المحفوظة",
      handoffPayload: "بيانات التحويل المهيكلة",
      auditEvents: "سجل الأحداث",
      noEvents: "لا أحداث بعد.",
      traderNotes: "ملاحظات التاجر",
      productReference: "المنتج المرتبط",
      nonCatalogNoProduct: "خارج الكتالوج — لم يُنشأ منتج",
      commercialSnapshot: "الشروط التجارية الحالية",
      conditions: "الشروط والملاحظات",
      negotiationHistory: "سجل التفاوض",
      terms: "الشروط",
      publicOfferTitle: "عرض عام منسّق",
      publicOfferBody:
        "اختياري وبقرار صريح. قبول الصفقة لا ينشر أي عرض تلقائياً.",
      createDraftOffer: "إنشاء مسودة عرض من هذه الصفقة",
      linesSnapshot: "البنود (لقطات تاريخية)",
      proposedPrice: "السعر المقترح",
      noProposedPrice: "لا سعر مقترح (وضع طلب عرض سعر)",
      quotedUnit: "سعر الوحدة المعروض",
      catalogRetailRef: "مرجع سعر التجزئة في الكتالوج",
      wholesaleRequestTitle: "طلب جملة",
      editOffer: "تعديل العرض",
      newOfferTitle: "عرض منسّق جديد",
      newOfferLead: "يُنشأ كمسودة. النشر العام يتطلب إجراء نشر صريحاً.",
      newProductTitle: "منتج جديد",
      stepperLabel: "مسار الحالة",
      stepDone: "مكتملة",
      stepCurrent: "الحالية",
      stepUpcoming: "قادمة",
      stepEnded: "منتهية",
    },
    form: {
      operations: "العمليات",
      operationsHint:
        "الانتقالات تُنفَّذ على الخادم وتُسجَّل في السجل. إعادة التحويل تُنشئ رسالة واتساب جديدة على الطلب نفسه — دون طلب مكرر.",
      moveTo: "الانتقال إلى",
      note: "ملاحظة",
      noteOptional: "ملاحظة (اختياري)",
      applyTransition: "تطبيق الانتقال",
      apply: "تطبيق",
      statusUpdated: "تم تحديث الحالة.",
      terminalNoTransitions: "حالة نهائية — لا انتقالات متاحة.",
      retrigger: "إعادة توليد التحويل",
      handoffRegenerated: "أُعيد توليد التحويل على الطلب نفسه.",
      openHandoff: "فتح تحويل واتساب",
      handoffMarkedOpened: "سُجّل فتح التحويل.",
      adminOperations: "عمليات الإدارة",
      terminalStatus: "حالة نهائية.",
      blockedUntilQuote: "(محجوب حتى تقديم عرض السعر — استخدم نموذج العرض)",
      provideQuote: "تقديم عرض سعر",
      quoteHint:
        "مسار عرض سعر بسيط فقط — دون دفع أو تكاليف شحن أو نظام محاسبي.",
      quoteCurrency: "عملة العرض",
      quotedUnitPrice: "سعر الوحدة المعروض",
      quoteMessage: "رسالة العرض",
      saveQuote: "حفظ العرض ← تم تقديم عرض السعر",
      quoteSaved: "تم حفظ عرض السعر.",
      shippingTitle: "بيانات الشحن",
      carrier: "شركة الشحن",
      trackingReference: "رقم التتبع",
      saveShipping: "حفظ الشحن",
      shippingSaved: "تم حفظ بيانات الشحن.",
      slug: "المعرّف (Slug)",
      slugAutoHint: "يُولَّد تلقائياً من الاسم — لا يُدخله المشرف.",
      slugLockedHint: "المعرّف محمي بعد الإنشاء لحماية روابط المتجر.",
      translateDraftHint: "اقتراح ترجمة — راجع النص الإنجليزي قبل النشر.",
      translateSuggest: "اقترح الإنجليزية",
      translatePending: "جاري الاقتراح…",
      translateFailed: "تعذّر الاقتراح الآن — أدخل الإنجليزية يدوياً.",
      titleAr: "العنوان (عربي)",
      titleEn: "العنوان (إنجليزي)",
      summaryAr: "الملخص (عربي)",
      summaryEn: "الملخص (إنجليزي)",
      bodyAr: "النص (عربي)",
      bodyEn: "النص (إنجليزي)",
      ctaLabelAr: "نص الزر (عربي)",
      ctaLabelEn: "نص الزر (إنجليزي)",
      href: "رابط داخلي",
      hrefHelp: "مسار داخلي يبدأ بـ / مثل /catalog أو /offers/slug",
      tone: "النبرة البصرية",
      imagePath: "مسار الصورة (اختياري)",
      startsAt: "يبدأ في (اختياري)",
      endsAt: "ينتهي في (اختياري)",
      savePromo: "حفظ الشريط",
      linkedDeal: "صفقة مرتبطة (اختياري)",
      linkedProduct: "منتج من الكتالوج (اختياري)",
      none: "بدون",
      sortOrder: "مكان الظهور",
      offerAudience: "من يرى العرض",
      offerAudienceHelp: "العملاء يرونه في المتجر. التجّار يرونه في بوابتهم ويبدأون منه صفقة.",
      offerAudiencePublic: "العملاء",
      offerAudienceTrader: "التجّار",
      offerAudienceBoth: "العملاء والتجّار",
      offerSortHelp: "الرقم الأصغر يظهر أولاً في القائمة.",
      offerSortEarlier: "أبكر",
      offerSortLater: "لاحقاً",
      offerGallery: "صور إضافية",
      offerGalleryHelp: "حتى ست صور. الصورة بلا خلفية تُوضع على خلفية البيت ثم يُضاف الشعار.",
      offerCover: "صورة العرض",
      offerPlateNote: "إن كانت الصورة بلا خلفية (PNG أو WebP شفاف) تُجهَّز عند الحفظ: خلفية الحبر والبنفسجي، ثم الشعار.",
      saveOffer: "حفظ العرض",
      createDraft: "إنشاء مسودة",
      offerCurrentStatus: "الحالة الحالية",
      offerPublishNote: "النشر دائماً بقرار صريح.",
      plateAck:
        "أقرّ أن العرض يعتمد لوحة المادة دون منتج مرتبط في الكتالوج.",
      plateAckHelp: "مطلوب عند النشر إن لم تربط منتجاً ولم ترفع صورة.",
      publishNeedsTitleAr: "النشر يتطلب عنواناً عربياً.",
      publishNeedsSummaryAr: "النشر يتطلب ملخصاً عربياً.",
      publishNeedsProductOrPlate:
        "اربط منتجاً، أو ارفع صورة، أو أكّد إقرار لوحة المادة.",
      publishNeedsNameAr: "النشر يتطلب اسماً عربياً للمنتج.",
      publishNeedsImage: "النشر يتطلب صورة واحدة على الأقل. ارفع صورة ثم أعد المحاولة.",
      modelMarkRequired:
        "أدخل اسم الموديل أو رقم الموديل (أو الاثنين معاً).",
      publishRulesHint: "للنشر: اسم عربي وصورة واحدة على الأقل.",
      setStatusTo: "تعيين الحالة: {status}",
      productNameAr: "الاسم (عربي)",
      productNameEn: "الاسم (إنجليزي)",
      descriptionAr: "الوصف (عربي)",
      descriptionEn: "الوصف (إنجليزي)",
      specsAr: "ميزات إضافية (عربي)",
      specsEn: "ميزات إضافية (إنجليزي)",
      specsHelp: "نص حر يظهر تحت مواصفات العود فقط — ليس بنوداً مستقلة.",
      oudSpecsTitle: "مواصفات العود (اختياري)",
      oudSpecsHint: "املأ ما ينطبق على هذه القطعة. الحقول الفارغة لا تظهر في المتجر.",
      oudWoodTitle: "نوع الخشب",
      oudModelWoodTitle: "لون نموذج التشريح",
      oudModelWoodHint:
        "اختر عائلة الخشب ودرجة الفاتح/الغامق لتطابق صورة القطعة. هذا يلوّن النموذج ثلاثي الأبعاد فقط ولا يظهر في بطاقة المواصفات في المتجر.",
      oudModelWoodBowl: "القصعة والظهر",
      oudModelWoodFace: "الوجه (الصدر)",
      oudModelWoodDepth: "درجة اللون",
      oudModelWoodAuto: "تلقائي من النص",
      oudMeasuresTitle: "مقاسات العود",
      oudDetailsTitle: "المواصفات",
      oudWoodBack: "الظهر",
      oudWoodFace: "الوجه",
      oudWoodPegs: "المفاتيح",
      oudWoodFingerboard: "لوحة الأصابع",
      oudWoodBridge: "مربط الأوتار",
      modelNameAr: "اسم الموديل (عربي)",
      modelNameEn: "اسم الموديل (إنجليزي)",
      modelNumber: "رقم الموديل",
      modelNumberHelp:
        "مثل FR-01 — يظهر على العود وفي بطاقة الكتالوج. مطلوب اسم الموديل أو الرقم أو الاثنان معاً.",
      oudFaceWidth: "عرض الوجه",
      oudFaceDepth: "عمق الظهر",
      oudFaceLength: "طول الوجه",
      oudNeckLength: "طول الزند",
      oudStringLength: "طول الوتر",
      oudRosesTitle: "الشمسيات الثلاث",
      oudRosesHint: "مواضعها وأقطارها بالمليمتر، تُقاس المسافات من مفصل الزند وخط الوسط. اترك الخانة فارغة لتُرسم في موضعها الشائع. للبيضوي: القطر هو المحور الأطول بالعرض عبر الوجه.",
      oudRoseShape: "شكل الشمسية",
      oudRoseShapeRound: "دائري",
      oudRoseShapeOval: "بيضوي",
      oudRoseMainY: "الكبرى: بعد مركزها عن المفصل",
      oudRoseMainD: "الكبرى: القطر (المحور الأطول بالعرض)",
      oudRoseMainH: "الكبرى: الارتفاع على طول الوجه (بيضوي، اختياري)",
      oudRoseSmallY: "الصغيرتان: بعد مركزهما عن المفصل",
      oudRoseSmallX: "الصغيرتان: بعد كل منهما عن خط الوسط",
      oudRoseSmallD: "الصغيرتان: القطر (المحور الأطول بالعرض)",
      oudRoseSmallH: "الصغيرتان: الارتفاع على طول الوجه (بيضوي، اختياري)",
      oudBridgeMount: "الفرس",
      oudBridgeMountFixed: "ثابت",
      oudBridgeMountFloating: "متحرك",
      oudAuto: "تلقائي",
      oudStandardNeck: "الزند عياري",
      oudStandardNeckUnset: "غير محدد",
      oudStandardNeckYes: "عياري",
      oudStandardNeckNo: "غير عياري",
      oudFinish: "نوع الطلاء",
      oudMm: "بالملليمتر",
      oudAr: "عربي",
      oudEn: "إنجليزي",
      category: "الفئة",
      retailPrice: "سعر التجزئة",
      compareAtPrice: "السعر السابق (اختياري)",
      compareAtHelp: "اتركه فارغاً إن لم يكن هناك سعر سابق. يظهر الخصم فقط إذا كان أعلى من سعر التجزئة.",
      currency: "العملة",
      currencyHelp: "اختر دولار أمريكي أو ليرة سورية.",
      currencyPlaceholder: "USD أو SYP",
      currencyUsd: "دولار أمريكي (USD)",
      currencySyp: "ليرة سورية (SYP)",
      statusLabel: "الحالة",
      availabilityLabel: "التوفر",
      availabilityHelp: "علامة توفر للتجزئة، وليست مخزوناً.",
      wholesaleEligible: "مؤهَّل للجملة",
      wholesaleEligibleHelp: "علامة فقط — لا واجهة جملة مرتبطة بها حالياً.",
      returnsExcluded: "استثناء من نافذة تغيير الرأي",
      returnsExcludedHelp:
        "للقطع الخاصة أو المصنوعة حسب الطلب — يظل غطاء التالف/عدم المطابقة ظاهراً.",
      storeBadges: "شارات المتجر",
      storeBadgesHelp: "تظهر على بطاقة المنتج وصورة القطعة. يتحكم الأدمن بكل شارة بشكل مستقل.",
      mediaPresentation: "عرض الصور",
      mediaPresentationHelp:
        "للعود المفرّغ من الخلفية اختر «خلفية الهوية» — أسود مع لمسة بنفسجية تقع القطعة فوقه.",
      mediaPresentationDefault: "افتراضي (قصّة كاملة)",
      mediaPresentationBrand: "خلفية الهوية (قصّات شفافة)",
      mediaPresentationDepth: "حقل العمق (ضبابية خلفية)",
      badgeNew: "جديد",
      badgeFeatured: "مميّز",
      badgeSale: "خصم",
      previewStorefront: "معاينة في المتجر",
      saveProduct: "حفظ المنتج",
      saving: "جارٍ الحفظ…",
    },
  },
  trader: {
    brand: "بوابة التجّار",
    overview: "الرئيسية",
    deals: "صفقاتي",
    newDeal: "اقتراح صفقة",
    wholesale: "الجملة",
    wholesaleRequests: "طلبات الجملة",
    brokerage: "فحص الجودة",
    newBrokerage: "طلب فحص جودة",
    taskBrokerageTitle: "اطلب فحص جودة",
    taskBrokerageBody: "رأينا قطعة؟ نفحص جودتها ونرسل عرضاً قبل الشراء.",
    offers: "العروض العامة",
    profile: "حسابي",
    logout: "خروج",
    welcome: "أهلاً، {name}",
    waitingToday: "{n} أمور بانتظارك اليوم · {date}",
    waitingTodayZero: "لا شيء بانتظارك اليوم · {date}",
    waitingTodayOne: "أمر واحد بانتظارك اليوم · {date}",
    waitingTodayTwo: "أمران بانتظارك اليوم · {date}",
    waitingTodayFew: "{n} أمور بانتظارك اليوم · {date}",
    waitingTodayMany: "{n} أمراً بانتظارك اليوم · {date}",
    waitingTodayOther: "{n} أمر بانتظارك اليوم · {date}",
    lead: "فاوض على الصفقات وقدّم طلبات الجملة من مخزون RARE OUD — هذه البوابة ليست متجراً.",
    homeTasksTitle: "ابدأ من هنا",
    taskDealTitle: "اقترح صفقة",
    taskDealBody: "قدّم عرضاً تجارياً على قطعة من الكتالوج أو خارجها.",
    taskWholesaleTitle: "اطلب بالجملة",
    taskWholesaleBody: "اختر القطع والكميات؛ الإدارة ترد بعرض السعر.",
    homeStatsTitle: "نشاطك",
    homeStatDeals: "صفقات",
    homeStatWholesale: "طلبات جملة",
    homeStatBrokerage: "فحص جودة",
    homeStatOpen: "مفتوحة",
    dealSuccessTitle: "أُرسل الاقتراح",
    dealSuccessBody: "سيظهر في قائمتك ويمكنك متابعة التفاوض من صفحة الصفقة.",
    dealSuccessContinue: "فتح الصفقة",
    wholesaleSuccessTitle: "أُرسل طلب الجملة",
    wholesaleSuccessBody: "سيظهر في قائمتك، وسيتواصل معك الفريق بعرض السعر.",
    wholesaleSuccessContinue: "فتح الطلب",
    brokerageSuccessTitle: "أُرسل طلب فحص الجودة",
    brokerageSuccessBody: "سيراجع الفريق التفاصيل ويتواصل معك بعرض المعاينة.",
    brokerageSuccessContinue: "فتح الطلب",
    offersViewDetails: "التفاصيل",
    notificationsFilterAll: "الكل",
    notificationsFilterDeal: "صفقات",
    notificationsFilterWholesale: "جملة",
    notificationsFilterBrokerage: "فحص جودة",
    brokerageWizardTitle: "طلب فحص جودة جديد",
    brokerageExplainerTitle: "كيف يسير فحص الجودة",
    brokerageExplainerBody:
      "صِف القطعة وأرفق صورها واذكر السعر الذي تبلغ به. تراجع الإدارة الطلب وتعاين القطعة وتشتريها لك، ثم تصلك الفاتورة للدفع في آخر مرحلة، وبعد تأكيد الدفع تُشحن القطعة إليك.",
    brokerageStepWhat: "القطعة",
    brokerageStepWhere: "المكان",
    brokerageStepExpectations: "التوقعات",
    brokerageStepReview: "مراجعة",
    brokerageFieldDescription: "وصف القطعة",
    brokerageFieldCategory: "رقم الموديل",
    brokerageFieldQuantity: "الكمية",
    brokerageFieldCity: "المدينة",
    brokerageFieldPlace: "اسم المكان",
    brokerageFieldSeller: "تواصل البائع",
    brokerageFieldSource: "رابط (اختياري)",
    brokerageFieldBudgetMin: "السعر (USD)",
    brokerageFieldBudgetMax: "إلى",
    brokerageFieldNotes: "ملاحظات",
    brokerageSubmit: "إرسال الطلب",
    brokerageSubmitting: "جارٍ الإرسال…",
    brokerageQuoteAwaiting: "العرض بانتظار قرارك",
    brokerageApprove: "موافقة",
    brokerageDecline: "رفض العرض",
    brokerageConfirmApproveTitle: "الموافقة على عرض فحص الجودة؟",
    brokerageConfirmApproveBody:
      "الموافقة تقبل المبلغ والعمولة والشحن كما في بطاقة العرض.",
    brokerageConfirmDeclineTitle: "رفض عرض فحص الجودة؟",
    brokerageConfirmDeclineBody: "الرفض يُنهي مسار العرض الحالي لهذا الطلب.",
    brokerageListTitle: "طلبات فحص الجودة",
    brokerageListSubtitle:
      "نتابع القطعة، نعاينها، ونرسل عرضاً قبل أي شراء",
    brokerageNewCta: "طلب فحص جودة",
    brokerageStatTotal: "الكل",
    brokerageStatInProgress: "قيد المتابعة",
    brokerageStatNeedsYou: "ينتظرك",
    brokerageStatNeedsYouHint: "رد الآن",
    brokerageStatClosed: "مغلق",
    brokerageEmptyTitle: "لا طلبات بعد",
    brokerageEmptyBody:
      "ابدأ أول فحص جودة — نعاين القطعة ونرسل عرضاً قبل الشراء",
    brokerageNeedsYouChip: "ينتظرك",
    brokerageMyRequests: "طلباتي",
    brokerageYourRequest: "طلبك",
    brokeragePath: "مسار فحص الجودة",
    brokerageYourPhotos: "صور الطلب",
    brokerageNoPhotos: "لا صور مرفقة بعد",
    brokerageInfoNeeded: "معلومات مطلوبة",
    brokerageQuoteTitle: "عرض الأسعار",
    brokerageGoodsValue: "قيمة البضاعة",
    brokerageCommission: "العمولة",
    brokerageShipping: "الشحن",
    brokerageQuoteTotal: "الإجمالي",
    brokerageInspectionReport: "تقرير المعاينة",
    brokerageGrade: "التقدير",
    brokerageInspectionPhotos: "صور المعاينة",
    brokerageTimeline: "الخط الزمني",
    brokeragePiecePhotos: "صور القطعة",
    myDeals: "صفقاتي ({n})",
    waitingTitle: "بانتظارك",
    waitingIdle: "لا شيء بانتظارك الآن",
    openRecord: "فتح",
    offersNow: "العروض المتاحة الآن",
    viewAllOffers: "عرض الكل",
    dealStatus: {
      proposed: "مقترحة",
      negotiating: "قيد التفاوض",
      accepted: "مقبولة",
      awaiting_payment: "بانتظار الدفع",
      payment_confirmed: "تأكيد الدفع",
      rejected: "مرفوضة",
      closed: "مغلقة",
    },
    wholesaleStatus: {
      submitted: "مُرسل",
      under_review: "قيد المراجعة",
      quote_provided: "تم تقديم عرض السعر",
      confirmed: "مؤكَّد",
      completed: "مكتمل",
      cancelled: "ملغى",
    },
    requestMode: {
      request_quote: "طلب عرض سعر",
      propose_price: "اقتراح سعر الوحدة",
    },
    dealKind: {
      catalog: "صفقة من الكتالوج",
      non_catalog: "فرصة خارج الكتالوج",
    },
    actorRole: { trader: "التاجر", admin: "الإدارة" },
    dealAction: {
      propose: "اقتراح",
      continue: "متابعة",
      counter: "عرض مقابل",
      accept: "قبول",
      reject: "رفض",
      close: "إغلاق",
    },
    wholesaleEvent: {
      submitted: "تم الإرسال",
      status_changed: "تغيّرت الحالة",
      quote_provided: "تم تقديم عرض السعر",
      trader_accepted: "قبل التاجر العرض",
      trader_declined: "رفض التاجر العرض",
      trader_confirmed: "أكّد التاجر الطلب نهائياً",
      invoice_sent: "أُصدرت الفاتورة",
      payment_confirmed: "تم تأكيد استلام الدفعة",
      trader_paid_claim: "أفاد التاجر بإرسال الدفعة",
    },
    accountStatus: { active: "نشط", disabled: "معطّل" },
    unknownStatus: "غير معروف",
    waitingOnYou: "بانتظارك",
    waitingOnAdmin: "بانتظار الإدارة",
    dealsTitle: "مقترحات صفقاتي",
    dealsLead: "تابع مقترحاتك المرسلة وتفاوض مباشرة مع فريق RARE OUD.",
    dealsEmpty: "لا توجد مقترحات بعد",
    dealsEmptyBody: "ابدأ بتقديم أول مقترح صفقة إلى RARE OUD.",
    dealsTabList: "تصفية الصفقات",
    dealsTabAll: "الكل",
    dealsTabOpen: "مفتوحة",
    dealsTabPayment: "بانتظار الدفع",
    dealsTabDone: "منتهية",
    dealsActionWaiting: "بانتظارك",
    dealsTabWaiting: "بانتظارك",
    dealsTabNegotiating: "قيد التفاوض",
    dealsTabClosed: "مغلقة",
    wsTabList: "تصفية طلبات الجملة",
    wsTabAll: "الكل",
    wsTabWaiting: "بانتظاري",
    wsTabOpen: "مفتوحة",
    wsTabClosed: "مغلقة",
    accountRequestHelp: "لا تملك حساباً؟ اطلب حساب تاجر عبر واتساب",
    entriesCount: "{n} إدخالات",
    colReference: "المرجع",
    colTitle: "العنوان",
    colKind: "النوع",
    colStatus: "الحالة",
    colUpdated: "آخر تحديث",
    colAmount: "المبلغ",
    colMessages: "الرسائل",
    colEntries: "الرسائل",
    newDealTitle: "اقتراح صفقة",
    newDealLead:
      "اقترح صفقة على قطعة من الكتالوج أو فرصة جديدة؛ يراجعها الفريق.",
    sectionType: "الطلب",
    sectionTerms: "الشروط",
    sectionMessage: "الرسالة الأولى",
    sectionReview: "المراجعة",
    wizardStepOf: "{current} من {total}",
    wizardBack: "رجوع",
    wizardNext: "التالي",
    wizardEdit: "تعديل",
    wizardLeaveConfirm: "لديك مسودة غير مرسلة. هل تريد المغادرة؟",
    wizardNeedTitle: "أدخل عنوان الصفقة للمتابعة.",
    wizardNeedProduct: "اختر منتجاً من الكتالوج للمتابعة.",
    wizardNeedModel: "أدخل رقم الموديل للمتابعة.",
    wizardNeedPrice: "أدخل سعراً موجباً للمتابعة.",
    wizardNeedCurrency: "اختر العملة للمتابعة.",
    recentActivity: "نشاطي الأخير",
    recentActivityEmpty: "لا نشاط حديث بعد.",
    activityDeal: "صفقة {ref}",
    activityWholesale: "طلب جملة {ref}",
    maxQtyPerPiece: "الكمية القصوى لكل قطعة {n}",
    wsPickerSearch: "بحث عن قطعة",
    wsPickerAllCategories: "الكل",
    wsSelectedCount: "{n} قطعة محددة",
    wsReviewSend: "مراجعة وإرسال",
    wsReviewTitle: "مراجعة الطلب",
    wsAddPiece: "إضافة",
    wsRemovePiece: "إزالة",
    wsQtyFor: "كمية {name}",
    wsQtyIncrease: "زيادة الكمية",
    wsQtyDecrease: "إنقاص الكمية",
    dealTypeLabel: "نوع الصفقة",
    dealTitleLabel: "الموضوع / العنوان",
    productLabel: "منتج من الكتالوج",
    productPlaceholder: "اختر المنتج",
    nonCatalogNote:
      "المقترحات خارج الكتالوج لا تُنشئ ولا تعدّل أي منتجات أو تصنيفات.",
    modelNumberLabel: "رقم الموديل",
    priceOptional: "السعر (مطلوب)",
    currencyLabel: "العملة",
    currencyUsd: "دولار أمريكي (USD)",
    currencySyp: "ليرة سورية (SYP)",
    quantityLabel: "الكمية",
    conditionsLabel: "الشروط / ملاحظات",
    initialMessageLabel: "الرسالة الأولى",
    submitProposal: "إرسال المقترح",
    submitting: "جارٍ الإرسال…",
    dealPayTitle: "ادفع عبر واتساب",
    dealPayBody:
      "افتح واتساب لإتمام التحويل بالسعر المتفق. بعد الدفع تنتظر تأكيد الإدارة.",
    dealPayOpenWa: "فتح واتساب للدفع",
    dealPayUnavailable:
      "رابط واتساب غير جاهز بعد — تواصل مع الإدارة أو أعد المحاولة لاحقاً.",
    dealPayConfirmed: "أكدت الإدارة استلام الدفع واكتمال الطلب.",
    wsHandoffTitle: "أكمل طلب الجملة عبر واتساب",
    wsHandoffBody:
      "افتح واتساب وأرسل رسالة تأكيد الطلب المعدّة إلى فريق RARE OUD لإتمام تفاصيل الدفع والتسليم.",
    wsHandoffOpenWa: "فتح واتساب لتأكيد الطلب",
    wsHandoffUnavailable:
      "رابط واتساب غير جاهز بعد — تواصل مع الإدارة أو أعد المحاولة لاحقاً.",
    brokeragePayTitle: "ادفع عبر واتساب لإكمال فحص الجودة",
    brokeragePayBody:
      "افتح واتساب وأتمّ التحويل. بعد تأكيد الإدارة تُفتح بقية مراحل فحص الجودة.",
    negCounterPriceLocked:
      "السعر ثابت بعد مقترح التاجر — العرض المقابل يعدّل الكمية أو الملاحظات فقط.",
    dealProduct: "المنتج",
    dealNonCatalog: "خارج الكتالوج (بلا ربط بمنتج)",
    dealSnapshot: "الملخص التجاري",
    dealTotal: "الإجمالي",
    dealQtyShort: "الكمية",
    dealConditions: "الشروط / ملاحظات",
    dealHistory: "سجل التفاوض",
    dealTerms: "الشروط",
    dealClosed: "هذه الصفقة {status}. التفاوض مغلق.",
    dealWaitingBanner: "ردّت الإدارة — بانتظار ردّك على هذه الصفقة.",
    dealWaitingAdmin: "بانتظار ردّ إدارة RARE OUD.",
    dealRejected: "رُفضت هذه الصفقة.",
    dealRejectedWithReason: "رُفضت هذه الصفقة: {reason}",
    negTitle: "ردّك في التفاوض",
    negHint: "تفاوض منظّم وليس محادثة. اختر متابعة أو عرضاً مقابلاً أو قبولاً أو رفضاً أو إغلاقاً.",
    negAction: "الإجراء",
    negMessage: "الرسالة",
    negRejectReason: "سبب الرفض (اختياري)",
    negRejectReasonHint: "يظهر السبب للتاجر إن وُجد",
    conflictWarningTitle: "تحذير: صفقات نشطة أخرى على نفس المنتج",
    negPrice: "السعر المقترح",
    negCurrency: "العملة",
    negQty: "الكمية",
    negConditions: "الشروط / ملاحظات",
    negRecorded: "تم تسجيل إدخال التفاوض.",
    negSubmit: "إرسال الرد",
    wsTitle: "طلب بالجملة",
    wsLead: "اختر القطع والكميات من مخزون RARE OUD.",
    wsMyRequests: "طلباتي بالجملة",
    wsNewRequest: "طلب جديد",
    wsEmpty: "لا توجد طلبات جملة بعد",
    wsEmptyBody: "اختر القطع والكميات وستردّ الإدارة بعرض السعر.",
    wsColReference: "المرجع",
    wsColMode: "النمط",
    wsColStatus: "الحالة",
    wsColLines: "البنود",
    wsLinesCount: "{n} بنود",
    wsDetailTitle: "طلب جملة",
    wsYourNotes: "ملاحظاتك",
    wsLines: "البنود (لقطات وقت الإرسال)",
    wsQty: "الكمية",
    wsProposed: "سعرك المقترح",
    wsQuoted: "سعر الوحدة المعروض",
    wsRetailRef: "مرجع التجزئة في الكتالوج (ليس سعر جملة)",
    wsQuoteTitle: "عرض السعر",
    wsQuotedAt: "تاريخ العرض",
    wsQuoteCurrency: "عملة العرض",
    wsQuoteMessage: "رسالة الإدارة",
    wsQuoteLines: "أسعار الوحدة حسب البند",
    wsQuoteBanner: "وصلك عرض سعر — راجعه ثم اقبله أو ارفضه.",
    wsHistory: "السجل",
    wsTraderResponse: "ردّك على العرض",
    wsModeLabel: "نمط الطلب",
    wsFormHint:
      "لا تفرض المنصة سعر جملة. استخدم «طلب عرض سعر» إلا إذا كنت تقترح سعر وحدة خاصاً بك. سعر التجزئة المعروض مرجع فقط وليس سعر جملة. لا حد أدنى للكمية، وأقصى كمية لكل قطعة هي {max}.",
    wsColProduct: "المنتج",
    wsColRetail: "تجزئة الكتالوج (مرجع)",
    wsColQty: "الكمية",
    wsColUnitPrice: "سعر الوحدة عندك",
    wsColCurrency: "العملة",
    wsNoProducts: "لا توجد منتجات منشورة مؤهلة للجملة.",
    wsNotes: "ملاحظات",
    wsSubmit: "إرسال طلب الجملة",
    wsActions: "الإجراءات",
    wsReviewQuote: "راجع عرض السعر ثم اقبله (نيّة تنفيذ) أو ارفضه.",
    wsNoteOptional: "ملاحظة (اختياري)",
    wsAccept: "قبول العرض",
    wsDecline: "رفض",
    wsResponseRecorded: "تم تسجيل ردّك.",
    wsCancel: "إلغاء الطلب",
    wsCancelled: "تم إلغاء الطلب.",
    wsNoActions: "لا إجراءات متاحة للتاجر في هذه الحالة.",
    profileTitle: "حسابي",
    profileName: "الاسم المعروض",
    profileEmail: "البريد الإلكتروني",
    profileCompany: "الشركة",
    profilePhone: "الهاتف",
    profileStatus: "الحالة",
    profileNote:
      "تغييرات الحساب تتم عبر إدارة RARE OUD. حدّث تفضيلات الصفقات أدناه لمساعدة المطابقة.",
    profileAppearanceDesc: "اختر المظهر الفاتح أو الداكن لهذه البوابة فقط.",
    profileLanguageCurrent: "اللغة الحالية",
    profileLanguageSwitch: "التبديل إلى",
    profileLinesLabel: "بنود",
    prefsTitle: "تفضيلات الصفقات",
    prefsLead:
      "أخبر الإدارة بأنواع المنتجات التي تهمّك — لا يظهر هذا للمتسوقين.",
    prefsCategories: "فئات الاهتمام",
    prefsCategoriesHint: "اختر فئة أو أكثر من فئات الإطلاق.",
    prefsNotes: "ملاحظات التفضيل",
    prefsSave: "حفظ التفضيلات",
    prefsSaved: "تم حفظ التفضيلات.",
    notifications: "الإشعارات",
    notificationsTitle: "مركز الحالة",
    notificationsLead:
      "تحديثات عن صفقاتك وطلبات الجملة — اقرأها من هنا دون مغادرة البوابة.",
    notificationsEmpty: "لا إشعارات بعد",
    notificationsEmptyBody:
      "عند رد الإدارة على صفقة أو طلب جملة سيظهر التحديث هنا.",
    notificationsMarkAll: "تعليم الكل كمقروء",
    notificationsMarkRead: "مقروء",
    notificationsOpen: "فتح",
    notificationsShowMore: "عرض المزيد",
    notificationsGroupedCount: "{n} تحديثات",
    messagesTitle: "الرسائل",
    messagesLead: "محادثة واحدة مع الفريق، على المنصة أو عبر واتساب.",
    messagesEmpty: "لا رسائل بعد",
    messagesEmptyBody: "ابدأ المحادثة مع فريق RARE OUD برسالة من الأسفل.",
    messagesPlaceholder: "اكتب رسالتك…",
    messagesSend: "إرسال",
    messagesSending: "جارٍ الإرسال…",
    messagesChannelWhatsapp: "عبر واتساب",
    messagesChannelPlatform: "عبر المنصة",
    messagesErrorEmpty: "اكتب رسالة أولاً",
    messagesErrorTooLong: "الرسالة أطول من الحد المسموح",
    messagesErrorRateLimited: "أرسلت كثيراً خلال دقيقة — انتظر قليلاً ثم أعد المحاولة",
    messagesErrorGeneric: "تعذّر إرسال الرسالة — حاول مرة أخرى",
    messagesWhatsappMediaUnavailable: "مرفق من واتساب (غير متاح هنا)",
    offersTitle: "العروض العامة المختارة",
    offersLead: "عروض منشورة من RARE OUD فقط — ليست واجهات متاجر للتجّار.",
    offersEmpty: "لا توجد عروض منشورة بعد.",
    offersBack: "العودة إلى العروض",
    offersRelatedProduct: "المنتج المرتبط",
    offersStartDeal: "بدء صفقة من هذا العرض",
    confirmCancel: "إلغاء",
    negConfirmAcceptTitle: "قبول هذه الصفقة؟",
    negConfirmAcceptBody:
      "القبول يُقفل السعر المتفق ويفتح دفع واتساب — الإدارة تؤكّد الاستلام لإكمال الطلب.",
    negConfirmCloseTitle: "إغلاق هذه الصفقة؟",
    negConfirmCloseBody: "الإغلاق يُنهي التفاوض دون قبول. لا يمكن التراجع من هنا.",
    negConfirmRejectTitle: "رفض هذه الصفقة؟",
    negConfirmRejectBody: "الرفض يُنهي الصفقة. يمكنك إضافة سبب يظهر للتاجر.",
    wsConfirmAcceptTitle: "قبول عرض السعر؟",
    wsConfirmAcceptBody: "القبول يعني نيّة التنفيذ على الأسعار المعروضة.",
    wsConfirmDeclineTitle: "رفض عرض السعر؟",
    wsConfirmDeclineBody:
      "رفض العرض يُعيد الطلب للمراجعة. يمكن للإدارة إرسال عرض جديد أو إغلاق الطلب.",
    wsConfirmCancelTitle: "إلغاء طلب الجملة؟",
    wsConfirmCancelBody: "سيُلغى الطلب ولن تتمكن من تعديله بعد الإلغاء.",
    actionErrorUnauthorized: "انتهت جلستك. سجّل الدخول من جديد.",
    actionErrorNotAllowed: "هذا الإجراء غير متاح لهذه الحالة.",
    actionErrorInvalid: "تعذّر إرسال البيانات. راجع الحقول وحاول مرة أخرى.",
    actionErrorGeneric: "تعذّر إكمال العملية. حاول مرة أخرى.",
    actionError: {},
  },
  inbox: {
    title: "صندوق واتساب",
    subtitle: "محادثات واتساب",
    empty: "لا توجد محادثات بعد. ستظهر عند وصول رسائل واتساب حقيقية.",
    backToList: "كل المحادثات",
    lastMessage: "آخر رسالة",
    unread: "غير مقروء",
    connection: "حالة الاتصال",
    outboundDisabled: "الإرسال معطّل",
    outboundEnabled: "الإرسال مفعّل",
    replyPlaceholder: "اكتب ردّاً نصياً…",
    send: "إرسال",
    sending: "جارٍ الإرسال…",
    inbound: "واردة",
    outbound: "صادرة",
    statusPending: "قيد الإرسال",
    statusSent: "أُرسلت",
    statusFailed: "فشل الإرسال",
    statusReceived: "مستلمة",
    unsupported: "مرفق",
    sendFailed: "لم تُرسل — إعادة المحاولة",
    sendBlocked: "لا يمكن الإرسال بينما الإرسال معطّل.",
    sendSuccess: "أُدرجت الرسالة في قائمة الإرسال.",
    notLinked: "بلا صفقة",
    healthDisconnected: "غير متصل",
    healthConnecting: "جارٍ الاتصال",
    healthConnected: "متصل",
    healthReconnecting: "إعادة الاتصال",
    healthAuthRequired: "مطلوب مصادقة",
    healthError: "خطأ",
    openConversation: "فتح",
    noMessages: "لا رسائل في هذه المحادثة.",
    refresh: "تحديث",
    statusSending: "جارٍ الإرسال",
    businessContext: "سياق العمل",
    linkType: "نوع السجل",
    linkRecordId: "معرّف السجل",
    linkSave: "ربط",
    linkClear: "إزالة الربط",
    linkChange: "تغيير الربط",
    linkedAs: "مرتبط بـ",
    linkHistory: "سجل الربط",
    linkAuditSet: "ربط",
    linkAuditChange: "تغيير الربط",
    linkAuditClear: "إزالة الربط",
    linkConfirmHint: "الربط لا يغيّر حالة السجل التجاري.",
    openLinkedRecord: "فتح السجل في الإدارة",
    typeRetail: "طلب تجزئة",
    typeDeal: "اقتراح صفقة",
    typeWholesale: "طلب جملة",
    contextStatus: "الحالة",
    contextUpdated: "آخر تحديث",
    contextIdentity: "الهوية",
    contextTitle: "العنوان",
    contextDealKind: "نوع الصفقة",
    contextRequestMode: "وضع الطلب",
    contextProduct: "المنتج",
    contextLines: "البنود",
    contextLatestNegotiation: "آخر تفاوض",
    contextReference: "المرجع / المعرّف",
    linkErrorUnsupported: "نوع ربط غير مدعوم.",
    linkErrorNotFound: "السجل غير موجود.",
    linkErrorUnauthorized: "غير مصرّح.",
    linkSuccess: "تم ربط المحادثة.",
    unlinkSuccess: "تمت إزالة الربط.",
    conversations: "المحادثات",
    selectConversation: "اختر محادثة",
    selectConversationHint: "اختر محادثة من القائمة لعرض الرسائل وسياق العمل.",
    tabAll: "الكل",
    tabUnread: "غير مقروءة",
    tabLinked: "مرتبطة",
    tabUnlinked: "غير مرتبطة",
    searchPlaceholder: "بحث بالاسم أو الهاتف…",
    connected: "متصل",
    connecting: "جارٍ الاتصال…",
    disconnected: "غير متصل",
    authRequired: "يتطلب ربط الحساب",
    error: "خطأ في الاتصال",
    sendingPaused: "الإرسال عبر واتساب متوقف مؤقتاً",
    platformFallbackNotice:
      "واتساب غير متصل — ستصل رسالتك للتاجر فوراً عبر رسائل المنصة (يظهر له إشعار ضمن حسابه).",
    rateLimited: "تم بلوغ حد الإرسال، حاول بعد قليل",
    linkAccount: "ربط الحساب",
    reconnect: "إعادة الاتصال",
    nonText: "مرفق",
    retry: "إعادة المحاولة",
    statusDelivered: "تم التسليم",
    statusRead: "تمت القراءة",
    channelPlatform: "عبر المنصة",
    channelWhatsApp: "عبر واتساب",
    composerWillUsePlatform: "سيصل الرد عبر المنصة (حساب تاجر)",
    composerNoChannel: "لا قناة للرد حالياً",
    composerNoChannelPlaceholder: "الرد غير متاح الآن — استخدم ملاحظة داخلية",
    composerNoChannelToast:
      "لم يُرسل الرد: واتساب غير متصل، وصاحب هذا الرقم ليس له حساب على المنصة.",
    composerWillUseWhatsApp: "سيصل الرد عبر واتساب",
    mediaRequiresWhatsApp: "إرسال الوسائط يحتاج واتساب متصلاً مع تفعيل الإرسال — لا يمكن الإرسال الآن.",
    linkedTraderChip: "تاجر مرتبط",
    phoneConflictChip: "تعارض هاتف",
    returnsChip: "إرجاع",
    newMessages: "رسائل جديدة ↓",
    linkRecord: "ربط بسجل",
    unlinkConfirm: "إزالة الربط؟",
    pickRecord: "اختيار سجل",
    quickRepliesLabel: "ردود سريعة",
    quickReplyGreeting: "مرحباً، تواصلنا بخصوص طلبك لدى RARE OUD.",
    quickReplyFollowUp: "نود متابعة طلبك — هل يناسبك الرد خلال اليوم؟",
    quickReplyThanks: "شكراً لتواصلك. سنعود إليك فور توفر التفاصيل.",
    typeBrokerage: "فحص جودة",
    searchRecords: "بحث بالمرجع…",
    openContext: "التفاصيل",
    confirmLink: "تأكيد الربط",
    confirmUnlink: "تأكيد إزالة الربط",
    lengthNearLimit: "قرب الحد الأقصى",
    emptyThread: "لا رسائل بعد",
    pairingTitle: "ربط حساب واتساب",
    pairingHint:
      "أدخل رقم الهاتف مع رمز الدولة، ثم أدخل الرمز الظاهر في واتساب على الهاتف: الأجهزة المرتبطة ← ربط جهاز ← الربط برقم الهاتف.",
    pairingPhone: "رقم الهاتف مع رمز الدولة (أرقام فقط)",
    pairingSubmit: "طلب رمز الربط",
    pairingAwaiting: "بانتظار إدخال الرمز على الهاتف",
    pairingCodeLabel: "رمز الربط",
    pairingQrOptional: "عرض رمز QR أيضاً",
    pairingConnected: "الحساب مرتبط ومتصل",
    pairingNotLinked: "لا يوجد حساب مرتبط",
    pairingError: "تعذّر ربط الحساب، تحقق من الرقم وحاول مرة أخرى",
    pairingLogout: "تسجيل الخروج من الحساب",
    msgLocation: "موقع",
    msgContact: "جهة اتصال",
    attachFile: "إرفاق ملف",
    attachCaption: "تعليق (اختياري)",
    voiceRecord: "تسجيل صوتي",
    voiceRecording: "جارٍ التسجيل…",
    voiceStop: "إيقاف",
    voiceCancel: "إلغاء",
    voiceDenied: "لم يُسمح بالوصول إلى الميكروفون",
    crmParty: "سجل العميل / التاجر",
    crmSuggest: "اقتراحات من رقم الهاتف",
    crmSuggestSharedPhone: "الهاتف مشترك بين أكثر من تاجر — اختر الربط يدوياً من البحث بلا زر مباشر.",
    crmMergeConfirmTitle: "تأكيد دمج المحادثات",
    crmMergeConfirmBody:
      "سيُدمَج {secondaryCount} محادثة إضافية في الخيط الأساسي، مع نقل {messageCount} رسالة. لا رجعة إلا بنسخة احتياطية.",
    crmMergeConfirm: "تأكيد",
    crmLinkCustomer: "ربط كعميل",
    crmLinkTrader: "ربط كتاجر",
    crmClear: "إزالة ربط السجل",
    crmNone: "لا يوجد ربط بسجل عميل أو تاجر",
  },
  common: {
    language: "EN",
    loading: "جارٍ التحميل…",
    save: "حفظ",
    cancel: "إلغاء",
    edit: "تعديل",
    create: "إنشاء",
    menu: "القائمة",
    close: "إغلاق",
    email: "البريد الإلكتروني",
    password: "كلمة المرور",
    signIn: "دخول",
    errorTitle: "تعذّر إكمال العملية",
    errorBody:
      "حاول مرة أخرى. وإن استمرت المشكلة تواصل معنا عبر واتساب.",
    errorRetry: "إعادة المحاولة",
    errorNotFound: "الصفحة غير موجودة",
    errorForbidden: "هذا القسم غير متاح لحسابك",
    errorSession: "انتهت جلستك. سجّل الدخول من جديد.",
    errorOffline: "لا يوجد اتصال بالإنترنت",
    backOnline: "عاد الاتصال بالإنترنت",
    toastDismiss: "إغلاق الإشعار",
    skipLink: "تخطَّ إلى المحتوى",
    themeLight: "فاتح",
    themeDark: "داكن",
    themeGroup: "مظهر الواجهة",
    navLabelAdmin: "إدارة",
    navLabelTrader: "تاجر",
    goToPortal: "الانتقال إلى بوابتك",
    signOut: "تسجيل الخروج",
    navOps: "التشغيل",
    navCatalog: "الكتالوج",
    navPeople: "الأشخاص",
    navSystem: "النظام",
    adminBrandSub: "لوحة الإدارة",
    switchOn: "مفعّل",
    switchOff: "متوقف",
    paginationPrevious: "السابق",
    paginationNext: "التالي",
    paginationPageOf: "صفحة {page} من {pages}",
    timelineLabel: "سجل النشاط",
    greetingMorning: "صباح الخير",
    greetingAfternoon: "طاب يومك",
    greetingEvening: "مساء الخير",
    greetingNamed: "{greeting}، {name}",
  },
  contact: {
    title: "تواصل معنا",
    lead: "للاستفسار عن قطعة أو طلب تجاري، راسل فريق RARE OUD عبر واتساب.",
    whatsapp: "تحدث معنا على واتساب",
    hours: "الرد خلال ساعات العمل — الأحد إلى الخميس.",
    location: "سوريا · شحن دولي حسب الاتفاق.",
    missingNumber: "التواصل عبر واتساب غير متاح لحظياً. حاول بعد قليل.",
  },
  privacy: {
    title: "سياسة الخصوصية",
    updated: "آخر تحديث: أكتوبر 2026",
    body:
      "نجمع من بياناتك ما يلزم لإتمام طلبك فقط، ولا نبيعها ولا نشاركها لأغراض إعلانية.",
    tocLabel: "محتويات الصفحة",
    placeholderBanner:
      "",
    s1Title: "ما نجمعه",
    s1Body:
      "الاسم ورقم التواصل وبيانات الشحن والقطع التي تطلبها، ولا نطلب أي بيانات بطاقة مصرفية.",
    s2Title: "كيف نستخدمها",
    s2Body:
      "لتأكيد طلبك وشحنه والتواصل معك بشأنه عبر واتساب أو الهاتف، ولا شيء غير ذلك.",
    s3Title: "ملفات الارتباط والتواصل",
    s3Body:
      "نستخدم ملفات الارتباط الضرورية فقط: لغتك، وجلسة الدخول للتجّار والإدارة. لا تتبّع إعلانياً.",
  },
  terms: {
    title: "شروط الاستخدام",
    fallbackBody: "تنطبق هذه الشروط على تصفّح الموقع وإرسال الطلبات. لأي استفسار عنها تواصل معنا عبر واتساب.",
  },
  auth: {
    adminTitle: "دخول الإدارة",
    traderTitle: "دخول التاجر",
    traderHint: "الحسابات تُنشأ من الإدارة فقط — لا تسجيل ذاتي عام.",
    roleAdmin: "إدارة",
    roleTrader: "تاجر",
    tagline: "آلات عود نادرة — مصنوعة يدوياً",
    headline: "صدى الصنعة، محفوظ بدقّة",
    adminSubtitle:
      "صلاحية كاملة على التجزئة والصفقات والجملة وفحص الجودة وصندوق واتساب",
    traderSubtitle:
      "اقترح صفقات، اطلب بالجملة، واطلب فحص جودة على قطعة رأيتها",
    capsLockOn: "مفتاح Caps Lock مُفعَّل",
    rateLimitFooter:
      "محاولات الدخول المتكررة تُوقَف مؤقتاً لحماية حسابك",
    forgotPassword: "نسيت كلمة المرور؟",
    forgotTitle: "استعادة الوصول",
    forgotSubtitle:
      "حسابات الإدارة والتجّار تُدار من فريق RARE OUD — لا إعادة تعيين ذاتية بالبريد. تواصل عبر واتساب لإعادة التعيين الآمن.",
    forgotWhatsApp: "تواصل عبر واتساب",
    forgotWhatsAppMessage:
      "مرحباً، أحتاج مساعدة لاستعادة الوصول إلى حسابي في RARE OUD.",
    backToSignIn: "العودة لتسجيل الدخول",
    loginError: "البريد أو كلمة المرور غير صحيحة.",
    loginLocked: "محاولات كثيرة. انتظر قليلاً ثم أعد المحاولة.",
    totpLabel: "رمز التحقق أو الاسترداد",
    totpRequired: "أدخل رمز التحقق أو رمز الاسترداد.",
    totpInvalid: "رمز التحقق غير صحيح.",
    totpEnrollRequired: "فعّل التحقق بخطوتين من إعدادات الأمان قبل الدخول.",
    accountDisabled: "هذا الحساب معطَّل. تواصل مع الدعم الفني.",
    totpEnrollButton: "ابدأ تفعيل التحقق بخطوتين",
    totpResetButton: "إعادة ضبط التحقق بخطوتين",
    totpDisableButton: "إلغاء التحقق بخطوتين",
    totpDisableDone: "تم إلغاء التحقق بخطوتين لهذا الحساب. يمكنك تفعيله مجدداً في أي وقت.",
    totpCancelEnroll: "إلغاء",
    totpEnrollHint:
      "كل حساب إدارة/دعم له سر تحقق خاص به. امسح الرمز في Google Authenticator ثم أدخل الرمز من 6 أرقام للتأكيد. احذف أي إدخال قديم لنفس البريد أولاً.",
    showPassword: "إظهار",
    hidePassword: "إخفاء",
    sessionInvalidatedNotice:
      "تم تغيير كلمة المرور من جهاز آخر. سجّل الدخول من جديد.",
    profileTitle: "حسابي",
    profileSubtitle: "بياناتك الشخصية وإعدادات الأمان لهذا الحساب.",
    appearanceLead: "اختر الوضع الداكن أو الفاتح لواجهة الإدارة على هذا الجهاز.",
    profileTab: "الملف",
    securityTab: "الأمان",
    profileName: "الاسم",
    profileEmail: "البريد الإلكتروني",
    profileRole: "الدور",
    profileRoleAdmin: "مسؤول",
    profileSecurityNote:
      "تغيير كلمة المرور يسجّل خروجك تلقائياً من الأجهزة الأخرى.",
    profileOpenSecurity: "إدارة كلمة المرور والتحقق بخطوتين",
    sessionsTab: "الجلسات",
    activeSessions: "الجلسات النشطة",
    activeSessionsDesc:
      "لا نخزّن قائمة أجهزة مفصّلة. يمكنك إنهاء جلسات الدخول على الأجهزة الأخرى من هنا، وتبقى جلستك الحالية كما هي.",
    currentSession: "هذه الجلسة",
    signOutOthers: "تسجيل الخروج من الأجهزة الأخرى",
    signOutOthersTitle: "تسجيل الخروج من كل الجلسات الأخرى؟",
    signOutOthersDesc:
      "ستحتاج كل الأجهزة الأخرى إلى تسجيل الدخول مجدداً. هذه الجلسة الحالية تبقى متصلة.",
    signedOutOthers: "تم تسجيل الخروج من الأجهزة الأخرى.",
    avatarUnavailable:
      "رفع الصورة الشخصية غير متاح بعد — يتطلب حقل تخزين في قاعدة البيانات.",
  },
  forcePasswordChange: {
    title: "عيّن كلمة مرور جديدة",
    subtitle: "هذه خطوة لمرة واحدة",
    explanation:
      "أعادت الإدارة تعيين كلمة مرور حسابك. لأسباب أمنية لا تستطيع الإدارة رؤية كلمة مرورك الحالية في أي وقت — عليك اختيار كلمة مرور جديدة الآن قبل المتابعة.",
    currentPassword: "كلمة المرور المؤقتة الحالية",
    newPassword: "كلمة المرور الجديدة",
    confirmPassword: "تأكيد كلمة المرور",
    mismatch: "كلمتا المرور غير متطابقتين",
    submit: "تعيين كلمة المرور والمتابعة",
    strengthLabel: "قوة كلمة المرور",
    strengthWeak: "ضعيفة",
    strengthFair: "مقبولة",
    strengthGood: "جيدة",
    strengthStrong: "قوية",
    strengthVeryStrong: "قوية جداً",
    ruleLength: "10 أحرف على الأقل",
    ruleLetterDigit: "حرف ورقم على الأقل",
    ruleNotTemp: "مختلفة عن كلمة المرور المؤقتة",
    ruleNotEmail: "مختلفة عن بريدك الإلكتروني",
    errorCurrentWrong: "كلمة المرور الحالية غير صحيحة.",
    errorWeak:
      "كلمة المرور ضعيفة: يلزم 10 أحرف على الأقل مع حرف ورقم.",
    errorSameAsTemp: "لا يمكن استخدام كلمة المرور المؤقتة نفسها.",
    errorSameAsEmail: "لا يمكن أن تكون كلمة المرور بريدك الإلكتروني.",
    success: "تم تعيين كلمة المرور. سجّلنا خروجك من الأجهزة الأخرى.",
    signOut: "تسجيل الخروج",
    showPassword: "إظهار",
    hidePassword: "إخفاء",
  },
  changePassword: {
    sectionTitle: "تغيير كلمة المرور",
    sectionLead: "استخدم كلمة مرور قوية خاصة بهذا الحساب فقط.",
    currentPassword: "كلمة المرور الحالية",
    submit: "تحديث كلمة المرور",
    success: "تم تحديث كلمة المرور.",
  },
  seo: {
    catalogDescription:
      "تصفّح المجموعة المنشورة من RARE OUD — قطع مختارة بعناية، يمكن إضافتها إلى قائمة الطلب وإرسالها للفريق عبر واتساب.",
    productFallbackDescription:
      "قطعة من مجموعة RARE OUD المنشورة. اطّلع على التفاصيل وأضفها إلى قائمة الطلب.",
    privacyDescription:
      "كيف تجمع RARE OUD بيانات التواصل اللازمة لتجهيز طلبك وكيف تستخدمها.",
  },
};

const en: Dict = {
  brand: "RARE OUD",
  nav: {
    home: "Home",
    catalog: "Catalog",
    offers: "Curated offers",
    cart: "Request list",
    contact: "Contact",
    admin: "Admin",
    story: "Our story",
    traders: "Traders",
    shipping: "Shipping",
    primaryAria: "Primary navigation",
    mobileAria: "Mobile navigation",
    languageAria: "Switch to Arabic",
    cartAria: "Request list — {n} items",
  },
  home: {
    headline: "A rare oud made to last",
    sub: "Pieces chosen with care, shaped by hand, and delivered with the respect they deserve.",
    heroLabel: "RARE OUD",
    ctaCatalog: "Explore the collection",
    ctaOffers: "Curated offers",
    ctaStory: "Our story",
    handoffTitle: "How requesting works",
    handoffStep1: "Add pieces to your request list",
    handoffStep2: "Enter your contact details",
    handoffStep3: "Open WhatsApp to send the request to the team",
    traderBandTitle: "For traders",
    traderBandLead: "Propose a deal, negotiate, and we ship from RARE OUD stock.",
    traderBandCta: "Trader sign in",
    latestPieces: "Latest pieces",
    viewCollection: "View collection",
    introEyebrow: "The house",
    introTitle: "Cultural depth, contemporary precision",
    introBody:
      "RARE OUD joins the quiet authority of a cultural house with a modern digital platform — where material, rarity, and presence are presented with care, never as disposable commerce.",
    featuredEyebrow: "Featured",
    featuredTitle: "Pieces that merit attention",
    featuredIntro: "A curated reading of the published catalog — hierarchical, not a uniform grid.",
    featuredLead: "Lead piece",
    featuredEmpty: "No published products to feature yet.",
    available: "Available",
    unavailable: "Unavailable",
    categoriesEyebrow: "Collections",
    categoriesTitle: "Two paths, one universe",
    categoriesIntro: "The two launch categories on the platform — distinct visual worlds within the RARE OUD identity.",
    categoriesCta: "Explore",
    categoryDescInstruments: "Discover the first collection in the catalog.",
    categoryDescAccessories: "Selected accessories for travel and daily play.",
    categoryDescEconomy: "Workshop ouds for practice and everyday playing.",
    categoryDescMid: "Balanced ouds for regular use and studio work.",
    categoryDescProfessional: "Concert ouds with clearer tone and quick response.",
    categoryDescVip: "Rare pieces with selected woods and atelier finishing.",
    oudEyebrow: "Rarity",
    oudTitle: "Rare material, considered selection",
    oudBody:
      "Oud and rare wood are understood here as material and presence — not ornament. We choose quietly. We present with precision.",
    oudDetail: "Editorial placeholder — replace when final approved copy is provided.",
    discoveryEyebrow: "Discovery",
    discoveryTitle: "A curated selection",
    discoverySub: "Offers and presentations published by RARE OUD with care — not seller listings.",
    discoveryEmpty: "No curated offers published yet. Browse the catalog to explore the collection.",
    discoveryCta: "View offers",
    principlesEyebrow: "Principles",
    principlesTitle: "What we hold to",
    principleRare: "Rare",
    principleSelected: "Selected",
    principleAuthentic: "Authentic",
    principleConsidered: "Considered",
    heroFeatRare: "Pieces that do not repeat",
    heroFeatSelected: "Quiet hand selection",
    heroFeatAuthentic: "Material and craft of the house",
    heroFeatConsidered: "Presented without commercial haste",
    finalCtaTitle: "Continue the discovery",
    finalCtaSub: "Move to the catalog or curated offers — and begin a request prepared for discussion with the RARE OUD team.",
    finalCtaButton: "Go to catalog",
    finalCtaSecondary: "Curated offers",
    viewProduct: "View product",
    footerTagline: "Oud and rare wood with contemporary cultural taste.",
    footerRights: "All rights reserved.",
    footerNewTab: "opens in a new tab",
    footerExplore: "Explore",
    search: "Search",
    searchPlaceholder: "Search the catalog…",
    searchEmpty: "No matching results.",
    searchResults: "Results",
    closeSearch: "Close search",
    shortcutCatalog: "Catalog",
    shortcutAvailable: "Available now",
    shortcutLatest: "Latest",
    shortcutOffers: "Curated offers",
    shortcutCategories: "Collections",
    pieces: "pieces",
    featuredInstrumentEyebrow: "Featured piece",
    mosaicEyebrow: "Discovery",
    mosaicTitle: "Explore the collection",
    curatedRailEyebrow: "Curated",
    curatedRailTitle: "Published offers",
    latestRailEyebrow: "Latest",
    latestRailTitle: "Recently published",
    secondaryRailEyebrow: "Collection",
    secondaryRailTitle: "More pieces",
    attributeEyebrow: "Filter",
    attributeTitle: "Discover by category & availability",
    attributeAll: "All",
    filterAvailable: "Available",
    filterUnavailable: "Unavailable",
    quickView: "Quick view",
    quickViewClose: "Close",
    viewDetails: "Full details",
    compare: "Compare",
    compareAdd: "Add to compare",
    compareRemove: "Remove",
    compareTitle: "Compare pieces",
    compareEmpty: "Select pieces to compare.",
    compareClear: "Clear",
    compareMax: "Up to 3 pieces",
    price: "Price",
    requestPiece: "Add to request",
    featuredOfferEyebrow: "Featured offer",
    featuredOfferCta: "View offer",
  },
  catalog: {
    title: "Catalog",
    empty: "No pieces here right now",
    emptyHint: "Try another category, or ask us on WhatsApp for a piece you are looking for.",
    search: "Search",
    filters: "Filters",
    allCategories: "All categories",
    lead: "Four oud tiers — economy, mid, professional, VIP — plus selected accessories. Pick what catches your eye and add it to your request list.",
    photoCaption: "Photography in progress",
    filtersTitle: "Filter & sort",
    typeLabel: "Type",
    priceLabel: "Price",
    priceMin: "Min",
    priceMax: "Max",
    priceCurrencyHint: "Catalog currency: USD or Syrian pound",
    priceCurrencyShort: "ccy",
    showResultsForms: {
      zero: "Show {n} pieces",
      one: "Show {n} piece",
      two: "Show {n} pieces",
      few: "Show {n} pieces",
      many: "Show {n} pieces",
      other: "Show {n} pieces",
    },
    priceApply: "Apply",
    sortLabel: "Sort",
    sortNew: "Newest",
    sortPriceAsc: "Price: low to high",
    sortPriceDesc: "Price: high to low",
    clearAll: "Clear all",
    clearFilters: "Clear filters",
    activeFilters: "Active filters",
    removeFilter: "Remove filter: {label}",
    noResults: "No matching results",
    noResultsHint: "Try changing or clearing the filters to see every piece.",
    resultsUpdated: "Results updated: {n}",
    showResults: "Show {n} pieces",
    loadMore: "Show more",
    showing: "Showing {shown} of {total}",
    quickAdd: "Quick add to request",
    quickAdded: "{name} added to your request list",
    priceFrom: "From {value}",
    priceTo: "To {value}",
    searchLabel: "Search the collection",
  },
  offers: {
    title: "Curated offers",
    sub: "Carefully published presentations by RARE OUD. Not trader storefronts or seller listings.",
    empty: "No published offers yet.",
    back: "All offers",
    relatedProduct: "Related catalog product",
    viewOffer: "View offer",
    eyebrow: "Curated by RARE OUD",
    askAbout: "Ask about this offer",
  },
  product: {
    addToCart: "Add to request list",
    unavailable: "Currently unavailable",
    specs: "Specifications",
    priceOnRequest: "Price on request",
    available: "Available",
    unavailableReason: "This piece is not available to request right now.",
    contactUs: "Talk to us",
    added: "Added",
    description: "Description",
    related: "Related pieces",
    breadcrumb: "Breadcrumb",
    addedToast: "{name} added to your request list",
    viewCart: "View list",
    galleryLabel: "Piece media",
    galleryShowImage: "Show media {n}",
    galleryEnlarge: "Enlarge view",
    galleryPrev: "Previous",
    galleryNext: "Next",
    galleryCounter: "{current} of {total}",
    galleryPhoto: "Photo",
    galleryVideo: "Video",
    galleryAudio: "Audio",
    galleryPlayVideo: "Play video",
    galleryPauseVideo: "Pause video",
    galleryListen: "Listen to sample",
    priceWas: "Was",
    priceNow: "Now",
    onSale: "On offer",
    extras: "Extra features",
    aboutThisPiece: "About this piece",
    featureBullets: "Highlights",
    craftStory: "Workshop craft",
    craftStoryBody:
      "Each oud is presented as its own piece — wood, face, and finish are part of its identity, not a generic catalog SKU.",
    soundStory: "Presence and tone",
    soundStoryBody:
      "Editorial photos here are temporary for layout. The real piece is confirmed through the request and WhatsApp handoff.",
    trustNoPayment: "No online payment — the request finishes on WhatsApp.",
    trustHandoff: "We receive your list and reply with availability details.",
    trustUnique: "Limited pieces; availability is shown on the page.",
    trustWhatsApp: "Direct chat after you submit the request.",
    qtyLabel: "Quantity",
    oudSpecs: {
      title: "Oud specifications",
      wood: "Wood type",
      measures: "Oud measurements",
      details: "Specifications",
      back: "Back",
      face: "Face",
      pegs: "Keys",
      fingerboard: "Fingerboard",
      bridge: "String holder",
      bridgeMount: "Bridge",
      bridgeMountFixed: "Fixed",
      bridgeMountFloating: "Floating",
      faceWidth: "Face width",
      faceDepth: "Back depth",
      faceLength: "Face length",
      neckLength: "Neck length",
      stringLength: "String length",
      standardNeck: "Standard neck",
      standardNeckYes: "Standard",
      standardNeckNo: "Non-standard",
      finish: "Finish type",
      mm: "mm",
    },
  },
  cart: {
    title: "Request list",
    empty: "Your request list is empty.",
    continue: "Continue request",
    remove: "Remove",
    emptyTitle: "Your request list is empty",
    emptyBody:
      "Add pieces from the catalog to start your request, then send it to the RARE OUD team on WhatsApp.",
    listLabel: "Pieces in your request list",
    itemsCount: "{n} pieces",
    qtyLabel: "Quantity: {name}",
    removeAria: "Remove {name} from the request list",
    increase: "Increase quantity",
    decrease: "Decrease quantity",
    unitPrice: "Unit price",
    lineTotal: "Total",
    summaryTitle: "Request summary",
    summaryTotal: "Reference total",
    summaryNote:
      "The total is a reference, not an invoice — nothing is paid on the site. Price and shipping are confirmed with the team.",
    stockMax: "Available now: {n}",
  },
  request: {
    title: "Request details",
    name: "Name",
    phone: "Phone",
    phonePlaceholder: "+963…",
    phoneHelper: "Include country code",
    notes: "Notes",
    country: "Destination country",
    shippingNote:
      "Shipping options depend on destination. If no method is shown, shipping will be confirmed with the RARE OUD team.",
    submit: "Prepare request for handoff",
    success: "Your request is ready. Reference:",
    openWhatsApp: "Open WhatsApp handoff",
    handoffHint:
      "This is not a payment. Open WhatsApp to send your request details to the RARE OUD team.",
    messagePreview: "Prepared message:",
    listEmpty: "Your request list is empty.",
    privacyConsent:
      "By preparing this request you agree we may use your details to reply to your order or inquiry (including via WhatsApp when needed), as described in our {link}. Shipping-status updates on WhatsApp are optional and only enabled if you tick the box above.",
    privacyLink: "privacy policy",
    successTitle: "Your request is ready",
    referenceLabel: "Reference",
    copyReference: "Copy reference",
    copyMessage: "Copy message text",
    copied: "Copied",
    copyFailed: "Could not copy",
    nextStep: "Next: open WhatsApp and send the prepared message to the RARE OUD team.",
    emptyTitle: "No pieces in your request",
    emptyBody: "Add pieces from the catalog first, then come back to complete your request.",
    summaryTitle: "Pieces in this request",
    backToCart: "Back to request list",
    submitting: "Preparing…",
    opening: "Opening…",
  },
  returns: {
    title: "Returns & exchanges",
    daysBadge: "{n}-day returns",
    noChangeOfMind: "No change-of-mind returns on this piece — damage and not-as-described are always covered",
    excludedTitle: "Not returnable for change of mind — damage and not-as-described are always covered",
    defectTitle: "If it arrives damaged or not as described",
    changeOfMindTitle: "If you change your mind",
    remedyTitle: "What we offer",
    termsTitle: "The fine print",
    misuseTitle: "Misuse & storage",
    expertTitle: "Expert decision",
    forceMajeureTitle: "Force majeure",
    conditionTitle: "Original condition",
    packagingTitle: "Packaging",
    accessoriesTitle: "Accessories",
    shippingTitle: "Return shipping",
    slaTitle: "Response time",
    requestCta: "Start a request",
    formTitle: "Send a care request",
    orderReference: "Retail order number",
    name: "Full name",
    phone: "WhatsApp on the order",
    email: "Email (if on the order)",
    claimKind: "Claim type",
    claimChangeOfMind: "Change of mind",
    claimDefect: "Damaged on delivery",
    claimNotAsDescribed: "Not as described",
    reason: "Reason",
    detail: "More detail",
    photos: "Photos (optional — important for damage)",
    confirmCondition: "I confirm original condition",
    confirmPackaging: "I confirm safe/original packaging",
    confirmAccessories: "I confirm all accessories are included",
    submit: "Send request",
    submitting: "Sending…",
    successTitle: "We received your request",
    successBody: "Continue on WhatsApp so we can confirm a matching replacement.",
    openWhatsApp: "Open WhatsApp",
    referenceLabel: "Reference",
    pageTitle: "Returns & exchanges",
    pageLead:
      "Defect and not-as-described cover always; an optional window follows paid price from confirmed delivery.",
    tiersTitle: "Change-of-mind return window",
    daysUnit: "{n} days",
    noReturnsBand: "Damage / not as described only",
    learnMore: "Full return policy",
    assuranceMark: "Returns & exchanges",
    assuranceHint: "Tap to see what returns cover for this piece.",
    assuranceOpen: "Show details",
    assuranceClose: "Hide details",
    aftercareTitle: "Quiet assurance at the door",
    aftercareLead: "A calm house mark — details appear on request, as in the finest ateliers.",
    legalRightsNote:
      "These commercial return windows do not limit your legal consumer rights in your country; where the law grants longer or stronger protection, that law still applies.",
    errOrder: "Could not verify the order. Check the number and registered phone.",
    errMismatch: "Could not verify the order. Check the number and registered phone.",
    errVerify: "Could not verify the order. Check the number and registered phone.",
    errDelivery: "The return window starts after confirmed delivery.",
    errWindow: "The return window has ended.",
    errRate: "Too many attempts — try later.",
    errGeneric: "Could not submit. Please try again.",
    waHandoffTitle: "Start a return",
    waHandoffLead:
      "Choose the request type and add your order number if you have it — we open WhatsApp with a ready message and the team takes it from there.",
    waHandoffCta: "Start on WhatsApp",
    waHandoffOpening: "Preparing link…",
    waHandoffIntent: "Request type",
    waHandoffNote: "Short note (optional)",
    waHandoffUnavailable: "WhatsApp is unavailable right now. Please try later.",
    trackPageTitle: "Track your return",
    trackPageLead: "Where your request stands, and what happens next.",
    trackNotFound: "This link is invalid or expired.",
    trackRateLimited: "Too many requests, try again shortly.",
  },
  admin: {
    login: "Admin sign in",
    dashboard: "Dashboard",
    products: "Products",
    categories: "Categories",
    customers: "Customers",
    requests: "Retail requests",
    inbox: "WhatsApp inbox",
    logout: "Sign out",
    traders: "Traders",
    deals: "Deals",
    wholesale: "Wholesale",
    brokerage: "Quality inspection",
    shipping: "Shipping",
    returns: "Returns",
    offers: "Offers",
    promos: "Promos",
    kpiRetail: "New retail requests",
    kpiDeals: "Deals awaiting reply",
    kpiWholesale: "Wholesale requests",
    kpiBrokerage: "Active quality checks",
    kpiWaitingTotal: "Total waiting",
    kpiUnread: "Unread conversations",
    kpiIdle: "Nothing waiting for you",
    recentRequests: "Recent retail requests",
    actionQueue: "Needs your action",
    activityFeed: "Recent activity",
    actionOpen: "Open",
    actionEmpty: "Nothing waiting for you",
    activityEmpty: "No events yet.",
    activityShowMore: "Show more",
    activityShowLess: "Show less",
    nextActorAdmin: "Waiting on admin",
    lastConnected: "Last connected",
    neverConnected: "No connection recorded yet",
    reauthenticate: "Re-authenticate",
    viewAll: "View all",
    openInbox: "Open inbox",
    noRequests: "No requests yet.",
    newProduct: "New product",
    edit: "Edit",
    publishedCount: "Published products",
    connection: "WhatsApp status",
    outbound: "Outbound",
    colThumb: "Thumb",
    colSlug: "Slug",
    colName: "Name",
    colStatus: "Status",
    colAvailability: "Availability",
    colPrice: "Price",
    colCategory: "Category",
    imagesTitle: "Product images, video & audio",
    imagesEmpty: "No media yet — upload an image, video, or audio below.",
    imagesLimits:
      "5 image slots (front · back · side · detail · full) + video + audio · images auto-compressed to WebP · longest side ≥ 600 px · video ≤ 48 MB · audio ≤ 16 MB",
    imagesAdd: "Upload image, video, or audio",
    imagesFileLabel: "Choose image, video, or audio",
    imagesKindVideo: "Video",
    imagesKindAudio: "Audio",
    imagesAfterSaveHint:
      "Save the product details first — you will then open the edit page to upload images, video, and audio.",
    imagesAltAr: "Alt text (Arabic)",
    imagesAltEn: "Alt text (English)",
    imagesPrimary: "Primary",
    imagesRemove: "Remove",
    imagesMoveEarlier: "Move earlier",
    imagesMoveLater: "Move later",
    imagesUploading: "Uploading…",
    imagesErrorType:
      "Unsupported file type. Use JPEG/PNG/WebP images, MP4/WebM video, or MP3/OGG audio.",
    imagesErrorSize:
      "File exceeds the limit (8 MB for images, 48 MB for video, 16 MB for audio).",
    imagesErrorDim: "For images: longest side must be at least 600 px.",
    imagesErrorMax: "Maximum of 8 media files reached.",
    imagesErrorGeneric: "Could not upload the file.",
    quickProduct: "Product",
    quickOffer: "Offer",
    quickTrader: "Trader account",
    waitingToday: "{n} items waiting today · {date}",
    waitingTodayZero: "Nothing waiting today · {date}",
    filterAll: "All {n}",
    filterRetail: "Retail",
    filterDeals: "Deals",
    filterWholesale: "Wholesale",
    trendUp: "+{n} vs yesterday",
    trendDown: "−{n} vs yesterday",
    trendFlat: "Unchanged",
    contentHealth: "Catalog health",
    contentHealthRatio: "{have} of {total}",
    contentHealthMissing: "{n} pieces still need their own photos",
    contentHealthComplete: "Every published piece has photos",
    pipeline: "Request path",
    pipelineLegend: "New · Follow-up · Opened · Done",
    domainMixTitle: "Domain mix",
    requestsOverDays: "Requests over 14 days",
    requestsOverDaysTotal: "Total",
    requestsOverDaysDay: "Day {n}",
    firstUseTitle: "Start here",
    firstUseBody:
      "Publish a product, create a trader, or wait for the first request — the dashboard fills itself.",
    firstUseAction: "Add product",
    whatsappNoun: "WhatsApp",
    whatsappLastMessage: "Last message {relative}",
    whatsappNoMessage: "No messages yet",
    piecesCount: "{n} pieces",
    commandSearch: "Search or command",
    commandPlaceholder: "Search a request, product, or trader…",
    commandEmpty: "No results",
    commandSearching: "Searching…",
    commandQuickActions: "Quick actions",
    commandNavigate: "Go to",
    quickCreate: "Quick create",
    manageHub: "Manage",
    settings: "Security",
    team: "Team",
    savedToast: "Saved.",
  },
  ad2: {
    breadcrumbAdmin: "Admin",
    searchPlaceholder: "Search or command…",
    export: "Export",
    create: "Create",
    newProduct: "Create new product",
    newOffer: "Create offer",
    newTrader: "Add trader",
    exportCsv: "Export requests (CSV)",
    notifications: "Notifications",
    collapseMenu: "Collapse menu",
    expandMenu: "Expand menu",
    needsAction: "Needs your action",
    awaitingYouSuffix: "awaiting you",
    kpiRetailNew: "New retail requests",
    kpiWholesale: "Wholesale requests",
    deltaVsLastWeek: "vs. last week",
    deltaFlat: "No change",
    tabAll: "All",
    listFooter: "Showing {shown} of {total}",
    viewAll: "View all",
    emptyQueueTitle: "Nothing waiting here",
    emptyQueueBody: "Everything in this section has been handled.",
    openRow: "Open",
    chartTitle: "Requests",
    rangeDays: "{n} days",
    waTitle: "WhatsApp connection",
    waConnected: "Connected",
    waConnecting: "Connecting",
    waReconnecting: "Reconnecting",
    waDisconnected: "Disconnected",
    waAuthRequired: "Needs authentication",
    waError: "Connection error",
    waDescriptionZero: "Sending is currently disabled.",
    waOpenInbox: "Open inbox",
    activityTitle: "Recent activity",
    kpiWeek: "{n} this week",
    kpiWeekNone: "Nothing new this week",
    kpiVsPrev: "{d} vs last week",
    kpiOpen: "Open the list",
    chartHint: "Click a day to see its requests",
    chartDayEmpty: "No requests this day",
    chartLegend: "Show or hide a type",
    actCreatedRetail: "New retail request",
    actCreatedDeal: "New deal",
    actCreatedWholesale: "New wholesale request",
    actCreatedTrader: "New trader joined",
    actTimes: "× {n}",
    actBy: "by",
    exportName: "requests-last-30-days",
    exportEmpty: "No requests in the last 30 days to export",
    kpiBrokerage: "Active quality checks",
    userRole: "System admin",
    paletteSearchPlaceholder: "Search a request, customer, or product, or type a command…",
    paletteEmpty: "No results for “{q}”",
    paletteNavGroup: "Go to",
    paletteActionsGroup: "Quick actions",
    paletteNav: "Navigate",
    paletteOpen: "Open",
    paletteClose: "Close",
    pendingZero: "Nothing",
    pendingOne: "1 item",
    pendingTwo: "2 items",
    pendingFew: "{n} items",
    pendingMany: "{n} items",
    pendingOther: "{n} items",
    waUnreadZero: "No unread conversations waiting in the inbox.",
    waUnreadOne: "You have 1 unread conversation waiting in the inbox.",
    waUnreadTwo: "You have 2 unread conversations waiting in the inbox.",
    waUnreadFew: "You have {n} unread conversations waiting in the inbox.",
    waUnreadMany: "You have {n} unread conversations waiting in the inbox.",
    waUnreadOther: "You have {n} unread conversations waiting in the inbox.",
    chartCaptionZero: "No requests",
    chartCaptionOne: "1 request",
    chartCaptionTwo: "2 requests",
    chartCaptionFew: "{n} requests",
    chartCaptionMany: "{n} requests",
    chartCaptionOther: "{n} requests",
    rowRequestZero: "No pieces",
    rowRequestOne: "1 piece",
    rowRequestTwo: "2 pieces",
    rowRequestFew: "{n} pieces",
    rowRequestMany: "{n} pieces",
    rowRequestOther: "{n} pieces",
    menuLabel: "Menu",
    moreTab: "More",
    skipToContent: "Skip to content",
    statusNew: "New",
    statusAwaitingReply: "Awaiting your reply",
    statusInProgress: "In progress",
    statusReady: "Ready",
    pieceSuffixRetail: "Retail request",
  },
  ib: {
    searchPlaceholder: "Search by name, request number, or text…",
    searchLabel: "Search conversations",
    filterAll: "All",
    filterUnread: "Unread",
    filterLinked: "Linked",
    filterUnlinked: "Unlinked",
    connConnected: "Connected",
    connOutboundOff: "Sending paused",
    connDisconnected: "Disconnected",
    connReconnecting: "Reconnecting",
    emptyListTitle: "No conversations yet",
    emptyListBody: "Customer messages arriving over WhatsApp will appear here as soon as they come in.",
    noResultsTitle: "No results",
    noResultsBody: "Try a different word or change the filter.",
    selectConvTitle: "Select a conversation",
    selectConvBody: "Pick a conversation from the list to see its messages. Use J and K to move between conversations.",
    selectConvHintBefore: "Pick a conversation from the list to see its messages. Use",
    selectConvHintAfter: "to move between conversations.",
    previewNoText: "No text messages",
    threadEmptyTitle: "No messages in this conversation yet",
    threadEmptyBody: "When a message arrives or you send a reply, it will show up here.",
    newMessagesZero: "No new messages",
    newMessagesOne: "1 new message",
    newMessagesTwo: "2 new messages",
    newMessagesFew: "{n} new messages",
    newMessagesMany: "{n} new messages",
    newMessagesOther: "{n} new messages",
    bannerOutboundOff:
      "Sending from the inbox is currently paused. Messages still arrive and you can add internal notes, but a reply is saved here and may need following up from your phone.",
    bannerKillSwitch: "Outbound paused (emergency)",
    bannerReconnecting: "Reconnecting to WhatsApp… new messages may be delayed.",
    bannerDisconnected: "WhatsApp is disconnected. New messages won't arrive until it's reconnected.",
    bannerPairAction: "Link account",
    composerReplyTab: "Reply",
    composerNoteTab: "Internal note",
    composerReplyPlaceholder: "Write a reply…",
    composerNotePlaceholder: "Write an internal note for your team…",
    composerDisabledOutboundOff: "Replies are paused right now — use an internal note",
    composerDisabledDisconnected: "Unavailable while disconnected",
    composerSendHint: "Enter to send · Shift+Enter for a new line",
    sendButton: "Send",
    saveNoteButton: "Save note",
    attachLabel: "Attach",
    emojiPickerLabel: "Emoji",
    quickRepliesLabel: "Quick replies",
    noteSystemLabel: "Internal note · not visible to the customer",
    contextUnlinkLabel: "Unlink",
    contextLinkLabel: "Link to customer",
    linkedRecordsHeading: "Linked records",
    noLinkedRecords: "No records linked to this number yet.",
    quickActionsHeading: "Quick actions",
    createRequestFromConv: "Create a request from this conversation",
    openNewDeal: "Open a new deal",
    pinConversation: "Pin conversation",
    notesHeading: "Notes",
    notesEmpty: "No notes yet.",
    addNotePlaceholder: "Add an internal note…",
    addNoteButton: "Add",
    tagsHeading: "Tags",
    noTags: "No tags",
    addTagLabel: "+ Tag",
    addTagPlaceholder: "Tag name…",
    backToList: "Back",
    connSheetTitle: "WhatsApp connection",
    connSheetClose: "Close",
    connSheetConnectedBody: "The account is linked and receiving messages. Sending from the inbox is enabled.",
    connSheetOutboundOffBody:
      "The account is linked and receiving messages, but sending from the inbox is disabled in server settings.",
    connSheetReconnectingBody:
      "A linked session exists and the connection is being restored. If it keeps failing, disconnect the account and link again.",
    connSheetDisconnectedBody: "No active linked session. Link the business number to start receiving messages.",
    connSheetHeartbeatLabel: "Last connection heartbeat {s} seconds ago",
    connSheetLinkedNumberLabel: "Linked number",
    connSheetDisconnectButton: "Disconnect account",
    connSheetDisconnectConfirmTitle: "Disconnect WhatsApp?",
    connSheetDisconnectConfirmBody:
      "This ends the link and clears the saved server session. No new messages arrive until you link again. Nothing is sent to customers by this action.",
    connSheetDisconnectDone: "Account disconnected. You can link again when ready.",
    connSheetDisconnectError: "Could not disconnect. Try again.",
    connSheetStep1: "Open WhatsApp on the business phone",
    connSheetStep2: "Linked devices → Link a device",
    connSheetStep3: "Scan the code that will appear here",
    connSheetPhoneLabel: "Business phone number with country code",
    connSheetShowQrButton: "Show pairing code",
    connSheetNoSendNotice: "Nothing is sent to your customers while pairing.",
    pairShowQr: "Show a QR code instead",
    pairWaitingWorker: "Requesting the code from WhatsApp… it appears here within seconds.",
    pairCodeLabel: "Pairing code",
    pairCodeHint:
      "In WhatsApp: Linked devices → Link a device → Link with phone number, then enter this code.",
    pairInvalidPhone: "Enter the full number with country code (e.g. 963912345678).",
    pairFailed: "Could not complete the request. Try again.",
    reconnectSaved: "Reconnect with the saved session",
    reconnectPending: "Reconnecting…",
    reconnectHint:
      "Try this first if the number was linked before. If it does not work within a minute, link again with the code below.",
    killActivePill: "Emergency stop",
    killSheetBody:
      "Outbound from the inbox is emergency-paused by an admin. Inbound still arrives and notes work; no WhatsApp reply leaves until the stop is lifted.",
    killEngageLabel: "Emergency stop outbound",
    killResumeLabel: "Resume outbound",
    killConfirmTitle: "Confirm emergency stop",
    killConfirmBody:
      "All inbox WhatsApp sends stop immediately with no restart. You can reverse this here later.",
    killConfirmAction: "Stop outbound now",
    killCancel: "Cancel",
    killResumeConfirmTitle: "Resume outbound?",
    killResumeConfirmBody:
      "Inbox replies will be allowed again, subject to server flags and rate limits.",
    killEngageDone: "Emergency stop engaged",
    killResumeDone: "Outbound resumed",
    killSwitchError: "Could not update emergency stop",
    killMeta: "by {by} · {when}",
    killStoppedBy: "Stopped by",
    killReasonPrefix: "Reason",
    killReasonLabel: "Reason (optional)",
    killReasonPlaceholder: "e.g. ban risk / maintenance",
    retrySend: "Retry",
    rateLimitLabel: "Global send rate (messages / minute)",
    rateLimitSave: "Save",
    rateLimitSaved: "Send rate saved",
    rateLimitSaveError: "Could not save send rate",
    navHint: "Navigate",
    searchHint: "Search",
    escHint: "Close/back",
    searchInThread: "Search in conversation",
    moreInfo: "Customer info",
    moreActions: "More",
    readSent: "Sent",
    readDelivered: "Delivered",
    readRead: "Read",
    profileTab: "Profile",
    qr1Title: "Delivery details",
    qr1Body: "Delivery to other governorates takes 3–5 business days; cost depends on destination.",
    qr2Title: "Payment method",
    qr2Body: "Payment is by bank transfer — we'll send the account details once the order is confirmed.",
    qr3Title: "Confirming receipt",
    qr3Body: "Your message has arrived — someone from our team will follow up within minutes.",
    previewSticker: "Sticker",
    previewImage: "Image",
    previewVideo: "Video",
    previewAudio: "Audio",
    previewDocument: "File",
    previewLocation: "Location",
    previewContact: "Contact",
    previewReaction: "Reaction",
    previewUnsupported: "Unsupported message",
    previewEmpty: "—",
    markUnread: "Mark as unread",
    archiveConversation: "Archive conversation",
    unarchiveConversation: "Unarchive",
    mute8h: "Mute notifications 8h",
    unmute: "Unmute",
    copyPhone: "Copy masked phone",
    phoneCopied: "Phone copied",
    revealPhone: "Reveal full phone",
    phoneRevealed: "Full phone copied (audited)",
    revealPhoneFailed: "Could not reveal phone",
    blockContact: "Block outbound to this number",
    unblockContact: "Unblock",
    openLinkedRecord: "Open linked record",
    unlinkRecord: "Unlink",
    unlinkDone: "Unlinked",
    actionFailed: "Action failed",
    archivedDone: "Conversation archived",
    unarchivedDone: "Conversation unarchived",
    mutedDone: "Muted for 8 hours",
    unmutedDone: "Unmuted",
    blockedDone: "Outbound blocked",
    unblockedDone: "Unblocked",
    markedUnreadDone: "Marked unread",
    threadSearchPlaceholder: "Search messages…",
    threadSearchPrev: "Previous",
    threadSearchNext: "Next",
    threadSearchClose: "Close",
    threadSearchCount: "{current} / {total}",
    threadSearchEmpty: "No matches",
    attachPhotoVideo: "Photo or video",
    attachDocument: "Document",
    attachCamera: "Camera",
    mediaPreviewTitle: "Attachment preview",
    mediaCaptionPlaceholder: "Caption (optional)…",
    mediaSend: "Send attachment",
    mediaCancel: "Cancel",
    mediaTooLarge: "File exceeds the size limit",
    mediaBadType: "Unsupported file type",
    mediaSendFailed: "Could not send attachment",
    dropToAttach: "Drop file here to attach",
    voiceRecord: "Voice note",
    voiceStop: "Stop recording",
    voiceCancel: "Cancel recording",
    voiceSend: "Send voice note",
    voiceMicDenied:
      "Microphone blocked. Click the lock icon by the URL → Microphone → Allow, then reload.",
    voiceMicNoDevice: "No microphone found on this device.",
    voiceMicPolicyBlocked:
      "Microphone blocked by Permissions-Policy. Check the server header config.",
    voiceMicSecureRequired: "Recording requires HTTPS or localhost.",
    voiceMicTest: "Test microphone",
    voiceMicTestOk: "Microphone works",
    voiceRecording: "Recording…",
    voiceSilent:
      "No clear microphone audio was captured. Check the correct mic and site permission, then record again before sending.",
    voiceChecking: "Checking recording…",
    voiceDurationHint:
      "Recording length from the stop timer (the player may show 0:00 for some codecs)",
    qrSearchPlaceholder: "Search quick replies…",
    qrManage: "Manage replies",
    qrAdd: "Add reply",
    qrEdit: "Edit",
    qrDelete: "Delete",
    qrSave: "Save",
    qrTitleAr: "Title (Arabic)",
    qrTitleEn: "Title (English)",
    qrBodyAr: "Body (Arabic)",
    qrBodyEn: "Body (English)",
    qrEmpty: "No quick replies",
    qrVarsHint: "Variables: {name} and {request_ref}",
    qrDeleted: "Reply deleted",
    qrSaved: "Reply saved",
    replyToMessage: "Reply to message",
    cancelReply: "Cancel reply",
    copyMessage: "Copy text",
    messageCopied: "Message copied",
    hideForMe: "Hide for me",
    hiddenForMe: "Message hidden",
    jumpToLatest: "Latest messages",
    openMap: "Open map",
    downloadMedia: "Download",
    lightboxClose: "Close preview",
    mediaDuration: "{time}",
    docSize: "{size}",
  },
  adminUi: {
    colReference: "Reference",
    colCustomer: "Customer",
    colCountry: "Country",
    colTotal: "Total",
    colTrader: "Trader",
    colTitle: "Title",
    colKind: "Kind",
    colEntries: "Entries",
    colMode: "Mode",
    colLines: "Lines",
    colPhone: "Phone",
    colNotes: "Notes",
    colRequests: "Requests",
    colCreated: "Created",
    colLastEvent: "Last event",
    colItems: "Items",
    colHandoff: "Handoff",
    colLastRequest: "Last request",
    colShipping: "Shipping",
    colEmail: "Email",
    colDeals: "Deals",
    colDeal: "Deal",
    handoffOpened: "Opened",
    handoffPrepared: "Prepared",
    handoffNone: "—",
    shippingPlaceholder: "—",
    waitingOnYou: "Waiting on you",
    actionView: "View",
    actionNegotiate: "Negotiate",
    actionReview: "Review",
    requestsLead: "Retail requests from the storefront, newest first.",
    dealsLead:
      "Negotiation workspace with traders: propose, continue, counter, accept, close. Separate from retail requests.",
    wholesaleLead:
      "Trader wholesale requests, separate from retail requests and deals. Quote, confirm and complete only.",
    customersLead:
      "Contact records from retail requests. Phone is searchable but not a unique identity.",
    tradersLead: "Accounts are provisioned by admin only. No public registration.",
    traderDetailLead: "Trader profile, activity across the three lanes, and admin notes.",
    colWholesale: "Wholesale",
    colBrokerage: "Quality inspection",
    traderBack: "Back to traders",
    traderActivity: "Activity summary",
    traderRecentDeals: "Recent deals",
    traderRecentWholesale: "Recent wholesale",
    traderRecentBrokerage: "Recent quality checks",
    traderNoActivity: "No records in this lane yet.",
    traderInterests: "Category interests",
    categoriesLead:
      "Manage catalog categories: create, edit names and order. A category with products cannot be deleted.",
    offersLead: "Admin-curated public presentations — not trader storefronts.",
    newOffer: "New offer",
    promosLead:
      "Homepage promo bands — shown only when published and inside any set date window.",
    newPromo: "New promo band",
    deletePromo: "Delete band",
    promoStatus: {
      draft: "Draft",
      published: "Published",
    },
    promoTone: {
      ink: "Ink",
      plum: "Plum",
      sand: "Sand",
    },
    searchPlaceholder: "Search name or phone",
    searchRequests: "Search reference or customer",
    searchDeals: "Search reference or trader",
    searchWholesale: "Search reference or trader",
    searchProducts: "Search name or category",
    search: "Search",
    filterTabs: "Filter list",
    filterAll: "All",
    filterWaiting: "Waiting on you",
    viewTable: "Table",
    viewGallery: "Gallery",
    viewKanban: "Kanban",
    publishNow: "Publish",
    unpublish: "Unpublish",
    completenessAr: "Arabic completeness",
    completenessEn: "English completeness",
    livePreview: "Card preview",
    settingsHubTitle: "Settings",
    settingsHubLead: "WhatsApp, brand contact, and security — one hub.",
    settingsWhatsApp: "WhatsApp",
    settingsWhatsAppLead: "Connection status, re-link, and outbound pause live in the inbox.",
    settingsBrand: "Brand & contact",
    settingsBrandLead: "The WhatsApp number and email shown to customers are set by technical support on request.",
    settingsSecurity: "Security",
    settingsSecurityLead: "Password and two-factor for this account.",
    notificationsTitle: "Alerts center",
    notificationsLead: "What needs you now — queues and WhatsApp unread.",
    notificationsEmpty: "Nothing urgent right now.",
    notificationsUnreadInbox: "Unread conversations",
    notificationsWaOutage: "WhatsApp disconnect",
    notificationsWaRecovered: "WhatsApp reconnected",
    notificationsDiskAlert: "Disk space low",
    notificationsAwaiting: "Awaiting admin",
    kanbanConfirmTitle: "Move this request?",
    kanbanConfirmBody: "The status change applies only if the transition is allowed.",
    shippingTracker: "Shipping tracker",
    shipStepOpen: "Open",
    shipStepQuoted: "Quoted",
    shipStepShipped: "Shipped",
    shipStepDelivered: "Delivered / closed",
    negotiationThread: "Negotiation history",
    emptyTitle: "Nothing here yet",
    emptyBody: "Records will appear here once they are created.",
    sortNewestFirst: "Newest first",
    sortOldestFirst: "Oldest first",
    moreProducts: "+{n} more products",
    listPaginationSummary: "Showing {from}–{to} of {total}",
    noResultsForQuery: "No results for “{q}”",
    noResultsHint: "Check spelling or clear some filters.",
    onRequestPrice: "On request",
    requestsEmptyTitle: "No requests yet",
    requestsEmptyBody:
      "Customer requests from the storefront and WhatsApp will appear here as they arrive.",
    showPhone: "Show",
    hidePhone: "Hide",
    dealsEmptyTitle: "No deals yet",
    dealsEmptyBody:
      "When a trader proposes a deal it appears here for negotiation, acceptance, and close — fully separate from retail requests.",
    dealsEmptyFilteredTitle: "No deals match this filter",
    dealsEmptyFilteredBody:
      "Try another tab or clear search to see every deal.",
    wholesaleEmptyTitle: "No wholesale requests yet",
    wholesaleEmptyBody:
      "Trader wholesale requests appear here for quoting, confirmation, and completion — a path separate from retail and deals.",
    wholesaleEmptyFilteredTitle: "No wholesale requests match this filter",
    wholesaleEmptyFilteredBody:
      "Try another tab or clear search to see every wholesale request.",
    newTrader: "Add trader",
    traderCreateTitle: "Create trader account",
    traderCreateLead:
      "Admin-provisioned only. A temporary password is generated and shown once after create.",
    traderEmail: "Email",
    traderEmailAuto: "Made from the name, never repeated. It is the trader's sign-in name.",
    traderPassword: "Temporary password (min 8)",
    traderDisplayName: "Display name",
    traderCompany: "Company (optional)",
    traderPhone: "Phone (optional)",
    traderNotes: "Admin notes",
    traderCreateSubmit: "Create trader",
    traderCreated: "Created.",
    traderTempPasswordTitle: "Temporary password",
    traderTempPasswordLead:
      "Copy the password now — it will not be shown again after you close this dialog.",
    traderTempPasswordCopy: "Copy",
    traderTempPasswordCopied: "Copied",
    traderTempPasswordAck:
      "I have copied the password and will share it with the trader securely.",
    traderTempPasswordClose: "Done — close",
    traderActivate: "Activate",
    traderDisable: "Disable",
    traderResetPassword: "Reset password",
    traderResetPasswordConfirmTitle: "Reset this trader's password?",
    traderResetPasswordConfirmBody:
      "A new temporary password will be generated and the old one will stop working. The trader will be required to change it immediately at their next sign-in.",
    traderResetPasswordConfirmLabel: "Reset",
    traderDisableTitle: "Disable this trader?",
    traderDisableBody: "They will not be able to sign in until reactivated. Their records stay visible.",
    categorySave: "Save labels",
    categoryNameAr: "Name (Arabic)",
    categoryNameEn: "Name (English)",
    categorySortOrder: "Sort order",
    resultsLabel: "results",
    categorySlug: "Slug",
    categoryProducts: "Products",
    categoryActions: "Actions",
    categoryCreate: "New category",
    categoryEdit: "Edit category",
    categoryDelete: "Delete",
    categoryDeleteConfirm: "Delete this category? It is kept in the restore bin and support can bring it back.",
    categoryDeleteBlocked:
      "A category with products cannot be deleted. Move or delete its products first.",
    categoryDeleteLaunch: "Core launch categories cannot be deleted.",
    categorySlugExists: "That slug is already in use.",
    categoryInvalid: "Invalid category data.",
    categorySaved: "Saved.",
    customerWaTitle: "WhatsApp conversations",
    customerWaEmpty: "No WhatsApp conversations match this customer's phone.",
    customerWaOpen: "Open conversation",
    customerNotesSave: "Save notes",
    customerNotesSaved: "Notes saved.",
    customerNotesFailed: "Could not save notes.",
    customerNotesInvalid: "The note is longer than allowed.",
    customerNotesHelper:
      "Internal admin notes only. Saving does not change a request status or a WhatsApp conversation.",
    customersFilterWithRequests: "With requests",
    customersFilterNoRequests: "No requests",
    customersKpiAll: "All",
    customersKpiWithRequests: "With requests",
    customersKpiNew: "New",
    customersKpiNewHint: "Last 7 days",
    searchCustomers: "Search name or phone",
    colLastActivity: "Last activity",
    colWa: "WhatsApp",
    customerEditTitle: "Edit contact",
    customerName: "Name",
    customerEditSave: "Save details",
    customerEditSaved: "Details saved.",
    customerEditFailed: "Could not save details.",
    customerOpenRequests: "View requests",
    customerOpenWa: "Open WhatsApp",
    tradersFilterActive: "Active",
    tradersFilterDisabled: "Disabled",
    tradersKpiActive: "Active",
    tradersKpiDisabled: "Disabled",
    tradersKpiOpenDeals: "Open deals",
    searchTraders: "Search name, email, or phone",
    traderEditTitle: "Edit trader profile",
    traderEditSave: "Save profile",
    traderEditSaved: "Profile saved.",
    traderEditFailed: "Could not save profile.",
    traderInterestNotes: "Interest notes",
    traderWaTitle: "WhatsApp conversations",
    traderWaEmpty: "No WhatsApp conversations linked to this trader.",
    notificationsFilterAction: "Needs action",
    notificationsFilterInbox: "Inbox",
    notificationsFilterTrade: "Trade",
    notificationsSectionAction: "Needs your action",
    notificationsSectionInbox: "WhatsApp inbox",
    notificationsSectionTrade: "Deals & wholesale",
    notificationsDomainRetail: "Retail",
    notificationsDomainDeal: "Deal",
    notificationsDomainWholesale: "Wholesale",
    settingsProfile: "Profile",
    settingsProfileLead: "Name, email, and appearance for this account.",
    settingsWaConnected: "Connected",
    settingsWaDisconnected: "Disconnected",
    settingsWaOther: "Other status",
    settings2faOn: "Two-factor is on",
    settings2faOffShort: "Off",
    settings2faOff: "Two-factor is off",
    teamTitle: "Team & security",
    teamLead:
      "Admin accounts and their roles: owner, admin, support. Manage 2FA on the security page.",
    teamTabTeam: "Team",
    teamTabAudit: "Audit log",
    teamInviteNote:
      "Accounts, roles and the support plan are managed by technical support. Owner and admin have every other admin page.",
    teamAuditFilter: "Filter by action…",
    teamAuditExport: "Export CSV",
    teamAuditCount: "{n} events",
    teamAuditMeta: "Details",
    teamAuditIp: "IP",
    teamColName: "Name",
    teamColEmail: "Email",
    teamColSince: "Since",
    teamSecurityLink: "My security",
    kindCatalog: "Catalog",
    kindNonCatalog: "Non-catalog",
    modeRequestQuote: "Request quote",
    modeProposePrice: "Propose price",
    status: {
      retail: {
        draft: "Draft",
        ready_for_handoff: "Ready for handoff",
        handoff_opened: "Handoff opened",
        in_follow_up: "In follow-up",
        completed: "Completed",
        cancelled: "Cancelled",
      },
      deal: {
        proposed: "Proposed",
        negotiating: "Negotiating",
        accepted: "Accepted",
        awaiting_payment: "Awaiting payment",
        payment_confirmed: "Payment confirmed",
        rejected: "Rejected",
        closed: "Closed",
      },
      wholesale: {
        submitted: "Submitted",
        under_review: "Under review",
        quote_provided: "Quote provided",
        confirmed: "Confirmed",
        completed: "Completed",
        cancelled: "Cancelled",
      },
      trader: {
        active: "Active",
        disabled: "Disabled",
      },
      offer: {
        draft: "Draft",
        published: "Published",
        unpublished: "Unpublished",
      },
    },
    productStatus: {
      draft: "Draft",
      published: "Published",
      archived: "Archived",
    },
    availability: {
      available: "Available",
      unavailable: "Unavailable",
    },
    detail: {
      retailEvent: {
        prepared: "Handoff prepared",
        opened: "Handoff opened",
        status_changed: "Status changed",
        retriggered: "Handoff retriggered",
      },
      actor: { customer: "Customer", admin: "Admin", trader: "Trader" },
      langAr: "Arabic",
      langEn: "English",
      locale: "Request language",
      destination: "Destination",
      shippingMethod: "Shipping method",
      shippingUnconfirmed: "Not set — confirm with team",
      subtotal: "Subtotal",
      handoffPrepared: "Handoff prepared",
      handoffOpened: "Handoff opened",
      lines: "Lines",
      qty: "Qty",
      customerNotes: "Customer notes",
      linkedConversation: "Linked WhatsApp conversation",
      linkedConversationOpen: "Open in inbox",
      linkedConversationNone:
        "No linked conversation yet — link from the inbox once WhatsApp is connected.",
      storedMessage: "Stored WhatsApp message",
      handoffPayload: "Structured handoff payload",
      auditEvents: "Audit events",
      noEvents: "No events yet.",
      traderNotes: "Trader notes",
      productReference: "Product reference",
      nonCatalogNoProduct: "Non-catalog — no product created",
      commercialSnapshot: "Commercial snapshot",
      conditions: "Conditions",
      negotiationHistory: "Negotiation history",
      terms: "Terms",
      publicOfferTitle: "Public curated offer",
      publicOfferBody:
        "Optional and explicit. Accepting a deal never auto-publishes an offer.",
      createDraftOffer: "Create draft offer from this deal",
      linesSnapshot: "Lines (historical snapshots)",
      proposedPrice: "Proposed",
      noProposedPrice: "No proposed price (quote mode)",
      quotedUnit: "Quoted unit",
      catalogRetailRef: "Catalog retail ref.",
      wholesaleRequestTitle: "Wholesale request",
      editOffer: "Edit offer",
      newOfferTitle: "New curated offer",
      newOfferLead:
        "Creates a draft. Public visibility requires an explicit publish action.",
      newProductTitle: "New product",
      stepperLabel: "Status progress",
      stepDone: "Done",
      stepCurrent: "Current",
      stepUpcoming: "Upcoming",
      stepEnded: "Ended",
    },
    form: {
      operations: "Operations",
      operationsHint:
        "Transitions are server-side and audited. Retrigger regenerates the wa.me message on this same request — no duplicate request is created.",
      moveTo: "Move to",
      note: "Note",
      noteOptional: "Note (optional)",
      applyTransition: "Apply transition",
      apply: "Apply",
      statusUpdated: "Status updated.",
      terminalNoTransitions: "Terminal status — no transitions.",
      retrigger: "Retrigger handoff",
      handoffRegenerated: "Handoff regenerated on the same request.",
      openHandoff: "Open WhatsApp handoff",
      handoffMarkedOpened: "Handoff marked opened.",
      adminOperations: "Admin operations",
      terminalStatus: "Terminal status.",
      blockedUntilQuote: "(blocked until quote — use the quotation form)",
      provideQuote: "Provide quotation",
      quoteHint:
        "Simple quote workflow only — no payment, shipping rates, or ERP.",
      quoteCurrency: "Quote currency",
      quotedUnitPrice: "Quoted unit price",
      quoteMessage: "Quote message",
      saveQuote: "Save quotation → quote provided",
      quoteSaved: "Quotation saved.",
      shippingTitle: "Shipping details",
      carrier: "Carrier",
      trackingReference: "Tracking reference",
      saveShipping: "Save shipping",
      shippingSaved: "Shipping details saved.",
      slug: "Slug",
      slugAutoHint: "Generated automatically from the name — not admin-entered.",
      slugLockedHint: "Slug is locked after create to protect storefront URLs.",
      translateDraftHint: "Draft translation — review English before publishing.",
      translateSuggest: "Suggest English",
      translatePending: "Suggesting…",
      translateFailed: "Suggestion unavailable — enter English manually.",
      titleAr: "Title (Arabic)",
      titleEn: "Title (English)",
      summaryAr: "Summary (Arabic)",
      summaryEn: "Summary (English)",
      bodyAr: "Body (Arabic)",
      bodyEn: "Body (English)",
      ctaLabelAr: "CTA label (Arabic)",
      ctaLabelEn: "CTA label (English)",
      href: "Internal link",
      hrefHelp: "Internal path starting with / e.g. /catalog or /offers/slug",
      tone: "Visual tone",
      imagePath: "Image path (optional)",
      startsAt: "Starts at (optional)",
      endsAt: "Ends at (optional)",
      savePromo: "Save promo band",
      linkedDeal: "Optional linked deal",
      linkedProduct: "Optional catalog product",
      none: "None",
      sortOrder: "Place in the list",
      offerAudience: "Who sees this offer",
      offerAudienceHelp: "Customers see it in the shop. Traders see it in their portal and can start a deal from it.",
      offerAudiencePublic: "Customers",
      offerAudienceTrader: "Traders",
      offerAudienceBoth: "Customers and traders",
      offerSortHelp: "A smaller number appears first in the list.",
      offerSortEarlier: "Earlier",
      offerSortLater: "Later",
      offerGallery: "More images",
      offerGalleryHelp: "Up to six. A picture with no background is placed on the house plate, then the mark is added.",
      offerCover: "Offer image",
      offerPlateNote: "A picture with no background (transparent PNG or WebP) is prepared on save: ink and plum plate, then the mark.",
      saveOffer: "Save offer",
      createDraft: "Create draft",
      offerCurrentStatus: "Current status",
      offerPublishNote: "Publishing is always explicit.",
      plateAck:
        "I confirm this offer relies on the material plate with no linked catalog product.",
      plateAckHelp:
        "Required when publishing with no linked product and no image.",
      publishNeedsTitleAr: "Publishing requires an Arabic title.",
      publishNeedsSummaryAr: "Publishing requires an Arabic summary.",
      publishNeedsProductOrPlate:
        "Link a catalog product, upload an image, or confirm the material-plate acknowledgement.",
      publishNeedsNameAr: "Publishing requires an Arabic product name.",
      publishNeedsImage:
        "Publishing requires at least one image. Upload an image, then try again.",
      modelMarkRequired: "Enter a model name or model number (or both).",
      publishRulesHint: "To publish: Arabic name and at least one image.",
      setStatusTo: "Set status: {status}",
      productNameAr: "Name (Arabic)",
      productNameEn: "Name (English)",
      descriptionAr: "Description (Arabic)",
      descriptionEn: "Description (English)",
      specsAr: "Extra features (Arabic)",
      specsEn: "Extra features (English)",
      specsHelp: "Free text shown only as extra features — not a separate spec list.",
      oudSpecsTitle: "Oud specifications (optional)",
      oudSpecsHint: "Fill only what applies. Empty fields stay hidden on the storefront.",
      oudWoodTitle: "Wood type",
      oudModelWoodTitle: "Anatomy model colour",
      oudModelWoodHint:
        "Pick a wood family and light/dark depth to match the product photo. This paints the 3D teardown only and never appears on the storefront spec sheet.",
      oudModelWoodBowl: "Bowl and back",
      oudModelWoodFace: "Soundboard (face)",
      oudModelWoodDepth: "Shade depth",
      oudModelWoodAuto: "From text labels",
      oudMeasuresTitle: "Oud measurements",
      oudDetailsTitle: "Specifications",
      oudWoodBack: "Back",
      oudWoodFace: "Face",
      oudWoodPegs: "Keys",
      oudWoodFingerboard: "Fingerboard",
      oudWoodBridge: "String holder",
      modelNameAr: "Model name (Arabic)",
      modelNameEn: "Model name (English)",
      modelNumber: "Model number",
      modelNumberHelp:
        "e.g. FR-01 — shown on the oud and on the catalog card. Model name or number (or both) is required.",
      oudFaceWidth: "Face width",
      oudFaceDepth: "Back depth",
      oudFaceLength: "Face length",
      oudNeckLength: "Neck length",
      oudStringLength: "String length",
      oudRosesTitle: "The three roses",
      oudRosesHint: "Positions and sizes in mm, measured from the neck joint and the centre line. Leave a field empty to draw it in its usual place. For oval: diameter is the major axis across the face (widthwise).",
      oudRoseShape: "Rose shape",
      oudRoseShapeRound: "Round",
      oudRoseShapeOval: "Oval",
      oudRoseMainY: "Large: centre from the joint",
      oudRoseMainD: "Large: diameter (major axis across)",
      oudRoseMainH: "Large: height along the face (oval, optional)",
      oudRoseSmallY: "Small pair: centres from the joint",
      oudRoseSmallX: "Small pair: each from the centre line",
      oudRoseSmallD: "Small pair: diameter (major axis across)",
      oudRoseSmallH: "Small pair: height along the face (oval, optional)",
      oudBridgeMount: "Bridge",
      oudBridgeMountFixed: "Fixed",
      oudBridgeMountFloating: "Floating",
      oudAuto: "auto",
      oudStandardNeck: "Standard neck",
      oudStandardNeckUnset: "Not set",
      oudStandardNeckYes: "Standard",
      oudStandardNeckNo: "Non-standard",
      oudFinish: "Finish type",
      oudMm: "Millimetres",
      oudAr: "Arabic",
      oudEn: "English",
      category: "Category",
      retailPrice: "Retail price",
      compareAtPrice: "Compare-at price (optional)",
      compareAtHelp: "Leave empty if there is no prior price. A discount shows only when this is higher than retail.",
      currency: "Currency",
      currencyHelp: "Choose US dollar or Syrian pound.",
      currencyPlaceholder: "USD or SYP",
      currencyUsd: "US Dollar (USD)",
      currencySyp: "Syrian Pound (SYP)",
      statusLabel: "Status",
      availabilityLabel: "Availability",
      availabilityHelp: "Retail flag, not inventory.",
      wholesaleEligible: "Wholesale eligible",
      wholesaleEligibleHelp: "Flag only — no wholesale UI is attached to it yet.",
      returnsExcluded: "Exclude change-of-mind window",
      returnsExcludedHelp:
        "For special / made-to-order pieces — defect / not-as-described cover still shows.",
      storeBadges: "Store badges",
      storeBadgesHelp: "Shown on the product card and plate. Each badge is independent.",
      mediaPresentation: "Photo presentation",
      mediaPresentationHelp:
        "For cut-out oud photos choose Brand stage — ink with a plum glow behind the piece.",
      mediaPresentationDefault: "Default (full crop)",
      mediaPresentationBrand: "Brand stage (transparent cut-outs)",
      mediaPresentationDepth: "Depth field (blurred plate)",
      badgeNew: "New",
      badgeFeatured: "Featured",
      badgeSale: "Sale",
      previewStorefront: "Preview on storefront",
      saveProduct: "Save product",
      saving: "Saving…",
    },
  },
  trader: {
    brand: "Trader portal",
    overview: "Home",
    deals: "My deals",
    newDeal: "Propose deal",
    wholesale: "Wholesale",
    wholesaleRequests: "Wholesale requests",
    brokerage: "Quality inspection",
    newBrokerage: "New quality check",
    taskBrokerageTitle: "Request quality check",
    taskBrokerageBody: "Saw a piece? We quality-check and quote before purchase.",
    offers: "Public offers",
    profile: "Profile",
    logout: "Sign out",
    welcome: "Welcome, {name}",
    waitingToday: "{n} items waiting today · {date}",
    waitingTodayZero: "Nothing waiting today · {date}",
    waitingTodayOne: "1 item waiting today · {date}",
    waitingTodayTwo: "2 items waiting today · {date}",
    waitingTodayFew: "{n} items waiting today · {date}",
    waitingTodayMany: "{n} items waiting today · {date}",
    waitingTodayOther: "{n} items waiting today · {date}",
    lead: "Negotiate deals and submit wholesale requests against RARE OUD stock — this is not a storefront.",
    homeTasksTitle: "Start here",
    taskDealTitle: "Propose a deal",
    taskDealBody: "Submit a commercial proposal on a catalog or non-catalog piece.",
    taskWholesaleTitle: "Order wholesale",
    taskWholesaleBody: "Choose pieces and quantities; admin responds with a quote.",
    homeStatsTitle: "Your activity",
    homeStatDeals: "Deals",
    homeStatWholesale: "Wholesale",
    homeStatBrokerage: "Quality",
    homeStatOpen: "Open",
    dealSuccessTitle: "Proposal sent",
    dealSuccessBody: "It is on your list — open the deal to continue negotiating.",
    dealSuccessContinue: "Open deal",
    wholesaleSuccessTitle: "Wholesale request sent",
    wholesaleSuccessBody: "It is on your list — our team will follow up with a quote.",
    wholesaleSuccessContinue: "Open request",
    brokerageSuccessTitle: "Quality check request sent",
    brokerageSuccessBody: "Our team will review the details and follow up with an inspection offer.",
    brokerageSuccessContinue: "Open request",
    offersViewDetails: "Details",
    notificationsFilterAll: "All",
    notificationsFilterDeal: "Deals",
    notificationsFilterWholesale: "Wholesale",
    notificationsFilterBrokerage: "Quality",
    brokerageWizardTitle: "New quality check request",
    brokerageExplainerTitle: "How quality inspection works",
    brokerageExplainerBody:
      "Describe the piece, attach photos and state the price you were quoted. We review the request, inspect the piece and buy it for you; the invoice comes last for payment, and the piece ships once payment is confirmed.",
    brokerageStepWhat: "The piece",
    brokerageStepWhere: "Location",
    brokerageStepExpectations: "Expectations",
    brokerageStepReview: "Review",
    brokerageFieldDescription: "Piece description",
    brokerageFieldCategory: "Model number",
    brokerageFieldQuantity: "Quantity",
    brokerageFieldCity: "City",
    brokerageFieldPlace: "Place name",
    brokerageFieldSeller: "Seller contact",
    brokerageFieldSource: "Link (optional)",
    brokerageFieldBudgetMin: "Price (USD)",
    brokerageFieldBudgetMax: "Max",
    brokerageFieldNotes: "Notes",
    brokerageSubmit: "Submit request",
    brokerageSubmitting: "Submitting…",
    brokerageQuoteAwaiting: "Quote awaiting your decision",
    brokerageApprove: "Approve",
    brokerageDecline: "Decline quote",
    brokerageConfirmApproveTitle: "Approve this quality-check quote?",
    brokerageConfirmApproveBody:
      "Approval accepts the goods, commission, and shipping amounts on the quote card.",
    brokerageConfirmDeclineTitle: "Decline this quality-check quote?",
    brokerageConfirmDeclineBody:
      "Declining ends the current quote path for this request.",
    brokerageListTitle: "Quality check requests",
    brokerageListSubtitle:
      "We inspect the piece and send a quote before any purchase",
    brokerageNewCta: "New request",
    brokerageStatTotal: "Total",
    brokerageStatInProgress: "In progress",
    brokerageStatNeedsYou: "Needs you",
    brokerageStatNeedsYouHint: "Respond now",
    brokerageStatClosed: "Closed",
    brokerageEmptyTitle: "No requests yet",
    brokerageEmptyBody:
      "Start your first brokerage — we inspect and quote before purchase",
    brokerageNeedsYouChip: "Needs you",
    brokerageMyRequests: "My requests",
    brokerageYourRequest: "Your request",
    brokeragePath: "Quality check path",
    brokerageYourPhotos: "Your photos",
    brokerageNoPhotos: "No photos attached yet",
    brokerageInfoNeeded: "Information needed",
    brokerageQuoteTitle: "Quote",
    brokerageGoodsValue: "Goods",
    brokerageCommission: "Commission",
    brokerageShipping: "Shipping",
    brokerageQuoteTotal: "Total",
    brokerageInspectionReport: "Inspection report",
    brokerageGrade: "Grade",
    brokerageInspectionPhotos: "Inspection photos",
    brokerageTimeline: "Timeline",
    brokeragePiecePhotos: "Piece photos",
    myDeals: "My deals ({n})",
    waitingTitle: "Waiting on you",
    waitingIdle: "Nothing waiting for you right now",
    openRecord: "Open",
    offersNow: "Offers available now",
    viewAllOffers: "View all",
    dealStatus: {
      proposed: "Proposed",
      negotiating: "Negotiating",
      accepted: "Accepted",
      awaiting_payment: "Awaiting payment",
      payment_confirmed: "Payment confirmed",
      rejected: "Rejected",
      closed: "Closed",
    },
    wholesaleStatus: {
      submitted: "Submitted",
      under_review: "Under review",
      quote_provided: "Quote provided",
      confirmed: "Confirmed",
      completed: "Completed",
      cancelled: "Cancelled",
    },
    requestMode: {
      request_quote: "Request quote",
      propose_price: "Propose unit price",
    },
    dealKind: {
      catalog: "Catalog deal",
      non_catalog: "Non-catalog opportunity",
    },
    actorRole: { trader: "Trader", admin: "RARE OUD" },
    dealAction: {
      propose: "Proposal",
      continue: "Continue",
      counter: "Counter",
      accept: "Accept",
      reject: "Reject",
      close: "Close",
    },
    wholesaleEvent: {
      submitted: "Submitted",
      status_changed: "Status changed",
      quote_provided: "Quote provided",
      trader_accepted: "Trader accepted quote",
      trader_declined: "Trader declined quote",
      trader_confirmed: "Trader confirmed the order",
      invoice_sent: "Invoice issued",
      payment_confirmed: "Payment confirmed",
      trader_paid_claim: "Trader reported payment sent",
    },
    accountStatus: { active: "Active", disabled: "Disabled" },
    unknownStatus: "Unknown",
    waitingOnYou: "Waiting on you",
    waitingOnAdmin: "Waiting on RARE OUD",
    dealsTitle: "My deal proposals",
    dealsLead: "Track your submitted proposals and negotiate directly with the RARE OUD team.",
    dealsEmpty: "No proposals yet",
    dealsEmptyBody: "Start by sending your first deal proposal to RARE OUD.",
    dealsTabList: "Filter deals",
    dealsTabAll: "All",
    dealsTabOpen: "Open",
    dealsTabPayment: "Awaiting payment",
    dealsTabDone: "Finished",
    dealsActionWaiting: "Needs you",
    dealsTabWaiting: "Needs you",
    dealsTabNegotiating: "Negotiating",
    dealsTabClosed: "Closed",
    wsTabList: "Filter wholesale requests",
    wsTabAll: "All",
    wsTabWaiting: "Waiting on me",
    wsTabOpen: "Open",
    wsTabClosed: "Closed",
    accountRequestHelp: "Need an account? Request trader access via WhatsApp",
    entriesCount: "{n} entries",
    colReference: "Reference",
    colTitle: "Title",
    colKind: "Kind",
    colStatus: "Status",
    colUpdated: "Updated",
    colAmount: "Amount",
    colMessages: "Messages",
    colEntries: "Messages",
    newDealTitle: "Propose a deal",
    newDealLead:
      "Propose a deal on a catalog piece or a new opportunity; the team will review it.",
    sectionType: "Request",
    sectionTerms: "Terms",
    sectionMessage: "Opening message",
    sectionReview: "Review",
    wizardStepOf: "{current} of {total}",
    wizardBack: "Back",
    wizardNext: "Next",
    wizardEdit: "Edit",
    wizardLeaveConfirm: "You have an unsaved draft. Leave anyway?",
    wizardNeedTitle: "Enter a deal title to continue.",
    wizardNeedProduct: "Pick a catalog product to continue.",
    wizardNeedModel: "Enter a model number to continue.",
    wizardNeedPrice: "Enter a positive price to continue.",
    wizardNeedCurrency: "Choose a currency to continue.",
    recentActivity: "Recent activity",
    recentActivityEmpty: "No recent activity yet.",
    activityDeal: "Deal {ref}",
    activityWholesale: "Wholesale {ref}",
    maxQtyPerPiece: "Maximum quantity per piece is {n}",
    wsPickerSearch: "Search products",
    wsPickerAllCategories: "All",
    wsSelectedCount: "{n} selected",
    wsReviewSend: "Review & send",
    wsReviewTitle: "Review request",
    wsAddPiece: "Add",
    wsRemovePiece: "Remove",
    wsQtyFor: "Quantity for {name}",
    wsQtyIncrease: "Increase quantity",
    wsQtyDecrease: "Decrease quantity",
    dealTypeLabel: "Deal type",
    dealTitleLabel: "Subject / title",
    productLabel: "Catalog product",
    productPlaceholder: "Select product",
    nonCatalogNote:
      "Non-catalog proposals do not create or modify products/categories.",
    modelNumberLabel: "Model number",
    priceOptional: "Price (required)",
    currencyLabel: "Currency",
    currencyUsd: "US Dollar (USD)",
    currencySyp: "Syrian Pound (SYP)",
    quantityLabel: "Quantity",
    conditionsLabel: "Conditions / notes",
    initialMessageLabel: "Initial message",
    submitProposal: "Submit proposal",
    submitting: "Submitting…",
    dealPayTitle: "Pay via WhatsApp",
    dealPayBody:
      "Open WhatsApp to complete the transfer at the agreed price. After payment, wait for admin confirmation.",
    dealPayOpenWa: "Open WhatsApp to pay",
    dealPayUnavailable:
      "WhatsApp link is not ready yet — contact admin or try again later.",
    dealPayConfirmed: "Admin confirmed payment and completed the order.",
    wsHandoffTitle: "Complete your wholesale order via WhatsApp",
    wsHandoffBody:
      "Open WhatsApp and send the prepared confirmation message to the RARE OUD team to finalize payment and delivery details.",
    wsHandoffOpenWa: "Open WhatsApp to confirm",
    wsHandoffUnavailable:
      "WhatsApp link is not ready yet — contact admin or try again later.",
    brokeragePayTitle: "Pay via WhatsApp to continue the quality check",
    brokeragePayBody:
      "Open WhatsApp and complete the transfer. After admin confirmation, remaining brokerage stages unlock.",
    negCounterPriceLocked:
      "Price stays fixed after the trader’s proposal — counter adjusts quantity or notes only.",
    dealProduct: "Product",
    dealNonCatalog: "Non-catalog (no product link)",
    dealSnapshot: "Commercial snapshot",
    dealTotal: "Total",
    dealQtyShort: "qty",
    dealConditions: "Conditions / notes",
    dealHistory: "Negotiation history",
    dealTerms: "Terms",
    dealClosed: "This deal is {status}. Negotiation is closed.",
    dealWaitingBanner: "RARE OUD has responded — your reply is needed on this deal.",
    dealWaitingAdmin: "Waiting for a reply from RARE OUD.",
    dealRejected: "This deal was rejected.",
    dealRejectedWithReason: "This deal was rejected: {reason}",
    negTitle: "Negotiation response",
    negHint:
      "Structured negotiation — not chat. Choose continue, counter, accept, reject, or close.",
    negAction: "Action",
    negMessage: "Message",
    negRejectReason: "Reject reason (optional)",
    negRejectReasonHint: "Shown to the trader when provided",
    conflictWarningTitle:
      "Warning: other active catalog deals on this product",
    negPrice: "Proposed price",
    negCurrency: "Currency",
    negQty: "Quantity",
    negConditions: "Conditions / notes",
    negRecorded: "Negotiation entry recorded.",
    negSubmit: "Send reply",
    wsTitle: "Wholesale request",
    wsLead: "Choose pieces and quantities from RARE OUD stock.",
    wsMyRequests: "My wholesale requests",
    wsNewRequest: "New request",
    wsEmpty: "No wholesale requests yet",
    wsEmptyBody: "Choose pieces and quantities; admin will respond with a quote.",
    wsColReference: "Reference",
    wsColMode: "Mode",
    wsColStatus: "Status",
    wsColLines: "Lines",
    wsLinesCount: "{n} lines",
    wsDetailTitle: "Wholesale request",
    wsYourNotes: "Your notes",
    wsLines: "Lines (snapshots at submission)",
    wsQty: "Qty",
    wsProposed: "Your proposed price",
    wsQuoted: "Quoted unit price",
    wsRetailRef: "Catalog retail ref. (not wholesale pricing)",
    wsQuoteTitle: "Quotation",
    wsQuotedAt: "Provided",
    wsQuoteCurrency: "Quote currency",
    wsQuoteMessage: "Message from RARE OUD",
    wsQuoteLines: "Unit prices by line",
    wsQuoteBanner: "A quotation is ready — review it, then accept or decline.",
    wsHistory: "History",
    wsTraderResponse: "Your response to the quote",
    wsModeLabel: "Request mode",
    wsFormHint:
      "No wholesale list price is invented by the platform. Use “Request quote” unless you are proposing your own unit price. Catalog retail shown below is a reference only — not wholesale pricing. There is no minimum order quantity; the maximum per piece is {max}.",
    wsColProduct: "Product",
    wsColRetail: "Catalog retail (ref.)",
    wsColQty: "Qty",
    wsColUnitPrice: "Your unit price",
    wsColCurrency: "Currency",
    wsNoProducts: "No wholesale-eligible published products.",
    wsNotes: "Notes",
    wsSubmit: "Submit wholesale request",
    wsActions: "Actions",
    wsReviewQuote: "Review the quotation, then accept (fulfillment intent) or decline.",
    wsNoteOptional: "Note (optional)",
    wsAccept: "Accept quotation",
    wsDecline: "Decline",
    wsResponseRecorded: "Response recorded.",
    wsCancel: "Cancel request",
    wsCancelled: "Request cancelled.",
    wsNoActions: "No trader actions for this status.",
    profileTitle: "Profile",
    profileName: "Display name",
    profileEmail: "Email",
    profileCompany: "Company",
    profilePhone: "Phone",
    profileStatus: "Status",
    profileNote:
      "Profile changes are managed by RARE OUD admin. Update deal preferences below to help matching.",
    profileAppearanceDesc: "Choose light or dark appearance for this portal only.",
    profileLanguageCurrent: "Current language",
    profileLanguageSwitch: "Switch to",
    profileLinesLabel: "Lines",
    prefsTitle: "Deal preferences",
    prefsLead:
      "Tell admin which product types interest you — never shown to shoppers.",
    prefsCategories: "Interest categories",
    prefsCategoriesHint: "Select one or more launch categories.",
    prefsNotes: "Preference notes",
    prefsSave: "Save preferences",
    prefsSaved: "Preferences saved.",
    notifications: "Notifications",
    notificationsTitle: "Status center",
    notificationsLead:
      "Updates on your deals and wholesale requests — stay informed inside the portal.",
    notificationsEmpty: "No notifications yet",
    notificationsEmptyBody:
      "When admin responds on a deal or wholesale request, it will appear here.",
    notificationsMarkAll: "Mark all read",
    notificationsMarkRead: "Read",
    notificationsOpen: "Open",
    notificationsShowMore: "Show more",
    notificationsGroupedCount: "{n} updates",
    messagesTitle: "Messages",
    messagesLead: "One conversation with the team, on the platform or WhatsApp.",
    messagesEmpty: "No messages yet",
    messagesEmptyBody: "Start the conversation with the RARE OUD team below.",
    messagesPlaceholder: "Write your message…",
    messagesSend: "Send",
    messagesSending: "Sending…",
    messagesChannelWhatsapp: "via WhatsApp",
    messagesChannelPlatform: "via platform",
    messagesErrorEmpty: "Write a message first",
    messagesErrorTooLong: "Message exceeds the limit",
    messagesErrorRateLimited: "Too many messages this minute — wait a moment and try again",
    messagesErrorGeneric: "Couldn't send the message — try again",
    messagesWhatsappMediaUnavailable: "WhatsApp attachment (not available here)",
    offersTitle: "Public curated offers",
    offersLead: "Published RARE OUD presentations only — not trader storefronts.",

    offersEmpty: "No published offers yet.",
    offersBack: "Back to offers",
    offersRelatedProduct: "Related product",
    offersStartDeal: "Start a deal from this offer",
    confirmCancel: "Cancel",
    negConfirmAcceptTitle: "Accept this deal?",
    negConfirmAcceptBody:
      "Accepting locks the agreed price and opens WhatsApp payment — admin must confirm receipt to complete the order.",
    negConfirmCloseTitle: "Close this deal?",
    negConfirmCloseBody:
      "Closing ends negotiation without accepting. This cannot be undone here.",
    negConfirmRejectTitle: "Reject this deal?",
    negConfirmRejectBody:
      "Rejecting ends the deal. You can add a reason shown to the trader.",
    wsConfirmAcceptTitle: "Accept this quotation?",
    wsConfirmAcceptBody:
      "Accepting records fulfillment intent on the quoted prices.",
    wsConfirmDeclineTitle: "Decline this quotation?",
    wsConfirmDeclineBody:
      "Declining returns the request to review. Admin can send another quote or close the request.",
    wsConfirmCancelTitle: "Cancel this wholesale request?",
    wsConfirmCancelBody:
      "The request will be cancelled and cannot be edited afterwards.",
    actionErrorUnauthorized: "Your session has expired. Please sign in again.",
    actionErrorNotAllowed: "This action is not available for the current status.",
    actionErrorInvalid: "The form could not be sent. Check the fields and try again.",
    actionErrorGeneric: "Could not complete that action. Please try again.",
    actionError: {},
  },
  inbox: {
    title: "WhatsApp inbox",
    subtitle: "WhatsApp conversations",
    empty: "No conversations yet. They appear when real WhatsApp messages arrive.",
    backToList: "All conversations",
    lastMessage: "Last message",
    unread: "Unread",
    connection: "Connection",
    outboundDisabled: "Outbound disabled",
    outboundEnabled: "Outbound enabled",
    replyPlaceholder: "Type a text reply…",
    send: "Send",
    sending: "Sending…",
    inbound: "Inbound",
    outbound: "Outbound",
    statusPending: "Pending",
    statusSent: "Sent",
    statusFailed: "Failed",
    statusReceived: "Received",
    unsupported: "Attachment",
    sendFailed: "Not sent — retry",
    sendBlocked: "Cannot send while outbound is disabled.",
    sendSuccess: "Message queued for delivery.",
    notLinked: "No deal",
    healthDisconnected: "Disconnected",
    healthConnecting: "Connecting",
    healthConnected: "Connected",
    healthReconnecting: "Reconnecting",
    healthAuthRequired: "Authentication required",
    healthError: "Error",
    openConversation: "Open",
    noMessages: "No messages in this conversation.",
    refresh: "Refresh",
    statusSending: "Sending",
    businessContext: "Business context",
    linkType: "Record type",
    linkRecordId: "Record ID",
    linkSave: "Link",
    linkClear: "Remove link",
    linkChange: "Change link",
    linkedAs: "Linked as",
    linkHistory: "Link history",
    linkAuditSet: "Linked",
    linkAuditChange: "Link changed",
    linkAuditClear: "Link removed",
    linkConfirmHint: "Linking never changes the business record status.",
    openLinkedRecord: "Open admin record",
    typeRetail: "Retail request",
    typeDeal: "Deal proposal",
    typeWholesale: "Wholesale request",
    contextStatus: "Status",
    contextUpdated: "Last update",
    contextIdentity: "Identity",
    contextTitle: "Title",
    contextDealKind: "Deal kind",
    contextRequestMode: "Request mode",
    contextProduct: "Product",
    contextLines: "Lines",
    contextLatestNegotiation: "Latest negotiation",
    contextReference: "Reference / ID",
    linkErrorUnsupported: "Unsupported link type.",
    linkErrorNotFound: "Record not found.",
    linkErrorUnauthorized: "Unauthorized.",
    linkSuccess: "Conversation linked.",
    unlinkSuccess: "Link removed.",
    conversations: "Conversations",
    selectConversation: "Select a conversation",
    selectConversationHint:
      "Choose a conversation from the list to see messages and business context.",
    tabAll: "All",
    tabUnread: "Unread",
    tabLinked: "Linked",
    tabUnlinked: "Unlinked",
    searchPlaceholder: "Search by name or phone…",
    connected: "Connected",
    connecting: "Connecting…",
    disconnected: "Disconnected",
    authRequired: "Account linking required",
    error: "Connection error",
    sendingPaused: "WhatsApp sending is temporarily paused",
    platformFallbackNotice:
      "WhatsApp isn't connected — your message reaches the trader right away through platform messages (shown in their account).",
    rateLimited: "Sending limit reached, try again shortly",
    linkAccount: "Link account",
    reconnect: "Reconnect",
    nonText: "Attachment",
    retry: "Retry",
    statusDelivered: "Delivered",
    statusRead: "Read",
    channelPlatform: "via platform",
    channelWhatsApp: "via WhatsApp",
    composerWillUsePlatform: "Reply will send via platform (trader account)",
    composerNoChannel: "No reply channel right now",
    composerNoChannelPlaceholder: "Reply unavailable right now — use an internal note",
    composerNoChannelToast:
      "Reply not sent: WhatsApp is disconnected and this number has no platform account.",
    composerWillUseWhatsApp: "Reply will send via WhatsApp",
    mediaRequiresWhatsApp:
      "Media requires WhatsApp connected with outbound enabled — cannot send now.",
    linkedTraderChip: "Linked trader",
    phoneConflictChip: "Phone conflict",
    returnsChip: "Return",
    newMessages: "New messages ↓",
    linkRecord: "Link to record",
    unlinkConfirm: "Remove link?",
    pickRecord: "Pick a record",
    quickRepliesLabel: "Quick replies",
    quickReplyGreeting: "Hello — we're following up on your RARE OUD request.",
    quickReplyFollowUp: "Just checking in on your request — can you reply today?",
    quickReplyThanks: "Thanks for reaching out. We'll get back once we have details.",
    typeBrokerage: "Quality check",
    searchRecords: "Search by reference…",
    openContext: "Details",
    confirmLink: "Confirm link",
    confirmUnlink: "Confirm unlink",
    lengthNearLimit: "Near character limit",
    emptyThread: "No messages yet",
    pairingTitle: "Link WhatsApp account",
    pairingHint:
      "Enter the phone number with country code, then type the code shown here into WhatsApp on that phone: Linked devices → Link a device → Link with phone number.",
    pairingPhone: "Phone with country code (digits only)",
    pairingSubmit: "Request pairing code",
    pairingAwaiting: "Waiting for the code to be entered on the phone",
    pairingCodeLabel: "Pairing code",
    pairingQrOptional: "Also show QR code",
    pairingConnected: "Account linked and connected",
    pairingNotLinked: "No account linked",
    pairingError: "Could not link the account. Check the number and try again",
    pairingLogout: "Log out account",
    msgLocation: "Location",
    msgContact: "Contact",
    attachFile: "Attach file",
    attachCaption: "Caption (optional)",
    voiceRecord: "Voice note",
    voiceRecording: "Recording…",
    voiceStop: "Stop",
    voiceCancel: "Cancel",
    voiceDenied: "Microphone access was denied",
    crmParty: "Customer / trader record",
    crmSuggest: "Suggestions from phone number",
    crmSuggestSharedPhone:
      "This phone is shared by more than one trader — link manually via search; no direct button.",
    crmMergeConfirmTitle: "Confirm conversation merge",
    crmMergeConfirmBody:
      "{secondaryCount} extra conversation(s) will merge into the primary thread, moving {messageCount} message(s). Only a backup can undo this.",
    crmMergeConfirm: "Confirm",
    crmLinkCustomer: "Link as customer",
    crmLinkTrader: "Link as trader",
    crmClear: "Clear CRM link",
    crmNone: "No customer or trader record linked",
  },
  common: {
    language: "العربية",
    loading: "Loading…",
    save: "Save",
    cancel: "Cancel",
    edit: "Edit",
    create: "Create",
    menu: "Menu",
    close: "Close",
    email: "Email",
    password: "Password",
    signIn: "Sign in",
    errorTitle: "Something went wrong",
    errorBody:
      "Please try again. If it continues, contact us on WhatsApp.",
    errorRetry: "Try again",
    errorNotFound: "Page not found",
    errorForbidden: "This area isn't available for your account",
    errorSession: "Your session has expired. Please sign in again.",
    errorOffline: "You're offline",
    backOnline: "You're back online",
    toastDismiss: "Dismiss notification",
    skipLink: "Skip to content",
    themeLight: "Light",
    themeDark: "Dark",
    themeGroup: "Appearance",
    navLabelAdmin: "Admin",
    navLabelTrader: "Trader",
    goToPortal: "Go to your portal",
    signOut: "Sign out",
    navOps: "Operations",
    navCatalog: "Catalog",
    navPeople: "People",
    navSystem: "System",
    adminBrandSub: "Admin panel",
    switchOn: "On",
    switchOff: "Off",
    paginationPrevious: "Previous",
    paginationNext: "Next",
    paginationPageOf: "Page {page} of {pages}",
    timelineLabel: "Activity timeline",
    greetingMorning: "Good morning",
    greetingAfternoon: "Good afternoon",
    greetingEvening: "Good evening",
    greetingNamed: "{greeting}, {name}",
  },
  contact: {
    title: "Contact us",
    lead: "For a piece inquiry or commercial request, message the RARE OUD team on WhatsApp.",
    whatsapp: "Message us on WhatsApp",
    hours: "We reply during business hours — Sunday to Thursday.",
    location: "Syria · International shipping by arrangement.",
    missingNumber: "WhatsApp contact is unavailable for a moment. Please try again shortly.",
  },
  privacy: {
    title: "Privacy policy",
    updated: "Last updated: October 2026",
    body:
      "We collect only what we need to complete your request, and we never sell it or share it for advertising.",
    tocLabel: "On this page",
    placeholderBanner:
      "",
    s1Title: "What we collect",
    s1Body:
      "Your name, contact number, shipping details and the pieces you request. We never ask for card details.",
    s2Title: "How we use it",
    s2Body:
      "To confirm and ship your request and to talk with you about it on WhatsApp or by phone — nothing else.",
    s3Title: "Cookies and contact",
    s3Body:
      "Only essential cookies: your language, and the sign-in session for traders and the administration. No advertising trackers.",
  },
  terms: {
    title: "Terms of use",
    fallbackBody: "These terms apply to browsing the site and sending requests. For any question about them, message us on WhatsApp.",
  },
  auth: {
    adminTitle: "Admin sign in",
    traderTitle: "Trader sign in",
    traderHint: "Accounts are provisioned by RARE OUD admin. No public registration.",
    roleAdmin: "Admin",
    roleTrader: "Trader",
    tagline: "Rare oud instruments — handcrafted",
    headline: "The echo of craft, kept precisely",
    adminSubtitle:
      "Full access to retail, deals, wholesale, brokerage, and the WhatsApp inbox",
    traderSubtitle:
      "Propose deals, request wholesale, and ask us to broker a piece you've found",
    capsLockOn: "Caps Lock is on",
    rateLimitFooter:
      "Repeated sign-in attempts are paused temporarily to protect your account",
    forgotPassword: "Forgot password?",
    forgotTitle: "Recover access",
    forgotSubtitle:
      "Admin and trader accounts are managed by the RARE OUD team — there is no self-serve email reset. Contact us on WhatsApp for a secure reset.",
    forgotWhatsApp: "Contact via WhatsApp",
    forgotWhatsAppMessage:
      "Hello — I need help recovering access to my RARE OUD account.",
    backToSignIn: "Back to sign in",
    loginError: "Email or password is incorrect.",
    loginLocked: "Too many attempts. Wait a moment and try again.",
    totpLabel: "2FA or recovery code",
    totpRequired: "Enter your authenticator or recovery code.",
    totpInvalid: "That verification code is not valid.",
    totpEnrollRequired: "Turn on two-factor authentication in security settings before signing in.",
    accountDisabled: "This account is disabled. Contact technical support.",
    totpEnrollButton: "Start 2FA enrollment",
    totpResetButton: "Reset two-factor authentication",
    totpDisableButton: "Turn off two-factor authentication",
    totpDisableDone:
      "Two-factor authentication is off for this account. You can enroll again anytime.",
    totpCancelEnroll: "Cancel",
    totpEnrollHint:
      "Each admin/support account has its own authenticator secret. Scan with Google Authenticator, then enter the 6-digit code. Remove any old RARE OUD entry for this email first.",
    showPassword: "Show",
    hidePassword: "Hide",
    sessionInvalidatedNotice:
      "Your password was changed on another device. Please sign in again.",
    profileTitle: "My account",
    profileSubtitle: "Your personal details and security settings for this account.",
    appearanceLead: "Choose dark or light for the admin interface on this device.",
    profileTab: "Profile",
    securityTab: "Security",
    profileName: "Name",
    profileEmail: "Email",
    profileRole: "Role",
    profileRoleAdmin: "Admin",
    profileSecurityNote:
      "Changing your password automatically signs you out of other devices.",
    profileOpenSecurity: "Manage password and two-factor authentication",
    sessionsTab: "Sessions",
    activeSessions: "Active sessions",
    activeSessionsDesc:
      "We do not store a detailed device list. You can end sign-in sessions on other devices here; your current session stays active.",
    currentSession: "This session",
    signOutOthers: "Sign out other devices",
    signOutOthersTitle: "Sign out of all other sessions?",
    signOutOthersDesc:
      "Every other device will need to sign in again. This current session stays connected.",
    signedOutOthers: "Other devices have been signed out.",
    avatarUnavailable:
      "Profile photo upload is not available yet — it needs a storage field in the database.",
  },
  forcePasswordChange: {
    title: "Set a new password",
    subtitle: "This is a one-time step",
    explanation:
      "An admin reset your account's password. For security reasons, admins can never see your actual password — you need to choose a new one now before continuing.",
    currentPassword: "Current temporary password",
    newPassword: "New password",
    confirmPassword: "Confirm password",
    mismatch: "Passwords don't match",
    submit: "Set password and continue",
    strengthLabel: "Password strength",
    strengthWeak: "Weak",
    strengthFair: "Fair",
    strengthGood: "Good",
    strengthStrong: "Strong",
    strengthVeryStrong: "Very strong",
    ruleLength: "At least 10 characters",
    ruleLetterDigit: "At least one letter and one digit",
    ruleNotTemp: "Different from the temporary password",
    ruleNotEmail: "Different from your email",
    errorCurrentWrong: "The current password is incorrect.",
    errorWeak:
      "Password is too weak: use at least 10 characters with a letter and a digit.",
    errorSameAsTemp: "You can't reuse the temporary password.",
    errorSameAsEmail: "Your password can't be your email address.",
    success: "Password set. We signed you out of other devices.",
    signOut: "Sign out",
    showPassword: "Show",
    hidePassword: "Hide",
  },
  changePassword: {
    sectionTitle: "Change password",
    sectionLead: "Use a strong password unique to this account.",
    currentPassword: "Current password",
    submit: "Update password",
    success: "Password updated.",
  },
  seo: {
    catalogDescription:
      "Browse the published RARE OUD collection — pieces chosen with care, ready to add to your request list and send to the team on WhatsApp.",
    productFallbackDescription:
      "A piece from the published RARE OUD collection. View the details and add it to your request list.",
    privacyDescription:
      "How RARE OUD collects the contact details needed to prepare your request, and how they are used.",
  },
};

const dictionaries: Record<Locale, Dict> = { ar, en };

export type Dictionary = Dict;

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale];
}
