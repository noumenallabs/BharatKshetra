import type { CorrectionStatus } from "@/lib/corrections-helpers";

export const CORRECTIONS_TABS_COPY = {
  en: {
    tablistLabel: "Submission options",
    correction: "Suggest a Correction",
    missing: "Suggest a Missing Temple",
    track: "Track Submission Status",
    checkStatus: "Check status",
    suggestAnotherTemple: "Suggest another temple",
    submitAnotherCorrection: "Submit another correction",
  },
  te: {
    tablistLabel: "సమర్పణ ఎంపికలు",
    correction: "సవరణ సూచించండి",
    missing: "లేని ఆలయాన్ని సూచించండి",
    track: "సమర్పణ స్థితిని తనిఖీ చేయండి",
    checkStatus: "స్థితిని తనిఖీ చేయండి",
    suggestAnotherTemple: "మరొక ఆలయాన్ని సూచించండి",
    submitAnotherCorrection: "మరొక సవరణను సమర్పించండి",
  },
} as const;

export const TRACK_STATUS_COPY = {
  en: {
    refIdLabel: "Archival Reference ID",
    checkButton: "Check Status",
    checkingButton: "Checking...",
    emptyIdError: "Please enter an Archival Reference ID.",
    invalidIdError:
      "Please enter a valid UUID Archival Reference ID (e.g. 01947c2e-8a11-7d2f-b34a-9f12c0e5a811).",
    rateLimited:
      "Too many status lookup requests. Please wait a moment and try again.",
    notFound: "No submission was found with that Archival Reference ID.",
    invalidFormat: "Invalid Archival Reference ID format.",
    genericError: "Unable to look up submission status. Please try again.",
    networkError:
      "Network error checking submission status. Please verify your connection.",
    rateLimitBanner: (duration: string) =>
      `Rate limit reached — please wait ${duration} before checking again.`,
    submittedPrefix: "Submitted",
    stepperLabel: "Editorial review progress",
    decisionUpcoming: "Decision",
    recentTitle: "Recent Submissions",
    clearHistory: "Clear history",
    emptyHistory:
      "No recent submissions saved in this browser yet. Submit a correction or missing temple, or paste an Archival Reference ID above to check its review status.",
    statuses: {
      pending: "Pending",
      in_review: "In Review",
      approved: "Approved",
      rejected: "Rejected",
    } as Record<CorrectionStatus, string>,
    notes: {
      pending: () =>
        "Queued for initial completeness check and assignment to regional heritage editors.",
      in_review: (reviewedDate: string | null) =>
        reviewedDate
          ? `Currently under epigraphic and archival verification by regional scholars. Last updated ${reviewedDate}.`
          : "Currently under epigraphic and archival verification by regional scholars.",
      approved: (reviewedDate: string | null) =>
        reviewedDate
          ? `Approved by editorial review on ${reviewedDate}. Thank you for strengthening Bharat Kshetra's gazetteer.`
          : "Approved by editorial review. Thank you for strengthening Bharat Kshetra's gazetteer.",
      rejected: (reviewedDate: string | null) =>
        reviewedDate
          ? `Not accepted during editorial review on ${reviewedDate}. You may resubmit with additional primary citations.`
          : "Not accepted during editorial review. You may resubmit with additional primary citations.",
    },
  },
  te: {
    refIdLabel: "ఆర్కైవల్ రిఫరెన్స్ ఐడి",
    checkButton: "స్థితిని తనిఖీ చేయండి",
    checkingButton: "తనిఖీ చేస్తోంది...",
    emptyIdError: "దయచేసి ఆర్కైవల్ రిఫరెన్స్ ఐడిని నమోదు చేయండి.",
    invalidIdError:
      "చెల్లుబాటు అయ్యే UUID ఫార్మాట్‌లో ఆర్కైవల్ రిఫరెన్స్ ఐడిని నమోదు చేయండి.",
    rateLimited:
      "అధిక అభ్యర్థనలు వచ్చాయి. కొద్దిసేపటి తర్వాత మళ్లీ ప్రయత్నించండి.",
    notFound: "ఈ రిఫరెన్స్ ఐడితో ఎటువంటి సమర్పణ కనుగొనబడలేదు.",
    invalidFormat: "చెల్లుబాటు కాని ఆర్కైవల్ రిఫరెన్స్ ఐడి.",
    genericError: "స్థితిని తనిఖీ చేయడంలో లోపం సంభవించింది.",
    networkError:
      "నెట్‌వర్క్ లోపం. దయచేసి మీ ఇంటర్నెట్ కనెక్షన్‌ను తనిఖీ చేయండి.",
    rateLimitBanner: (duration: string) =>
      `అభ్యర్థన పరిమితి చేరింది — దయచేసి ${duration} వేచి ఉండండి.`,
    submittedPrefix: "సమర్పించిన తేదీ",
    stepperLabel: "సంపాదకీయ సమీక్ష దశలు",
    decisionUpcoming: "నిర్ణయం",
    recentTitle: "ఇటీవలి సమర్పణలు",
    clearHistory: "చరిత్రను తొలగించండి",
    emptyHistory:
      "ఈ బ్రౌజర్‌లో ఇటీవలి సమర్పణలు ఏవీ సేవ్ కాలేదు. కొత్త సవరణ లేదా ఆలయాన్ని సమర్పించిన తర్వాత అది ఇక్కడ కనిపిస్తుంది.",
    statuses: {
      pending: "పెండింగ్",
      in_review: "సమీక్షలో ఉంది",
      approved: "ఆమోదించబడింది",
      rejected: "తిరస్కరించబడింది",
    } as Record<CorrectionStatus, string>,
    notes: {
      pending: () =>
        "మీ సమర్పణ సంపాదకీయ వరుసలో నమోదైంది. ప్రాంతీయ పరిశోధకులు త్వరలో దీనిని పరిశీలిస్తారు.",
      in_review: (reviewedDate: string | null) =>
        reviewedDate
          ? `ప్రాంతీయ పరిశోధకులు ఈ వివరాలను ప్రస్తుతం ధృవీకరిస్తున్నారు. చివరి నవీకరణ: ${reviewedDate}.`
          : "ప్రాంతీయ పరిశోధకులు ఈ వివరాలను ప్రస్తుతం ధృవీకరిస్తున్నారు.",
      approved: (reviewedDate: string | null) =>
        reviewedDate
          ? `ఈ సమర్పణ ఆమోదించబడింది (${reviewedDate}). భారత క్షేత్ర ఆర్కైవ్ నవీకరణకు ధన్యవాదాలు.`
          : "ఈ సమర్పణ ఆమోదించబడింది. భారత క్షేత్ర ఆర్కైవ్ నవీకరణకు ధన్యవాదాలు.",
      rejected: (reviewedDate: string | null) =>
        reviewedDate
          ? `ఈ సమర్పణను ధృవీకరించలేకపోయాము (${reviewedDate}). అదనపు ఆధారాలతో మీరు మళ్లీ సమర్పించవచ్చు.`
          : "ఈ సమర్పణను ధృవీకరించలేకపోయాము. అదనపు ఆధారాలతో మీరు మళ్లీ సమర్పించవచ్చు.",
    },
  },
} as const;

