import type { Language } from "@/types";

export const DICTIONARY = {
  // Brand & Slogans
  app_name: { en: "Bharat Kshetra", te: "భారత క్షేత్ర" },
  app_tagline: { en: "The Living Temple Atlas", te: "జీవించే ఆలయ పటం" },
  app_descriptor: {
    en: "Explore sacred places through geography, history, living ritual, and practical visit information across Andhra Pradesh and Bharat.",
    te: "ఆంధ్రప్రదేశ్ మరియు భారతదేశ వ్యాప్తంగా భౌగోళికం, రికార్డు చేయబడిన చరిత్ర, జీవించే ఆచారాలు మరియు సందర్శన సమాచారం ద్వారా పవిత్ర క్షేత్రాల అన్వేషణ.",
  },

  // Navigation Links
  nav_atlas: { en: "Atlas", te: "పటం" },
  nav_districts: { en: "26 Districts", te: "26 జిల్లాలు" },
  nav_circuits: { en: "Circuits", te: "యాత్రలు" },
  nav_about: { en: "About", te: "పరిచయం" },
  nav_methodology: { en: "Methodology", te: "పరిశోధనా విధానం" },
  nav_corrections: { en: "Corrections", te: "సవరణలు & చేర్పులు" },
  nav_admin: { en: "Admin", te: "నిర్వాహణ" },
  nav_search_placeholder: {
    en: "Search temples, deities, districts, routes... (Cmd+K)",
    te: "ఆలయాలు, దేవతలు, జిల్లాలు, మార్గాలు శోధించండి... (Cmd+K)",
  },
  nav_saved: { en: "Saved", te: "దాచినవి" },

  // Hero & Metrics
  hero_title_prefix: { en: "Living Atlas of", te: "ఆంధ్రప్రదేశ్" },
  hero_title_suffix: { en: "Sacred Geography", te: "పవిత్ర భౌగోళిక జీవన పటం" },
  stat_districts: { en: "Districts Mapped", te: "అధ్యయనం చేసిన జిల్లాలు" },
  stat_temples: {
    en: "Deep Sacred Kshetras",
    te: "పరిశోధించిన పుణ్యక్షేత్రాలు",
  },
  stat_circuits: { en: "Curated Circuits", te: "సమగ్ర యాత్రా మార్గాలు" },
  stat_epigraphy: {
    en: "Epigraphical Inscriptions",
    te: "శిలా శాసనాల సమాహారం",
  },
  hero_cta_explore: {
    en: "Explore Interactive Atlas",
    te: "సమగ్ర పటాన్ని అన్వేషించండి",
  },
  hero_cta_circuits: {
    en: "View Curated Circuits",
    te: "యాత్రా మార్గాలు చూడండి",
  },

  // Filters & Controls
  filter_title: { en: "Filters & Explorer", te: "వడపోత & అన్వేషణ" },
  filter_all_districts: { en: "All 26 Districts", te: "అన్ని 26 జిల్లాలు" },
  filter_deity: { en: "Deity / Tradition", te: "దేవతా సంప్రదాయం" },
  filter_dynasty: { en: "Dynasty / Era", te: "రాజవంశం / యుగం" },
  filter_architecture: { en: "Architecture Style", te: "శిల్పకళా శైలి" },
  filter_tradition: { en: "Tradition", te: "ఆగమ సంప్రదాయం" },
  filter_setting: { en: "Geographic Setting", te: "భౌగోళిక నేపధ్యం" },
  filter_facility: { en: "Facilities & Access", te: "వసతులు & ప్రవేశ సౌలభ్యం" },
  filter_sort: { en: "Sort By", te: "క్రమబద్ధీకరించు" },
  filter_sort_name: { en: "Name (A-Z)", te: "పేరు ప్రకారం (అ-క్ష)" },
  filter_sort_century: { en: "Antiquity / Century", te: "ప్రాచీనత / శతాబ్దం" },
  filter_sort_district: { en: "District", te: "జిల్లా ప్రకారం" },
  filter_sort_prominence: {
    en: "Prominence / Flagship",
    te: "ప్రాముఖ్యత ప్రకారం",
  },
  filter_clear: { en: "Clear Filters", te: "వడపోతలు తొలగించు" },
  filter_active: { en: "active filters", te: "ఎంచుకున్న వడపోతలు" },
  view_mode_map: { en: "Map View", te: "పటం దృశ్యం" },
  view_mode_grid: { en: "Grid View", te: "గ్రిడ్ దృశ్యం" },
  view_mode_split: { en: "Split View", te: "విభజిత దృశ్యం" },

  // Temple Card & Story Drawer
  temple_explore: { en: "Explore Sthala Purana", te: "స్థల పురాణం & శాసనాలు" },
  temple_bookmark: { en: "Save to Circuit", te: "యాత్రలో చేర్చు" },
  temple_bookmarked: { en: "Saved", te: "సేవ్ చేయబడింది" },
  temple_tab_overview: { en: "Overview", te: "సమగ్ర పరిచయం" },
  temple_tab_sthala: { en: "Sthala Purana", te: "స్థల పురాణం & తీర్థాలు" },
  temple_tab_architecture: {
    en: "Architecture & Dynasty",
    te: "శిల్పకళ & చరిత్ర",
  },
  temple_tab_epigraphy: { en: "Inscriptions & Epigraphy", te: "శిలా శాసనాలు" },
  temple_tab_festivals: {
    en: "Festivals & Logistics",
    te: "ఉత్సవాలు & సందర్శన",
  },
  temple_tab_sources: { en: "Sources & Citations", te: "ఆధారాలు & గ్రంథాలు" },
  temple_suggest_correction: {
    en: "Suggest a Correction / Add Field Insight",
    te: "సవరణ సూచించండి / సమాచారం జోడించండి",
  },
  temple_share: { en: "Share Temple", te: "షేర్ చేయండి" },
  temple_get_directions: { en: "Get Directions", te: "మార్గం చూడండి" },

  // Settings
  setting_hill: { en: "Hilltop / Mountain", te: "కొండ / పర్వత క్షేత్రం" },
  setting_river: { en: "Riverfront / Delta", te: "నదీ తీర క్షేత్రం" },
  setting_coast: { en: "Coastal / Seashore", te: "సముద్ర తీర క్షేత్రం" },
  setting_town: { en: "Town / Heritage City", te: "పట్టణ / నగర క్షేత్రం" },
  setting_forest: { en: "Forest / Wilderness", te: "అరణ్య క్షేత్రం" },
  setting_cave: { en: "Cave / Rock-cut", te: "గుహాలయ క్షేత్రం" },
  setting_rural: { en: "Rural / Village", te: "గ్రామీణ క్షేత్రం" },
  setting_short_hill: { en: "Hill", te: "కొండ క్షేత్రం" },
  setting_short_river: { en: "River", te: "నదీ తీరం" },
  setting_short_coast: { en: "Coast", te: "సముద్ర తీరం" },
  setting_short_town: { en: "Town", te: "పట్టణ క్షేత్రం" },
  setting_short_forest: { en: "Forest", te: "అరణ్య క్షేత్రం" },
  setting_short_cave: { en: "Cave", te: "గుహాలయం" },
  setting_short_rural: { en: "Rural", te: "గ్రామీణ క్షేత్రం" },
  setting_short_island: { en: "Island", te: "ద్వీప క్షేత్రం" },

  // Regions
  region_coastal: { en: "Coastal Andhra", te: "కోస్తాంధ్ర" },
  region_rayalaseema: { en: "Rayalaseema", te: "రాయలసీమ" },
  region_uttarandhra: { en: "Uttarandhra", te: "ఉత్తరాంధ్ర" },

  // Saved Places & Itinerary (legacy + expanded)
  saved_title: {
    en: "My Pilgrimage Itinerary",
    te: "నా పుణ్యక్షేత్ర యాత్రా ప్రణాళిక",
  },
  saved_empty: {
    en: "No saved temples yet. Click 'Save to Circuit' on any temple card or map pin to build your sacred itinerary.",
    te: "ఇంకా ఏ ఆలయాలు చేర్చబడలేదు. మీ యాత్రా ప్రణాళికను సిద్ధం చేయడానికి ఆలయ కార్డుపై 'యాత్రలో చేర్చు' క్లిక్ చేయండి.",
  },
  saved_total_distance: {
    en: "Estimated Road Distance",
    te: "అంచనా ప్రయాణ దూరం",
  },
  saved_export_print: { en: "Print / PDF View", te: "ప్రింట్ / పిడిఎఫ్" },
  saved_export_json: { en: "Export JSON", te: "డేటా డౌన్‌లోడ్ (JSON)" },
  saved_export_text: {
    en: "Copy Itinerary Summary",
    te: "ప్రణాళికను కాపీ చేయండి",
  },
  saved_clear_all: { en: "Clear All Saved", te: "అన్నీ తొలగించు" },
  saved_shared_title: {
    en: "Shared Pilgrimage Itinerary",
    te: "భాగస్వామ్య యాత్రా ప్రణాళిక",
  },
  saved_my_title: {
    en: "Saved Sacred Places",
    te: "భద్రపరచిన పుణ్యక్షేత్రాలు",
  },
  saved_shared_subtitle: {
    en: "Viewing a shared pilgrimage list. Save it to this device to customize your own sequence.",
    te: "భాగస్వామ్య యాత్రా జాబితాను చూస్తున్నారు. మీ స్వంత క్రమాన్ని రూపొందించుకోవడానికి ఈ పరికరంలో భద్రపరచండి.",
  },
  saved_my_subtitle: {
    en: "Your custom pilgrimage wishlist and visit sequence stored privately on this device.",
    te: "ఈ పరికరంలో గోప్యంగా భద్రపరచబడిన మీ పుణ్యక్షేత్ర యాత్రా జాబితా మరియు సందర్శన క్రమం.",
  },
  saved_save_to_device: { en: "Save to My Device", te: "నా పరికరంలో భద్రపరచు" },
  saved_share_itinerary: { en: "Share Itinerary", te: "ప్రణాళికను పంచుకోండి" },
  saved_share_copied: {
    en: "Share Link Copied",
    te: "భాగస్వామ్య లింక్ కాపీ చేయబడింది",
  },
  saved_print: { en: "Print", te: "ప్రింట్" },
  saved_clear_all_short: { en: "Clear All", te: "అన్నీ తొలగించు" },
  saved_clear_confirm: {
    en: "Are you sure you want to remove all saved temples from this device?",
    te: "ఈ పరికరం నుండి భద్రపరచిన అన్ని ఆలయాలను తొలగించాలనుకుంటున్నారా?",
  },
  saved_missing_notice: {
    en: "saved place(s) could not be resolved from the live catalog.",
    te: "భద్రపరచిన స్థలం(లు) ప్రస్తుత జాబితాలో కనుగొనబడలేదు.",
  },
  saved_empty_heading: {
    en: "No saved temples yet",
    te: "ఇంకా భద్రపరచిన ఆలయాలు లేవు",
  },
  saved_empty_body: {
    en: 'Explore temples across India on the interactive living atlas and tap "Save Place" on any shrine profile to build your personalized pilgrimage plan.',
    te: "భారతదేశ వ్యాప్తంగా ఉన్న ఆలయాలను పటంలో అన్వేషించి, మీ వ్యక్తిగత యాత్రా ప్రణాళికను రూపొందించుకోవడానికి ఏదైనా ఆలయ వివరాలలో 'దాచు' పై క్లిక్ చేయండి.",
  },
  saved_explore_atlas: {
    en: "Explore the Living Atlas",
    te: "ఆలయ పటాన్ని అన్వేషించండి",
  },
  saved_selected_shrines: {
    en: "Selected Shrines",
    te: "ఎంచుకున్న క్షేత్రాలు",
  },
  saved_temple_singular: { en: "Temple", te: "ఆలయం" },
  saved_temples_plural: { en: "Temples", te: "ఆలయాలు" },
  saved_suggested_pace: { en: "Suggested Pace", te: "సూచించిన వ్యవధి" },
  saved_day: { en: "Day", te: "రోజు" },
  saved_days: { en: "Days", te: "రోజులు" },
  saved_straight_line_span: { en: "Straight-Line Span", te: "నేరుగా దూరం" },
  saved_remove_from_saved: {
    en: "Remove from saved places",
    te: "దాచినవి నుండి తొలగించు",
  },
  saved_view_full_story: {
    en: "View Full Story & History",
    te: "పూర్తి చరిత్ర & వివరాలు చూడండి",
  },
  saved_directions: { en: "Directions", te: "మార్గం చూడండి" },
  saved_district_suffix: { en: "District", te: "జిల్లా" },
  saved_loading: {
    en: "Loading saved places…",
    te: "భద్రపరచిన స్థలాలు లోడ్ అవుతున్నాయి…",
  },
  saved_all_saved_tab: { en: "All Saved", te: "అన్నీ భద్రపరచినవి" },
  saved_all_saved_name: {
    en: "All Saved Places",
    te: "అన్ని భద్రపరచిన స్థలాలు",
  },
  saved_new_trip_list: { en: "New Trip List", te: "కొత్త యాత్రా జాబితా" },
  saved_rename: { en: "Rename", te: "పేరు మార్చు" },
  saved_rename_list_title: { en: "Rename list", te: "జాబితా పేరు మార్చు" },
  saved_delete_list: { en: "Delete List", te: "జాబితా తొలగించు" },
  saved_create_list: { en: "Create List", te: "జాబితా సృష్టించు" },
  saved_save_name: { en: "Save Name", te: "పేరు భద్రపరచు" },
  saved_cancel: { en: "Cancel", te: "రద్దు చేయి" },
  saved_save: { en: "Save", te: "భద్రపరచు" },
  saved_export_markdown: { en: "Export Markdown", te: "మార్క్‌డౌన్ ఎగుమతి" },
  saved_markdown_exported: {
    en: "Markdown Exported",
    te: "మార్క్‌డౌన్ ఎగుమతి చేయబడింది",
  },
  saved_visited_of: { en: "of", te: "లో" },
  saved_visited_suffix: { en: "Visited", te: "సందర్శించినవి" },
  saved_filter_all: { en: "All", te: "అన్నీ" },
  saved_filter_unvisited: { en: "Want to Visit", te: "సందర్శించాల్సినవి" },
  saved_filter_visited: { en: "Visited", te: "సందర్శించినవి" },
  saved_filter_aria: { en: "Filter shrines", te: "ఆలయాలను వడపోయండి" },
  saved_lists_aria: { en: "Pilgrimage Lists", te: "యాత్రా జాబితాలు" },
  saved_route_map: { en: "Route Map", te: "యాత్రా పటం" },
  saved_route_map_aria: {
    en: "Itinerary Route Map",
    te: "యాత్రా ప్రణాళిక పటం",
  },
  saved_mapped: { en: "mapped", te: "పటంలో చూపబడినవి" },
  saved_hide: { en: "Hide", te: "దాచు" },
  saved_show: { en: "Show", te: "చూపించు" },
  saved_all_days: { en: "All Days", te: "అన్ని రోజులు" },
  saved_filter_map_day_aria: {
    en: "Filter route map by day",
    te: "రోజు వారీగా పటాన్ని వడపోయండి",
  },
  saved_pin_singular: { en: "pin", te: "పిన్" },
  saved_pins_plural: { en: "pins", te: "పిన్లు" },
  saved_shrine_singular: { en: "shrine", te: "ఆలయం" },
  saved_shrines_plural: { en: "shrines", te: "ఆలయాలు" },
  saved_map_click_pin: {
    en: "Click a pin to jump to stop",
    te: "మజిలీకి వెళ్ళడానికి పిన్ పై క్లిక్ చేయండి",
  },
  saved_map_no_coords: {
    en: "Verified coordinates are not yet available for these saved shrines.",
    te: "ఈ భద్రపరచిన ఆలయాలకు ధృవీకరించబడిన అక్షాంశ రేఖాంశాలు ఇంకా అందుబాటులో లేవు.",
  },
  saved_map_no_day_coords: {
    en: "No mapped shrines assigned to this day yet.",
    te: "ఈ రోజుకు పటంలో ఉన్న ఆలయాలు ఇంకా కేటాయించబడలేదు.",
  },
  saved_itinerary_schedule: {
    en: "Itinerary Schedule",
    te: "యాత్రా ప్రణాళిక",
  },
  saved_add_day: { en: "Add Day", te: "రోజు చేర్చు" },
  saved_day_directions: { en: "Day Directions", te: "రోజు మార్గం" },
  saved_remove_day: { en: "Remove Day", te: "రోజు తొలగించు" },
  saved_empty_day_hint: {
    en: "No shrines assigned yet. Drag a stop here or use the day selector on any card.",
    te: "ఇంకా ఆలయాలు కేటాయించబడలేదు. ఏదైనా ఆలయాన్ని ఇక్కడికి లాగండి లేదా కార్డుపై రోజు ఎంపికను ఉపయోగించండి.",
  },
  saved_filtered_none_visited: {
    en: "You haven't marked any stops as visited in this list yet.",
    te: "ఈ జాబితాలో ఇంకా ఏ ఆలయాలను సందర్శించినవిగా గుర్తించలేదు.",
  },
  saved_filtered_all_visited: {
    en: "All stops in this list have been visited!",
    te: "ఈ జాబితాలోని అన్ని ఆలయాలను సందర్శించారు!",
  },
  saved_show_all_stops: { en: "Show all stops", te: "అన్ని ఆలయాలు చూపించు" },
  saved_unmapped: { en: "Unmapped", te: "స్థానం లేదు" },
  saved_move_to_list_placeholder: { en: "List…", te: "జాబితా…" },
  saved_add_to_list_placeholder: {
    en: "Add to list…",
    te: "జాబితాలో చేర్చు…",
  },
  saved_note_placeholder: {
    en: "Add darshan timings or travel notes...",
    te: "దర్శన సమయాలు లేదా ప్రయాణ గమనికలు జోడించండి...",
  },
  saved_pilgrim_note_label: { en: "Pilgrim Note:", te: "యాత్రికుని గమనిక:" },
  saved_empty_shared_heading: {
    en: "No temples found in this shared link",
    te: "ఈ భాగస్వామ్య లింక్‌లో ఆలయాలు కనుగొనబడలేదు",
  },
  saved_new_list_placeholder: {
    en: "e.g., Rayalaseema 3-Day Yatra",
    te: "ఉదా. రాయలసీమ 3 రోజుల యాత్ర",
  },
  saved_dismiss_notification: {
    en: "Dismiss notification",
    te: "ప్రకటనను మూసివేయి",
  },
  saved_delete_confirm_desc: {
    en: "Stops saved only in this list will be removed.",
    te: "ఈ జాబితాలో మాత్రమే భద్రపరచిన ఆలయాలు తొలగించబడతాయి.",
  },
  saved_my_subtitle_planner: {
    en: "Organize multi-stop pilgrimage lists, notes, and visited shrines on this device.",
    te: "ఈ పరికరంలో బహుళ ఆలయ యాత్రా జాబితాలు, గమనికలు మరియు సందర్శించిన క్షేత్రాలను నిర్వహించండి.",
  },
  saved_shared_subtitle_planner: {
    en: "Viewing a shared pilgrimage list. Save it to this device to customize stops, notes, and visited progress.",
    te: "భాగస్వామ్య యాత్రా జాబితాను చూస్తున్నారు. మజిలీలు, గమనికలు మరియు సందర్శన వివరాలను సవరించడానికి ఈ పరికరంలో భద్రపరచండి.",
  },

  // General Actions & Feedback
  btn_back: { en: "Back", te: "వెనుకకు" },
  btn_close: { en: "Close", te: "మూసివేయి" },
  btn_search: { en: "Search", te: "శోధించండి" },
  btn_filter: { en: "Filter", te: "వడపోత" },
  btn_apply: { en: "Apply", te: "వర్తింపజేయి" },
  btn_submit: { en: "Submit", te: "సమర్పించు" },
  badge_verified: { en: "Timings Verified", te: "సమయాలు ధృవీకరించబడ్డాయి" },
  badge_needs_verification: {
    en: "Timings Need Verification",
    te: "సమయాల పునఃపరిశీలన అవసరం",
  },
  evidence_level_a: {
    en: "Level A: Primary Epigraphical Record",
    te: "స్థాయి A: ప్రాథమిక శిలా శాసనం",
  },
  evidence_level_b: {
    en: "Level B: Scholarly / Gazetteers",
    te: "స్థాయి B: పరిశోధనా గ్రంథాలు / గెజిటీర్లు",
  },
  evidence_level_c: {
    en: "Level C: Sthala Mahatmyam / Tradition",
    te: "స్థాయి C: స్థల మహత్యం / మౌఖిక సంప్రదాయం",
  },

  // Canonical Temple View
  temple_breadcrumb_aria: { en: "Breadcrumb", te: "మార్గదర్శిని" },
  temple_district_suffix: { en: "District", te: "జిల్లా" },
  temple_directions: { en: "Directions", te: "మార్గం చూడండి" },
  temple_at_a_glance: { en: "At a glance", te: "సంక్షిప్త వివరాలు" },
  temple_label_deity: { en: "Deity", te: "దేవత" },
  temple_label_tradition: { en: "Tradition", te: "సంప్రదాయం" },
  temple_label_district: { en: "District", te: "జిల్లా" },
  temple_label_setting: { en: "Setting", te: "నేపధ్యం" },
  temple_label_locality: { en: "Locality", te: "ప్రాంతం" },
  temple_label_evidence_tier: { en: "Evidence tier", te: "ఆధార స్థాయి" },
  temple_tier_governed: { en: "Editorially reviewed", te: "సంపాదకీయ సమీక్ష" },
  temple_tier_source_attributed: { en: "Source attributed", te: "మూల ఆధారితం" },
  temple_tier_community_attributed: {
    en: "Community pin, not yet reviewed",
    te: "సంఘ సూచన — ఇంకా సమీక్షించబడలేదు",
  },
  temple_tier_detail_governed: {
    en: "Reviewed against epigraphical and archival sources",
    te: "శిలా శాసనాలు మరియు ప్రామాణిక ఆధారాలతో సమీక్షించబడింది",
  },
  temple_tier_detail_source_attributed: {
    en: "Machine-collected historical citations; editorial verification ongoing",
    te: "సేకరించిన చారిత్రక ఆధారాలు; సంపాదకీయ ధృవీకరణ కొనసాగుతోంది",
  },
  temple_tier_detail_community_attributed: {
    en: "Crowd-sourced map location only; history and timings unverified",
    te: "సంఘం సూచించిన పటం స్థానం మాత్రమే; చరిత్ర మరియు సమయాలు ధృవీకరించబడలేదు",
  },
  temple_not_verified: { en: "Not yet verified", te: "ఇంకా ధృవీకరించబడలేదు" },
  temple_overview_heading: { en: "Overview", te: "సమగ్ర పరిచయం" },
  temple_community_overview_note: {
    en: "The history of this temple has not been reviewed yet. This page currently shows the map location and name only, from a community-sourced record.",
    te: "ఈ ఆలయ చరిత్ర ఇంకా సమీక్షించబడలేదు. ఈ పుట ప్రస్తుతం సంఘ ఆధారిత రికార్డు నుండి పటం స్థానం మరియు పేరు మాత్రమే చూపుతుంది.",
  },
  temple_overview_not_written: {
    en: "Overview not yet written.",
    te: "సమగ్ర పరిచయం ఇంకా రాయబడలేదు.",
  },
  temple_overview_english_only_note: {
    en: "Overview text is currently available in English only.",
    te: "ఈ ఆలయ సమగ్ర పరిచయం ప్రస్తుతం ఆంగ్లంలో మాత్రమే అందుబాటులో ఉంది.",
  },
  temple_evidence_heading: { en: "Evidence", te: "ఆధారాలు" },
  temple_evidence_intro: {
    en: "Historical records, scholarly studies, and oral traditions are listed separately so you can trace each claim.",
    te: "చారిత్రక రికార్డులు, విద్వాంసుల అధ్యయనాలు మరియు మౌఖిక సంప్రదాయాలను విడివిడిగా జాబితా చేయడం జరిగింది, తద్వారా మీరు ప్రతి ఆధారాన్ని పరిశీలించవచ్చు.",
  },
  temple_evidence_lede: {
    en: "Dated bars come from named periods in the claims; tradition is undated.",
    te: "కాలానుక్రమ పట్టీలు ఆధారాలలోని నిర్దిష్ట కాలాల నుండి తీసుకోబడ్డాయి; సంప్రదాయానికి నిర్దిష్ట తేదీ లేదు.",
  },
  temple_evidence_english_only_note: {
    en: "Archival historical and epigraphical records are preserved in their original English source text.",
    te: "కొన్ని చారిత్రక శాసన ఆధారాలు మూల ఆంగ్ల రికార్డులలో అందుబాటులో ఉన్నాయి.",
  },
  temple_evidence_none: {
    en: "No dated evidence yet.",
    te: "తేదీలతో కూడిన ఆధారాలు ఇంకా నమోదు కాలేదు.",
  },
  temple_claims_empty: {
    en: "The sources behind this temple’s history are not listed here yet.",
    te: "ఇంకా చారిత్రక ఆధారాలు నమోదు కాలేదు.",
  },
  temple_claim_fallback_heading: {
    en: "Historical record",
    te: "చారిత్రక రికార్డు",
  },
  temple_disputed_note: {
    en: "Disputed note",
    te: "వివాదాస్పద గమనిక",
  },
  temple_disputed_fallback: {
    en: "Scholars or historical records differ on this claim.",
    te: "ఈ అంశంపై విద్వాంసులు లేదా చారిత్రక రికార్డుల మధ్య భిన్నాభిప్రాయాలు ఉన్నాయి.",
  },
  temple_source_prefix: {
    en: "Source:",
    te: "ఆధారం:",
  },
  temple_view_source: {
    en: "View source",
    te: "ఆధారం చూడండి",
  },
  temple_lane_inscription: {
    en: "Inscription & official record",
    te: "శిలా శాసనం & అధికారిక రికార్డు",
  },
  temple_lane_scholarship: {
    en: "Scholarly interpretation",
    te: "పరిశోధనాత్మక విశ్లేషణ",
  },
  temple_lane_tradition: { en: "Oral tradition", te: "మౌఖిక సంప్రదాయం" },
  temple_ribbon_inscription: { en: "Inscription", te: "శాసనం" },
  temple_ribbon_scholarship: { en: "Scholarship", te: "పరిశోధన" },
  temple_ribbon_tradition: { en: "Tradition", te: "సంప్రదాయం" },
  temple_ribbon_undated: { en: "Undated", te: "తేదీ లేదు" },
  temple_confidence_high: { en: "High confidence", te: "అధిక విశ్వసనీయత" },
  temple_confidence_medium: {
    en: "Medium confidence",
    te: "మధ్యస్థ విశ్వసనీయత",
  },
  temple_confidence_low: { en: "Low confidence", te: "తక్కువ విశ్వసనీయత" },
  temple_distinctions_heading: {
    en: "Specialities and features",
    te: "విశేషాలు & సౌకర్యాలు",
  },
  temple_specialities_heading: { en: "Specialities", te: "విశేషాలు" },
  temple_features_heading: { en: "Features", te: "సౌకర్యాలు" },
  temple_visit_heading: { en: "Visit", te: "సందర్శన వివరాలు" },
  temple_visit_unverified_banner: {
    en: "Visit timings and access details have not yet been verified for this shrine.",
    te: "ఈ ఆలయ దర్శన సమయాలు మరియు ప్రవేశ వివరాలు ఇంకా ధృవీకరించబడలేదు.",
  },
  temple_visit_english_only_note: {
    en: "Practical visit notes are currently recorded in English.",
    te: "సందర్శన సూచనలు ప్రస్తుతం ఆంగ్లంలో నమోదు చేయబడ్డాయి.",
  },
  temple_visit_morning: { en: "Morning hours", te: "ఉదయం దర్శన వేళలు" },
  temple_visit_evening: { en: "Evening hours", te: "సాయంత్రం దర్శన వేళలు" },
  temple_visit_schedule_status: {
    en: "Schedule status",
    te: "సమయాల స్థితి",
  },
  temple_visit_schedule_notes: {
    en: "Schedule notes",
    te: "సమయాల గమనికలు",
  },
  temple_visit_best_window: { en: "Best window", te: "సందర్శనకు ఉత్తమ సమయం" },
  temple_visit_etiquette: { en: "Etiquette", te: "ఆలయ నియమాలు" },
  temple_visit_accessibility: { en: "Accessibility", te: "ప్రవేశ సౌలభ్యం" },
  temple_visit_getting_there: { en: "Getting there", te: "చేరుకునే విధానం" },
  temple_facilities_aria: {
    en: "Temple facilities and accessibility",
    te: "ఆలయ వసతులు మరియు ప్రవేశ సౌలభ్యం",
  },
  temple_festivals_heading: { en: "Festivals", te: "ఉత్సవాలు" },
  temple_circuits_heading: {
    en: "Related pilgrimage circuits",
    te: "సంబంధిత యాత్రా పథాలు",
  },
  temple_circuit_stop: { en: "Stop", te: "మజిలీ" },
  temple_sources_heading: { en: "Sources", te: "మూలాలు" },
  temple_not_found_title: {
    en: "Temple Not Found — Bharat Kshetra",
    te: "ఆలయం కనుగొనబడలేదు — భారత క్షేత్ర",
  },
  gallery_view_photo: { en: "View photo", te: "ఫోటో చూడండి" },
  gallery_view_all_prefix: { en: "View all", te: "మొత్తం" },
  gallery_view_all_suffix: { en: "photos", te: "ఫోటోలు చూడండి" },
  gallery_close: { en: "Close photo gallery", te: "ఫోటో గ్యాలరీని మూసివేయండి" },
  gallery_prev_photo: { en: "Previous photograph", te: "మునుపటి ఫోటో" },
  gallery_next_photo: { en: "Next photograph", te: "తదుపరి ఫోటో" },
  gallery_license_prefix: { en: "License:", te: "లైసెన్స్:" },
  gallery_thumbnails_aria: {
    en: "Gallery thumbnails",
    te: "గ్యాలరీ చిన్న చిత్రాలు",
  },
  temple_source_status_prefix: { en: "Source status:", te: "ఆధార స్థితి:" },
  temple_suggest_correction_short: {
    en: "Suggest a correction",
    te: "సవరణ సూచించండి",
  },
  temple_location_aria: { en: "Location", te: "స్థానం" },
  temple_location_of: { en: "Location of", te: "స్థానం:" },
  temple_coordinates_label: { en: "Coordinates", te: "అక్షాంశ రేఖాంశాలు" },
  temple_coordinates_not_surveyed: {
    en: "Exact coordinates not yet surveyed. Location is at district level.",
    te: "ఖచ్చితమైన అక్షాంశ రేఖాంశాలు ఇంకా నమోదు కాలేదు. స్థానం జిల్లా స్థాయిలో చూపబడింది.",
  },
  temple_more_in_district_prefix: {
    en: "More temples in",
    te: "జిల్లాలో మరిన్ని ఆలయాలు",
  },
  temple_source_status_community: {
    en: "Community-sourced record — not yet verified; help improve it",
    te: "సంఘ ఆధారిత రికార్డు — ఇంకా ధృవీకరించబడలేదు; మెరుగుపరచడంలో సహాయపడండి",
  },
  temple_source_status_source_attributed: {
    en: "Source-attributed — verification ongoing",
    te: "మూల ఆధారితం — ధృవీకరణ కొనసాగుతోంది",
  },
  temple_source_status_documented: {
    en: "Documented epigraphical/historical records",
    te: "నమోదు చేయబడిన శాసన/చారిత్రక ఆధారాలు",
  },
  temple_source_status_in_progress: {
    en: "Archival and epigraphical documentation in progress",
    te: "చారిత్రక మరియు శాసన ఆధారాల సంకలనం కొనసాగుతోంది",
  },
  temple_nearby_heading: { en: "Nearby temples", te: "సమీప ఆలయాలు" },
  temple_nearby_sub: {
    en: "Straight-line distances",
    te: "నేరుగా దూరాలు",
  },
  temple_nearby_explore_map: {
    en: "Explore nearby on map",
    te: "పటంలో సమీప ఆలయాలు చూడండి",
  },
  temple_nearby_straight_line: {
    en: "straight-line",
    te: "నేరుగా",
  },
  temple_nearby_straight_line_aria: {
    en: "straight-line distance",
    te: "నేరుగా దూరం",
  },
  temple_nearby_straight_line_title: {
    en: "Straight-line distance",
    te: "నేరుగా దూరం",
  },
  temple_nearby_view_entry: { en: "View entry", te: "వివరాలు చూడండి" },
  temple_nearby_empty: {
    en: "No other published temples were found within 150 km of this location yet.",
    te: "ఈ ప్రాంతానికి 150 కి.మీ. పరిధిలో ఇతర ప్రచురించబడిన ఆలయాలు ఇంకా కనుగొనబడలేదు.",
  },

  // Temple Actions
  actions_save_temple: { en: "Save this temple", te: "ఈ ఆలయాన్ని దాచు" },
  actions_remove_saved: {
    en: "Remove from saved places",
    te: "దాచినవి నుండి తొలగించు",
  },
  actions_copy_link: {
    en: "Copy link to this temple",
    te: "ఈ ఆలయ లింక్ కాపీ చేయి",
  },
  actions_link_copied: { en: "Link copied", te: "లింక్ కాపీ చేయబడింది" },

  // Atlas Explore Sheet
  explore_evidence_governed: {
    en: "Editorially reviewed",
    te: "సంపాదకీయ సమీక్ష",
  },
  explore_evidence_source: { en: "Source attributed", te: "మూల ఆధారితం" },
  explore_evidence_community: {
    en: "Community pin — not yet reviewed",
    te: "సంఘ సూచన — ఇంకా సమీక్షించబడలేదు",
  },
  explore_collapse_list: { en: "Collapse list", te: "జాబితాను కుదించు" },
  explore_expand_list: { en: "Expand list", te: "జాబితాను విస్తరించు" },
  explore_temples_in_view: { en: "Temples in view", te: "దృశ్యంలో ఆలయాలు" },
  explore_temple_singular: { en: "temple", te: "ఆలయం" },
  explore_temples_plural: { en: "temples", te: "ఆలయాలు" },
  explore_in_view_suffix: { en: "in view", te: "దృశ్యంలో" },
  explore_updating: { en: "Updating…", te: "నవీకరిస్తోంది…" },
  explore_sort_nearest: {
    en: "Nearest to you",
    te: "మీకు సమీపంలో ఉన్నవి ముందుగా",
  },
  explore_sort_prominence: {
    en: "Most significant first",
    te: "ప్రముఖ క్షేత్రాలు ముందుగా",
  },
  explore_away_straight_line: {
    en: "away · straight line",
    te: "దూరం · నేరుగా",
  },
  explore_view_temple: { en: "View temple", te: "ఆలయం చూడండి" },
  explore_details: { en: "Details", te: "వివరాలు" },
  explore_directions: { en: "Directions", te: "మార్గం" },
  explore_save: { en: "Save", te: "దాచు" },
  explore_remove_saved: {
    en: "Remove from saved",
    te: "దాచినవి నుండి తొలగించు",
  },
  explore_share: { en: "Share", te: "పంచుకోండి" },
  explore_all_in_view: {
    en: "All temples in view",
    te: "దృశ్యంలో అన్ని ఆలయాలు",
  },
  explore_load_error: {
    en: "Could not load this temple.",
    te: "ఈ ఆలయ వివరాలు లోడ్ కాలేదు.",
  },
  explore_loading_temple: {
    en: "Loading temple…",
    te: "ఆలయ వివరాలు లోడ్ అవుతున్నాయి…",
  },
  explore_not_found: { en: "Temple not found.", te: "ఆలయం కనుగొనబడలేదు." },
  explore_loading_map: { en: "Loading map…", te: "పటం లోడ్ అవుతోంది…" },
  explore_zoom_in_temples: {
    en: "Zoom in to list temples",
    te: "ఆలయాల జాబితా చూడటానికి జూమ్ చేయండి",
  },
  explore_zoom_in_sub: {
    en: "Temples are listed once the map is zoomed closer.",
    te: "పటాన్ని దగ్గరగా జూమ్ చేసిన తర్వాత ఆలయాలు కనిపిస్తాయి.",
  },
  explore_area_error: {
    en: "Could not load temples in this area.",
    te: "ఈ ప్రాంతంలోని ఆలయాలను లోడ్ చేయలేకపోయాము.",
  },
  explore_pan_retry: {
    en: "Pan the map to try again.",
    te: "మళ్ళీ ప్రయత్నించడానికి పటాన్ని కదపండి.",
  },
  explore_loading_temples: {
    en: "Loading temples…",
    te: "ఆలయాలు లోడ్ అవుతున్నాయి…",
  },
  explore_none_in_area: {
    en: "No published temples in this area.",
    te: "ఈ ప్రాంతంలో ప్రచురించబడిన ఆలయాలు లేవు.",
  },
  explore_pan_zoom_out: {
    en: "Pan or zoom out to see more.",
    te: "మరిన్ని చూడటానికి పటాన్ని కదపండి లేదా జూమ్ అవుట్ చేయండి.",
  },
  explore_none_match_filters: {
    en: "No temples match these filters.",
    te: "ఈ వడపోతలకు సరిపోయే ఆలయాలు లేవు.",
  },
  explore_clear_filters: { en: "Clear filters", te: "వడపోతలు తొలగించు" },
  explore_sacred_routes: { en: "Sacred routes", te: "యాత్రా పథాలు" },

  // Circuits Index Page
  circuits_heading: { en: "Sacred circuits", te: "పవిత్ర యాత్రా పథాలు" },
  circuits_lede: {
    en: "Pilgrimage circuits published in the atlas. Each lists its shrines in order, with the span it covers and practical travel notes.",
    te: "పటంలో ప్రచురించబడిన పుణ్యక్షేత్ర యాత్రా పథాలు. ప్రతి పథంలో క్రమబద్ధమైన ఆలయాలు, భౌగోళిక విస్తీర్ణం మరియు ప్రయాణ సూచనలు ఉంటాయి.",
  },
  circuits_unavailable: {
    en: "Circuits are unavailable right now. Please try again shortly.",
    te: "యాత్రా పథాలు ప్రస్తుతం అందుబాటులో లేవు. దయచేసి కొద్దిసేపటి తర్వాత మళ్ళీ ప్రయత్నించండి.",
  },
  circuits_try_again: {
    en: "Try again",
    te: "మళ్ళీ ప్రయత్నించండి",
  },
  circuits_back_to_atlas: {
    en: "Back to the atlas",
    te: "పటానికి తిరిగి వెళ్ళండి",
  },
  circuits_empty: {
    en: "No circuits are published yet.",
    te: "ఇంకా ఏ యాత్రా పథాలు ప్రచురించబడలేదు.",
  },
  circuits_empty_guidance: {
    en: "Explore published temples across India on the atlas while new circuits are being compiled.",
    te: "కొత్త యాత్రా పథాలు సిద్ధమవుతున్న సమయంలో పటంలో ప్రచురించబడిన ఆలయాలను అన్వేషించండి.",
  },
  circuits_state: { en: "State", te: "రాష్ట్రం" },
  circuits_shrines: { en: "Shrines", te: "ఆలయాలు" },
  circuits_span: { en: "Span", te: "విస్తీర్ణం" },
  circuits_duration: { en: "Duration", te: "వ్యవధి" },
  circuits_sources: { en: "Sources", te: "ఆధారాలు" },
  circuits_english_only_note: {
    en: "Summary text is currently available in English.",
    te: "సారాంశ వివరాలు ప్రస్తుతం ఆంగ్లంలో అందుబాటులో ఉన్నాయి.",
  },

  // Canonical Route View
  route_state_atlas: { en: "State Atlas", te: "రాష్ట్ర పటం" },
  route_sacred_circuits: { en: "Sacred Circuits", te: "యాత్రా పథాలు" },
  route_print_itinerary: { en: "Print Itinerary", te: "ప్రణాళిక ప్రింట్ చేయి" },
  route_pilgrimage_circuit: { en: "Pilgrimage Circuit", te: "యాత్రా పథం" },
  route_save_full_circuit: {
    en: "Save Full Circuit",
    te: "పూర్తి యాత్రను దాచు",
  },
  route_saved_all_stops: {
    en: "Saved all stops!",
    te: "అన్ని క్షేత్రాలు దాచబడ్డాయి!",
  },
  route_share: { en: "Share", te: "పంచుకోండి" },
  route_copied: { en: "Copied", te: "కాపీ చేయబడింది" },
  route_link_copied: {
    en: "Circuit link copied",
    te: "యాత్రా లింక్ కాపీ చేయబడింది",
  },
  route_geographic_span: { en: "Geographic Span", te: "భౌగోళిక విస్తీర్ణం" },
  route_total_distance: { en: "Total Distance", te: "మొత్తం దూరం" },
  route_distance_unverified: {
    en: "Distance not yet verified",
    te: "దూరం ఇంకా ధృవీకరించబడలేదు",
  },
  route_recommended_duration: {
    en: "Recommended Duration",
    te: "సూచించిన వ్యవధి",
  },
  route_duration_unverified: {
    en: "Duration not yet verified",
    te: "వ్యవధి ఇంకా ధృవీకరించబడలేదు",
  },
  route_days: { en: "Days", te: "రోజులు" },
  route_day: { en: "Day", te: "రోజు" },
  route_sacred_waypoints: { en: "Sacred Waypoints", te: "పవిత్ర మజిలీలు" },
  route_shrines: { en: "Shrines", te: "ఆలయాలు" },
  route_road_transit: {
    en: "Road & Transit Logistics:",
    te: "ప్రయాణ & రవాణా సూచనలు:",
  },
  route_sequential_itinerary: {
    en: "Sequential Pilgrimage Itinerary",
    te: "క్రమబద్ధమైన యాత్రా విధానం",
  },
  route_ordered_shrines: { en: "Ordered Shrines", te: "క్రమబద్ధమైన ఆలయాలు" },
  route_explore_temple_profile: {
    en: "Explore Temple Profile & Story",
    te: "ఆలయ వివరాలు & చరిత్ర చూడండి",
  },
  route_view_coordinates: {
    en: "View Map Coordinates",
    te: "పటంలో స్థానం చూడండి",
  },
  route_visit_timing_unverified: {
    en: "Visit — timing not yet verified",
    te: "సందర్శన — సమయాలు ఇంకా ధృవీకరించబడలేదు",
  },
  route_directions_min_stops: {
    en: "At least 2 stops with location data are required for multi-stop directions.",
    te: "బహుళ మజిలీల మార్గం కోసం స్థాన వివరాలు ఉన్న కనీసం 2 ఆలయాలు అవసరం.",
  },
  route_distance_straight_line_suffix: {
    en: "km (straight-line)",
    te: "కి.మీ. (నేరుగా)",
  },
  route_distance_straight_line_title: {
    en: "Approximate straight-line distance between geocoded shrines",
    te: "జియోకోడ్ చేసిన ఆలయాల మధ్య అంచనా నేరుగా దూరం",
  },

  // Search Page
  search_title: { en: "Universal Sacred Search", te: "సమగ్ర ఆలయ శోధన" },
  search_subtitle: {
    en: "Search the pan-India living temple atlas — documented kshetras, districts, and curated pilgrimage routes.",
    te: "పవిత్ర క్షేత్రాలు, జిల్లాలు మరియు యాత్రా పథాలను శోధించండి.",
  },
  search_popular: { en: "Popular Searches:", te: "ప్రముఖ శోధనలు:" },
  search_recent: { en: "Recent Searches:", te: "ఇటీవలి శోధనలు:" },
  search_recent_clear: { en: "Clear", te: "తుడిచివేయి" },
  search_recent_remove: {
    en: "Remove from recent searches",
    te: "ఇటీవలి శోధనల నుండి తొలగించు",
  },
  search_placeholder: {
    en: "Search temples, deities, or circuits",
    te: "ఆలయాలు, దేవుళ్లు లేదా యాత్రా పథాలు వెతకండి",
  },
  search_clear_input: { en: "Clear search input", te: "శోధనను తొలగించు" },
  search_filter_label: { en: "Filter:", te: "వడపోత:" },
  search_tradition_label: { en: "Tradition:", te: "సంప్రదాయం:" },
  search_tradition_all: { en: "All Traditions", te: "అన్ని సంప్రదాయాలు" },
  search_state_label: { en: "State:", te: "రాష్ట్రం:" },
  search_state_filter_aria: {
    en: "Filter by state",
    te: "రాష్ట్రం ద్వారా ఫిల్టర్ చేయండి",
  },
  search_state_all: { en: "All States", te: "అన్ని రాష్ట్రాలు" },
  search_searching: { en: "Searching catalog…", te: "జాబితాలో శోధిస్తోంది…" },
  search_searching_places: {
    en: "Searching sacred places…",
    te: "పవిత్ర క్షేత్రాల కోసం శోధిస్తోంది…",
  },
  search_showing_prefix: { en: "Showing", te: "చూపిస్తున్నవి" },
  search_show_on_map: { en: "Show on map", te: "మ్యాప్‌లో చూడండి" },
  search_load_more: { en: "Load more results", te: "మరిన్ని ఫలితాలు చూపించు" },
  search_loading_more: {
    en: "Loading more results…",
    te: "మరిన్ని ఫలితాలు లోడ్ అవుతున్నాయి…",
  },
  search_load_more_error: {
    en: "Could not load more results — please try again.",
    te: "మరిన్ని ఫలితాలను లోడ్ చేయలేకపోయాము — దయచేసి మళ్ళీ ప్రయత్నించండి.",
  },
  search_badge_state: { en: "State", te: "రాష్ట్రం" },
  search_type_all: { en: "All Results", te: "అన్ని ఫలితాలు" },
  search_type_temple: { en: "Temples", te: "ఆలయాలు" },
  search_type_district: { en: "Districts", te: "జిల్లాలు" },
  search_type_route: { en: "Routes", te: "యాత్రా పథాలు" },
  search_setting_all: { en: "All Settings", te: "అన్ని నేపధ్యాలు" },
  search_setting_hill: { en: "Hill Setting", te: "కొండ క్షేత్రం" },
  search_setting_river: { en: "River Setting", te: "నదీ తీరం" },
  search_setting_coast: { en: "Coast Setting", te: "సముద్ర తీరం" },
  search_setting_town: { en: "Town Setting", te: "పట్టణ క్షేత్రం" },
  search_setting_forest: { en: "Forest Setting", te: "అరణ్య క్షేత్రం" },
  search_error_unavailable: {
    en: "Live catalog unavailable — please try again.",
    te: "ప్రస్తుత జాబితా అందుబాటులో లేదు — దయచేసి మళ్ళీ ప్రయత్నించండి.",
  },
  search_found_prefix: { en: "Found", te: "లభించినవి" },
  search_result_singular: { en: "matching result", te: "సరిపోయే ఫలితం" },
  search_result_plural: { en: "matching results", te: "సరిపోయే ఫలితాలు" },
  search_start_heading: {
    en: "Start typing to explore",
    te: "అన్వేషించడానికి టైప్ చేయండి",
  },
  search_start_body: {
    en: "Search across 33,000+ documented temples, districts, and curated pilgrimage routes.",
    te: "33,000+ నమోదు చేయబడిన ఆలయాలు, జిల్లాలు మరియు యాత్రా పథాలలో శోధించండి.",
  },
  search_no_filter_heading: {
    en: "No results with these filters",
    te: "ఈ వడపోతలతో ఫలితాలు లేవు",
  },
  search_no_filter_body: {
    en: "Try entering a search term or clearing the active type and landscape filters.",
    te: "శోధన పదాన్ని నమోదు చేయండి లేదా ఎంచుకున్న వడపోతలను తొలగించి ప్రయత్నించండి.",
  },
  search_clear_filters: { en: "Clear filters", te: "వడపోతలు తొలగించు" },
  search_no_match_prefix: { en: "No matches for", te: "ఫలితాలు లభించలేదు:" },
  search_no_match_body: {
    en: "Try another spelling, locality, deity, or district name.",
    te: "మరొక పేరు, ప్రాంతం, దేవత లేదా జిల్లా పేరుతో ప్రయత్నించండి.",
  },
  search_clear_search: { en: "Clear search", te: "శోధన తొలగించు" },
  search_badge_temple: { en: "Temple", te: "ఆలయం" },
  search_badge_district: { en: "District", te: "జిల్లా" },
  search_badge_route: { en: "Route", te: "యాత్రా పథం" },
  search_badge_community: { en: "Community", te: "సంఘ-ఆధారిత" },
  search_loading: {
    en: "Loading Bharat Kshetra search…",
    te: "భారత క్షేత్ర శోధన లోడ్ అవుతోంది…",
  },
  search_shrines_suffix: { en: "shrines", te: "ఆలయాలు" },

  // Corrections Page
  corr_badge: {
    en: "Public Corrections & Contribution",
    te: "సవరణలు & పరిశోధనా సహకారం",
  },
  corr_title: {
    en: "Suggest a Temple Record Correction",
    te: "క్షేత్ర సమాచార సవరణ సమర్పణ",
  },
  corr_subtitle: {
    en: "Bharat Kshetra depends on accurate, peer-reviewed knowledge. If you have verified inscription citations, epigraphical corrections, or updated temple timings, submit them below for editorial review.",
    te: "భారత క్షేత్ర పటం విశ్వసనీయ సమాచారంపై ఆధారపడి ఉంటుంది. ఏదైనా ఆలయ చరిత్ర, శాసన వివరాలు లేదా దర్శన సమయాలలో లోపాలు ఉంటే సవరణను సూచించండి.",
  },
  corr_temple_label: {
    en: "Search or Enter Temple Name",
    te: "ఆలయం పేరు శోధించండి లేదా నమోదు చేయండి",
  },
  corr_temple_placeholder: {
    en: "Type at least 2 characters to search temples",
    te: "ఆలయాలను శోధించడానికి కనీసం 2 అక్షరాలు టైప్ చేయండి",
  },
  corr_searching_catalog: {
    en: "Searching catalog…",
    te: "జాబితాలో శోధిస్తోంది…",
  },
  corr_name_label: { en: "Your Name", te: "మీ పేరు" },
  corr_name_placeholder: {
    en: "e.g. Dr. K. Ramanathan",
    te: "ఉదా. డా. కె. రామనాథన్",
  },
  corr_email_label: { en: "Email Address", te: "ఇమెయిల్ చిరునామా" },
  corr_email_placeholder: {
    en: "name@institution.edu",
    te: "name@institution.edu",
  },
  corr_category_label: { en: "Correction Category", te: "సవరణ విభాగం" },
  corr_cat_sthala_purana: {
    en: "Sthala Purana & Origin Lore",
    te: "స్థల పురాణం & ఆవిర్భావ చరిత్ర",
  },
  corr_cat_epigraphy: {
    en: "Epigraphy & Inscriptions (Rulers, Dates, Dynasties)",
    te: "శిలా శాసనాలు & ఎపిగ్రఫీ (రాజులు, తేదీలు, వంశాలు)",
  },
  corr_cat_logistics: {
    en: "Darshan Timings, Sevas & Transport Logistics",
    te: "దర్శన సమయాలు, సేవలు & ప్రయాణ వివరాలు",
  },
  corr_cat_architecture: {
    en: "Architectural Highlights & Style",
    te: "శిల్పకళా విశేషాలు & నిర్మాణ శైలి",
  },
  corr_cat_coordinates: {
    en: "Coordinates & Locality Boundary",
    te: "అక్షాంశ రేఖాంశాలు & ప్రాంత సరిహద్దు",
  },
  corr_cat_other: {
    en: "Other Historical or Administrative Details",
    te: "ఇతర చారిత్రక లేదా పరిపాలనా వివరాలు",
  },
  corr_changes_label: {
    en: "Proposed Changes / Field Evidence",
    te: "సూచించిన మార్పులు / క్షేత్ర ఆధారాలు",
  },
  corr_changes_placeholder: {
    en: "Clearly describe the correction, pointing out specific dates, inscriptions, or updated ritual hours...",
    te: "నిర్దిష్ట తేదీలు, శాసనాలు లేదా నవీకరించబడిన దర్శన సమయాలను పేర్కొంటూ సవరణను స్పష్టంగా వివరించండి...",
  },
  corr_sources_label: {
    en: "Source Citation / Book / Reference URL",
    te: "మూల ఆధారం / గ్రంథం / రెఫరెన్స్ లింక్",
  },
  corr_sources_placeholder: {
    en: "e.g. South Indian Inscriptions Vol. IV, No. 120 or official devasthanam notice",
    te: "ఉదా. South Indian Inscriptions సంపుటి IV, సంఖ్య 120 లేదా అధికారిక దేవస్థానం ప్రకటన",
  },
  corr_consent_label: {
    en: "I confirm this observation is submitted in good faith under open cultural research ethics.",
    te: "ఈ సమాచారం సదుద్దేశంతో, బహిరంగ సాంస్కృతిక పరిశోధనా విలువలకు లోబడి సమర్పించబడిందని ధృవీకరిస్తున్నాను.",
  },
  corr_submitting: {
    en: "Submitting to Editorial Queue...",
    te: "సంపాదకీయ సమీక్షకు సమర్పిస్తోంది...",
  },
  corr_submit: {
    en: "Submit Correction for Review",
    te: "సమీక్ష కోసం సవరణను సమర్పించండి",
  },
  corr_err_temple: {
    en: "Please enter or select a temple name.",
    te: "దయచేసి ఆలయం పేరు నమోదు చేయండి లేదా ఎంచుకోండి.",
  },
  corr_err_name: {
    en: "Please provide your name.",
    te: "దయచేసి మీ పేరు నమోదు చేయండి.",
  },
  corr_err_email: {
    en: "Please enter a valid email address.",
    te: "దయచేసి సరైన ఇమెయిల్ చిరునామా నమోదు చేయండి.",
  },
  corr_err_changes: {
    en: "Please provide detailed proposed changes (at least 10 characters).",
    te: "దయచేసి సూచించిన మార్పులను వివరంగా నమోదు చేయండి (కనీసం 10 అక్షరాలు).",
  },
  corr_success: {
    en: "Thank you! Your correction has been submitted to the editorial review queue. Our heritage editors will inspect the cited sources.",
    te: "ధన్యవాదాలు! మీ సవరణ సంపాదకీయ సమీక్ష జాబితాకు సమర్పించబడింది. మా సంపాదకులు పేర్కొన్న ఆధారాలను పరిశీలిస్తారు.",
  },
  corr_err_failed: {
    en: "Failed to submit correction. Please try again.",
    te: "సవరణ సమర్పించడంలో లోపం జరిగింది. దయచేసి మళ్ళీ ప్రయత్నించండి.",
  },
  corr_err_network: {
    en: "Network error submitting correction. Please verify your connection.",
    te: "నెట్‌వర్క్ లోపం ఏర్పడింది. దయచేసి మీ ఇంటర్నెట్ కనెక్షన్‌ను తనిఖీ చేయండి.",
  },
  corr_protocol_title: {
    en: "Editorial Triage Protocol",
    te: "సంపాదకీయ సమీక్ష విధానం",
  },
  corr_protocol_1: {
    en: "1. Every submission is assigned to an editorial curator within 3 business days.",
    te: "1. ప్రతి సమర్పణ 3 పని దినాలలోపు సంపాదకీయ పరిశీలకులకు కేటాయించబడుతుంది.",
  },
  corr_protocol_2: {
    en: "2. Citations are cross-checked against the ASI epigraphical library and gazetteers.",
    te: "2. పేర్కొన్న ఆధారాలను ASI శాసన గ్రంథాలయం మరియు గెజిటీర్లతో సరిపోల్చి పరిశీలిస్తారు.",
  },
  corr_protocol_3: {
    en: "3. Accepted corrections update the live catalog with a versioned audit record.",
    te: "3. ఆమోదించబడిన సవరణలు ఆడిట్ రికార్డుతో ప్రధాన జాబితాలో నవీకరించబడతాయి.",
  },
  corr_evidence_title: { en: "Evidence Requirements", te: "ఆధారాల ప్రమాణాలు" },
  corr_evidence_1: {
    en: "- Inscription edits must quote inscription volume numbers or photographic evidence.",
    te: "- శాసన సవరణలకు శాసన సంపుటి సంఖ్యలు లేదా ఫోటో ఆధారాలను పేర్కొనాలి.",
  },
  corr_evidence_2: {
    en: "- Timing changes must cite active devasthanam notices or priest confirmations.",
    te: "- దర్శన సమయాల మార్పులకు అధికారిక దేవస్థానం ప్రకటనలు లేదా అర్చకుల ధృవీకరణను పేర్కొనాలి.",
  },
} as const satisfies Record<string, Record<Language, string>>;

