import type { OnboardingLanguage } from "../onboardingTranslations";

export const onboardingTranslationsPart2: Record<string, Record<OnboardingLanguage, string>> = {
  "step_business_profile": {
    "en": "Business Profile",
    "si": "ව්‍යාපාරික පැතිකඩ",
    "ta": "வணிக சுயவிவரம்"
  },
  "step_industry_selection": {
    "en": "Industry Selection",
    "si": "කර්මාන්ත අංශය තේරීම",
    "ta": "தொழில்துறை தேர்வு"
  },
  "step_store_settings": {
    "en": "Store Settings",
    "si": "වෙළඳසැල් සැකසුම්",
    "ta": "கடை அமைப்புகள்"
  },
  "step_catalog_review": {
    "en": "Catalog Review",
    "si": "නාමාවලි සමාලෝචනය",
    "ta": "பட்டியல் மதிப்பாய்வு"
  },
  "step_payment_setup": {
    "en": "Payment Setup",
    "si": "ගෙවීම් සැකසුම",
    "ta": "கட்டண அமைப்பு"
  },
  "step_counter": {
    "en": "Step {current} of {total}:",
    "si": "පියවර {current} / {total}:",
    "ta": "படி {current} / {total}:"
  },
  "percent_complete": {
    "en": "{percent}% Complete",
    "si": "{percent}% සම්පූර්ණයි",
    "ta": "{percent}% நிறைவு"
  },
  "concurrency_conflict_msg": {
    "en": "Another administrator updated this tenant configuration concurrently. Reload latest settings before saving.",
    "si": "වෙනත් පරිපාලකයෙකු විසින් මෙම ආයතන වින්‍යාසය සමගාමීව යාවත්කාලීන කර ඇත. සුරැකීමට පෙර නවතම සැකසුම් නැවත පූරණය කරන්න.",
    "ta": "மற்றொரு நிர்வாகி இந்த தளத்தின் கட்டமைப்பை ஒரே நேரத்தில் புதுப்பித்துள்ளார். சேமிப்பதற்கு முன் சமீபத்திய அமைப்புகளை மீண்டும் ஏற்றவும்."
  },
  "reload_latest_btn": {
    "en": "Reload Latest",
    "si": "නවතම දත්ත පූරණය කරන්න",
    "ta": "சமீபத்தியதை ஏற்று"
  },
  "draft_saved_success": {
    "en": "Draft saved successfully.",
    "si": "කෙටුම්පත සාර්ථකව සුරකින ලදී.",
    "ta": "வரைவு வெற்றிகரமாக சேமிக்கப்பட்டது."
  },
  "maintenance_saved_success": {
    "en": "Configuration saved cleanly (Revision v{version} · Status preserved: {status}).",
    "si": "වින්‍යාසය සාර්ථකව සුරකින ලදී (සංශෝධනය v{version} · සුරැකි තත්ත්වය: {status}).",
    "ta": "கட்டமைப்பு பாதுகாப்பாக சேமிக்கப்பட்டது (பதிப்பு v{version} · பாதுகாக்கப்பட்ட நிலை: {status})."
  },
  "setup_completed_activating": {
    "en": "Store setup completed! Activating your live storefront...",
    "si": "වෙළඳසැල් සැකසුම සම්පූර්ණයි! ඔබේ සජීවී වෙළඳසැල සක්‍රිය කරමින් පවතී...",
    "ta": "கடை அமைப்பு முடிந்தது! உங்கள் நேரடி கடை செயல்படுத்தப்படுகிறது..."
  },
  "maintenance_review_title": {
    "en": "Maintenance Review & Explicit Overwrite Confirmation",
    "si": "නඩත්තු සමාලෝචනය සහ වින්‍යාස ප්‍රතිලේඛන තහවුරු කිරීම (Overwrite Confirmation)",
    "ta": "பராமரிப்பு மதிப்பாய்வு மற்றும் மேலெழுதல் உறுதிப்படுத்தல் (Overwrite Confirmation)"
  },
  "maintenance_review_desc": {
    "en": "Previous configuration will be preserved in revision history. Onboarding completion status ({status}) will not be reset.",
    "si": "පෙර වින්‍යාසය සංශෝධන ඉතිහාසයේ සංරක්ෂණය කෙරේ. ඇතුළත් කිරීමේ සම්පූර්ණ කිරීමේ තත්ත්වය ({status}) යළි සකසනු නොලැබේ.",
    "ta": "முந்தைய கட்டமைப்பு பதிப்பு வரலாற்றில் பாதுகாக்கப்படும். இணைப்பு நிறைவு நிலை ({status}) மீட்டமைக்கப்படாது."
  },
  "no_field_diffs": {
    "en": "No field-level differences detected from loaded snapshot yet.",
    "si": "පූරණය කළ සටහනට සාපේක්ෂව ක්ෂේත්‍ර මට්ටමේ වෙනස්කම් තවම හමු නොවීය.",
    "ta": "ஏற்றப்பட்ட நிலையிலிருந்து புல அளவிலான மாற்றங்கள் எதுவும் இன்னும் கண்டறியப்படவில்லை."
  },
  "change_reason_label": {
    "en": "Change Reason (Required for Revision & Audit Log)",
    "si": "වෙනස් කිරීමට හේතුව (සංශෝධන සහ විගණන ලොගය සඳහා අනිවාර්යයි)",
    "ta": "மாற்றத்திற்கான காரணம் (பதிப்பு மற்றும் தணிக்கை பதிவிற்கு கட்டாயம்)"
  },
  "change_reason_placeholder": {
    "en": "Describe why this vendor configuration is being updated...",
    "si": "මෙම වෙළඳ වින්‍යාසය යාවත්කාලීන කිරීමට හේතුව විස්තර කරන්න...",
    "ta": "இந்த விற்பனையாளர் கட்டமைப்பு ஏன் புதுப்பிக்கப்படுகிறது என்பதை விவரிக்கவும்..."
  },
  "confirm_overwrite_text": {
    "en": "I confirm overwriting live configuration for {tenantName} ({tenantId}) and preserving the previous revision snapshot without resetting onboarding status.",
    "si": "{tenantName} ({tenantId}) සඳහා සජීවී වින්‍යාසය ප්‍රතිලේඛනය කිරීමටත්, ඇතුළත් කිරීමේ තත්ත්වය වෙනස් නොකර පෙර සංශෝධන සටහන සංරක්ෂණය කිරීමටත් මම එකඟ වෙමි.",
    "ta": "{tenantName} ({tenantId}) க்கான நேரடி கட்டமைப்பை மேலெழுதவும், இணைப்பு நிலையை மீட்டமைக்காமல் முந்தைய பதிப்பைப் பாதுகாக்கவும் உறுதிப்படுத்துகிறேன்."
  },
  "diff_business_name": {
    "en": "Business Name",
    "si": "ව්‍යාපාර නාමය",
    "ta": "வணிகப் பெயர்"
  },
  "diff_display_name": {
    "en": "Display Name",
    "si": "ප්‍රදර්ශන නාමය",
    "ta": "காட்சிப் பெயர்"
  },
  "diff_contact_email": {
    "en": "Contact Email",
    "si": "සම්බන්ධතා විද්‍යුත් තැපෑල",
    "ta": "தொடர்பு மின்னஞ்சல்"
  },
  "diff_contact_phone": {
    "en": "Contact Phone",
    "si": "සම්බන්ධතා දුරකථන අංකය",
    "ta": "தொடர்பு தொலைபேசி"
  },
  "diff_address": {
    "en": "Address",
    "si": "ලිපිනය",
    "ta": "முகவரி"
  },
  "diff_city": {
    "en": "City",
    "si": "නගරය",
    "ta": "நகரம்"
  },
  "diff_country": {
    "en": "Country",
    "si": "රට",
    "ta": "நாடு"
  },
  "diff_industry_template": {
    "en": "Industry Template",
    "si": "කර්මාන්ත ආකෘතිය (Industry Template)",
    "ta": "தொழில்துறை மாதிரி (Industry Template)"
  },
  "diff_store_name": {
    "en": "Store Name",
    "si": "වෙළඳසැල් නාමය",
    "ta": "கடைப் பெயர்"
  },
  "diff_currency": {
    "en": "Currency",
    "si": "මුදල් ඒකකය",
    "ta": "நாணயம்"
  },
  "diff_language": {
    "en": "Language",
    "si": "භාෂාව",
    "ta": "மொழி"
  },
  "diff_support_email": {
    "en": "Support Email",
    "si": "සහය විද්‍යුත් තැපෑල",
    "ta": "ஆதரவு மின்னஞ்சல்"
  },
  "diff_payment_method": {
    "en": "Payment Method",
    "si": "ගෙවීම් ක්‍රමය",
    "ta": "கட்டண முறை"
  },
  "diff_bank_name": {
    "en": "Bank Name",
    "si": "බැංකු නාමය",
    "ta": "வங்கிப் பெயர்"
  },
  "diff_account_holder": {
    "en": "Account Holder",
    "si": "ගිණුම් හිමියා",
    "ta": "கணக்கு வைத்திருப்பவர்"
  },
  "diff_account_number": {
    "en": "Account Number",
    "si": "ගිණුම් අංකය",
    "ta": "கணக்கு எண்"
  },
  "back_btn": {
    "en": "Back",
    "si": "ආපසු",
    "ta": "பின்செல்"
  },
  "save_draft_btn": {
    "en": "Save Draft",
    "si": "කෙටුම්පත සුරකින්න",
    "ta": "வரைவை சேமி"
  },
  "next_step_btn": {
    "en": "Next Step",
    "si": "ඊළඟ පියවර",
    "ta": "அடுத்த படி"
  },
  "save_continue_btn": {
    "en": "Save & Continue",
    "si": "සුරැක ඉදිරියට යන්න",
    "ta": "சேமித்து தொடரவும்"
  },
  "saving_configuration_btn": {
    "en": "Saving Configuration...",
    "si": "වින්‍යාසය සුරකිමින් පවතී...",
    "ta": "கட்டமைப்பு சேமிக்கப்படுகிறது..."
  },
  "confirm_overwrite_btn": {
    "en": "Confirm & Overwrite Configuration",
    "si": "තහවුරු කර වින්‍යාසය යාවත්කාලීන කරන්න",
    "ta": "உறுதிப்படுத்தி கட்டமைப்பை மேலெழுதவும்"
  },
  "activating_store_btn": {
    "en": "Activating Store...",
    "si": "වෙළඳසැල සක්‍රිය කරමින්...",
    "ta": "கடை செயல்படுத்தப்படுகிறது..."
  },
  "complete_activate_btn": {
    "en": "Complete Setup & Activate Store",
    "si": "සැකසුම අවසන් කර වෙළඳසැල සක්‍රිය කරන්න",
    "ta": "அமைப்பை முடித்து கடையை இயக்கவும்"
  },
  "err_load_config": {
    "en": "Failed to load onboarding configuration from database.",
    "si": "දත්ත ගබඩාවෙන් ඇතුළත් කිරීමේ වින්‍යාසය පූරණය කිරීමට අසමත් විය.",
    "ta": "தரவுத்தளத்திலிருந்து இணைப்பு கட்டமைப்பை ஏற்ற முடியவில்லை."
  },
  "err_retrieve_config": {
    "en": "Failed to retrieve onboarding configuration.",
    "si": "ඇතුළත් කිරීමේ වින්‍යාසය ලබා ගැනීමට අසමත් විය.",
    "ta": "இணைப்பு கட்டமைப்பைப் பெற முடியவில்லை."
  },
  "err_save_draft": {
    "en": "Failed to save onboarding draft.",
    "si": "ඇතුළත් කිරීමේ කෙටුම්පත සුරැකීමට අසමත් විය.",
    "ta": "இணைப்பு வரைவைச் சேமிக்க முடியவில்லை."
  },
  "err_network_save_draft": {
    "en": "Network error while saving draft.",
    "si": "කෙටුම්පත සුරැකීමේදී ජාල දෝෂයක් ඇති විය.",
    "ta": "வரைவைச் சேமிக்கும்போது பிணையப் பிழை ஏற்பட்டது."
  },
  "err_business_profile_required": {
    "en": "Please fill in all required business profile fields.",
    "si": "කරුණාකර අනිවාර්ය සියලුම ව්‍යාපාරික පැතිකඩ ක්ෂේත්‍ර සම්පූර්ණ කරන්න.",
    "ta": "தேவையான அனைத்து வணிக சுயவிவரப் புலங்களையும் நிரப்பவும்."
  },
  "err_industry_required": {
    "en": "Please select an industry template.",
    "si": "කරුණාකර කර්මාන්ත අංශ ආකෘතියක් තෝරන්න.",
    "ta": "தயவுசெய்து ஒரு தொழில்துறை வார்ப்புருவைத் தேர்ந்தெடுக்கவும்."
  },
  "err_store_settings_required": {
    "en": "Please fill in store name and support email.",
    "si": "කරුණාකර වෙළඳසැල් නාමය සහ සහය විද්‍යුත් තැපැල් ලිපිනය ඇතුළත් කරන්න.",
    "ta": "கடைப் பெயர் மற்றும் ஆதரவு மின்னஞ்சலை உள்ளிடவும்."
  },
  "err_catalog_confirm_required": {
    "en": "Please confirm template preview before proceeding.",
    "si": "ඉදිරියට යාමට පෙර ආකෘති පෙරදසුන තහවුරු කරන්න.",
    "ta": "தொடர்வதற்கு முன் வார்ப்புரு முன்னோட்டத்தை உறுதிப்படுத்தவும்."
  },
  "err_change_reason_required": {
    "en": "Please enter a change reason (minimum 5 characters) for audit and revision tracking.",
    "si": "විගණන සහ සංශෝධන සටහන් සඳහා වෙනස් කිරීමට හේතුව (අවම අක්ෂර 5ක්) ඇතුළත් කරන්න.",
    "ta": "தணிக்கை மற்றும் பதிப்பு கண்காணிப்பிற்காக மாற்றத்திற்கான காரணத்தை (குறைந்தபட்சம் 5 எழுத்துகள்) உள்ளிடவும்."
  },
  "err_overwrite_confirm_required": {
    "en": "Explicit overwrite confirmation is required before updating vendor store configuration.",
    "si": "වෙළඳසැල් වින්‍යාසය යාවත්කාලීන කිරීමට පෙර පැහැදිලි ප්‍රතිලේඛන තහවුරු කිරීම අවශ්‍ය වේ.",
    "ta": "விற்பனையாளர் கடை கட்டமைப்பைப் புதுப்பிப்பதற்கு முன் வெளிப்படையான மேலெழுதல் உறுதிப்படுத்தல் தேவை."
  },
  "err_apply_maintenance": {
    "en": "Failed to apply vendor configuration update.",
    "si": "වෙළඳ වින්‍යාස යාවත්කාලීන කිරීම යෙදීමට අසමත් විය.",
    "ta": "விற்பனையாளர் கட்டமைப்பு புதுப்பிப்பைப் பயன்படுத்த முடியவில்லை."
  },
  "err_network_maintenance": {
    "en": "Network error applying configuration update.",
    "si": "වින්‍යාස යාවත්කාලීන කිරීම යෙදීමේදී ජාල දෝෂයක් ඇති විය.",
    "ta": "கட்டமைப்பு புதுப்பிப்பைப் பயன்படுத்தும்போது பிணையப் பிழை ஏற்பட்டது."
  },
  "err_finalize_setup": {
    "en": "Failed to finalize store setup. You can safely retry.",
    "si": "වෙළඳසැල් සැකසුම අවසන් කිරීමට අසමත් විය. ඔබට ආරක්ෂිතව නැවත උත්සාහ කළ හැක.",
    "ta": "கடை அமைப்பை இறுதி செய்ய முடியவில்லை. நீங்கள் பாதுகாப்பாக மீண்டும் முயற்சிக்கலாம்."
  },
  "err_network_finalize": {
    "en": "Network error while finalizing store setup. You can safely retry.",
    "si": "වෙළඳසැල් සැකසුම අවසන් කිරීමේදී ජාල දෝෂයක් ඇති විය. ඔබට ආරක්ෂිතව නැවත උත්සාහ කළ හැක.",
    "ta": "கடை அமைப்பை இறுதி செய்யும்போது பிணையப் பிழை ஏற்பட்டது. நீங்கள் மீண்டும் முயற்சிக்கலாம்."
  },
  "bp_title": {
    "en": "Business Profile",
    "si": "ව්‍යාපාරික පැතිකඩ",
    "ta": "வணிக சுயவிவரம்"
  },
  "bp_subtitle": {
    "en": "Provide your core business identity and contact details for store registration.",
    "si": "වෙළඳසැල් ලියාපදිංචිය සඳහා ඔබේ මූලික ව්‍යාපාරික අනන්‍යතාවය සහ සම්බන්ධතා තොරතුරු සපයන්න.",
    "ta": "கடை பதிவிற்கான உங்கள் முதன்மை வணிக அடையாளம் மற்றும் தொடர்பு விவரங்களை வழங்கவும்."
  },
  "bp_legal_name": {
    "en": "Legal Business Name",
    "si": "නීතිමය ව්‍යාපාර නාමය",
    "ta": "சட்டபூர்வ வணிகப் பெயர்"
  },
  "bp_legal_name_ph": {
    "en": "e.g. Ceylon Organics (Pvt) Ltd",
    "si": "උදා: Ceylon Organics (Pvt) Ltd",
    "ta": "எ.கா: Ceylon Organics (Pvt) Ltd"
  },
  "bp_display_name": {
    "en": "Store Display Name",
    "si": "වෙළඳසැල් ප්‍රදර්ශන නාමය",
    "ta": "கடை காட்சிப் பெயர்"
  },
  "bp_display_name_ph": {
    "en": "e.g. Ceylon Spices Store",
    "si": "උදා: ලංකා කුළුබඩු වෙළඳසැල",
    "ta": "எ.கா: சிலோன் மசாலா கடை"
  },
  "bp_contact_email": {
    "en": "Business Contact Email",
    "si": "ව්‍යාපාරික සම්බන්ධතා විද්‍යුත් තැපෑල",
    "ta": "வணிகத் தொடர்பு மின்னஞ்சல்"
  },
};