export const MISSING_TEMPLE_COPY = {
  en: {
    templeNameLabel: "Temple Name",
    templeNamePlaceholder: "e.g. Sri Kodandarama Swamy Temple",
    stateLabel: "State",
    statePlaceholder: "e.g. Andhra Pradesh",
    districtLabel: "District",
    districtPlaceholder: "e.g. Kadapa",
    latitudeLabel: "Latitude (Optional)",
    longitudeLabel: "Longitude (Optional)",
    primaryDeityLabel: "Primary Deity",
    primaryDeityPlaceholder: "e.g. Sri Rama, Shiva, Devi",
    summaryLabel: "Historical Summary & Description",
    summaryPlaceholder:
      "Describe the temple's history, architecture, inscriptions, and significance...",
    sourceLabel: "Source Citation / Gazetteer / Reference URL",
    photoLegend: "Attributed Photo Reference (Optional)",
    photoUrlLabel: "Photo Reference URL (e.g. Wikimedia Commons)",
    photoLicenseLabel: "License",
    photoCreditLabel: "Photo Credit",
    nameLabel: "Your Name",
    emailLabel: "Email Address",
    consentLabel:
      "I confirm this temple proposal is submitted in good faith under open cultural research ethics.",
    submitButton: "Submit Missing Temple for Review",
    submittingButton: "Submitting to Editorial Queue...",
    rateLimitBanner: (duration: string) =>
      `Submission rate limit reached — please wait ${duration} before trying again.`,
    errors: {
      templeName: "Please enter the temple name.",
      state: "Please enter the state.",
      district: "Please enter the district.",
      latMissing: "Provide latitude along with longitude.",
      latRange: "Latitude must be a number between -90 and 90.",
      lngMissing: "Provide longitude along with latitude.",
      lngRange: "Longitude must be a number between -180 and 180.",
      summary:
        "Please provide a brief historical or descriptive summary (at least 10 characters).",
      photoProtocol: "Photo reference must be a valid http(s) URL.",
      photoUrl: "Please enter a valid photo reference URL.",
      photoCredit:
        "Please provide photo credit / attribution when attaching a photo URL.",
      submittedBy: "Please provide your name.",
      email: "Please enter a valid email address.",
      reviewFields: "Please review the highlighted fields before submitting.",
    },
  },
  te: {
    templeNameLabel: "ఆలయం పేరు",
    templeNamePlaceholder: "ఉదా: శ్రీ కోదండరామ స్వామి ఆలయం",
    stateLabel: "రాష్ట్రం",
    statePlaceholder: "ఉదా: ఆంధ్రప్రదేశ్",
    districtLabel: "జిల్లా",
    districtPlaceholder: "ఉదా: కడప",
    latitudeLabel: "అక్షాంశం (ఐచ్ఛికం)",
    longitudeLabel: "రేఖాంశం (ఐచ్ఛికం)",
    primaryDeityLabel: "ప్రధాన దైవం",
    primaryDeityPlaceholder: "ఉదా: శ్రీ రామచంద్రమూర్తి / శివుడు",
    summaryLabel: "చారిత్రక సారాంశం & వివరణ",
    summaryPlaceholder:
      "ఆలయ చరిత్ర, నిర్మాణ శైలి, శాసనాలు లేదా స్థల విశేషాలను వివరించండి...",
    sourceLabel: "మూలాధార Citation / గెజిటీర్ / వెబ్ లింక్",
    photoLegend: "ఫోటో రిఫరెన్స్ (ఐచ్ఛికం — URL & లైసెన్స్)",
    photoUrlLabel: "ఫోటో URL (ఉదా: Wikimedia Commons)",
    photoLicenseLabel: "లైసెన్స్",
    photoCreditLabel: "ఫోటోగ్రాఫర్ / క్రెడిట్",
    nameLabel: "మీ పేరు",
    emailLabel: "ఇమెయిల్ చిరునామా",
    consentLabel:
      "ఈ ఆలయ ప్రతిపాదన సద్భావనతో మరియు బహిరంగ సాంస్కృతిక పరిశోధన నైతికతకు లోబడి సమర్పించబడిందని నేను ధృవీకరిస్తున్నాను.",
    submitButton: "లేని ఆలయాన్ని సమీక్ష కోసం సమర్పించండి",
    submittingButton: "సంపాదకీయ వరుసలోకి పంపుతోంది...",
    rateLimitBanner: (duration: string) =>
      `సమర్పణ పరిమితి చేరింది — దయచేసి ${duration} వేచి ఉండండి.`,
    errors: {
      templeName: "దయచేసి ఆలయం పేరును నమోదు చేయండి.",
      state: "దయచేసి రాష్ట్రం పేరును నమోదు చేయండి.",
      district: "దయచేసి జిల్లా పేరును నమోదు చేయండి.",
      latMissing: "అక్షాంశం మరియు రేఖాంశం రెండింటినీ నమోదు చేయండి.",
      latRange: "అక్షాంశం -90 నుండి 90 మధ్య ఉండాలి.",
      lngMissing: "అక్షాంశం మరియు రేఖాంశం రెండింటినీ నమోదు చేయండి.",
      lngRange: "రేఖాంశం -180 నుండి 180 మధ్య ఉండాలి.",
      summary: "దయచేసి కనీసం 10 అక్షరాల చారిత్రక వివరణను నమోదు చేయండి.",
      photoProtocol: "చెల్లుబాటు అయ్యే http/https ఫోటో URL ను నమోదు చేయండి.",
      photoUrl: "చెల్లుబాటు అయ్యే ఫోటో URL ను నమోదు చేయండి.",
      photoCredit: "ఫోటో URL జతచేసినప్పుడు ఫోటోగ్రాఫర్/క్రెడిట్ వివరాలు అవసరం.",
      submittedBy: "దయచేసి మీ పేరును నమోదు చేయండి.",
      email: "దయచేసి చెల్లుబాటు అయ్యే ఇమెయిల్ చిరునామాను నమోదు చేయండి.",
      reviewFields: "సమర్పించే ముందు హైలైట్ చేసిన ఫీల్డ్‌లను సరిచూడండి.",
    },
  },
} as const;