export type TranslationKey = keyof typeof DICTIONARY;

export function translate(
  key: string,
  language: Language,
  fallback?: string,
): string {
  const entry = (DICTIONARY as Record<string, Record<Language, string>>)[key];
  if (entry && entry[language]) {
    return entry[language];
  }
  if (fallback !== undefined) {
    return fallback;
  }
  return key;
}

export interface BilingualHeading {
  primary: string;
  primaryLang: string;
  secondary: string | null;
  secondaryLang: string | null;
}

/**
 * Resolves primary and secondary script headings for a bilingual entity so the
 * active heading is never repeated verbatim on the secondary line.
 * When `localLang` is provided for a non-Telugu regional script, English stays
 * primary even in `locale === "te"` and the regional script renders as the
 * secondary line with its BCP-47 language tag.
 */
export function resolveBilingualHeading(
  en: string,
  local: string | null | undefined,
  locale: Language,
  localLang: string | null | undefined = "te",
): BilingualHeading {
  const cleanEn = (en ?? "").trim();
  const cleanLocal = (local ?? "").trim();
  const resolvedLocalLang = (localLang ?? "").trim() || "te";

  if (locale === "te" && resolvedLocalLang === "te") {
    if (cleanLocal) {
      const secondary = cleanEn && cleanEn !== cleanLocal ? cleanEn : null;
      return {
        primary: cleanLocal,
        primaryLang: "te",
        secondary,
        secondaryLang: secondary ? "en" : null,
      };
    }
    return {
      primary: cleanEn,
      primaryLang: "en",
      secondary: null,
      secondaryLang: null,
    };
  }

  const secondary = cleanLocal && cleanLocal !== cleanEn ? cleanLocal : null;
  return {
    primary: cleanEn || cleanLocal,
    primaryLang: cleanEn ? "en" : resolvedLocalLang,
    secondary,
    secondaryLang: secondary ? resolvedLocalLang : null,
  };
}

