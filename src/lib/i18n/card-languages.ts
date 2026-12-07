export type SupportedCardLanguage = 'en' | 'hi' | 'mr' | 'gu' | 'bn' | 'ta';

export interface CardUiStrings {
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
  openInvitation: string;
  tapBowOpen: string;
  replyInvitation: string;
  seeDetails: string;
  continueBtn: string;
  ganeshBlessing: string;
  inviteCelebrate: string;
  togetherFamilies: string;
  divineBlessings: string;
  waitingWelcome: string;
  celebrationVenue: string;
  saveTheDate: string;
  presenceBlessing: string;
  watchAgain: string;
  royalInvitationEyebrow: string;
  weddingCelebrationOf: string;
  hostedBy: string;
  withJoy: string;
  today: string;
  tomorrow: string;
  inDays: (days: number) => string;
}

export const CARD_UI_STRINGS: Record<SupportedCardLanguage, CardUiStrings> = {
  en: {
    days: 'Days',
    hours: 'Hours',
    minutes: 'Minutes',
    seconds: 'Seconds',
    openInvitation: 'Open the invitation',
    tapBowOpen: 'Tap the bow to open the invitation',
    replyInvitation: 'Reply to the invitation',
    seeDetails: 'See the details',
    continueBtn: 'Continue',
    ganeshBlessing: 'With the blessings of Lord Ganesha',
    inviteCelebrate: 'invite you to celebrate their wedding',
    togetherFamilies: 'Together with their families',
    divineBlessings: 'With divine blessings',
    waitingWelcome: 'Waiting to welcome you',
    celebrationVenue: 'At the royal celebration venue',
    saveTheDate: 'Save the date',
    presenceBlessing: 'Your presence, our blessing',
    watchAgain: 'Watch again',
    royalInvitationEyebrow: 'Royal Palace Invitation',
    weddingCelebrationOf: 'The Wedding Celebration of',
    hostedBy: 'Hosted by',
    withJoy: 'With Joy',
    today: 'Today',
    tomorrow: 'Tomorrow',
    inDays: (d) => `In ${d} days`,
  },
  hi: {
    days: 'दिन',
    hours: 'घंटे',
    minutes: 'मिनट',
    seconds: 'सेकंड',
    openInvitation: 'निमंत्रण खोलें',
    tapBowOpen: 'निमंत्रण खोलने के लिए टैप करें',
    replyInvitation: 'निमंत्रण का उत्तर दें',
    seeDetails: 'विवरण देखें',
    continueBtn: 'आगे बढ़ें',
    ganeshBlessing: 'भगवान गणेश के पावन आशीर्वाद से',
    inviteCelebrate: 'शुभ विवाह समारोह में आपका सादर आमंत्रण',
    togetherFamilies: 'सपरिवार स्नेह सहित',
    divineBlessings: 'ईश्वर के आशीर्वाद से',
    waitingWelcome: 'आपके स्वागत में प्रतीक्षारत',
    celebrationVenue: 'शुभ विवाह स्थल पर',
    saveTheDate: 'शुभ तिथि सुरक्षित रखें',
    presenceBlessing: 'आपकी उपस्थिति, हमारा सौभाग्य',
    watchAgain: 'फिर से देखें',
    royalInvitationEyebrow: 'शाही विवाह निमंत्रण',
    weddingCelebrationOf: 'शुभ विवाह समारोह',
    hostedBy: 'आमंत्रक परिवार',
    withJoy: 'सस्नेह',
    today: 'आज',
    tomorrow: 'कल',
    inDays: (d) => `${d} दिनों में`,
  },
  mr: {
    days: 'दिवस',
    hours: 'तास',
    minutes: 'मिनिटे',
    seconds: 'सेकंद',
    openInvitation: 'निमंत्रण उघडा',
    tapBowOpen: 'निमंत्रण उघडण्यासाठी टॅप करा',
    replyInvitation: 'निमंत्रणास प्रतिसाद द्या',
    seeDetails: 'तपशील पहा',
    continueBtn: 'पुढे पहा',
    ganeshBlessing: 'श्री गणरायाच्या कृपेने',
    inviteCelebrate: 'शुभमंगल सोहळ्यास आपली स्नेहपूर्ण उपस्थिती प्रार्थनीय आहे',
    togetherFamilies: 'आपल्या परिवारांसह',
    divineBlessings: 'ईश्वराच्या आशीर्वादाने',
    waitingWelcome: 'आपल्या स्वागतासाठी उत्सुक',
    celebrationVenue: 'मंगल सोहळ्याचे स्थळ',
    saveTheDate: 'तारीख राखून ठेवा',
    presenceBlessing: 'आपली उपस्थिती, हाच आमचा आनंद',
    watchAgain: 'पुन्हा पहा',
    royalInvitationEyebrow: 'शाही विवाह निमंत्रण',
    weddingCelebrationOf: 'शुभमंगल सोहळा',
    hostedBy: 'निमंत्रक',
    withJoy: 'सस्नेह',
    today: 'आज',
    tomorrow: 'उद्या',
    inDays: (d) => `${d} दिवसांत`,
  },
  gu: {
    days: 'દિવસ',
    hours: 'કલાક',
    minutes: 'મિનિટ',
    seconds: 'સેકંડ',
    openInvitation: 'આમંત્રણ ખોલો',
    tapBowOpen: 'આમંત્રણ ખોલવા માટે ટૅપ કરો',
    replyInvitation: 'આમંત્રણનો જવાબ આપો',
    seeDetails: 'વિગતો જુઓ',
    continueBtn: 'આગળ વધો',
    ganeshBlessing: 'શ્રી ગણેશાય નમઃ • ગણેશજીના આશીર્વાદ સાથે',
    inviteCelebrate: 'તેમના શુભ લગ્નોત્સવમાં પધારવા ભાવભર્યું આમંત્રણ',
    togetherFamilies: 'બંને પરિવારોના સ્નેહ સાથે',
    divineBlessings: 'ઈશ્વરના આશીર્વાદ સાથે',
    waitingWelcome: 'આપના સ્વાગતની રાહમાં',
    celebrationVenue: 'શુભ લગ્ન સ્થળ',
    saveTheDate: 'શુભ તારીખ સાચવી રાખશો',
    presenceBlessing: 'આપની હાજરી, અમારો આશીર્વાદ',
    watchAgain: 'ફરીથી જુઓ',
    royalInvitationEyebrow: 'શાહી લગ્ન આમંત્રણ',
    weddingCelebrationOf: 'શુભ લગ્નોત્સવ',
    hostedBy: 'નિમંત્રક',
    withJoy: 'સહર્ષ',
    today: 'આજે',
    tomorrow: 'આવતીકાલે',
    inDays: (d) => `${d} દિવસમાં`,
  },
  bn: {
    days: 'দিন',
    hours: 'ঘণ্টা',
    minutes: 'মিনিট',
    seconds: 'সেকেন্ড',
    openInvitation: 'আমন্ত্রণ খুলুন',
    tapBowOpen: 'আমন্ত্রণ দেখতে ট্যাপ করুন',
    replyInvitation: 'উত্তর পাঠান',
    seeDetails: 'বিস্তারিত দেখুন',
    continueBtn: 'এগিয়ে যান',
    ganeshBlessing: 'শ্রী গণেশের আশীর্বাদে',
    inviteCelebrate: 'শুভ বিবাহ অনুষ্ঠানে আপনাদের সাদর আমন্ত্রণ',
    togetherFamilies: 'উভয় পরিবারের স্নেহ ও আশীর্বাদে',
    divineBlessings: 'ঈশ্বরের আশীর্বাদে',
    waitingWelcome: 'আপনাদের স্বাগত জানাতে অপেক্ষমাণ',
    celebrationVenue: 'শুভ বিবাহ প্রাঙ্গণ',
    saveTheDate: 'দিনটি মনে রাখুন',
    presenceBlessing: 'আপনার উপস্থিতি আমাদের আশীর্বাদ',
    watchAgain: 'আবার দেখুন',
    royalInvitationEyebrow: 'রাজকীয় বিবাহ আমন্ত্রণ',
    weddingCelebrationOf: 'শুভ বিবাহ অনুষ্ঠান',
    hostedBy: 'নিমন্ত্রণে',
    withJoy: 'সাদর',
    today: 'আজ',
    tomorrow: 'আগামীকাল',
    inDays: (d) => `${d} দিন বাকি`,
  },
  ta: {
    days: 'நாட்கள்',
    hours: 'மணி',
    minutes: 'நிமிடம்',
    seconds: 'வினாடி',
    openInvitation: 'அழைப்பிதழைத் திறக்கவும்',
    tapBowOpen: 'அழைப்பிதழைத் திறக்க தட்டவும்',
    replyInvitation: 'பதில் அனுப்பவும்',
    seeDetails: 'விவரங்களைப் பார்க்க',
    continueBtn: 'தொடரவும்',
    ganeshBlessing: 'ஸ்ரீ விநாயகர் அருளுடன்',
    inviteCelebrate: 'எங்கள் திருமண வைபவத்திற்கு அன்புடன் அழைக்கிறோம்',
    togetherFamilies: 'இரு குடும்பத்தாரின் அன்புடன்',
    divineBlessings: 'இறைவன் அருளுடன்',
    waitingWelcome: 'உங்களை வரவேற்கக் காத்திருக்கிறோம்',
    celebrationVenue: 'சுப முகூர்த்த மண்டபம்',
    saveTheDate: 'நன்னாளை குறித்துக் கொள்ளுங்கள்',
    presenceBlessing: 'உங்கள் வருகையே எங்கள் ஆசீர்வாதம்',
    watchAgain: 'மீண்டும் பார்க்க',
    royalInvitationEyebrow: 'திருமண அழைப்பிதழ்',
    weddingCelebrationOf: 'சுப முகூர்த்த விழா',
    hostedBy: 'அழைப்பவர்கள்',
    withJoy: 'மகிழ்ச்சியுடன்',
    today: 'இன்று',
    tomorrow: 'நாளை',
    inDays: (d) => `${d} நாட்களில்`,
  },
};

export function resolveCardLanguage(lang?: string | null): SupportedCardLanguage {
  const code = String(lang || 'en').trim().toLowerCase();
  if (code in CARD_UI_STRINGS) {
    return code as SupportedCardLanguage;
  }
  return 'en';
}

export function getCardStrings(lang?: string | null): CardUiStrings {
  return CARD_UI_STRINGS[resolveCardLanguage(lang)];
}
