export type LanguageCode = "EN" | "TA" | "HI";

export interface UIStrings {
  appName: string;
  tamilMark: string;
  newChat: string;
  personal: string;
  shop: string;
  navAssistant: string;
  navLedger: string;
  navGoals: string;
  navUdhaar: string;
  navSafePaths: string;
  recentSection: string;
  insightsToggle: string;
  greetingMorning: string;
  greetingAfternoon: string;
  greetingEvening: string;
  aiPill: string;
  pulseSafeToSave: string;
  pulsePendingUdhaar: string;
  pulseSavingsRate: string;
  safeToSaveToday: string;
  verified: string;
  availableCash: string;
  committedOutflows: string;
  operatingBuffer: string;
  safeSurplus: string;
  shortfallLabel: string;
  exploreSafePaths: string;
  cashflowPulse: string;
  inflow: string;
  outflow: string;
  savingsRateSuffix: string;
  actionableTitle: string;
  emergencyFund: string;
  restockReserve: string;
  remainingLabel: string;
  spendingLeak: string;
  ifHalvedPerYear: string;
  pendingUdhaar: string;
  remind: string;
  overdueDays: (days: number) => string;
  composerPlaceholder: string;
  composerCaption: string;
  uploadTitle: string;
  voiceTitle: string;
  sendTitle: string;
  approveAndSave: string;
  dismiss: string;
  copied: string;
  copySummary: string;
  copyReply: string;
  regenerateReply: string;
  retryLabel: string;
  deleteChat: string;
  backToAssistant: string;
  thinkingLabel: string;
  readAloudNote: string;
  readAloudStop: string;
  upiLabel: string;
  upiPlaceholder: string;
  draftReminderBtn: string;
  dueInDays: (days: number) => string;
  upcomingOutflowsTitle: string;
  ledgerSubtitle: string;
  ledgerColDate: string;
  ledgerColPayee: string;
  ledgerColCategory: string;
  ledgerColType: string;
  ledgerColTag: string;
  ledgerColAmount: string;
  ledgerColAction: string;
  ledgerEditHint: string;
  ledgerDeleteTitle: string;
  starters: {
    safeTitle: string;
    safeDesc: string;
    safePrompt: string;
    leakTitle: string;
    leakDesc: string;
    leakPrompt: string;
    udhaarTitle: string;
    udhaarDesc: string;
    udhaarPrompt: string;
    uploadTitle: string;
    uploadDesc: string;
    uploadPrompt: string;
  };
  noKeyTitle: string;
  noKeyBody: string;
  thinking: string;
  uploadModal: {
    title: string;
    subtitle: string;
    dropTitle: string;
    dropHint: string;
    loadSample: string;
    encryptedNote: string;
    stepReading: string;
    stepMath: string;
    stepPrism: string;
    reconciledOk: string;
    reconciledDiff: string;
    duplicatesRemoved: (n: number) => string;
    ownTransfersExcluded: (n: number) => string;
    unknownTitle: string;
    unknownHint: string;
    rowsPreviewTitle: (n: number) => string;
    cancel: string;
    approveImport: string;
    importing: string;
    tryAnother: string;
    openingLabel: string;
    inLabel: string;
    outLabel: string;
    closingLabel: string;
  };
  voice: {
    recordingLabel: string;
    stopAndSend: string;
    transcribing: string;
    micDeniedHint: string;
    waitingApproval: string;
    approvedBadge: string;
    cancelledBadge: string;
    edit: string;
    doneEdit: string;
    cancel: string;
  };
  reminder: {
    title: string;
    toneLabel: string;
    toneGentle: string;
    toneFirm: string;
    messageLabel: string;
    upiSectionTitle: string;
    addUpiHint: string;
    neverAutoSent: string;
    downloadQr: string;
    copyMessage: string;
    openWhatsApp: string;
    quietHoursWarning: string;
    cooldownWarning: string;
  };
  safePaths: {
    title: string;
    subtitle: string;
    sebiBanner: string;
    bestForLabel: string;
    liquidityLabel: string;
    watchOutLabel: string;
    savingsTitle: string;
    savingsBestFor: string;
    savingsLiquidity: string;
    savingsRisk: string;
    fdTitle: string;
    fdBestFor: string;
    fdLiquidity: string;
    fdRisk: string;
    postTitle: string;
    postBestFor: string;
    postLiquidity: string;
    postRisk: string;
    goldTitle: string;
    goldBestFor: string;
    goldLiquidity: string;
    goldRisk: string;
    dangersTitle: string;
    dangersSubtitle: string;
    dangerItems: string[];
  };
  settings: {
    title: string;
    languageLabel: string;
    defaultWorkspaceLabel: string;
    upiLabel: string;
    resetTitle: string;
    resetDesc: string;
    resetButton: string;
    close: string;
  };
}