const SETTING_MAP: Record<string, TranslationKey> = {
  hill: "setting_short_hill",
  hilltop: "setting_short_hill",
  mountain: "setting_short_hill",
  river: "setting_short_river",
  riverfront: "setting_short_river",
  delta: "setting_short_river",
  coast: "setting_short_coast",
  coastal: "setting_short_coast",
  seashore: "setting_short_coast",
  town: "setting_short_town",
  city: "setting_short_town",
  forest: "setting_short_forest",
  wilderness: "setting_short_forest",
  cave: "setting_short_cave",
  rural: "setting_short_rural",
  village: "setting_short_rural",
  island: "setting_short_island",
};

export function translateSetting(
  setting: string | null | undefined,
  locale: Language,
): string | null {
  if (!setting || !setting.trim()) return null;
  const trimmed = setting.trim();
  if (locale === "en") return trimmed;
  const normalized = trimmed.toLowerCase();
  const direct = SETTING_MAP[normalized];
  if (direct) return DICTIONARY[direct].te;
  for (const [token, key] of Object.entries(SETTING_MAP)) {
    if (normalized.includes(token)) {
      return DICTIONARY[key].te;
    }
  }
  return trimmed;
}

const STATE_NAMES_TE: Record<string, string> = {
  "andhra-pradesh": "ఆంధ్రప్రదేశ్",
  telangana: "తెలంగాణ",
  "tamil-nadu": "తమిళనాడు",
  karnataka: "కర్ణాటక",
  kerala: "కేరళ",
  maharashtra: "మహారాష్ట్ర",
  odisha: "ఒడిశా",
  gujarat: "గుజరాత్",
  rajasthan: "రాజస్థాన్",
  "uttar-pradesh": "ఉత్తరప్రదేశ్",
  "madhya-pradesh": "మధ్యప్రదేశ్",
  uttarakhand: "ఉత్తరాఖండ్",
  "west-bengal": "పశ్చిమ బెంగాల్",
  bihar: "బీహార్",
  assam: "అస్సాం",
  india: "భారతదేశం",
};

export function translateStateName(
  stateSlug: string | undefined,
  fallbackEn: string,
  locale: Language,
): string {
  if (locale === "te" && stateSlug) {
    const mapped = STATE_NAMES_TE[stateSlug.toLowerCase()];
    if (mapped) return mapped;
  }
  return fallbackEn;
}

/**
 * Resolves the active locale from cookie values, preferring `bharatkshetra.locale`
 * and falling back to legacy `dvara.locale`, then `"en"`.
 */
export function resolveLocaleCookie(
  bharatkshetraLocale?: string | null,
  dvaraLocale?: string | null,
): Language {
  if (bharatkshetraLocale === "te" || bharatkshetraLocale === "en") {
    return bharatkshetraLocale;
  }
  if (dvaraLocale === "te" || dvaraLocale === "en") {
    return dvaraLocale;
  }
  return "en";
}
