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
  cashflowPulse: string;
  inflow: string;
  outflow: string;
  savingsRateSuffix: string;
  actionableTitle: string;
  emergencyFund: string;
  restockReserve: string;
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
  readAloudNote: string;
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
    recentSection: "Recent",
    insightsToggle: "Summary",
    greetingMorning: "Good morning, Ramesh.",
    greetingAfternoon: "Good afternoon, Ramesh.",
    greetingEvening: "Good evening, Ramesh.",
    aiPill: "Undiyal AI · Verified Math",
    pulseSafeToSave: "Safe to Save",
    pulsePendingUdhaar: "Pending Udhaar",
    pulseSavingsRate: "Savings Rate",
    safeToSaveToday: "Safe to Save Today",
    verified: "Verified",
    availableCash: "Available Cash",
    committedOutflows: "Committed Outflows",
    operatingBuffer: "Operating Buffer",
    safeSurplus: "Safe Surplus",
    shortfallLabel: "Shortfall",
    cashflowPulse: "7-Day Cashflow Pulse",
    inflow: "Inflow",
    outflow: "Outflow",
    savingsRateSuffix: "savings rate",
    actionableTitle: "Savings & Udhaar",
    emergencyFund: "Emergency Fund",
    restockReserve: "Restock Reserve",
    spendingLeak: "Spending Leak",
    ifHalvedPerYear: "/yr if halved",
    pendingUdhaar: "Pending Udhaar",
    remind: "Remind",
    overdueDays: (days) => `${days}d overdue`,
    composerPlaceholder:
      "Ask about safe-to-save, spending leaks, bills, or draft an udhaar reminder…",
    composerCaption:
      "Powered by Sarvam AI · Math verified by code · Nothing saved without your approval",
    uploadTitle: "Upload CSV / PDF statement",
    voiceTitle: "Ask with voice (Sarvam AI)",
    sendTitle: "Send message",
    approveAndSave: "Approve & Save",
    dismiss: "Dismiss",
    copied: "Summary copied to clipboard",
    readAloudNote: "Sarvam Bulbul read-aloud will be enabled next.",
    starters: {
      safeTitle: "How much can I safely save?",
      safeDesc: "Verify cash after 14-day bills & operating buffer",
      safePrompt: "Break down my Safe to Save Today and explain the buffer clearly.",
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
    cashflowPulse: "7-நாள் பணப்புழக்கம்",
    inflow: "வரவு",
    outflow: "செலவு",
    savingsRateSuffix: "சேமிப்பு விகிதம்",
    actionableTitle: "சேமிப்பு & கடன்",
    emergencyFund: "அவசர நிதி",
    restockReserve: "சரக்கு இருப்பு நிதி",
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
    voiceTitle: "குரலில் கேளுங்கள்",
    sendTitle: "அனுப்பவும்",
    approveAndSave: "ஒப்புதல் & சேமி",
    dismiss: "மூடு",
    copied: "சுருக்கம் நகலெடுக்கப்பட்டது",
    readAloudNote: "Sarvam Bulbul குரல் வாசிப்பு விரைவில் இணைக்கப்படும்.",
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
    cashflowPulse: "7-दिन का कैशफ़्लो",
    inflow: "आवक",
    outflow: "खर्च",
    savingsRateSuffix: "बचत दर",
    actionableTitle: "बचत और उधार",
    emergencyFund: "आपातकालीन निधि",
    restockReserve: "स्टॉक रिज़र्व",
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
    voiceTitle: "आवाज़ से पूछें",
    sendTitle: "भेजें",
    approveAndSave: "स्वीकारें और सेव करें",
    dismiss: "बंद करें",
    copied: "सारांश कॉपी हो गया",
    readAloudNote: "Sarvam Bulbul वॉयस रीडिंग जल्द उपलब्ध होगी।",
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
  },
};