export const I18N: Record<LanguageCode, UIStrings> = {
  EN: {
    appName: "Undiyal",
    tamilMark: "உண்டியல்",
    newChat: "New Chat",
    personal: "Personal",
    shop: "Shop",
    navAssistant: "Assistant",
    navLedger: "Ledger",
    navGoals: "Goals & Bills",
    navUdhaar: "Udhaar Book",
    navSafePaths: "Safe Paths",
    recentSection: "Recent",
    insightsToggle: "Summary",
    greetingMorning: "Good morning, Ramesh.",
    greetingAfternoon: "Good afternoon, Ramesh.",
    greetingEvening: "Good evening, Ramesh.",
    aiPill: "Undiyal AI · Verified Math",
    pulseSafeToSave: "Safe to Save",
    pulsePendingUdhaar: "Udhaar (To Collect)",
    pulseSavingsRate: "Saved",
    safeToSaveToday: "Safe to Save Today",
    verified: "Verified",
    availableCash: "Available Cash",
    committedOutflows: "Fixed Bills & EMIs",
    operatingBuffer: "Safety Cushion",
    safeSurplus: "Safe to Keep",
    shortfallLabel: "Short by",
    exploreSafePaths: "Explore Safe Paths",
    cashflowPulse: "Money In vs Out",
    inflow: "Money In",
    outflow: "Money Out",
    savingsRateSuffix: "saved",
    actionableTitle: "Savings & Udhaar",
    emergencyFund: "Emergency Fund",
    restockReserve: "Restock Reserve",
    remainingLabel: "left",
    spendingLeak: "Extra Spending",
    ifHalvedPerYear: "/yr if halved",
    pendingUdhaar: "Udhaar (To Collect)",
    remind: "Remind",
    overdueDays: (days) => `${days}d overdue`,
    composerPlaceholder:
      "Ask about safe-to-save, spending leaks, bills, or draft an udhaar reminder…",
    composerCaption:
      "Powered by Sarvam AI · Math verified by code · Nothing saved without your approval",
    uploadTitle: "Upload CSV / PDF statement",
    voiceTitle: "Record voice entry (max 30s)",
    sendTitle: "Send message",
    approveAndSave: "Approve & Save",
    dismiss: "Dismiss",
    copied: "Copied",
    copySummary: "Copy summary",
    copyReply: "Copy reply",
    regenerateReply: "Regenerate reply",
    retryLabel: "Retry",
    deleteChat: "Delete chat",
    backToAssistant: "Back to Assistant",
    thinkingLabel: "Undiyal AI is thinking…",
    readAloudNote: "Read aloud with Sarvam Bulbul",
    readAloudStop: "Stop audio",
    upiLabel: "Your UPI ID (saved locally for reminder QR)",
    upiPlaceholder: "example: rameshkirana@okaxis",
    draftReminderBtn: "Draft Reminder & UPI QR",
    dueInDays: (days) => `Due in ${days} days`,
    upcomingOutflowsTitle: "Upcoming 14-day Fixed Bills & EMIs",
    ledgerSubtitle: "Integer-paise entries · Click tag or category to edit",
    ledgerColDate: "Date",
    ledgerColPayee: "Payee",
    ledgerColCategory: "Category",
    ledgerColType: "Type",
    ledgerColTag: "Workspace",
    ledgerColAmount: "Amount",
    ledgerColAction: "Delete",
    ledgerEditHint: "Click workspace tag to move between Personal & Shop",
    ledgerDeleteTitle: "Reverse / delete entry",
    starters: {
      safeTitle: "How much can I safely save?",
      safeDesc: "Verify cash after fixed bills & safety cushion",
      safePrompt: "Break down my Safe to Save Today and explain my Safety Cushion clearly.",
      leakTitle: "Audit my spending leaks",
      leakDesc: "Spot spikes >= 25% and see 1-year savings impact",
      leakPrompt: "Which non-essential categories are leaking money this month?",
      udhaarTitle: "Draft an udhaar reminder",
      udhaarDesc: "Send a polite nudge to Suresh for ₹3,250",
      udhaarPrompt: "Draft a polite, respectful reminder message to Suresh for his overdue ₹3,250 udhaar.",
      uploadTitle: "Upload bank statement",
      uploadDesc: "Reconcile opening & closing balances in paise",
      uploadPrompt: "How does Undiyal verify and deduplicate my bank statement CSV or PDF?",
    },
    noKeyTitle: "Sarvam AI key not configured yet",
    noKeyBody:
      "Add SARVAM_API_KEY in .env.local for live sarvam-105b-conversations replies. Your deterministic integer-paise summary below is fully live.",
    thinking: "Checking with Sarvam AI…",
    uploadModal: {
      title: "Import Bank or UPI Statement",
      subtitle: "Preview, verify exact math, and tag payees before anything is saved.",
      dropTitle: "Drop your .csv or unlocked .pdf here",
      dropHint: "or click to browse files from your computer",
      loadSample: "Load Sample Statement (Ramesh CSV)",
      encryptedNote: "Unencrypted PDFs & CSVs only. Password-protected PDFs are rejected safely.",
      stepReading: "1. Reading file",
      stepMath: "2. Verifying math",
      stepPrism: "3. Categorizing payees",
      reconciledOk: "Opening + In − Out = Closing",
      reconciledDiff: "difference — review rows",
      duplicatesRemoved: (n) => `${n} duplicate${n === 1 ? "" : "s"} removed`,
      ownTransfersExcluded: (n) => `${n} own-transfer${n === 1 ? "" : "s"} excluded`,
      unknownTitle: "Tag unknown payees",
      unknownHint: "We'll remember this next time",
      rowsPreviewTitle: (n) => `${n} unique transactions ready to import`,
      cancel: "Cancel",
      approveImport: "Approve & Import",
      importing: "Importing…",
      tryAnother: "Upload another file",
      openingLabel: "Opening",
      inLabel: "In",
      outLabel: "Out",
      closingLabel: "Closing",
    },
    voice: {
      recordingLabel: "Recording",
      stopAndSend: "Stop & Send",
      transcribing: "Listening & transcribing with Saaras…",
      micDeniedHint: "Allow microphone access or type your entry below.",
      waitingApproval: "Waiting for your approval — not saved yet",
      approvedBadge: "Approved & Saved ✓",
      cancelledBadge: "Cancelled (Not Saved)",
      edit: "Edit",
      doneEdit: "Done",
      cancel: "Cancel",
    },
    reminder: {
      title: "Polite Udhaar Reminder & UPI QR",
      toneLabel: "Message tone",
      toneGentle: "Gentle",
      toneFirm: "Firm",
      messageLabel: "Editable message",
      upiSectionTitle: "Payer-initiated UPI QR (NPCI standard)",
      addUpiHint: "Add your UPI ID to generate QR",
      neverAutoSent: "Never auto-sent. Opens WhatsApp for you to review & press Send.",
      downloadQr: "Download QR",
      copyMessage: "Copy Message",
      openWhatsApp: "Open WhatsApp to Send",
      quietHoursWarning: "Quiet hours (outside 8:00 AM – 7:00 PM IST). Consider sending in the morning.",
      cooldownWarning: "You already reminded this person within the last 72 hours.",
    },
    safePaths: {
      title: "Safe Paths & Dangers",
      subtitle: "General Indian savings categories to park surplus money wisely.",
      sebiBanner:
        "Educational overview only — Undiyal is not SEBI-registered and does not recommend specific stocks or mutual funds.",
      bestForLabel: "Best for",
      liquidityLabel: "Liquidity",
      watchOutLabel: "Watch out for",
      savingsTitle: "Separate Bank Savings A/c",
      savingsBestFor: "Emergency fund & shop working capital",
      savingsLiquidity: "Instant liquidity (24×7 access)",
      savingsRisk: "Low interest and risk of accidental UPI spending",
      fdTitle: "Bank RD / FD (DICGC-insured up to ₹5L)",
      fdBestFor: "6–36 month goals (school fees, festival stock)",
      fdLiquidity: "Moderate (withdrawal allowed with small penalty)",
      fdRisk: "Premature penalty or locking up cash needed for shop restock",
      postTitle: "Post Office Schemes (RD / MIS / PPF)",
      postBestFor: "Long-term household savings discipline",
      postLiquidity: "Low to moderate depending on scheme tenure",
      postRisk: "Long lock-in (e.g., 15-year PPF maturity period)",
      goldTitle: "Gold (Physical / Digital)",
      goldBestFor: "Long-term inflation hedge for families",
      goldLiquidity: "High (easy to pledge or sell in emergencies)",
      goldRisk: "8–15% making charges + 3% GST + market price swings",
      dangersTitle: "Red-Flag Dangers to Avoid",
      dangersSubtitle: "Protect hard-earned savings from high-risk traps.",
      dangerItems: [
        "Unregulated local chit funds with no legal registration or receipts.",
        "'Guaranteed 2x return' schemes, WhatsApp tip groups, or referral chains.",
        "High-interest instant loan apps that charge hidden weekly penalties.",
        "Mixing shop udhaar receivables with fixed personal EMIs or rent money.",
      ],
    },
    settings: {
      title: "Settings",
      languageLabel: "Language",
      defaultWorkspaceLabel: "Default Workspace",
      upiLabel: "Your UPI ID",
      resetTitle: "Reset Demo Data (Ramesh)",
      resetDesc: "Clears saved chat threads and local ledger edits back to the clean synthetic seed.",
      resetButton: "Reset Demo Data",
      close: "Done",
    },
  },
  TA: {
    appName: "Undiyal",
    tamilMark: "உண்டியல்",
    newChat: "புதிய உரையாடல்",
    personal: "தனிப்பட்டது",
    shop: "கடை",
    navAssistant: "உதவியாளர்",
    navLedger: "கணக்குப் புத்தகம்",
    navGoals: "இலக்குகள் & பில்கள்",
    navUdhaar: "கடன் பதிவேடு",
    navSafePaths: "பாதுகாப்பான வழிகள்",
    recentSection: "சமீபத்தியவை",
    insightsToggle: "சுருக்கம்",
    greetingMorning: "காலை வணக்கம், ரமேஷ்.",
    greetingAfternoon: "மதிய வணக்கம், ரமேஷ்.",
    greetingEvening: "மாலை வணக்கம், ரமேஷ்.",
    aiPill: "Undiyal AI · சரிபார்க்கப்பட்ட கணக்கு",
    pulseSafeToSave: "சேமிக்க பாதுகாப்பானது",
    pulsePendingUdhaar: "வர வேண்டிய கடன்",
    pulseSavingsRate: "சேமிப்பு விகிதம்",
    safeToSaveToday: "இன்று சேமிக்க பாதுகாப்பானது",
    verified: "சரிபார்க்கப்பட்டது",
    availableCash: "கையிருப்பு பணம்",
    committedOutflows: "உறுதியான செலவுகள்",
    operatingBuffer: "பாதுகாப்பு இருப்பு",
    safeSurplus: "பாதுகாப்பான உபரி",
    shortfallLabel: "பற்றாக்குறை",
    exploreSafePaths: "பாதுகாப்பான வழிகளைப் பார்",
    cashflowPulse: "7-நாள் பணப்புழக்கம்",
    inflow: "வரவு",
    outflow: "செலவு",
    savingsRateSuffix: "சேமிப்பு விகிதம்",
    actionableTitle: "சேமிப்பு & கடன்",
    emergencyFund: "அவசர நிதி",
    restockReserve: "சரக்கு இருப்பு நிதி",
    remainingLabel: "மீதம்",
    spendingLeak: "செலவு கசிவு",
    ifHalvedPerYear: "/ஆண்டு பாதியாக்கினால்",
    pendingUdhaar: "வர வேண்டிய கடன்",
    remind: "நினைவூட்டு",
    overdueDays: (days) => `${days} நாள் தாமதம்`,
    composerPlaceholder:
      "சேமிப்பு, செலவு கசிவுகள், பில்கள் அல்லது கடன் நினைவூட்டல் பற்றி கேளுங்கள்…",
    composerCaption:
      "Sarvam AI மூலம் இயங்குகிறது · குறியீட்டால் சரிபார்க்கப்பட்ட கணக்கு · உங்கள் ஒப்புதல் இன்றி எதுவும் சேமிக்கப்படாது",
    uploadTitle: "CSV / PDF அறிக்கை பதிவேற்றவும்",
    voiceTitle: "குரலில் பதிவு செய்க (அதிகம் 30 விநாடி)",
    sendTitle: "அனுப்பவும்",
    approveAndSave: "ஒப்புதல் & சேமி",
    dismiss: "மூடு",
    copied: "நகலெடுக்கப்பட்டது",
    copySummary: "சுருக்கத்தை நகலெடு",
    copyReply: "பதிலை நகலெடு",
    regenerateReply: "மீண்டும் உருவாக்கு",
    retryLabel: "மீண்டும் முயற்சி",
    deleteChat: "உரையாடலை நீக்கு",
    backToAssistant: "உதவியாளருக்குத் திரும்பு",
    thinkingLabel: "Undiyal AI சிந்திக்கிறது…",
    readAloudNote: "Sarvam Bulbul மூலம் கேட்கவும்",
    readAloudStop: "ஒலியை நிறுத்து",
    upiLabel: "உங்கள் UPI ID (QR நினைவூட்டலுக்கு)",
    upiPlaceholder: "உதாரணம்: rameshkirana@okaxis",
    draftReminderBtn: "நினைவூட்டல் & UPI QR",
    dueInDays: (days) => `${days} நாட்களில் செலுத்த வேண்டும்`,
    upcomingOutflowsTitle: "அடுத்த 14 நாள் உறுதியான செலவுகள்",
    ledgerSubtitle: "பைசா துல்லிய பதிவுகள் · வகை அல்லது பணியிடத்தைத் திருத்தலாம்",
    ledgerColDate: "தேதி",
    ledgerColPayee: "பெயர்",
    ledgerColCategory: "வகை",
    ledgerColType: "விதம்",
    ledgerColTag: "பணியிடம்",
    ledgerColAmount: "தொகை",
    ledgerColAction: "நீக்கு",
    ledgerEditHint: "தனிப்பட்டது ↔ கடை என மாற்ற தட்டவும்",
    ledgerDeleteTitle: "பதிவை நீக்கு",
    starters: {
      safeTitle: "இன்று எவ்வளவு சேமிக்கலாம்?",
      safeDesc: "14 நாள் பில்கள் மற்றும் இருப்பிற்கு பின் பாதுகாப்பான தொகை",
      safePrompt: "இன்று சேமிக்க பாதுகாப்பான தொகையை தமிழில் சுருக்கமாக விளக்குங்கள்.",
      leakTitle: "செலவு கசிவுகளை ஆய்வு செய்",
      leakDesc: "25% அதிகமான செலவுகள் மற்றும் ஆண்டு சேமிப்பு",
      leakPrompt: "இந்த மாதம் எந்த செலவுகள் அதிகமாகியுள்ளன என்பதை சுருக்கமாக சொல்லுங்கள்.",
      udhaarTitle: "கடன் நினைவூட்டல் வரைவு",
      udhaarDesc: "சுரேஷிடம் ₹3,250 கேட்க மரியாதையான செய்தி",
      udhaarPrompt: "சுரேஷிடம் ₹3,250 கடனை நினைவூட்டும் மரியாதையான செய்தியை தமிழில் எழுதுங்கள்.",
      uploadTitle: "வங்கி அறிக்கை பதிவேற்று",
      uploadDesc: "துல்லியமான வரவு-செலவு சரிபார்ப்பு மற்றும் நகல் நீக்கம்",
      uploadPrompt: "Undiyal வங்கி அறிக்கையை எவ்வாறு சரிபார்க்கிறது?",
    },
    noKeyTitle: "Sarvam AI விசை அமைக்கப்படவில்லை",
    noKeyBody:
      "நேரடி பதில்களுக்கு .env.local கோப்பில் SARVAM_API_KEY சேர்க்கவும். கணக்கு சுருக்கம் முழுமையாக இயங்குகிறது.",
    thinking: "Sarvam AI உடன் சரிபார்க்கப்படுகிறது…",
    uploadModal: {
      title: "வங்கி / UPI அறிக்கை இறக்குமதி",
      subtitle: "சேமிக்கும் முன் கணக்கை சரிபார்த்து புதிய பெயர்களை வகைப்படுத்தவும்.",
      dropTitle: ".csv அல்லது பூட்டப்படாத .pdf கோப்பை இங்கே விடவும்",
      dropHint: "அல்லது கணினியிலிருந்து தேர்வு செய்ய கிளிக் செய்க",
      loadSample: "மாதிரி அறிக்கையை ஏற்றுக (Ramesh CSV)",
      encryptedNote: "பூட்டப்படாத PDF & CSV மட்டுமே. கடவுச்சொல் PDF ஏற்கப்படாது.",
      stepReading: "1. கோப்பு படிக்கப்படுகிறது",
      stepMath: "2. கணக்கு சரிபார்க்கப்படுகிறது",
      stepPrism: "3. செலவுகள் வகைப்படுத்தப்படுகின்றன",
      reconciledOk: "தொடக்கம் + வரவு − செலவு = முடிவு",
      reconciledDiff: "வேறுபாடு — வரிசைகளை சரிபார்க்கவும்",
      duplicatesRemoved: (n) => `${n} நகல் நீக்கப்பட்டது`,
      ownTransfersExcluded: (n) => `${n} சொந்த பரிமாற்றம் தவிர்க்கப்பட்டது`,
      unknownTitle: "தெரியாத பெயர்களைக் குறிக்கவும்",
      unknownHint: "அடுத்த முறை இதை நினைவில் வைத்திருப்போம்",
      rowsPreviewTitle: (n) => `${n} தனிப்பட்ட பரிவர்த்தனைகள் இறக்குமதிக்குத் தயார்`,
      cancel: "ரத்து",
      approveImport: "ஒப்புதல் & இறக்குமதி",
      importing: "இறக்குமதியாகிறது…",
      tryAnother: "வேறு கோப்பை பதிவேற்றுக",
      openingLabel: "தொடக்கம்",
      inLabel: "வரவு",
      outLabel: "செலவு",
      closingLabel: "முடிவு",
    },
    voice: {
      recordingLabel: "பதிவு செய்கிறது",
      stopAndSend: "நிறுத்தி அனுப்பு",
      transcribing: "Saaras மூலம் கேட்கிறது…",
      micDeniedHint: "மைக்ரோஃபோன் அனுமதியை வழங்கவும் அல்லது கீழே தட்டச்சு செய்யவும்.",
      waitingApproval: "உங்கள் ஒப்புதலுக்கு காத்திருக்கிறது — இன்னும் சேமிக்கப்படவில்லை",
      approvedBadge: "ஒப்புதல் & சேமிக்கப்பட்டது ✓",
      cancelledBadge: "ரத்து செய்யப்பட்டது (சேமிக்கப்படவில்லை)",
      edit: "திருத்து",
      doneEdit: "முடிந்தது",
      cancel: "ரத்து",
    },
    reminder: {
      title: "மரியாதையான கடன் நினைவூட்டல் & UPI QR",
      toneLabel: "செய்தியின் தொனி",
      toneGentle: "மென்மையானது",
      toneFirm: "உறுதியானது",
      messageLabel: "திருத்தக்கூடிய செய்தி",
      upiSectionTitle: "UPI QR குறியீடு (NPCI தரம்)",
      addUpiHint: "QR உருவாக்க UPI ID சேர்க்கவும்",
      neverAutoSent: "தானாக அனுப்பப்படாது. WhatsApp இல் பார்த்து நீங்களே அனுப்பவும்.",
      downloadQr: "QR பதிவிறக்கு",
      copyMessage: "செய்தியை நகலெடு",
      openWhatsApp: "WhatsApp இல் அனுப்பு",
      quietHoursWarning: "அமைதி நேரம் (காலை 8 – மாலை 7 IST வெளியே). காலையில் அனுப்புவது நல்லது.",
      cooldownWarning: "கடந்த 72 மணி நேரத்திற்குள் ஏற்கனவே நினைவூட்டியுள்ளீர்கள்.",
    },
    safePaths: {
      title: "பாதுகாப்பான வழிகள் & அபாயங்கள்",
      subtitle: "உபரி பணத்தை பாதுகாப்பாக வைக்க பொதுவான இந்திய சேமிப்பு வழிகள்.",
      sebiBanner:
        "கல்வித் தகவல் மட்டுமே — Undiyal SEBI பதிவு பெற்றது அல்ல; குறிப்பிட்ட பங்குகள் அல்லது மியூச்சுவல் ஃபண்டுகளைப் பரிந்துரைக்காது.",
      bestForLabel: "சிறந்தது",
      liquidityLabel: "பணப்புழக்கம்",
      watchOutLabel: "கவனிக்க வேண்டியது",
      savingsTitle: "தனி வங்கி சேமிப்புக் கணக்கு",
      savingsBestFor: "அவசர நிதி & கடை நடப்பு மூலதனம்",
      savingsLiquidity: "உடனடி பணம் எடுக்கும் வசதி (24×7)",
      savingsRisk: "குறைந்த வட்டி & தவறான UPI செலவு வாய்ப்பு",
      fdTitle: "வங்கி RD / FD (₹5L வரை DICGC காப்பீடு)",
      fdBestFor: "6–36 மாத இலக்குகள் (பள்ளி கட்டணம், பண்டிகை சரக்கு)",
      fdLiquidity: "நடுத்தரம் (சிறு அபராதத்துடன் எடுக்கலாம்)",
      fdRisk: "முன்கூட்டியே எடுத்தால் அபராதம் / கடை பணம் முடங்கலாம்",
      postTitle: "அஞ்சலகத் திட்டங்கள் (RD / MIS / PPF)",
      postBestFor: "நீண்ட கால குடும்ப சேமிப்பு ஒழுக்கம்",
      postLiquidity: "திட்டத்தைப் பொறுத்து குறைவு/நடுத்தரம்",
      postRisk: "நீண்ட காலம் முடக்கம் (எ.கா. PPF 15 ஆண்டுகள்)",
      goldTitle: "தங்கம் (நேரடி / டிஜிட்டல்)",
      goldBestFor: "குடும்பத்திற்கான நீண்ட கால பாதுகாப்பு",
      goldLiquidity: "அதிகம் (அவசரத்தில் விற்க/அடமானம் வைக்க எளிது)",
      goldRisk: "8–15% செய்கூலி + 3% GST + விலை ஏற்ற இறக்கம்",
      dangersTitle: "தவிர்க்க வேண்டிய அபாயங்கள்",
      dangersSubtitle: "கஷ்டப்பட்டு சேமித்த பணத்தைப் பாதுகாத்துக்கொள்ளுங்கள்.",
      dangerItems: [
        "பதிவு செய்யப்படாத உள்ளூர் சீட்டு நிதிகள் மற்றும் ரசீது இல்லாத பரிவர்த்தனைகள்.",
        "'இரட்டிப்பு லாபம் உறுதி' திட்டங்கள் மற்றும் WhatsApp குழு ஆலோசனைகள்.",
        "மறைமுக அபராதம் விதிக்கும் அதிக வட்டி உடனடி கடன் செயலிகள்.",
        "கடை கடன் வரவை வீட்டு EMI அல்லது வாடகைப் பணத்துடன் கலத்தல்.",
      ],
    },
    settings: {
      title: "அமைப்புகள்",
      languageLabel: "மொழி",
      defaultWorkspaceLabel: "இயல்புநிலை பணியிடம்",
      upiLabel: "உங்கள் UPI ID",
      resetTitle: "மாதிரி தரவை மீட்டமை (ரமேஷ்)",
      resetDesc: "சேமித்த உரையாடல்கள் மற்றும் உள்ளூர் மாற்றங்களை நீக்கி தொடக்க நிலைக்கு மாற்றும்.",
      resetButton: "தரவை மீட்டமை",
      close: "முடிந்தது",
    },
  },
  HI: {
    appName: "Undiyal",
    tamilMark: "உண்டியல்",
    newChat: "नई चैट",
    personal: "व्यक्तिगत",
    shop: "दुकान",
    navAssistant: "सहायक",
    navLedger: "खाता बही",
    navGoals: "लक्ष्य और बिल",
    navUdhaar: "उधार बही",
    navSafePaths: "सुरक्षित विकल्प",
    recentSection: "हालिया",
    insightsToggle: "सारांश",
    greetingMorning: "सुप्रभात, रमेश।",
    greetingAfternoon: "नमस्कार, रमेश।",
    greetingEvening: "शुभ संध्या, रमेश।",
    aiPill: "Undiyal AI · सत्यापित गणित",
    pulseSafeToSave: "सुरक्षित बचत",
    pulsePendingUdhaar: "बकाया उधार",
    pulseSavingsRate: "बचत दर",
    safeToSaveToday: "आज बचाने के लिए सुरक्षित",
    verified: "सत्यापित",
    availableCash: "उपलब्ध नकद",
    committedOutflows: "आगामी बिल",
    operatingBuffer: "सुरक्षा बफ़र",
    safeSurplus: "सुरक्षित अधिशेष",
    shortfallLabel: "कमी",
    exploreSafePaths: "सुरक्षित विकल्प देखें",
    cashflowPulse: "7-दिन का कैशफ़्लो",
    inflow: "आवक",
    outflow: "खर्च",
    savingsRateSuffix: "बचत दर",
    actionableTitle: "बचत और उधार",
    emergencyFund: "आपातकालीन निधि",
    restockReserve: "स्टॉक रिज़र्व",
    remainingLabel: "बाकी",
    spendingLeak: "खर्च रिसाव",
    ifHalvedPerYear: "/वर्ष आधा करने पर",
    pendingUdhaar: "बकाया उधार",
    remind: "याद दिलाएँ",
    overdueDays: (days) => `${days} दिन लंबित`,
    composerPlaceholder:
      "सुरक्षित बचत, खर्च रिसाव, बिल या उधार रिमाइंडर के बारे में पूछें…",
    composerCaption:
      "Sarvam AI द्वारा संचालित · कोड से सत्यापित गणित · आपकी अनुमति के बिना कुछ सेव नहीं होता",
    uploadTitle: "CSV / PDF स्टेटमेंट अपलोड करें",
    voiceTitle: "आवाज़ रिकॉर्ड करें (अधिकतम 30 सेकंड)",
    sendTitle: "भेजें",
    approveAndSave: "स्वीकारें और सेव करें",
    dismiss: "बंद करें",
    copied: "कॉपी हो गया",
    copySummary: "सारांश कॉपी करें",
    copyReply: "जवाब कॉपी करें",
    regenerateReply: "फिर से बनाएँ",
    retryLabel: "फिर कोशिश करें",
    deleteChat: "चैट हटाएँ",
    backToAssistant: "सहायक पर वापस जाएँ",
    thinkingLabel: "Undiyal AI सोच रहा है…",
    readAloudNote: "Sarvam Bulbul से सुनें",
    readAloudStop: "ऑडियो रोकें",
    upiLabel: "आपका UPI ID (रिमाइंडर QR के लिए)",
    upiPlaceholder: "उदाहरण: rameshkirana@okaxis",
    draftReminderBtn: "रिमाइंडर और UPI QR बनाएँ",
    dueInDays: (days) => `${days} दिनों में देय`,
    upcomingOutflowsTitle: "अगले 14 दिनों के तय बिल",
    ledgerSubtitle: "पैसे में सटीक एंट्री · टैग या श्रेणी बदलने के लिए क्लिक करें",
    ledgerColDate: "तारीख",
    ledgerColPayee: "नाम",
    ledgerColCategory: "श्रेणी",
    ledgerColType: "प्रकार",
    ledgerColTag: "कार्यक्षेत्र",
    ledgerColAmount: "राशि",
    ledgerColAction: "हटाएँ",
    ledgerEditHint: "व्यक्तिगत ↔ दुकान बदलने के लिए टैग पर क्लिक करें",
    ledgerDeleteTitle: "एंट्री हटाएँ",
    starters: {
      safeTitle: "आज कितना सुरक्षित बचा सकता हूँ?",
      safeDesc: "14 दिन के बिल और बफ़र के बाद सटीक राशि",
      safePrompt: "आज की सुरक्षित बचत का सरल विवरण हिंदी में बताएँ।",
      leakTitle: "खर्च रिसाव की जाँच करें",
      leakDesc: "25% से अधिक बढ़े खर्च और सालाना बचत",
      leakPrompt: "इस महीने किन गैर-ज़रूरी श्रेणियों में ज़्यादा खर्च हुआ है?",
      udhaarTitle: "उधार रिमाइंडर बनाएँ",
      udhaarDesc: "सुरेश को ₹3,250 का विनम्र संदेश",
      udhaarPrompt: "सुरेश को ₹3,250 के बकाया उधार की याद दिलाने वाला विनम्र संदेश हिंदी में लिखें।",
      uploadTitle: "बैंक स्टेटमेंट अपलोड करें",
      uploadDesc: "पैसे में सटीक मिलान और डुप्लिकेट हटाना",
      uploadPrompt: "Undiyal बैंक स्टेटमेंट का मिलान और सत्यापन कैसे करता है?",
    },
    noKeyTitle: "Sarvam AI कुंजी अभी सेट नहीं है",
    noKeyBody:
      "लाइव जवाबों के लिए .env.local में SARVAM_API_KEY जोड़ें। आपका सटीक गणित सारांश पूरी तरह सक्रिय है।",
    thinking: "Sarvam AI से जाँचा जा रहा है…",
    uploadModal: {
      title: "बैंक / UPI स्टेटमेंट इम्पोर्ट करें",
      subtitle: "सेव करने से पहले सटीक गणित जाँचें और नए भुगतानकर्ताओं को टैग करें।",
      dropTitle: "अपनी .csv या अनलॉक .pdf फ़ाइल यहाँ छोड़ें",
      dropHint: "या कंप्यूटर से फ़ाइल चुनने के लिए क्लिक करें",
      loadSample: "सैंपल स्टेटमेंट लोड करें (Ramesh CSV)",
      encryptedNote: "केवल बिना पासवर्ड वाली PDF और CSV फ़ाइलें स्वीकार हैं।",
      stepReading: "1. फ़ाइल पढ़ी जा रही है",
      stepMath: "2. गणित जाँचा जा रहा है",
      stepPrism: "3. श्रेणियाँ तय हो रही हैं",
      reconciledOk: "शुरुआत + आवक − खर्च = अंतिम शेष",
      reconciledDiff: "अंतर — पंक्तियाँ जाँचें",
      duplicatesRemoved: (n) => `${n} डुप्लिकेट हटाए गए`,
      ownTransfersExcluded: (n) => `${n} स्वयं-ट्रांसफ़र अलग किए गए`,
      unknownTitle: "नए भुगतानकर्ताओं को टैग करें",
      unknownHint: "हम अगली बार इसे याद रखेंगे",
      rowsPreviewTitle: (n) => `${n} अद्वितीय लेन-देन इम्पोर्ट के लिए तैयार`,
      cancel: "रद्द करें",
      approveImport: "स्वीकारें और इम्पोर्ट करें",
      importing: "इम्पोर्ट हो रहा है…",
      tryAnother: "दूसरी फ़ाइल अपलोड करें",
      openingLabel: "शुरुआत",
      inLabel: "आवक",
      outLabel: "खर्च",
      closingLabel: "अंतिम शेष",
    },
    voice: {
      recordingLabel: "रिकॉर्ड हो रहा है",
      stopAndSend: "रोकें और भेजें",
      transcribing: "Saaras से सुना जा रहा है…",
      micDeniedHint: "माइक्रोफ़ोन की अनुमति दें या नीचे टाइप करें।",
      waitingApproval: "आपकी अनुमति की प्रतीक्षा — अभी सेव नहीं हुआ",
      approvedBadge: "स्वीकृत और सेव किया गया ✓",
      cancelledBadge: "रद्द किया गया (सेव नहीं हुआ)",
      edit: "संपादित करें",
      doneEdit: "हो गया",
      cancel: "रद्द करें",
    },
    reminder: {
      title: "विनम्र उधार रिमाइंडर और UPI QR",
      toneLabel: "संदेश का लहज़ा",
      toneGentle: "विनम्र",
      toneFirm: "स्पष्ट",
      messageLabel: "संपादन योग्य संदेश",
      upiSectionTitle: "UPI QR कोड (NPCI मानक)",
      addUpiHint: "QR बनाने के लिए UPI ID डालें",
      neverAutoSent: "अपने-आप नहीं भेजा जाता। WhatsApp में देखकर स्वयं भेजें।",
      downloadQr: "QR डाउनलोड करें",
      copyMessage: "संदेश कॉपी करें",
      openWhatsApp: "WhatsApp में भेजें",
      quietHoursWarning: "शांत समय (सुबह 8 – शाम 7 IST के बाहर)। सुबह भेजना बेहतर है।",
      cooldownWarning: "पिछले 72 घंटों में आप पहले ही याद दिला चुके हैं।",
    },
    safePaths: {
      title: "सुरक्षित विकल्प और खतरे",
      subtitle: "अतिरिक्त बचत रखने के सामान्य भारतीय सुरक्षित विकल्प।",
      sebiBanner:
        "केवल शैक्षिक जानकारी — Undiyal SEBI-पंजीकृत नहीं है और किसी विशेष शेयर या म्यूचुअल फंड की सलाह नहीं देता।",
      bestForLabel: "उपयुक्त",
      liquidityLabel: "नकदी उपलब्धता",
      watchOutLabel: "ध्यान रखें",
      savingsTitle: "अलग बैंक बचत खाता",
      savingsBestFor: "आपातकालीन निधि और दुकान की कार्यशील पूंजी",
      savingsLiquidity: "तुरंत उपलब्ध (24×7)",
      savingsRisk: "कम ब्याज और अनजाने UPI खर्च का जोखिम",
      fdTitle: "बैंक RD / FD (₹5L तक DICGC बीमित)",
      fdBestFor: "6–36 महीने के लक्ष्य (स्कूल फ़ीस, त्यौहार स्टॉक)",
      fdLiquidity: "मध्यम (मामूली शुल्क के साथ निकासी)",
      fdRisk: "समय से पहले निकालने पर शुल्क या स्टॉक नकदी फँसना",
      postTitle: "डाकघर योजनाएँ (RD / MIS / PPF)",
      postBestFor: "लंबी अवधि की पारिवारिक बचत अनुशासन",
      postLiquidity: "योजना के अनुसार कम से मध्यम",
      postRisk: "लंबी लॉक-इन अवधि (जैसे PPF 15 वर्ष)",
      goldTitle: "सोना (भौतिक / डिजिटल)",
      goldBestFor: "परिवार के लिए लंबी अवधि की सुरक्षा",
      goldLiquidity: "उच्च (आपात स्थिति में बेचने या गिरवी रखने में आसान)",
      goldRisk: "8–15% मेकिंग चार्ज + 3% GST + दामों में उतार-चढ़ाव",
      dangersTitle: "बचने योग्य लाल-झंडी खतरे",
      dangersSubtitle: "मेहनत की कमाई को जोखिम भरे जाल से बचाएँ।",
      dangerItems: [
        "बिना पंजीकरण या रसीद वाले अनियमित स्थानीय चिट फंड।",
        "'दोगुना पक्का रिटर्न' योजनाएँ और WhatsApp टिप समूह।",
        "छिपे हुए साप्ताहिक शुल्क वाले ज़्यादा ब्याज वाले इंस्टेंट लोन ऐप।",
        "दुकान की उधारी को घर की EMI या किराए के पैसे में मिलाना।",
      ],
    },
    settings: {
      title: "सेटिंग्स",
      languageLabel: "भाषा",
      defaultWorkspaceLabel: "डिफ़ॉल्ट कार्यक्षेत्र",
      upiLabel: "आपका UPI ID",
      resetTitle: "डेमो डेटा रीसेट करें (रमेश)",
      resetDesc: "सेव चैट और लोकल लेजर बदलाव हटाकर साफ़ सिंथेटिक डेटा वापस लाएँ।",
      resetButton: "डेमो डेटा रीसेट करें",
      close: "हो गया",
    },
  },
};
