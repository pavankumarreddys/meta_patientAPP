import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Linking,
  StyleSheet,
} from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ArrowLeft, Search, ChevronDown, Phone, MessageCircle, Mail } from 'lucide-react-native';
import { fetchPatientData } from '../Auth/Auth'; // Assuming this is the same API as in the reference
import { useSelector } from 'react-redux';
import { RootState } from '../Store';

// Language Translations
const TRANSLATIONS = {
  English: {
    // Header
    helpAndSupport: 'Help & Support',

    // Contact Support
    contactSupport: 'Contact Support',
    callSupport: 'Call Support',
    supportAvailable: '24/7 Support Available',
    chatSupport: 'Chat Support',
    liveChat: 'Live chat with our team',
    email: 'Email',
    emailHelp: 'Get help via email',

    // FAQ
    faq: 'Frequently Asked Questions',
    searchFaq: 'Search FAQ...',
    faq1Question: 'How to book an appointment?',
    faq1Answer: 'To book an appointment, go to the home screen and tap on "Find Doctors". Search for your preferred doctor, select a time slot, and proceed with payment. You\'ll receive a confirmation once the booking is complete.',
    faq2Question: 'Can I reschedule my appointment?',
    faq2Answer: 'Yes, you can reschedule your appointment up to 2 hours before the scheduled time. Go to "My Appointments", select the appointment, and choose "Reschedule" from the options.',
    faq3Question: 'How do I cancel an appointment?',
    faq3Answer: 'To cancel an appointment, go to "My Appointments", select the appointment you want to cancel, and tap on "Cancel". You\'ll need to provide a reason for cancellation. Refunds are processed within 3-5 business days.',
    faq4Question: 'Where can I find my prescription?',
    faq4Answer: 'Your prescriptions are available in the "My Appointments" section. After completing a consultation, you can view and download your prescription by tapping on the prescription icon next to your completed appointment.',
    faq5Question: 'How does medicine tracking work?',
    faq5Answer: 'The medicine tracking feature helps you keep track of your daily medications. You can mark medicines as taken or missed, set reminders, and view your daily progress. Access it from the home screen under "IPD Medicine Track".',
    faq6Question: 'Is my medical data secure?',
    faq6Answer: 'Yes, we take your privacy seriously. All medical data is encrypted and stored securely. We follow industry-standard security practices and comply with healthcare data protection regulations.',
    faq7Question: 'What payment methods are accepted?',
    faq7Answer: 'We accept UPI payments, debit/credit cards, net banking, and digital wallets like Paytm, PhonePe, and Amazon Pay. All payments are processed securely through encrypted channels.',
    faq8Question: 'Can I add family members?',
    faq8Answer: 'Yes, you can add family members to your account. Go to "Family Members" from the home screen, tap "Add Family Member", and fill in their details. You can then book appointments for them using your account.',

    // Emergency Support
    emergencySupport: 'Emergency Support',
    emergencyText: 'If you have a medical emergency, please call emergency services immediately.',
    emergencyCall: 'Emergency: 108',
    ambulance: 'Ambulance: 102',

    // App Feedback
    appFeedback: 'App Feedback',
    feedbackText: 'Help us improve the app by sharing your feedback and suggestions.',
    sendFeedback: 'Send Feedback',

    // App Information
    appInformation: 'App Information',
    version: 'Version',
    versionValue: '1.0.0',
    lastUpdated: 'Last Updated',
    lastUpdatedValue: 'Sep 14, 2025',
    supportHours: 'Support Hours',
    supportHoursValue: '24/7',
    responseTime: 'Response Time',
    responseTimeValue: 'Within 2 hours',
  },
  Telugu: {
    helpAndSupport: 'సహాయం & మదదు',
    contactSupport: 'సంప్రదించండి',
    callSupport: 'కాల్ సపోర్ట్',
    supportAvailable: '24/7 మదదు అందుబాటులో ఉంది',
    chatSupport: 'చాట్ సపోర్ట్',
    liveChat: 'మా బృందంతో లైవ్ చాట్',
    email: 'ఇమెయిల్',
    emailHelp: 'ఇమెయిల్ ద్వారా సహాయం పొందండి',
    faq: 'తరచుగా అడిగే ప్రశ్నలు',
    searchFaq: 'FAQలో శోధించండి...',
    faq1Question: 'అపాయింట్‌మెంట్ ఎలా బుక్ చేయాలి?',
    faq1Answer: 'అపాయింట్‌మెంట్ బుక్ చేయడానికి, హోమ్ స్క్రీన్‌కు వెళ్లి "ఫైండ్ డాక్టర్స్" నొక్కండి. మీకు ఇష్టమైన డాక్టర్‌ను శోధించండి, సమయ స్లాట్‌ను ఎంచుకోండి, మరియు చెల్లింపు చేయండి. బుకింగ్ పూర్తయిన తర్వాత మీకు నిర్ధారణ వస్తుంది.',
    faq2Question: 'నా అపాయింట్‌మెంట్‌ను రీషెడ్యూల్ చేయవచ్చా?',
    faq2Answer: 'అవును, మీరు షెడ్యూల్ చేసిన సమయానికి 2 గంటల ముందు వరకు అపాయింట్‌మెంట్‌ను రీషెడ్యూల్ చేయవచ్చు. "మై అపాయింట్‌మెంట్స్"కు వెళ్లి, అపాయింట్‌మెంట్‌ను ఎంచుకోండి మరియు ఎంపికల నుండి "రీషెడ్యూల్" ఎంచుకోండి.',
    faq3Question: 'అపాయింట్‌మెంట్‌ను ఎలా రద్దు చేయాలి?',
    faq3Answer: '"మై అపాయింట్‌మెంట్స్"కు వెళ్లి, మీరు రద్దు చేయాలనుకునే అపాయింట్‌మెంట్‌ను ఎంచుకోండి మరియు "రద్దు" నొక్కండి. రద్దు కారణం అందించాలి. రీఫండ్‌లు 3-5 వ్యాపార రోజులలో ప్రాసెస్ చేయబడతాయి.',
    faq4Question: 'నా ప్రిస్క్రిప్షన్‌ను ఎక్కడ కనుగొనగలను?',
    faq4Answer: 'మీ ప్రిస్క్రిప్షన్లు "మై అపాయింట్‌మెంట్స్" విభాగంలో అందుబాటులో ఉన్నాయి. కన్సల్టేషన్ పూర్తయిన తర్వాత, పూర్తైన అపాయింట్‌మెంట్ పక్కన ఉన్న ప్రిస్క్రిప్షన్ ఐకాన్‌ను నొక్కడం ద్వారా మీరు ప్రిస్క్రిప్షన్‌ను వీక్షించవచ్చు మరియు డౌన్‌లోడ్ చేయవచ్చు.',
    faq5Question: 'మెడిసిన్ ట్రాకింగ్ ఎలా పనిచేస్తుంది?',
    faq5Answer: 'మెడిసిన్ ట్రాకింగ్ ఫీచర్ మీ రోజువారీ మందులను ట్రాక్ చేయడంలో సహాయపడుతుంది. మీరు మందులను తీసుకున్నట్లు లేదా మిస్ అయినట్లు గుర్తించవచ్చు, రిమైండర్‌లను సెట్ చేయవచ్చు, మరియు రోజువారీ పురోగతిని వీక్షించవచ్చు. హోమ్ స్క్రీన్ నుండి "IPD మెడిసిన్ ట్రాక్" కింద దీనిని యాక్సెస్ చేయండి.',
    faq6Question: 'నా వైద్య డేటా సురక్షితంగా ఉందా?',
    faq6Answer: 'అవును, మేము మీ గోప్యతను తీవ్రంగా పరిగణిస్తాము. అన్ని వైద్య డేటా ఎన్క్రిప్ట్ చేయబడి, సురక్షితంగా నిల్వ చేయబడుతుంది. మేము పరిశ్రమ ప్రమాణాల భద్రతా పద్ధతులను అనుసరిస్తాము మరియు ఆరోగ్య సంరక్షణ డేటా రక్షణ నిబంధనలను పాటిస్తాము.',
    faq7Question: 'ఏ చెల్లింపు పద్ధతులు అంగీకరించబడతాయి?',
    faq7Answer: 'మేము UPI చెల్లింపులు, డెబిట్/క్రెడిట్ కార్డులు, నెట్ బ్యాంకింగ్, మరియు Paytm, PhonePe, Amazon Pay వంటి డిజిటల్ వాలెట్‌లను అంగీకరిస్తాము. అన్ని చెల్లింపులు ఎన్క్రిప్టెడ్ ఛానెల్‌ల ద్వారా సురక్షితంగా ప్రాసెస్ చేయబడతాయి.',
    faq8Question: 'నేను కుటుంబ సభ్యులను జోడించవచ్చా?',
    faq8Answer: 'అవును, మీరు మీ ఖాతాకు కుటుంబ సభ్యులను జోడించవచ్చు. హోమ్ స్క్రీన్ నుండి "కుటుంబ సభ్యులు"కు వెళ్లి, "కుటుంబ సభ్యుడిని జోడించు" నొక్కండి మరియు వారి వివరాలను నింపండి. మీరు వారి కోసం మీ ఖాతాను ఉపయోగించి అపాయింట్‌మెంట్‌లను బుక్ చేయవచ్చు.',
    emergencySupport: 'అత్యవసర మదదు',
    emergencyText: 'మీకు వైద్య అత్యవసర పరిస్థితి ఉంటే, వెంటనే అత్యవసర సేవలను సంప్రదించండి.',
    emergencyCall: 'అత్యవసరం: 108',
    ambulance: 'అంబులెన్స్: 102',
    appFeedback: 'యాప్ ఫీడ్‌బ్యాక్',
    feedbackText: 'మీ ఫీడ్‌బ్యాక్ మరియు సూచనలను పంచుకోవడం ద్వారా యాప్‌ను మెరుగుపరచడంలో మాకు సహాయం చేయండి.',
    sendFeedback: 'ఫీడ్‌బ్యాక్ పంపండి',
    appInformation: 'యాప్ సమాచారం',
    version: 'వెర్షన్',
    versionValue: '1.0.0',
    lastUpdated: 'చివరిగా నవీకరించబడింది',
    lastUpdatedValue: 'సెప్టెంబర్ 14, 2025',
    supportHours: 'మదదు గంటలు',
    supportHoursValue: '24/7',
    responseTime: 'స్పందన సమయం',
    responseTimeValue: '2 గంటలలోపు',
  },
  Hindi: {
    helpAndSupport: 'सहायता और समर्थन',
    contactSupport: 'संपर्क समर्थन',
    callSupport: 'कॉल समर्थन',
    supportAvailable: '24/7 समर्थन उपलब्ध है',
    chatSupport: 'चैट समर्थन',
    liveChat: 'हमारी टीम के साथ लाइव चैट',
    email: 'ईमेल',
    emailHelp: 'ईमेल के माध्यम से सहायता प्राप्त करें',
    faq: 'अक्सर पूछे जाने वाले प्रश्न',
    searchFaq: 'FAQ खोजें...',
    faq1Question: 'अपॉइंटमेंट कैसे बुक करें?',
    faq1Answer: 'अपॉइंटमेंट बुक करने के लिए, होम स्क्रीन पर जाएं और "डॉक्टर खोजें" पर टैप करें। अपने पसंदीदा डॉक्टर को खोजें, समय स्लॉट चुनें, और भुगतान के साथ आगे बढ़ें। बुकिंग पूरी होने पर आपको एक पुष्टिकरण प्राप्त होगा।',
    faq2Question: 'क्या मैं अपना अपॉइंटमेंट रीशेड्यूल कर सकता हूँ?',
    faq2Answer: 'हां, आप निर्धारित समय से 2 घंटे पहले तक अपॉइंटमेंट रीशेड्यूल कर सकते हैं। "मेरे अपॉइंटमेंट्स" पर जाएं, अपॉइंटमेंट चुनें, और विकल्पों में से "रीशेड्यूल" चुनें।',
    faq3Question: 'अपॉइंटमेंट कैसे रद्द करें?',
    faq3Answer: '"मेरे अपॉइंटमेंट्स" पर जाएं, जिस अपॉइंटमेंट को रद्द करना चाहते हैं उसे चुनें, और "रद्द करें" पर टैप करें। आपको रद्द करने का कारण प्रदान करना होगा। रिफंड 3-5 कार्यदिवसों में संसाधित किए जाते हैं।',
    faq4Question: 'मुझे अपना प्रिस्क्रिप्शन कहां मिलेगा?',
    faq4Answer: 'आपके प्रिस्क्रिप्शन "मेरे अपॉइंटमेंट्स" खंड में उपलब्ध हैं। परामर्श पूरा करने के बाद, आप अपने पूर्ण किए गए अपॉइंटमेंट के बगल में प्रिस्क्रिप्शन आइकन पर टैप करके प्रिस्क्रिप्शन देख और डाउनलोड कर सकते हैं।',
    faq5Question: 'दवा ट्रैकिंग कैसे काम करती है?',
    faq5Answer: 'दवा ट्रैकिंग सुविधा आपको आपकी दैनिक दवाओं को ट्रैक करने में मदद करती है। आप दवाओं को लिए गए या छूटी हुई के रूप में चिह्नित कर सकते हैं, रिमाइंडर सेट कर सकते हैं, और अपनी दैनिक प्रगति देख सकते हैं। इसे होम स्क्रीन से "IPD मेडिसिन ट्रैक" के तहत एक्सेस करें।',
    faq6Question: 'क्या मेरा मेडिकल डेटा सुरक्षित है?',
    faq6Answer: 'हां, हम आपकी गोपनीयता को गंभीरता से लेते हैं। सभी मेडिकल डेटा एन्क्रिप्टेड और सुरक्षित रूप से संग्रहीत किए जाते हैं। हम उद्योग-मानक सुरक्षा प्रथाओं का पालन करते हैं और स्वास्थ्य देखभाल डेटा संरक्षण नियमों का अनुपालन करते हैं।',
    faq7Question: 'कौन सी भुगतान विधियां स्वीकार की जाती हैं?',
    faq7Answer: 'हम UPI भुगतान, डेबिट/क्रेडिट कार्ड, नेट बैंकिंग, और Paytm, PhonePe, Amazon Pay जैसे डिजिटल वॉलेट स्वीकार करते हैं। सभी भुगतान एन्क्रिप्टेड चैनलों के माध्यम से सुरक्षित रूप से संसाधित किए जाते हैं।',
    faq8Question: 'क्या मैं परिवार के सदस्यों को जोड़ सकता हूँ?',
    faq8Answer: 'हां, आप अपने खाते में परिवार के सदस्यों को जोड़ सकते हैं। होम स्क्रीन से "परिवार के सदस्य" पर जाएं, "परिवार के सदस्य जोड़ें" पर टैप करें, और उनके विवरण भरें। फिर आप अपने खाते का उपयोग करके उनके लिए अपॉइंटमेंट बुक कर सकते हैं।',
    emergencySupport: 'आपातकालीन समर्थन',
    emergencyText: 'यदि आपके पास मेडिकल आपातकाल है, तो कृपया तुरंत आपातकालीन सेवाओं को कॉल करें।',
    emergencyCall: 'आपातकाल: 108',
    ambulance: 'एम्बुलेंस: 102',
    appFeedback: 'ऐप फीडबैक',
    feedbackText: 'अपने फीडबैक और सुझाव साझा करके ऐप को बेहतर बनाने में हमारी मदद करें।',
    sendFeedback: 'फीडबैक भेजें',
    appInformation: 'ऐप जानकारी',
    version: 'संस्करण',
    versionValue: '1.0.0',
    lastUpdated: 'अंतिम अपडेट',
    lastUpdatedValue: '14 सितंबर, 2025',
    supportHours: 'समर्थन घंटे',
    supportHoursValue: '24/7',
    responseTime: 'प्रतिक्रिया समय',
    responseTimeValue: '2 घंटे के भीतर',
  },
  Tamil: {
    helpAndSupport: 'உதவி & ஆதரவு',
    contactSupport: 'தொடர்பு ஆதரவு',
    callSupport: 'அழைப்பு ஆதரவு',
    supportAvailable: '24/7 ஆதரவு கிடைக்கும்',
    chatSupport: 'அரட்டை ஆதரவு',
    liveChat: 'எங்கள் குழுவுடன் நேரடி அரட்டை',
    email: 'மின்னஞ்சல்',
    emailHelp: 'மின்னஞ்சல் மூலம் உதவி பெறவும்',
    faq: 'அடிக்கடி கேட்கப்படும் கேள்விகள்',
    searchFaq: 'FAQ தேடு...',
    faq1Question: 'பதிவு எவ்வாறு செய்வது?',
    faq1Answer: 'பதிவு செய்ய, முகப்புத் திரைக்குச் சென்று "மருத்துவர்களைக் கண்டறி" என்பதைத் தட்டவும். உங்களுக்கு விருப்பமான மருத்துவரைத் தேடி, நேர சீட்டு ஒன்றைத் தேர்ந்தெடுத்து, பணம் செலுத்துதலுடன் முன்னேறவும். பதிவு முடிந்ததும் உங்களுக்கு உறுதிப்படுத்தல் கிடைக்கும்.',
    faq2Question: 'எனது பதிவை மறுபதிவு செய்ய முடியுமா?',
    faq2Answer: 'ஆம், நிர்ணயிக்கப்பட்ட நேரத்திற்கு 2 மணி நேரம் முன்பு வரை உங்கள் பதிவை மறுபதிவு செய்யலாம். "எனது பதிவுகள்" சென்று, பதிவைத் தேர்ந்தெடுத்து, விருப்பங்களிலிருந்து "மறுபதிவு" என்பதைத் தேர்ந்தெடுக்கவும்.',
    faq3Question: 'பதிவை எவ்வாறு ரத்து செய்வது?',
    faq3Answer: '"எனது பதிவுகள்" சென்று, நீங்கள் ரத்து செய்ய விரும்பும் பதிவைத் தேர்ந்தெடுத்து, "ரத்து" என்பதைத் தட்டவும். ரத்து செய்ய காரணம் தர வேண்டும். பணத்திருப்பு 3-5 வணிக நாட்களில் செயல்படுத்தப்படும்.',
    faq4Question: 'எனது மருந்துப்பதிவு எங்கு கிடைக்கும்?',
    faq4Answer: 'உங்கள் மருந்துப்பதிவுகள் "எனது பதிவுகள்" பிரிவில் கிடைக்கும். ஆலோசனை முடிந்த பிறகு, முடிந்த பதிவின் அருகில் உள்ள மருந்துப்பதிவு ஐகானைத் தட்டுவதன் மூலம் மருந்துப்பதிவைப் பார்க்கவும் பதிவிறக்கவும் முடியும்.',
    faq5Question: 'மருந்து கண்காணிப்பு எவ்வாறு செயல்படுகிறது?',
    faq5Answer: 'மருந்து கண்காணிப்பு அம்சம் உங்கள் தினசரி மருந்துகளைக் கண்காணிக்க உதவுகிறது. மருந்துகளை எடுத்தவை அல்லது தவறவிட்டவை எனக் குறிக்கலாம், நினைவூட்டல்களை அமைக்கலாம், மற்றும் உங்கள் தினசரி முன்னேற்றத்தைப் பார்க்கலாம். முகப்புத் திரையில் "IPD மருந்து கண்காணிப்பு" என்பதன் கீழ் இதை அணுகவும்.',
    faq6Question: 'எனது மருத்துவ தரவு பாதுகாப்பாக உள்ளதா?',
    faq6Answer: 'ஆம், உங்கள் தனியுரிமையை நாங்கள் தீவிரமாக எடுத்துக்கொள்கிறோம். அனைத்து மருத்துவ தரவுகளும் குறியாக்கம் செய்யப்பட்டு பாதுகாப்பாக சேமிக்கப்படுகின்றன. நாங்கள் தொழில்துறை தரநிலைகளைப் பின்பற்றுகிறோம் மற்றும் மருத்துவ தரவு பாதுகாப்பு விதிமுறைகளை பின்பற்றுகிறோம்.',
    faq7Question: 'எந்த பணம் செலுத்தும் முறைகள் ஏற்றுக்கொள்ளப்படுகின்றன?',
    faq7Answer: 'நாங்கள் UPI பணம் செலுத்துதல், டெபிட்/கிரெடிட் கார்டுகள், நெட் பேங்கிங், மற்றும் Paytm, PhonePe, Amazon Pay போன்ற டிஜிட்டல் வாலட்களை ஏற்றுக்கொள்கிறோம். அனைத்து பணம் செலுத்துதல்களும் குறியாக்கப்பட்ட சேனல்கள் மூலம் பாதுகாப்பாக செயல்படுத்தப்படுகின்றன.',
    faq8Question: 'நான் குடும்ப உறுப்பினர்களை சேர்க்க முடியுமா?',
    faq8Answer: 'ஆம், உங்கள் கணக்கில் குடும்ப உறுப்பினர்களை சேர்க்கலாம். முகப்புத் திரையில் இருந்து "குடும்ப உறுப்பினர்கள்" சென்று, "குடும்ப உறுப்பினரை சேர்க்கவும்" என்பதைத் தட்டவும், மற்றும் அவர்களின் விவரங்களை நிரப்பவும். பின்னர் உங்கள் கணக்கைப் பயன்படுத்தி அவர்களுக்கு பதிவு செய்யலாம்.',
    emergencySupport: 'அவசர ஆதரவு',
    emergencyText: 'உங்களுக்கு மருத்துவ அவசரநிலை இருந்தால், உடனடியாக அவசர சேவைகளை அழைக்கவும்.',
    emergencyCall: 'அவசரம்: 108',
    ambulance: 'ஆம்புலன்ஸ்: 102',
    appFeedback: 'பயன்பாடு கருத்து',
    feedbackText: 'உங்கள் கருத்து மற்றும் பரிந்துரைகளைப் பகிர்வதன் மூலம் பயன்பாட்டை மேம்படுத்த உதவுங்கள்.',
    sendFeedback: 'கருத்து அனுப்பவும்',
    appInformation: 'பயன்பாடு தகவல்',
    version: 'பதிப்பு',
    versionValue: '1.0.0',
    lastUpdated: 'கடைசியாக புதுப்பிக்கப்பட்டது',
    lastUpdatedValue: 'செப்டம்பர் 14, 2025',
    supportHours: 'ஆதரவு நேரங்கள்',
    supportHoursValue: '24/7',
    responseTime: 'பதில் நேரம்',
    responseTimeValue: '2 மணி நேரத்திற்குள்',
  },
  Kannada: {
    helpAndSupport: 'ಸಹಾಯ ಮತ್ತು ಬೆಂಬಲ',
    contactSupport: 'ಸಂಪರ್ಕ ಬೆಂಬಲ',
    callSupport: 'ಕರೆ ಬೆಂಬಲ',
    supportAvailable: '24/7 ಬೆಂಬಲ ಲಭ್ಯವಿದೆ',
    chatSupport: 'ಚಾಟ್ ಬೆಂಬಲ',
    liveChat: 'ನಮ್ಮ ತಂಡದೊಂದಿಗೆ ಲೈವ್ ಚಾಟ್',
    email: 'ಇಮೇಲ್',
    emailHelp: 'ಇಮೇಲ್ ಮೂಲಕ ಸಹಾಯ ಪಡೆಯಿರಿ',
    faq: 'ಪದೇ ಪದೇ ಕೇಳಲಾಗುವ ಪ್ರಶ್ನೆಗಳು',
    searchFaq: 'FAQ ಹುಡುಕಿ...',
    faq1Question: 'ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಅನ್ನು ಹೇಗೆ ಬುಕ್ ಮಾಡುವುದು?',
    faq1Answer: 'ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಬುಕ್ ಮಾಡಲು, ಹೋಮ್ ಸ್ಕ್ರೀನ್‌ಗೆ ಹೋಗಿ "ಡಾಕ್ಟರ್‌ಗಳನ್ನು ಹುಡುಕಿ" ಕ್ಲಿಕ್ ಮಾಡಿ. ನಿಮ್ಮ ಆದ್ಯತೆಯ ಡಾಕ್ಟರ್‌ನನ್ನು ಹುಡುಕಿ, ಸಮಯದ ಸ್ಲಾಟ್ ಆಯ್ಕೆಮಾಡಿ, ಮತ್ತು ಪಾವತಿಯೊಂದಿಗೆ ಮುಂದುವರಿಯಿರಿ. ಬುಕಿಂಗ್ ಪೂರ್ಣಗೊಂಡ ನಂತರ ನೀವು ದೃಢೀಕರಣವನ್ನು ಸ್ವೀಕರಿಸುತ್ತೀರಿ.',
    faq2Question: 'ನಾನು ನನ್ನ ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಅನ್ನು ಮರುನಿರ್ಧರಿಸಬಹುದೇ?',
    faq2Answer: 'ಹೌದು, ನೀವು ನಿಗದಿತ ಸಮಯಕ್ಕೆ 2 ಗಂಟೆಗಳ ಮೊದಲು ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಅನ್ನು ಮರುನಿರ್ಧರಿಸಬಹುದು. "ನನ್ನ ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್‌ಗಳು"ಗೆ ಹೋಗಿ, ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಆಯ್ಕೆಮಾಡಿ, ಮತ್ತು ಆಯ್ಕೆಗಳಿಂದ "ಮರುನಿರ್ಧರಿಸಿ" ಆಯ್ಕೆಮಾಡಿ.',
    faq3Question: 'ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಅನ್ನು ರದ್ದುಗೊಳಿಸುವುದು ಹೇಗೆ?',
    faq3Answer: '"ನನ್ನ ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್‌ಗಳು"ಗೆ ಹೋಗಿ, ನೀವು ರದ್ದುಗೊಳಿಸಲು ಬಯಸುವ ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಆಯ್ಕೆಮಾಡಿ, ಮತ್ತು "ರದ್ದುಗೊಳಿಸಿ" ಕ್ಲಿಕ್ ಮಾಡಿ. ರದ್ದುಗೊಳಿಸಲು ಕಾರಣವನ್ನು ಒದಗಿಸಬೇಕು. ರಿಫಂಡ್‌ಗಳನ್ನು 3-5 ಕೆಲಸದ ದಿನಗಳಲ್ಲಿ ಸಂಸ್ಕರಿಸಲಾಗುತ್ತದೆ.',
    faq4Question: 'ನನ್ನ ಪ್ರಿಸ್ಕ್ರಿಪ್ಷನ್ ಅನ್ನು ಎಲ್ಲಿ ಕಾಣಬಹುದು?',
    faq4Answer: 'ನಿಮ್ಮ ಪ್ರಿಸ್ಕ್ರಿಪ್ಷನ್‌ಗಳು "ನನ್ನ ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್‌ಗಳು" ವಿಭಾಗದಲ್ಲಿ ಲಭ್ಯವಿವೆ. ಸಮಾಲೋಚನೆಯನ್ನು ಪೂರ್ಣಗೊಳಿಸಿದ ನಂತರ, ನೀವು ಪೂರ್ಣಗೊಂಡ ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್‌ನ ಪಕ್ಕದಲ್ಲಿರುವ ಪ್ರಿಸ್ಕ್ರಿಪ್ಷನ್ ಐಕಾನ್‌ನ್ನು ಕ್ಲಿಕ್ ಮಾಡುವ ಮೂಲಕ ನಿಮ್ಮ ಪ್ರಿಸ್ಕ್ರಿಪ್ಷನ್ ಅನ್ನು ವೀಕ್ಷಿಸಬಹುದು ಮತ್ತು ಡೌನ್‌ಲೋಡ್ ಮಾಡಬಹುದು.',
    faq5Question: 'ಔಷಧ ಟ್ರ್ಯಾಕಿಂಗ್ ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ?',
    faq5Answer: 'ಔಷಧ ಟ್ರ್ಯಾಕಿಂಗ್ ವೈಶಿಷ್ಟ್ಯವು ನಿಮ್ಮ ದೈನಂದಿನ ಔಷಧಿಗಳನ್ನು ಟ್ರ್ಯಾಕ್ ಮಾಡಲು ಸಹಾಯ ಮಾಡುತ್ತದೆ. ನೀವು ಔಷಧಿಗಳನ್ನು ತೆಗೆದುಕೊಂಡಿದ್ದೀರಿ ಎಂದು ಗುರುತಿಸಬಹುದು ಅಥವಾ ತಪ್ಪಿಸಿಕೊಂಡಿದ್ದೀರಿ, ಜ್ಞಾಪನೆಗಳನ್ನು ಹೊಂದಿಸಬಹುದು, ಮತ್ತು ನಿಮ್ಮ ದೈನಂದಿನ ಪ್ರಗತಿಯನ್ನು ವೀಕ್ಷಿಸಬಹುದು. ಇದನ್ನು ಹೋಮ್ ಸ್ಕ್ರೀನ್‌ನಿಂದ "ಐಪಿಡಿ ಮೆಡಿಸಿನ್ ಟ್ರ್ಯಾಕ್" ಅಡಿಯಲ್ಲಿ ಪ್ರವೇಶಿಸಿ.',
    faq6Question: 'ನನ್ನ ವೈದ್ಯಕೀಯ ಡೇಟಾ ಸುರಕ್ಷಿತವಾಗಿದೆಯೇ?',
    faq6Answer: 'ಹೌದು, ನಾವು ನಿಮ್ಮ ಗೌಪ್ಯತೆಯನ್ನು ಗಂಭೀರವಾಗಿ ಪರಿಗಣಿಸುತ್ತೇವೆ. ಎಲ್ಲಾ ವೈದ್ಯಕೀಯ ಡೇಟಾವನ್ನು ಎನ್‌ಕ್ರಿಪ್ಟ್ ಮಾಡಲಾಗಿದೆ ಮತ್ತು ಸುರಕ್ಷಿತವಾಗಿ ಶೇಖರಿಸಲಾಗಿದೆ. ನಾವು ಉದ್ಯಮ-ಪ್ರಮಾಣಿತ ಭದ್ರತಾ ಅಭ್ಯಾಸಗಳನ್ನು ಅನುಸರಿಸುತ್ತೇವೆ ಮತ್ತು ಆರೋಗ್ಯ ರಕ್ಷಣೆ ಡೇಟಾ ರಕ್ಷಣೆ ನಿಯಮಗಳನ್ನು ಅನುಸರಿಸುತ್ತೇವೆ.',
    faq7Question: 'ಯಾವ ಪಾವತಿ ವಿಧಾನಗಳನ್ನು ಸ್ವೀಕರಿಸಲಾಗುತ್ತದೆ?',
    faq7Answer: 'ನಾವು ಯುಪಿಐ ಪಾವತಿಗಳು, ಡೆಬಿಟ್/ಕ್ರೆಡಿಟ್ ಕಾರ್ಡ್‌ಗಳು, ನೆಟ್ ಬ್ಯಾಂಕಿಂಗ್, ಮತ್ತು ಪೇಟಿಎಂ, ಫೋನ್‌ಪೇ, ಅಮೆಜಾನ್ ಪೇನಂತಹ ಡಿಜಿಟಲ್ ವ್ಯಾಲೆಟ್‌ಗಳನ್ನು ಸ್ವೀಕರಿಸುತ್ತೇವೆ. ಎಲ್ಲಾ ಪಾವತಿಗಳನ್ನು ಎನ್‌ಕ್ರಿಪ್ಟೆಡ್ ಚಾನಲ್‌ಗಳ ಮೂಲಕ ಸುರಕ್ಷಿತವಾಗಿ ಸಂಸ್ಕರಿಸಲಾಗುತ್ತದೆ.',
    faq8Question: 'ನಾನು ಕುಟುಂಬ ಸದಸ್ಯರನ್ನು ಸೇರಿಸಬಹುದೇ?',
    faq8Answer: 'ಹೌದು, ನೀವು ನಿಮ್ಮ ಖಾತೆಗೆ ಕುಟುಂಬ ಸದಸ್ಯರನ್ನು ಸೇರಿಸಬಹುದು. ಹೋಮ್ ಸ್ಕ್ರೀನ್‌ನಿಂದ "ಕುಟುಂಬ ಸದಸ್ಯರು"ಗೆ ಹೋಗಿ, "ಕುಟುಂಬ ಸದಸ್ಯರನ್ನು ಸೇರಿಸಿ" ಕ್ಲಿಕ್ ಮಾಡಿ, ಮತ್ತು ಅವರ ವಿವರಗಳನ್ನು ಭರ್ತಿಮಾಡಿ. ನಂತರ ನೀವು ನಿಮ್ಮ ಖಾತೆಯನ್ನು ಬಳಸಿಕೊಂಡು ಅವರಿಗೆ ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್‌ಗಳನ್ನು ಬುಕ್ ಮಾಡಬಹುದು.',
    emergencySupport: 'ತುರ್ತು ಬೆಂಬಲ',
    emergencyText: 'ನಿಮಗೆ ವೈದ್ಯಕೀಯ ತುರ್ತುಸ್ಥಿತಿ ಇದ್ದರೆ, ದಯವಿಟ್ಟು ತಕ್ಷಣ ತುರ್ತು ಸೇವೆಗಳಿಗೆ ಕರೆ ಮಾಡಿ.',
    emergencyCall: 'ತುರ್ತು: 108',
    ambulance: 'ಆಂಬುಲೆನ್ಸ್: 102',
    appFeedback: 'ಅಪ್ಲಿಕೇಶನ್ ಪ್ರತಿಕ್ರಿಯೆ',
    feedbackText: 'ನಿಮ್ಮ ಪ್ರತಿಕ್ರಿಯೆ ಮತ್ತು ಸಲಹೆಗಳನ್ನು ಹಂಚಿಕೊಳ್ಳುವ ಮೂಲಕ ಅಪ್ಲಿಕೇಶನ್ ಅನ್ನು ಸುಧಾರಿಸಲು ನಮಗೆ ಸಹಾಯ ಮಾಡಿ.',
    sendFeedback: 'ಪ್ರತಿಕ್ರಿಯೆ ಕಳುಹಿಸಿ',
    appInformation: 'ಅಪ್ಲಿಕೇಶನ್ ಮಾಹಿತಿ',
    version: 'ಆವೃತ್ತಿ',
    versionValue: '1.0.0',
    lastUpdated: 'ಕೊನೆಯದಾಗಿ ನವೀಕರಿಸಲಾಗಿದೆ',
    lastUpdatedValue: 'ಸೆಪ್ಟೆಂಬರ್ 14, 2025',
    supportHours: 'ಬೆಂಬಲ ಗಂಟೆಗಳು',
    supportHoursValue: '24/7',
    responseTime: 'ಪ್ರತಿಕ್ರಿಯೆ ಸಮಯ',
    responseTimeValue: '2 ಗಂಟೆಗಳ ಒಳಗೆ',
  },
};

