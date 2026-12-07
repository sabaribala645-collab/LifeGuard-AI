"use client";
import { useEffect, useSyncExternalStore } from "react";
import { Languages } from "lucide-react";
import { api } from "./api";

type Language = "en" | "ta";
const key = "lifeguard.publicLanguage";
const eventName = "lifeguard-public-language";
let current: Language = "en";

function readLanguage(): Language {
  try {
    const stored = localStorage.getItem(key);
    return stored === "ta" || stored === "en" ? stored : current;
  } catch {
    return current;
  }
}
function subscribe(notify: () => void) {
  window.addEventListener(eventName, notify);
  window.addEventListener("storage", notify);
  return () => {
    window.removeEventListener(eventName, notify);
    window.removeEventListener("storage", notify);
  };
}
function changeLanguage(language: Language) {
  current = language;
  try {
    localStorage.setItem(key, language);
  } catch {
    // The choice still applies in this tab when browser storage is disabled.
  }
  window.dispatchEvent(new Event(eventName));
}
const tamil: Record<string, string> = {
  Primary: "முதன்மை வழிசெலுத்தல்",
  Features: "சிறப்பம்சங்கள்",
  "How it works": "செயல்படும் விதம்",
  Privacy: "தனியுரிமை",
  "Log in": "உள்நுழை",
  "Get started": "தொடங்கு",
  "PERSONAL LIFE ADMINISTRATION": "தனிப்பட்ட பொறுப்புகள்",
  "Your life admin,": "உங்கள் பொறுப்புகள்,",
  "in order.": "சீரான முறையில்.",
  "Documents, renewals, bills and family responsibilities. One private workspace to keep track of what’s due and what to do next.":
    "ஆவணங்கள், புதுப்பிப்புகள், கட்டணங்கள், குடும்பப் பொறுப்புகள். அடுத்ததாக என்ன செய்ய வேண்டும், எப்போது செய்ய வேண்டும் என்பதைக் கண்காணிக்க ஒரே தனிப்பட்ட பணியிடம்.",
  "Create your workspace": "பணியிடத்தை உருவாக்கு",
  "Opening…": "திறக்கிறது…",
  "Explore demo": "மாதிரியைப் பாருங்கள்",
  "A green planner, keys and a calendar on a sunlit desk":
    "வெளிச்சமான மேசையில் பச்சை நாட்குறிப்பு, சாவிகள் மற்றும் நாள்காட்டி",
  "EXAMPLE RENEWAL": "புதுப்பிப்பு எடுத்துக்காட்டு",
  "Vehicle insurance": "வாகனக் காப்பீடு",
  "In 7 days": "7 நாட்களில்",
  "Private document vault": "தனிப்பட்ட ஆவணப் பெட்டகம்",
  "Timely reminders": "சரியான நேரத்தில் நினைவூட்டல்கள்",
  "Connected responsibilities": "இணைக்கப்பட்ட பொறுப்புகள்",
  "THE WORKSPACE": "பணியிடம்",
  "Everything that needs": "உங்கள் கவனம் தேவைப்படும்",
  "your attention.": "அனைத்தும்.",
  "Bring the paperwork, payments and plans that usually live in different places into one view.":
    "வெவ்வேறு இடங்களில் உள்ள ஆவணங்கள், கட்டணங்கள் மற்றும் திட்டங்களை ஒரே இடத்தில் பாருங்கள்.",
  "Documents & renewals": "ஆவணங்களும் புதுப்பிப்புகளும்",
  "Keep your licences, policies and warranties together. See what expires next.":
    "உரிமங்கள், காப்பீடுகள், உத்தரவாதங்களை ஒரே இடத்தில் வையுங்கள். அடுத்து எது காலாவதியாகும் எனப் பாருங்கள்.",
  "Money & commitments": "பணமும் நிதிப் பொறுப்புகளும்",
  "See bills, subscriptions and expected refunds alongside upcoming renewals.":
    "கட்டணங்கள், சந்தாக்கள், எதிர்பார்க்கும் பணத் திருப்பல்கள் மற்றும் புதுப்பிப்புகளை ஒன்றாகப் பாருங்கள்.",
  "Assets & activities": "சொத்துகளும் செயல்பாடுகளும்",
  "Connect a trip to your vehicle and paperwork. Find gaps while there’s time to act.":
    "பயணத்துடன் வாகனத்தையும் ஆவணங்களையும் இணைக்கவும். குறைபாடுகளை முன்கூட்டியே கண்டறியவும்.",
  "HOW IT WORKS": "செயல்படும் விதம்",
  "From a document": "ஆவணத்தில் தொடங்கி",
  "to a": "செயலை",
  "done deal.": "முடிக்கும் வரை.",
  "A bike trip starts with a date. LifeGuard connects the trip with the records that could affect it.":
    "இருசக்கர வாகனப் பயணத்திற்கு ஒரு தேதியைத் தேர்வு செய்யுங்கள். பயணத்துக்குத் தேவையான பதிவுகளை LifeGuard இணைக்கும்.",
  "Capture the details": "விவரங்களைப் பதிவிடுங்கள்",
  "Upload an insurance document or enter its expiry yourself. Review the date before saving.":
    "காப்பீட்டு ஆவணத்தைப் பதிவேற்றுங்கள் அல்லது காலாவதி தேதியை உள்ளிடுங்கள். சேமிப்பதற்கு முன் தேதியைச் சரிபார்க்கவும்.",
  "Plan ahead": "முன்கூட்டியே திட்டமிடுங்கள்",
  "Link your bike to a trip. Check whether its insurance will cover the full travel period.":
    "பயணத்துடன் வாகனத்தை இணைக்கவும். பயணம் முழுவதும் காப்பீடு செல்லுபடியாகுமா எனச் சரிபார்க்கவும்.",
  "Close the loop": "புதுப்பிப்பை நிறைவு செய்யுங்கள்",
  "Confirm the renewed policy, record the expense and review the updated trip readiness.":
    "புதுப்பிக்கப்பட்ட காப்பீட்டை உறுதிசெய்து செலவைப் பதிவிடுங்கள். பின்னர் பயணத் தயார்நிலையைப் பாருங்கள்.",
  "Your records stay personal.": "உங்கள் பதிவுகள் தனிப்பட்டவை.",
  "Private records belong to their owner. Choose which responsibilities to share with family and review extracted information before it becomes a reminder.":
    "தனிப்பட்ட பதிவுகள் உரிமையாளருக்குச் சொந்தமானவை. எவற்றைக் குடும்பத்துடன் பகிர வேண்டும் என்பதைத் தேர்வு செய்யுங்கள். ஆவணத்திலிருந்து பெறப்பட்ட தகவலை நினைவூட்டலாக மாற்றுவதற்கு முன் சரிபார்க்கவும்.",
  "GETTING STARTED": "தொடங்குவதற்கு",
  "A few details.": "சில விவரங்கள்.",
  "Can I try LifeGuard before signing up?":
    "கணக்கு தொடங்கும் முன் LifeGuard பயன்படுத்திப் பார்க்கலாமா?",
  "Yes. Explore a separate demo workspace with fictional assets, dates and commitments.":
    "ஆம். கற்பனையான சொத்துகள், தேதிகள் மற்றும் பொறுப்புகள் உள்ள தனி மாதிரிப் பணியிடத்தைப் பயன்படுத்திப் பார்க்கலாம்.",
  "How much does it cost?": "எவ்வளவு செலவாகும்?",
  "This local edition is free to use. Paid hosting and optional AI services would have their own costs. There are no paid plans or billing in this edition.":
    "இந்த உள்ளூர் பதிப்பு இலவசம். வெளிப்புற சேவையகம் அல்லது விருப்பமான AI சேவைக்கு தனிக் கட்டணம் இருக்கலாம். இந்தப் பதிப்பில் கட்டணத் திட்டங்கள் இல்லை.",
  "Do I need an AI account?": "AI கணக்கு தேவையா?",
  "You can enter responsibilities, review dates, track money and check activity readiness without an AI provider.":
    "AI கணக்கு இல்லாமலேயே பொறுப்புகளைப் பதிவிடலாம், தேதிகளைச் சரிபார்க்கலாம், பணத்தைக் கண்காணிக்கலாம், தயார்நிலையைப் பார்க்கலாம்.",
  "Which responsibilities can I track?": "எந்தப் பொறுப்புகளைக் கண்காணிக்கலாம்?",
  "Start with a licence, vehicle service, monthly payment, job application or an appointment. You can also add a custom responsibility.":
    "உரிமம், வாகனப் பராமரிப்பு, மாதக் கட்டணம், வேலை விண்ணப்பம் அல்லது சந்திப்பைச் சேர்த்துத் தொடங்கலாம். உங்கள் சொந்தப் பொறுப்பையும் சேர்க்கலாம்.",
  "One Platform. Every Responsibility.": "ஒரே தளம். அனைத்துப் பொறுப்புகளும்.",
  "One Platform.": "ஒரே தளம்.",
  "Every Responsibility.": "அனைத்துப் பொறுப்புகளும்.",
  "Welcome back.": "மீண்டும் வரவேற்கிறோம்.",
  "Create your workspace.": "உங்கள் பணியிடத்தை உருவாக்குங்கள்.",
  "Recover your account.": "உங்கள் கணக்கை மீட்டெடுக்கவும்.",
  "Set a new password.": "புதிய கடவுச்சொல்லை அமைக்கவும்.",
  "Verify your email.": "மின்னஞ்சலைச் சரிபார்க்கவும்.",
  "Request a new code.": "புதிய குறியீட்டைக் கோரவும்.",
  "Create account": "கணக்கை உருவாக்கு",
  "Send reset code": "மீட்புக் குறியீட்டை அனுப்பு",
  "Save password": "கடவுச்சொல்லைச் சேமி",
  "Verify email": "மின்னஞ்சலை உறுதிசெய்",
  "Send verification code": "சரிபார்ப்புக் குறியீட்டை அனுப்பு",
  "Enter the code sent to your email.":
    "மின்னஞ்சலுக்கு அனுப்பிய குறியீட்டை உள்ளிடவும்.",
  "Saved.": "சேமிக்கப்பட்டது.",
  "Back to home": "முகப்புக்குத் திரும்பு",
  "Open your personal life administration workspace.":
    "உங்கள் தனிப்பட்ட பொறுப்புகளை நிர்வகிக்கும் பணியிடத்தைத் திறக்கவும்.",
  "Keep your important dates and responsibilities together.":
    "முக்கிய தேதிகளையும் பொறுப்புகளையும் ஒன்றாக வைத்திருக்கவும்.",
  "Use the one-time code from your email.":
    "மின்னஞ்சலில் வந்த ஒருமுறைக் குறியீட்டைப் பயன்படுத்தவும்.",
  "Enter the email address associated with your account.":
    "உங்கள் கணக்குடன் இணைந்த மின்னஞ்சலை உள்ளிடவும்.",
  "Your name": "உங்கள் பெயர்",
  "Email address": "மின்னஞ்சல் முகவரி",
  "One-time code": "ஒருமுறைக் குறியீடு",
  Password: "கடவுச்சொல்",
  "Hide password": "கடவுச்சொல்லை மறை",
  "Show password": "கடவுச்சொல்லைக் காட்டு",
  "Use at least 12 characters.": "குறைந்தது 12 எழுத்துகளைப் பயன்படுத்தவும்.",
  "Working…": "செயல்படுகிறது…",
  "Forgot your password?": "கடவுச்சொல்லை மறந்துவிட்டீர்களா?",
  "I have a reset code": "என்னிடம் மீட்புக் குறியீடு உள்ளது",
  "Send another code": "மற்றொரு குறியீட்டை அனுப்பு",
  "New to LifeGuard?": "LifeGuard-க்கு புதியவரா?",
  "Create an account": "கணக்கைத் தொடங்கு",
  "Already have an account?": "ஏற்கெனவே கணக்கு உள்ளதா?",
  "Return to login": "உள்நுழைவுக்குத் திரும்பு",
  "WORKSPACE SETUP": "பணியிட அமைப்பு",
  "Review your suggestions.": "பரிந்துரைகளைச் சரிபார்க்கவும்.",
  "What do you look after?": "எவற்றை நிர்வகிக்கிறீர்கள்?",
  "Enter the date you want to act on each suggestion. Leave a date blank to skip it.":
    "ஒவ்வொரு பரிந்துரைக்கும் செயலைத் தொடங்க விரும்பும் தேதியை உள்ளிடவும். தவிர்க்க விரும்பினால் தேதியைக் காலியாக விடவும்.",
  "Choose the responsibilities you want to organize. You can add others at any time.":
    "ஒழுங்குபடுத்த விரும்பும் பொறுப்புகளைத் தேர்வு செய்யுங்கள். பிறகு வேறு பொறுப்புகளையும் சேர்க்கலாம்.",
  Documents: "ஆவணங்கள்",
  Vehicles: "வாகனங்கள்",
  Insurance: "காப்பீடு",
  "Financial commitments": "நிதிப் பொறுப்புகள்",
  Subscriptions: "சந்தாக்கள்",
  "Family responsibilities": "குடும்பப் பொறுப்புகள்",
  "Upcoming travel": "வரவிருக்கும் பயணம்",
  "Review driving licence expiry": "ஓட்டுநர் உரிமக் காலாவதியைச் சரிபார்",
  "Schedule vehicle maintenance": "வாகனப் பராமரிப்பைத் திட்டமிடு",
  "Review insurance renewal": "காப்பீட்டுப் புதுப்பிப்பைச் சரிபார்",
  "Check monthly payment": "மாதக் கட்டணத்தைச் சரிபார்",
  "Review subscription renewal": "சந்தாப் புதுப்பிப்பைச் சரிபார்",
  "Review household responsibilities": "குடும்பப் பொறுப்புகளைச் சரிபார்",
  "Prepare travel documents": "பயண ஆவணங்களைத் தயார் செய்",
  "Confirm and continue": "உறுதிப்படுத்தித் தொடரவும்",
  Back: "பின்னால்",
  "Review suggestions": "பரிந்துரைகளைச் சரிபார்",
  "Skip for now": "இப்போது தவிர்",
  "Email or password is incorrect": "மின்னஞ்சல் அல்லது கடவுச்சொல் தவறாக உள்ளது",
  "This email is already registered": "இந்த மின்னஞ்சல் ஏற்கெனவே பதிவுசெய்யப்பட்டுள்ளது",
  "Sign in to continue": "தொடர உள்நுழையவும்",
  "Verify your email to sign in": "உள்நுழைய மின்னஞ்சலை உறுதிப்படுத்தவும்",
  "If your account is eligible, check your email for the code.": "உங்கள் கணக்கு தகுதியானதாக இருந்தால், குறியீட்டிற்கு உங்கள் மின்னஞ்சலைச் சரிபார்க்கவும்.",
  "Password changed. Sign in with your new password.": "கடவுச்சொல் மாற்றப்பட்டது. புதிய கடவுச்சொல்லுடன் உள்நுழையவும்.",
  "Account created. Sign in to continue.": "கணக்கு உருவாக்கப்பட்டது. தொடர உள்நுழையவும்.",
  "Email verified. Sign in to continue.": "மின்னஞ்சல் உறுதிப்படுத்தப்பட்டது. தொடர உள்நுழையவும்.",
  "Account email delivery is not configured": "கணக்கிற்கான மின்னஞ்சல் சேவை அமைக்கப்படவில்லை",
  "Account email delivery is unavailable": "கணக்கிற்கான மின்னஞ்சல் சேவை தற்போது கிடைக்கவில்லை",
  "Too many attempts. Try again in 15 minutes.": "பல முயற்சிகள் செய்யப்பட்டுள்ளன. 15 நிமிடங்களில் மீண்டும் முயற்சிக்கவும்.",
  "Code is invalid or expired": "குறியீடு தவறானது அல்லது காலாவதியாகிவிட்டது",
  "Request failed. Please try again.":
    "கோரிக்கை தோல்வியடைந்தது. மீண்டும் முயற்சி செய்யவும்.",
};

export function usePublicLanguage() {
  const language = useSyncExternalStore(
    subscribe,
    readLanguage,
    () => "en" as Language,
  );
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);
  const t = (value: string) =>
    language === "ta" ? (tamil[value] ?? value) : value;
  return { language, t };
}
export function LanguageButton() {
  const { language } = usePublicLanguage();
  const interactive = useSyncExternalStore(subscribe, () => true, () => false);
  const next = language === "en" ? "ta" : "en";
  return (
    <button
      type="button"
      className="lg-language-button"
      disabled={!interactive}
      onClick={() => changeLanguage(next)}
      aria-label={
        next === "ta"
          ? "Switch to Tamil · தமிழுக்கு மாற்று"
          : "Switch to English · ஆங்கிலத்திற்கு மாற்று"
      }
      lang={next}
    >
      <Languages size={15} aria-hidden="true" />{" "}
      {next === "ta" ? "தமிழ்" : "English"}
    </button>
  );
}
export function saveNewWorkspaceLanguage(language: Language) {
  return api("/preferences", {
    method: "PATCH",
    body: JSON.stringify({ language }),
  });
}
