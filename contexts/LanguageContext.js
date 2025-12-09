// contexts/LanguageContext.js
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

const LanguageContext = createContext();
const STORAGE_KEY = "APP_LANG"; // "en" | "ne"

const strings = {
  en: {
    progress: "Progress",
    home: "Home",
    home_title: "Chronological",
    home_title1: "Nepali Bible",
    saved: "Saved",
    completed: "Completed",
    comments: "Comments",

    mark_complete: "Mark Complete",
    continue: "Continue",
    settings: "Settings",
    language: "Language",
    theme: "Theme",

    home_subtitle: "Journey Through Scripture",
    introduction: "Introduction",
    intro_card_title: "How to use this app",
    intro_card_desc: "Watch a short walkthrough of the reading plan, progress, and features.",
    watch_intro: "Watch intro",
    continue_left_off: "Continue Where You Left Off",

    testaments: "Testaments",
    old_testament: "Old Testament",
    new_testament: "New Testament",

    completed_days: "Completed: {count} days",
    overall_progress: "Overall Progress",
    days_completed: "Days Completed",
    days_remaining: "Days Remaining",

    start_day1: "Start Day 1",
    continue_day: "Continue Day {day}",

    status_all_done: "All days completed! Starting from beginning.",
    status_continue: "Continuing {testament} - Day {day}",

    video_label: "Video",
    day_label: "Day {day}",
    loading_video: "Loading video...",
    retry: "Retry",
    go_back: "Go Back",

    save: "Save",
    share: "Share",
    invalid_video_url: "Invalid video URL",
    video_load_error: "Unable to load video. Please try again.",
    video_not_found: "Video not found for Day {day} in {testament}.",

    please_login_feature: "Please log in to use this feature.",
    marked_complete: "Day marked as complete!",
    marked_incomplete: "Day marked as incomplete!",

    saved_later: "Saved for later",
    removed_saved: "Removed from Saved",

    todays_reflection: "Today's Reflection",
    reflection_text:
      "Take a moment to reflect on what you learned today. How can you apply this to your life?",

    share_message:
      "Check out Day {day} of my {testament} video series: {title}",

    guest: "Guest",
    edit_profile: "Edit Profile",
    signin_or_create: "Sign in or create account",
    signin_best_experience: "Sign in to get the best experience",
    signin_sync_desc:
      "Sync your progress, completed, and saved videos across all your devices.",

    collections: "Collections",
    reset_all_progress: "Reset all progress",
    reset_last_viewed: "Reset last viewed",

    sign_out: "Sign Out",

    please_signin_reset_progress: "Please sign in to reset progress.",
    progress_reset_done: "All progress has been reset.",
    progress_reset_fail: "Failed to reset progress. Please try again.",

    please_signin_reset_last: "Please sign in to reset last viewed.",
    last_viewed_reset_done: "Last viewed has been reset.",
    last_viewed_reset_fail: "Failed to reset last viewed. Please try again.",

    percent_complete: "{percent}% Complete",

    welcome_title: "Reading & Listening\nChronologically",
    welcome_content:
      "Welcome to your daily spiritual journey through the Bible in chronological order.",
    welcome_verse:
      "Read and listen through the Bible in chronological order, day by day.",

    daily_journey_title: "Daily Journey",
    daily_journey_content:
      "Walk through scripture day by day in historical order. Build a consistent Bible reading habit.",
    daily_journey_verse:
      "\"Man shall not live by bread alone…\" - Matthew 4:4",

    track_progress_title: "Track Progress",
    track_progress_content:
      "Mark days as completed and watch your progress grow.",
    track_progress_verse:
      "\"I can do all things through him…\" - Philippians 4:13",

    reflect_grow_title: "Reflect & Grow",
    reflect_grow_content:
      "Take time to reflect on each day's reading.",
    reflect_grow_verse:
      "\"Be transformed by the renewal of your mind.\" - Romans 12:2",

    comment_singular: "comment",
    comment_plural: "comments",
    like: "Like",
    liked: "Liked",
    reply: "Reply",
    like_singular: "like",
    like_plural: "likes",
    loading_comments: "Loading comments...",
    no_comments_yet: "No comments yet.",
    write_comment_placeholder: "Write a comment...",
    signin_to_comment: "Sign in to write a comment",
    replying_to: "Replying to {name}: {text}",

    signin_required: "Sign in required",
    signin_to_action: "Please sign in to {action}.",
    go_to_login: "Go to login",
    cancel: "Cancel",
    delete: "Delete",
    error: "Error",
    post_comment_fail: "Could not post comment.",
    delete_comment_q: "Delete comment?",
    delete_comment_desc: "This will also delete its replies.",
    delete_comment_fail: "Could not delete comment.",
    user: "User",

    use_feature: "use this feature",
    write_comment: "write a comment",
    like_comments: "like comments",
    saved_videos: "Saved Videos",
    login_required: "Login required",

    saved_login_gate_text:
      "Saved videos are linked to your account. Please log in to use this feature.",
    completed_login_gate_text:
      "Completed videos are linked to your account. Please log in to use this feature.",

    login_signup: "Log in / Sign up",
    loading_saved_videos: "Loading saved videos...",
    no_saved_videos_yet: "No saved videos yet",
    tap_bookmark_to_save:
      "Tap the bookmark icon to save it for later.",

    saved_count: "{count} saved",
    unsave: "Unsave",

    completed_videos: "Completed Videos",
    loading_completed_videos: "Loading completed videos...",

    completed_count_line: "{done} of {total} videos completed",
    all: "All",

    no_completed_videos_yet: "No videos completed yet",
    no_old_completed_videos_yet:
      "No Old Testament videos completed yet",
    no_new_completed_videos_yet:
      "No New Testament videos completed yet",

    mark_complete_to_see_here:
      "Mark videos as complete to see them here",

    your_progress: "Your Progress",
    overall_progress_line: "Overall: {done}/{total} days ({pct}%)",
    select_testament: "Select Testament",
    days_completed_line: "{done} of {total} days completed",
    completed_fraction: "{done}/{total} completed",
    loading_videos: "Loading videos...",

    intro_how_plan_works_title: "How this reading plan works",
    intro_how_plan_works_body_1:
      "This intro video explains how the plan works.",
    intro_how_plan_works_body_2:
      "You can always return to this video from Home.",

    start_from_day_1: "Start from Day 1",
    open_video: "Open video",
    open_menu: "Open menu",
    day: "Day",

    success: "Success",
    something_wrong: "Something went wrong.",

    sign_in: "Sign In",
    new_here: "New here?",
    create_account: "Create an account",
    sign_in_with_email: "Sign In With Email",
    email: "Email",
    password: "Password",
    login_fill_fields: "Please enter email and password",
    login_invalid_email: "Enter a valid email",
    login_success: "Logged in successfully!",
    login_failed: "Login Failed",
    login_invalid_credentials: "Invalid credentials",
    continue_without_account: "Continue without account",
    offline_mode: "Offline Mode",
    offline_mode_desc:
      "Without login, progress won't sync.",
    continue_offline: "Continue Offline",

    create_account_title: "Create an Account",
    already_have_account: "Already have an account?",
    sign_up_with_email: "Sign Up With Your Email",
    full_name: "Full Name",
    password_min: "Password (min 6 characters)",
    confirm_password: "Confirm Password",
    create_account_btn: "Create Account",
    register_fill_fields: "Please fill in all fields",
    register_invalid_email: "Enter a valid email",
    register_password_length: "Password must be at least 6 characters",
    register_password_mismatch: "Passwords do not match",
    register_success: "Account created successfully!",
    register_failed: "Registration Failed",
    register_failed_generic: "Could not create account",

    profile: "Profile",
    your_name: "Your name",
    name: "Name",
    address: "Address",
    add_address: "Add an address",

    sign_in_to_set_avatar: "Sign in to set an avatar.",
    media_permission_needed:
      "Permission to access media library required.",
    avatar_upload_failed: "Avatar upload failed.",
    avatar_updated: "Avatar updated",

    edit_name: "Edit name",
    edit_address: "Edit address",
    type_here: "Type here...",
    name_empty: "Name cannot be empty.",
    profile_updated: "Profile updated",
    profile_update_failed: "Failed to update profile.",

    sign_out_confirm: "Sign out from this device?",
    signed_out: "Signed out",
    sign_out_error: "Error signing out.",
    no_email: "No email",

    of: "of",

    manage_account: "Manage My Account",
    manage_account_desc:
      "Remove your account from this device or delete permanently.",

    remove_account_device: "Remove account from this device",
    remove_account_device_desc:
      "Logs you out and clears account data on this device.",
    remove_account_device_desc_short:
      "Only removes from this device.",
    remove_device_btn: "Remove from this device",
    account_removed_device: "Account removed from this device",
    remove_failed: "Failed to remove.",

    delete_account_permanent: "Delete account permanently",
    delete_account_permanent_desc:
      "This cannot be undone.",
    delete_permanent_btn: "Delete permanently",
    delete_permanent_q: "Delete permanently?",
    delete_permanent_desc:
      "This action is irreversible.",
    delete_forever: "Delete Forever",
    confirm_delete_title: "Confirm Permanent Deletion",
    confirm_delete_subtitle:
      "Enter password to continue.",
    enter_password: "Please enter your password.",
    delete_failed: "Failed to delete account.",
    account_deleted: "Account permanently deleted.",

    sign_in_first: "Please sign in first.",
    remove: "Remove",

    support: "Support",
    send_feedback: "Send Feedback",
    report_bug: "Report a Bug",

    welcome_slide2_title: "How to Read and Listen",
    welcome_slide2_content:
      "Read and listen in order…",
    welcome_slide3_title: "What is a Chronological Bible?",
    welcome_slide3_content:
      "A chronological Bible arranges events…",
    welcome_slide4_title: "Creative GIL Studio",
    welcome_slide4_content:
      "All videos are available on YouTube.",
    welcome_slide4_verse:
      "Tap below to open the official YouTube channel.",
    welcome_youtube_button: "Open YouTube Channel",
  },
  ne: {
  support: "सहयोग",
  send_feedback: "फिडब्याक पठाउनुहोस्",
  report_bug: "समस्या रिपोर्ट गर्नुहोस्",

  progress: "प्रगति",
  home: "गृहपृष्ठ",
  home_title: "कालानुक्रमिक",
  home_title1: "नेपाली बाइबल",

  saved: "सेभ गरिएको",
  completed: "पूरा गरिएको",
  comments: "टिप्पणीहरू",

  mark_complete: "पूरा भयो भनेर चिन्ह लगाउनुहोस्",
  continue: "जारी राख्नुहोस्",
  settings: "सेटिङ्स",
  language: "भाषा",
  theme: "थिम",

  home_subtitle: "परमेश्वरको वचनको यात्रा",
  introduction: "परिचय",
  intro_card_title: "यो एप कसरी प्रयोग गर्ने",
  intro_card_desc: "पठन योजना, प्रगति, र सुविधाहरूको छोटो परिचय भिडियो हेर्नुहोस्।",
  watch_intro: "परिचय हेर्नुहोस्",
  continue_left_off: "जहाँ छोड्नुभयो त्यहीँबाट जारी राख्नुहोस्",

  testaments: "विधानहरू",
  old_testament: "पुरानो करार",
  new_testament: "नयाँ करार",

  completed_days: "पूरा गरिएको: {count} दिन",
  overall_progress: "समग्र प्रगति",
  days_completed: "पूरा भएका दिनहरू",
  days_remaining: "बाँकी दिनहरू",

  start_day1: "पहिलो दिन सुरु गर्नुहोस्",
  continue_day: "दिन {day} जारी राख्नुहोस्",

  status_all_done: "सबै दिनहरू पूरा भए! फेरि सुरु हुँदैछ।",
  status_continue: "{testament} - दिन {day} जारी राख्दै",

  video_label: "भिडियो",
  day_label: "दिन {day}",
  loading_video: "भिडियो लोड हुँदैछ...",
  retry: "फेरि प्रयास गर्नुहोस्",
  go_back: "पछाडि जानुहोस्",

  save: "सेभ गर्नुहोस्",
  share: "साझा गर्नुहोस्",
  invalid_video_url: "भिडियोको लिंक गलत छ",
  video_load_error: "भिडियो लोड गर्न सकिएन। फेरि प्रयास गर्नुहोस्।",
  video_not_found: "{testament} को दिन {day} को भिडियो भेटिएन।",

  please_login_feature: "यो सुविधा प्रयोग गर्न कृपया लगइन गर्नुहोस्।",
  marked_complete: "दिन पूरा भयो भनेर चिन्ह लगाइयो!",
  marked_incomplete: "दिन अपूर्ण भयो भनेर चिन्ह लगाइयो!",

  saved_later: "पछि हेर्न सेभ गरियो",
  removed_saved: "सेभ गरिएकोबाट हटाइयो",

  todays_reflection: "आजको मनन",
  reflection_text:
    "आज तपाईंले सिकेको कुरामाथि केही समय मनन गर्नुहोस्। यसलाई आफ्नो जीवनमा कसरी लागू गर्न सक्नुहुन्छ?",

  share_message:
    "मेरो {testament} भिडियो श्रृंखलाको दिन {day} हेर्नुहोस्: {title}",

  guest: "अतिथि",
  edit_profile: "प्रोफाइल सम्पादन गर्नुहोस्",
  signin_or_create: "लगइन गर्नुहोस् वा खाता बनाउनुहोस्",
  signin_best_experience: "सर्वोत्तम अनुभवका लागि लगइन गर्नुहोस्",
  signin_sync_desc:
    "तपाईंको प्रगति, पूरा गरिएको र सेभ गरिएको भिडियो सबै डिभाइसमा सिङ्क गर्नुहोस्।",

  collections: "सङ्ग्रह",
  reset_all_progress: "सबै प्रगति रिसेट गर्नुहोस्",
  reset_last_viewed: "अन्तिम हेरेको रिसेट गर्नुहोस्",

  sign_out: "साइन आउट",

  please_signin_reset_progress: "प्रगति रिसेट गर्न कृपया लगइन गर्नुहोस्।",
  progress_reset_done: "सबै प्रगति रिसेट गरियो।",
  progress_reset_fail: "प्रगति रिसेट गर्न सकिएन। फेरि प्रयास गर्नुहोस्।",

  please_signin_reset_last: "अन्तिम हेरेको रिसेट गर्न कृपया लगइन गर्नुहोस्।",
  last_viewed_reset_done: "अन्तिम हेरेको रिसेट गरियो।",
  last_viewed_reset_fail: "अन्तिम हेरेको रिसेट गर्न सकिएन। फेरि प्रयास गर्नुहोस्।",

  percent_complete: "{percent}% पूरा भयो",

  welcome_title: "क्रमानुसार पढ्ने र सुन्ने",
  welcome_content:
    "बाइबललाई कालानुक्रमिक रूपमा पढ्दै तपाईंको दैनिक आत्मिक यात्रा सुरु गर्नुहोस्।",
  welcome_verse:
    "दिनप्रतिदिन क्रमबद्ध तरिकाले बाइबल पढ्न र सुन्न सकिने आशीषपूर्ण कार्यक्रम हो।",

  daily_journey_title: "दैनिक यात्रा",
  daily_journey_content:
    "इतिहासको क्रममा दिनदिनै परमेश्वरको वचनमा हिँड्नुहोस्। नियमित बाइबल पढ्ने बानी बनाउनुहोस्।",
  daily_journey_verse:
    "\"मानिस रोटीले मात्र बाँच्दैन…\" - मत्ती 4:4",

  track_progress_title: "प्रगति ट्र्याक गर्नुहोस्",
  track_progress_content:
    "दिनहरू पूरा भएको चिन्ह लगाउनुहोस् र आफ्नो प्रगति बढ्दै गएको देख्नुहोस्।",
  track_progress_verse:
    "\"मलाई बल दिनुहुने उहाँद्वारा म सबै कुरा गर्न सक्छु।\" - फिलिप्पी 4:13",

  reflect_grow_title: "मनन र वृद्धि",
  reflect_grow_content:
    "हरेक दिनको पढाइपछि केही समय मनन गर्नुहोस् र जीवनमा लागू गर्नुहोस्।",
  reflect_grow_verse:
    "\"यस संसारजस्तो नबन्नुहोस्…\" - रोम 12:2",

  comment_singular: "टिप्पणी",
  comment_plural: "टिप्पणीहरू",
  like: "मनपर्‍यो",
  liked: "मनपर्‍यो",
  reply: "जवाफ",

  like_singular: "मनपर्‍यो",
  like_plural: "मनपर्‍यो",

  loading_comments: "टिप्पणीहरू लोड हुँदैछन्...",
  no_comments_yet: "अहिले सम्म कुनै टिप्पणी छैन। पहिलो टिप्पणी तपाईंले गर्नुहोस्!",
  write_comment_placeholder: "टिप्पणी लेख्नुहोस्...",
  signin_to_comment: "टिप्पणी लेख्न लगइन गर्नुहोस्",
  replying_to: "{name} लाई जवाफ दिँदै: {text}",

  signin_required: "लगइन आवश्यक छ",
  signin_to_action: "{action} गर्न कृपया लगइन गर्नुहोस्।",
  go_to_login: "लगइनमा जानुहोस्",
  cancel: "रद्द गर्नुहोस्",
  delete: "मेटाउनुहोस्",
  error: "त्रुटि",
  post_comment_fail: "टिप्पणी पोस्ट गर्न सकिएन। फेरि प्रयास गर्नुहोस्।",
  delete_comment_q: "टिप्पणी मेटाउने?",
  delete_comment_desc: "यसले यसको सबै जवाफहरू पनि मेटाउँछ।",
  delete_comment_fail: "टिप्पणी मेटाउन सकिएन।",
  user: "प्रयोगकर्ता",

  use_feature: "यो सुविधा प्रयोग गर्न",
  write_comment: "टिप्पणी लेख्न",
  like_comments: "टिप्पणी मन पराउन",

  saved_videos: "सेभ गरिएका भिडियोहरू",
  login_required: "लगइन आवश्यक छ",

  saved_login_gate_text:
    "सेभ गरिएका भिडियोहरू तपाईंको खातासँग जोडिएका हुन्छन्। यो सुविधा प्रयोग गर्न कृपया लगइन गर्नुहोस्।",
  completed_login_gate_text:
    "पूरा गरिएका भिडियोहरू तपाईंको खातासँग जोडिएका हुन्छन्। यो सुविधा प्रयोग गर्न कृपया लगइन गर्नुहोस्।",

  login_signup: "लगइन / साइन अप",
  loading_saved_videos: "सेभ गरिएका भिडियोहरू लोड हुँदैछन्...",
  no_saved_videos_yet: "अहिले सम्म कुनै सेभ गरिएको भिडियो छैन",

  tap_bookmark_to_save:
    "पछि हेर्नका लागि सेभ गर्न कुनै पनि भिडियोमा बुकमार्क आइकन थिच्नुहोस्।",

  saved_count: "{count} सेभ गरिएका",
  unsave: "सेभ हटाउनुहोस्",

  completed_videos: "पुरा भएका भिडियोहरू",
  loading_completed_videos: "पुरा भएका भिडियोहरू लोड हुँदैछन्...",
  completed_count_line: "{done} मध्ये {total} भिडियो पुरा भएका छन्",

  all: "सबै",

  no_completed_videos_yet: "अहिलेसम्म कुनै भिडियो पुरा भएको छैन",
  no_old_completed_videos_yet: "पुरानो करारको कुनै भिडियो पुरा भएको छैन",
  no_new_completed_videos_yet: "नयाँ करारको कुनै भिडियो पुरा भएको छैन",

  mark_complete_to_see_here:
    "यहाँ हेर्नका लागि भिडियो पुरा भएको रूपमा चिन्ह लगाउनुहोस्",

  your_progress: "तपाईंको प्रगति",
  overall_progress_line: "समग्र: {done}/{total} दिन ({pct}%)",
  select_testament: "करार छान्नुहोस्",
  days_completed_line: "{done} मध्ये {total} दिन पुरा भएका छन्",
  completed_fraction: "{done}/{total} पुरा भएका",
  loading_videos: "भिडियोहरू लोड हुँदैछन्...",

  intro_how_plan_works_title: "यो पढाइ योजना कसरी काम गर्छ",
  intro_how_plan_works_body_1:
    "यो छोटो परिचय भिडियोले क्रमागत नेपाली बाइबल योजना कसरी बनाइएको छ…",
  intro_how_plan_works_body_2:
    "Home स्क्रिनबाट तपाईं सधैं यो भिडियोमा फर्केर पुनः सम्झना गर्न सक्नुहुन्छ।",

  start_from_day_1: "पहिलो दिनबाट सुरु गर्नुहोस्",
  open_video: "भिडियो खोल्नुहोस्",
  open_menu: "मेनु खोल्नुहोस्",
  day: "दिन",

  success: "सफल",
  something_wrong: "केहि समस्या भयो। फेरि प्रयास गर्नुहोस्।",

  sign_in: "साइन इन",
  new_here: "नयाँ हुनुहुन्छ?",
  create_account: "खाता बनाउनुहोस्",
  sign_in_with_email: "इमेलबाट साइन इन गर्नुहोस्",
  email: "इमेल",
  password: "पासवर्ड",

  login_fill_fields: "कृपया इमेल र पासवर्ड लेख्नुहोस्",
  login_invalid_email: "कृपया ठिक इमेल लेख्नुहोस्",
  login_success: "सफलतापूर्वक साइन इन भयो!",
  login_failed: "साइन इन असफल",
  login_invalid_credentials: "गलत विवरण",

  continue_without_account: "खाता बिना जारी राख्नुहोस्",
  offline_mode: "अफलाइन मोड",
  offline_mode_desc:
    "तपाईं बिना लगइन पनि प्रयोग गर्न सक्नुहुन्छ, तर प्रगति अन्य डिभाइसमा सिंक हुँदैन।",
  continue_offline: "अफलाइन जारी राख्नुहोस्",

  create_account_title: "खाता बनाउनुहोस्",
  already_have_account: "पहिले नै खाता छ?",
  sign_up_with_email: "इमेलबाट साइन अप गर्नुहोस्",

  full_name: "पूरा नाम",
  password_min: "पासवर्ड (कम्तीमा ६ अक्षर)",
  confirm_password: "पासवर्ड पुष्टि गर्नुहोस्",
  create_account_btn: "खाता बनाउनुहोस्",

  register_fill_fields: "कृपया सबै विवरण भर्नुहोस्",
  register_invalid_email: "कृपया ठिक इमेल लेख्नुहोस्",
  register_password_length: "पासवर्ड कम्तीमा ६ अक्षर हुनुपर्छ",
  register_password_mismatch: "पासवर्ड मिलेन",
  register_success: "खाता सफलतापूर्वक बन्यो!",
  register_failed: "साइन अप असफल",
  register_failed_generic: "खाता बनाउन सकिएन",

  profile: "प्रोफाइल",
  your_name: "तपाईंको नाम",
  name: "नाम",
  address: "ठेगाना",
  add_address: "ठेगाना थप्नुहोस्",

  sign_in_to_set_avatar: "अवतार सेट गर्न साइन इन गर्नुहोस्।",
  media_permission_needed: "मिडिया लाइब्रेरी प्रयोग गर्न अनुमति चाहिन्छ।",
  avatar_upload_failed: "अवतार अपलोड गर्न सकिएन।",
  avatar_updated: "अवतार अपडेट भयो",

  edit_name: "नाम सम्पादन गर्नुहोस्",
  edit_address: "ठेगाना सम्पादन गर्नुहोस्",
  type_here: "यहाँ लेख्नुहोस्...",
  name_empty: "नाम खाली हुन सक्दैन।",
  profile_updated: "प्रोफाइल अपडेट भयो",
  profile_update_failed: "प्रोफाइल अपडेट गर्न असफल।",

  sign_out_confirm: "यो डिभाइसबाट साइन आउट गर्ने?",
  signed_out: "साइन आउट भयो",
  sign_out_error: "साइन आउट गर्दा समस्या भयो।",
  no_email: "इमेल छैन",

  of: "मध्ये",

  manage_account: "मेरो खाता व्यवस्थापन",
  manage_account_desc:
    "तपाईं यो डिभाइसबाट खाता हटाउन (लोगआउट मात्र) वा सर्भरबाट स्थायी रूपमा मेटाउन सक्नुहुन्छ।",

  remove_account_device: "यो डिभाइसबाट खाता हटाउनुहोस्",
  remove_account_device_desc:
    "यसले तपाईंलाई लोगआउट गर्छ र यस फोनबाट मात्र खाता डाटा हटाउँछ।",
  remove_account_device_desc_short:
    "यो डिभाइसबाट मात्र डाटा हट्छ।",
  remove_device_btn: "यो डिभाइसबाट हटाउनुहोस्",
  account_removed_device: "यो डिभाइसबाट खाता हटाइयो",
  remove_failed: "डिभाइसबाट हटाउन असफल।",

  delete_account_permanent: "खाता स्थायी रूपमा मेटाउनुहोस्",
  delete_account_permanent_desc:
    "यसले सर्भरबाट तपाईंको खाता र सबै प्रगति स्थायी रूपमा हटाउँछ।",
  delete_permanent_btn: "स्थायी रूपमा मेटाउनुहोस्",
  delete_permanent_q: "स्थायी रूपमा मेटाउने?",
  delete_permanent_desc:
    "यो काम पछि फिर्ता गर्न सकिँदैन। तपाईंको सबै डाटा हराउँछ।",
  delete_forever: "सधैंका लागि मेटाउनुहोस्",
  confirm_delete_title: "स्थायी रूपमा मेटाउने पुष्टि",
  confirm_delete_subtitle: "स्थायी रूपमा मेटाउन पासवर्ड हाल्नुहोस्।",
  enter_password: "पासवर्ड लेख्नुहोस्।",
  delete_failed: "खाता मेटाउन असफल।",
  account_deleted: "खाता स्थायी रूपमा मेटाइयो।",

  sign_in_first: "पहिले साइन इन गर्नुहोस्।",

  remove: "हटाउनुहोस्",

  // HERO SLIDE
  welcome_slide2_title: "कसरी पढ्ने र सुन्ने?",
  welcome_slide2_content:
    "हरेक दिन आवाज र लेखाइ दुबै मार्फत बाइबल पढ्न पाउनु ठूलो आशिष हो…",

  welcome_slide3_title: "क्रमानुसार बाइबल भनेको के हो?",
  welcome_slide3_content:
    "क्रमानुसार बाइबल भनेको बाइबलका घटनाहरूलाई घटित भएको समयक्रम अनुसार पुनः सजावट गरिएको बाइबल हो…",

  welcome_slide4_title: "Creative GIL Studio",
  welcome_slide4_content:
    "सबै 'Chronological Nepali Bible Reading' भिडियोहरू YouTube मा उपलब्ध छन्।",
  welcome_slide4_verse: "तलको बटन थिचेर आधिकारिक YouTube च्यानल खोल्नुहोस्।",
  welcome_youtube_button: "YouTube च्यानल खोल्नुहोस्",
},
};

const SUPPORTED = ["en", "ne"];

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState("en");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const saved = await AsyncStorage.getItem(STORAGE_KEY);

        if (saved && SUPPORTED.includes(saved) && saved !== lang) {
          setLang(saved);
        }
      } catch (e) {
        console.log("Language load error:", e);
      } finally {
        setReady(true);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setLanguage = useCallback(
    async (next) => {
      if (!SUPPORTED.includes(next)) return;

      // ✅ avoid repeated state updates + saves
      if (next === lang) return;

      try {
        setLang(next);
        await AsyncStorage.setItem(STORAGE_KEY, next);
      } catch (e) {
        console.log("Language save error:", e);
      }
    },
    [lang]
  );

  const t = useCallback(
    (key, vars) => {
      let text = strings[lang]?.[key] ?? key;

      // simple {var} replacement support
      if (vars && typeof text === "string") {
        Object.entries(vars).forEach(([k, v]) => {
          text = text.replace(new RegExp(`\\{${k}\\}`, "g"), String(v));
        });
      }
      return text;
    },
    [lang]
  );

  const value = useMemo(
    () => ({ lang, setLanguage, t, ready }),
    [lang, setLanguage, t, ready]
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