// FAQ Data
const faqs = [
  { questionKey: 'faq1Question', answerKey: 'faq1Answer' },
  { questionKey: 'faq2Question', answerKey: 'faq2Answer' },
  { questionKey: 'faq3Question', answerKey: 'faq3Answer' },
  { questionKey: 'faq4Question', answerKey: 'faq4Answer' },
  { questionKey: 'faq5Question', answerKey: 'faq5Answer' },
  { questionKey: 'faq6Question', answerKey: 'faq6Answer' },
  { questionKey: 'faq7Question', answerKey: 'faq7Answer' },
  { questionKey: 'faq8Question', answerKey: 'faq8Answer' },
];

const HelpAndSupport = () => {
  const [expandedFaq, setExpandedFaq] = useState(null);
const selectedLanguage = useSelector((s: RootState) => s.selectedLanguage);

  const effectiveLanguage =
    (selectedLanguage && TRANSLATIONS[selectedLanguage as keyof typeof TRANSLATIONS])
      ? (selectedLanguage as keyof typeof TRANSLATIONS)
      : ('English' as keyof typeof TRANSLATIONS);

  const language = TRANSLATIONS[effectiveLanguage] || TRANSLATIONS.English;

  return (
    <ScrollView style={styles.container}>
      {/* Contact Support Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{language.contactSupport}</Text>

        {/* Call Support */}
        <TouchableOpacity style={styles.contactCard} onPress={() => Linking.openURL('tel:1800-123-4567')}>
          <View style={styles.iconCircle}>
            <Phone size={20} color="#10B981" />
          </View>
          <View style={styles.contactText}>
            <Text style={styles.contactTitle}>{language.callSupport}</Text>
            <Text style={styles.contactSubtitle}>{language.supportAvailable}</Text>
          </View>
          <Text style={styles.contactNumber}>1800-123-4567</Text>
        </TouchableOpacity>

        {/* Chat Support */}
        <TouchableOpacity style={styles.contactCard}>
          <View style={styles.iconCircle}>
            <MessageCircle size={20} color="#3B82F6" />
          </View>
          <View style={styles.contactText}>
            <Text style={styles.contactTitle}>{language.chatSupport}</Text>
            <Text style={styles.contactSubtitle}>{language.liveChat}</Text>
          </View>
          <Text style={styles.contactLink}>{language.startChat}</Text>
        </TouchableOpacity>

        {/* Email Support */}
        <TouchableOpacity style={styles.contactCard} onPress={() => Linking.openURL('mailto:support@healthcare.com')}>
          <View style={styles.iconCircle}>
            <Mail size={20} color="#A855F7" />
          </View>
          <View style={styles.contactText}>
            <Text style={styles.contactTitle}>{language.email}</Text>
            <Text style={styles.contactSubtitle}>{language.emailHelp}</Text>
          </View>
          <Text style={styles.contactLink}>support@healthcare.com</Text>
        </TouchableOpacity>
      </View>

      {/* FAQ Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{language.faq}</Text>
        <View style={styles.searchBar}>
          <Search size={20} color="#9CA3AF" />
          <TextInput style={styles.searchInput} placeholder={language.searchFaq} placeholderTextColor="#9CA3AF" />
        </View>
        {faqs.map((faq, index) => (
          <View key={index} style={styles.faqContainer}>
            <TouchableOpacity
              style={styles.faqItem}
              onPress={() => setExpandedFaq(expandedFaq === index ? null : index)}
            >
              <Text style={styles.faqQuestion}>{language[faq.questionKey]}</Text>
              <ChevronDown
                size={20}
                color="#9CA3AF"
                style={{ transform: [{ rotate: expandedFaq === index ? '180deg' : '0deg' }] }}
              />
            </TouchableOpacity>
            {expandedFaq === index && (
              <View style={styles.faqAnswerContainer}>
                <Text style={styles.faqAnswer}>{language[faq.answerKey]}</Text>
              </View>
            )}
          </View>
        ))}
      </View>

      {/* Emergency Support */}
      <View style={styles.emergencySection}>
        <Text style={styles.emergencyTitle}>{language.emergencySupport}</Text>
        <Text style={styles.emergencyText}>{language.emergencyText}</Text>
        <View style={styles.emergencyButtons}>
          <TouchableOpacity style={styles.emergencyButton} onPress={() => Linking.openURL('tel:108')}>
            <Text style={styles.emergencyButtonText}>{language.emergencyCall}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.emergencyButton} onPress={() => Linking.openURL('tel:102')}>
            <Text style={styles.emergencyButtonText}>{language.ambulance}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* App Feedback */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{language.appFeedback}</Text>
        <Text style={styles.feedbackText}>{language.feedbackText}</Text>
        <TouchableOpacity style={styles.feedbackButton}>
          <Text style={styles.feedbackButtonText}>{language.sendFeedback}</Text>
        </TouchableOpacity>
      </View>

      {/* App Information */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{language.appInformation}</Text>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>{language.version}</Text>
          <Text style={styles.infoValue}>{language.versionValue}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>{language.lastUpdated}</Text>
          <Text style={styles.infoValue}>{language.lastUpdatedValue}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>{language.supportHours}</Text>
          <Text style={styles.infoValue}>{language.supportHoursValue}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>{language.responseTime}</Text>
          <Text style={styles.infoValue}>{language.responseTimeValue}</Text>
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#FFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    marginLeft: 8,
  },
  section: {
    backgroundColor: '#FFF',
    marginBottom: 16,
    padding: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 16,
  },
  contactCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  contactText: {
    flex: 1,
  },
  contactTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: '#1F2937',
  },
  contactSubtitle: {
    fontSize: 14,
    color: '#6B7280',
  },
  contactNumber: {
    fontSize: 16,
    fontWeight: '500',
    color: '#3B82F6',
  },
  contactLink: {
    fontSize: 16,
    fontWeight: '500',
    color: '#3B82F6',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#1F2937',
    marginLeft: 8,
  },
  faqContainer: {
    marginBottom: 8,
  },
  faqItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  faqQuestion: {
    fontSize: 16,
    color: '#1F2937',
    fontWeight: '500',
    flex: 1,
  },
  faqAnswerContainer: {
    paddingTop: 8,
  },
  faqAnswer: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
  },
  emergencySection: {
    backgroundColor: '#FEF2F2',
    padding: 16,
    borderRadius: 12,
    margin: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  emergencyTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#DC2626',
    marginBottom: 8,
  },
  emergencyText: {
    fontSize: 14,
    color: '#991B1B',
    marginBottom: 12,
  },
  emergencyButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  emergencyButton: {
    flex: 1,
    backgroundColor: '#DC2626',
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
    marginHorizontal: 4,
  },
  emergencyButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#FFF',
  },
  feedbackText: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 16,
  },
  feedbackButton: {
    backgroundColor: '#E5E7EB',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
  },
  feedbackButtonText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#1F2937',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  infoLabel: {
    fontSize: 14,
    color: '#6B7280',
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1F2937',
  },
});

export default HelpAndSupport;