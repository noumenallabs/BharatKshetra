export interface TempleDetail {
  id: string;
  slug: string;
  name: string;
  nameTe: string | null;
  locality: string;
  localityTe?: string;
  districtName: string;
  districtSlug: string;
  districtNameTe: string | null;
  deity: string;
  deityTe?: string;
  setting: "Hill" | "River" | "Coast" | "Town" | "Forest";
  settingIcon: "mountain" | "waves" | "building-2" | "trees";
  lat: number;
  lng: number;
  overview: string;
  overviewTe?: string;
  history: Array<{
    kind: "official_record" | "inscription" | "scholarly_interpretation" | "oral_tradition";
    label: string;
    text: string;
    periodLabel?: string;
    confidence: "high" | "medium" | "low";
  }>;
  specialities: string[];
  features: string[];
  visit: {
    morning?: string;
    evening?: string;
    bestWindow?: string;
    etiquette?: string;
    accessibility?: string;
    transport?: string;
  };
  sourceStatus: string;
  imageUrl?: string;
}

export const SETTING_ICONS: Record<string, "mountain" | "waves" | "building-2" | "trees"> = {
  Hill: "mountain",
  River: "waves",
  Coast: "waves",
  Town: "building-2",
  Forest: "trees",
};

export const DEITY_TE: Record<string, string> = {
  Vishnu: "విష్ణు",
  Shiva: "శివ",
  Shakti: "శక్తి",
  Narasimha: "నరసింహ",
  Rama: "రామ",
  Sun: "సూర్య",
  Ganapati: "గణపతి",
  Hanuman: "హనుమాన్",
  Subrahmanya: "సుబ్రహ్మణ్య",
};

export const SETTING_TE: Record<string, string> = {
  Hill: "కొండ",
  River: "నది",
  Coast: "తీరం",
  Town: "పట్టణం",
  Forest: "అడవి",
};

const DISTRICT_TEMPLE_RAW: Array<{
  districtSlug: string;
  districtName: string;
  districtNameTe: string;
  centroidLat: number;
  centroidLng: number;
  temples: Array<{
    name: string;
    nameTe: string;
    locality: string;
    deity: string;
    setting: "Hill" | "River" | "Coast" | "Town" | "Forest";
    offsetLat: number;
    offsetLng: number;
    overview: string;
    features: string[];
    specialities: string[];
    historyText: [string, string, string];
  }>;
}> = [
  {
    districtSlug: "srikakulam",
    districtName: "Srikakulam",
    districtNameTe: "శ్రీకాకుళం",
    centroidLat: 18.2969,
    centroidLng: 83.8967,
    temples: [
      {
        name: "Arasavalli Sun Temple",
        nameTe: "అరసవల్లి సూర్యనారాయణ స్వామి ఆలయం",
        locality: "Arasavalli",
        deity: "Sun",
        setting: "Town",
        offsetLat: 0.01,
        offsetLng: 0.02,
        overview: "One of the oldest surviving Sun temples in India, built by the Kalinga dynasty. Famous for the bi-annual phenomenon where morning sun rays directly touch the feet of the deity.",
        features: ["annadanam", "step_free_approach", "major_festival"],
        specialities: [
          "Solar alignment during Ratha Saptami and Uttarayana transition.",
          "Unique black granite idol holding lotus stalks with seven horses depicted.",
          "Ancient water pushkarini known as Indra Pushkarini within the precinct."
        ],
        historyText: [
          "Inscriptions date the shrine foundations to the 7th century CE under Kalinga King Devendra Varma.",
          "Epigraphists note renovations across the Eastern Ganga and Gajapati patronage periods.",
          "Local tradition attributes the shrine's installation to Lord Indra seeking healing."
        ]
      },
      {
        name: "Srikurmam Kurmanatha Temple",
        nameTe: "శ్రీకూర్మం కూర్మనాథస్వామి ఆలయం",
        locality: "Srikurmam",
        deity: "Vishnu",
        setting: "Coast",
        offsetLat: -0.04,
        offsetLng: 0.05,
        overview: "The only renowned temple in India dedicated to the Kurma (tortoise) avatar of Vishnu. Preserves extensive mural paintings and epigraphical records of medieval coastal trade.",
        features: ["annadanam", "accommodation", "major_festival"],
        specialities: [
          "Unique dual dhwajasthambams standing before the inner sanctum.",
          "Sanctum idol faces west while entrance faces east.",
          "Conservation sanctuary for rare star tortoises within temple grounds."
        ],
        historyText: [
          "Over 140 inscriptions recorded here dating from the 11th to 16th centuries CE.",
          "Ramanuja visited and established Vaikhanasa worship procedures in the 12th century.",
          "Oral lore holds the shrine was consecrated by sage Durvasa."
        ]
      },
      {
        name: "Srimukhalingam Temple",
        nameTe: "శ్రీముఖలింగేశ్వర దేవాలయం",
        locality: "Mukhalingam",
        deity: "Shiva",
        setting: "River",
        offsetLat: 0.06,
        offsetLng: -0.03,
        overview: "An architectural masterpiece situated on the banks of River Vamsadhara, once the capital of the Early Eastern Gangas with exquisite Kalinga stone carving.",
        features: ["step_free_approach"],
        specialities: [
          "Intricate deul tower carvings depicting miniature shikhara models.",
          "Natural lingam with facial features etched in relief.",
          "Tranquil riparian sanctuary setting away from urban bustle."
        ],
        historyText: [
          "Copper plates of Kamarnava II confirm 8th century construction.",
          "Studied extensively by art historians as the benchmark of Kalinga classical phase.",
          "Folklore connects the lingam discovery to indigenous forest inhabitants."
        ]
      }
    ]
  },
  {
    districtSlug: "vizianagaram",
    districtName: "Vizianagaram",
    districtNameTe: "విజయనగరం",
    centroidLat: 18.1067,
    centroidLng: 83.3956,
    temples: [
      {
        name: "Pydithalli Ammavari Temple",
        nameTe: "పైడితల్లి అమ్మవారి ఆలయం",
        locality: "Vizianagaram Town",
        deity: "Shakti",
        setting: "Town",
        offsetLat: 0.01,
        offsetLng: 0.01,
        overview: "The guardian deity of the Vizianagaram royal house and surrounding coastal districts, celebrated during the annual Sirimanotsavam festival.",
        features: ["annadanam", "major_festival"],
        specialities: [
          "Sirimanotsavam procession featuring a 60-foot pole chariot.",
          "Traditional floral offering ceremonies by royal patron descendants.",
          "Deep community connection spanning all artisan guilds of Uttarandhra."
        ],
        historyText: [
          "Historical records trace the shrine to the aftermath of the 1757 Battle of Bobbili.",
          "Institutional publications document uninterrupted festival organization since 1758.",
          "Devotional accounts celebrate Princess Pydimamba's apotheosis in the Pedda Cheruvu lake."
        ]
      },
      {
        name: "Ramatheertham Temple Complex",
        nameTe: "రామతీర్థం",
        locality: "Ramatheertham",
        deity: "Rama",
        setting: "Hill",
        offsetLat: 0.05,
        offsetLng: -0.02,
        overview: "An ancient sacred hill site home to both third-century Buddhist monastic ruins, Jain caves, and the revered Kodandarama Swamy shrine.",
        features: ["step_free_approach", "major_festival"],
        specialities: [
          "Multi-faith archaeological stratigraphy spanning Buddhism, Jainism, and Vaishnavism.",
          "Perennial natural hill springs (Rama Theertham tank).",
          "Panoramic valley views over the Eastern Ghats foothill forests."
        ],
        historyText: [
          "Inscriptions of the Eastern Chalukyas confirm ongoing worship from the 10th century.",
          "Archaeological excavations revealed Buddhist chaitya remains on Gurubhaktula Konda.",
          "Tradition relates Rama and Lakshmana rested here during the search for Sita."
        ]
      },
      {
        name: "Govindapuram Temple",
        nameTe: "గోవిందపురం ఆలయం",
        locality: "Govindapuram",
        deity: "Vishnu",
        setting: "Forest",
        offsetLat: -0.04,
        offsetLng: 0.03,
        overview: "A peaceful forest ashram shrine known for its stone chariot sculpture and Vedic retreat center overlooking scenic hills.",
        features: ["accommodation", "annadanam"],
        specialities: [
          "Monolithic stone chariot architecture reflecting Geetopadesha.",
          "Daily Vedic chanting and spiritual retreat environment.",
          "Organic gardens and quiet meditation grounds."
        ],
        historyText: [
          "Established in the 20th century inspired by classic South Indian temple forms.",
          "Recognized as a prominent regional cultural pilgrimage center.",
          "Believed to occupy the hermitage grounds of ancient forest rishis."
        ]
      }
    ]
  },
  {
    districtSlug: "visakhapatnam",
    districtName: "Visakhapatnam",
    districtNameTe: "విశాఖపట్నం",
    centroidLat: 17.6868,
    centroidLng: 83.2185,
    temples: [
      {
        name: "Simhachalam Temple",
        nameTe: "సింహాచలం వరాహ లక్ష్మీనరసింహస్వామి ఆలయం",
        locality: "Simhachalam",
        deity: "Narasimha",
        setting: "Hill",
        offsetLat: 0.03,
        offsetLng: -0.02,
        overview: "One of the 32 Narasimha kshetras, where the deity is worshipped in the combined Varaha-Narasimha form covered in sandalwood paste year-round.",
        features: ["annadanam", "accommodation", "step_free_approach", "major_festival"],
        specialities: [
          "Chandanotsavam (Akshaya Tritiya) when the true form of the deity is revealed for 12 hours.",
          "Magnificent 16-pillared Natya Mandapa with intricate Kalinga and Chola stone reliefs.",
          "Sacred natural spring Gangadhara on the hill approach."
        ],
        historyText: [
          "Over 500 stone inscriptions dating from Kulottunga I (11th c.) through King Narasimha I of Ganga dynasty.",
          "Krishnadevaraya visited and gifted precious ornaments in 1516 CE after his Kalinga campaign.",
          "Local sthala purana records Prahlada established the primary lingam after his rescue."
        ]
      },
      {
        name: "Sampath Vinayagar Temple",
        nameTe: "సంపత్ వినాయగర్ ఆలయం",
        locality: "Asilmetta",
        deity: "Ganapati",
        setting: "Town",
        offsetLat: -0.01,
        offsetLng: 0.01,
        overview: "A vibrant city shrine established in 1962, revered by coastal naval officers, merchants, and students for auspicious journeys.",
        features: ["step_free_approach"],
        specialities: [
          "Traditional vehicle blessing ceremonies conducted daily.",
          "Naval officers worship before deployment at sea.",
          "Distinctive daily modak offerings and floral alankarams."
        ],
        historyText: [
          "Established in 1962 by local shipping merchants.",
          "Naval personnel credits temple blessings for safety during the 1971 war.",
          "A living community tradition in the heart of urban Visakhapatnam."
        ]
      },
      {
        name: "Kanaka Mahalakshmi Temple",
        nameTe: "శ్రీ కనకమహాలక్ష్మి అమ్మవారి ఆలయం",
        locality: "Burujupeta",
        deity: "Shakti",
        setting: "Coast",
        offsetLat: -0.02,
        offsetLng: -0.01,
        overview: "A unique open-air shrine with no roof over the sanctum, where devotees of all communities can directly perform abhishekam to the deity.",
        features: ["annadanam", "major_festival"],
        specialities: [
          "Roofless sanctum exposed to sun and rain as mandated by tradition.",
          "Direct devotee abhishekam allowed regardless of background.",
          "Margasira month festival attracting hundreds of thousands of pilgrims."
        ],
        historyText: [
          "Discovered in 1912 in the fort well of old Visakhapatnam.",
          "Civic records show the shrine was preserved despite colonial road widening plans.",
          "Revered as the protective mother goddess of Visakhapatnam port."
        ]
      }
    ]
  },
  {
    districtSlug: "tirupati",
    districtName: "Tirupati",
    districtNameTe: "తిరుపతి",
    centroidLat: 13.6288,
    centroidLng: 79.4200,
    temples: [
      {
        name: "Sri Venkateswara Temple",
        nameTe: "తిరుమల శ్రీ వేంకటేశ్వర స్వామి ఆలయం",
        locality: "Tirumala",
        deity: "Vishnu",
        setting: "Hill",
        offsetLat: 0.04,
        offsetLng: -0.03,
        overview: "Situated on the Venkatadri peak of the Seshachalam Hills, this is the paramount Vaishnava pilgrimage destination following the Vaikhanasa Agama tradition.",
        features: ["annadanam", "accommodation", "step_free_approach", "major_festival"],
        specialities: [
          "Ananda Nilayam gold-plated vimana tower over the sanctum sanctorum.",
          "World-renowned Tirupati Laddu prasadam with GI tag protection.",
          "Round-the-clock Nitya Annadanam serving over 100,000 pilgrims daily."
        ],
        historyText: [
          "Earliest stone records date to Pallava Queen Samavai in the 9th century CE.",
          "Extensive Vijayanagara patronage with bronze statues of Krishnadevaraya and queens preserved.",
          "Sthala Mahatmyam details the descent of Lord Srinivasa in the Kali Yuga."
        ]
      },
      {
        name: "Sri Kalahasteeswara Temple",
        nameTe: "శ్రీకాళహస్తీశ్వర దేవస్థానం",
        locality: "Srikalahasti",
        deity: "Shiva",
        setting: "River",
        offsetLat: 0.08,
        offsetLng: 0.18,
        overview: "The Vayu (Air) Linga among the Pancha Bhoota Sthalams, situated between two hills on the bank of the Swarnamukhi River.",
        features: ["annadanam", "accommodation", "major_festival"],
        specialities: [
          "Perpetually flickering sanctum lamp indicating the presence of the Air element.",
          "Renowned Rahu-Ketu Sarpa Dosha Nivarana puja center.",
          "Splendid 100-pillared hall built by Krishnadevaraya in 1516 CE."
        ],
        historyText: [
          "Chola inscriptions from Kulottunga I and Rajendra III record land grants.",
          "Celebrated in the 8th century Tevaram hymns of Tamil Nayanmars.",
          "Legend honors the spider (Sri), serpent (Kala), and elephant (Hasti) who attained moksha."
        ]
      },
      {
        name: "Padmavathi Ammavari Temple",
        nameTe: "శ్రీ పద్మావతి అమ్మవారి ఆలయం",
        locality: "Tiruchanur",
        deity: "Shakti",
        setting: "Town",
        offsetLat: -0.02,
        offsetLng: 0.03,
        overview: "The abode of Goddess Padmavathi (Alamelu Manga), the divine consort of Lord Venkateswara, where pilgrimage to Tirumala is traditionally concluded.",
        features: ["annadanam", "step_free_approach", "major_festival"],
        specialities: [
          "Padmasarovaram sacred tank where the goddess manifested in a golden lotus.",
          "Karthika Brahmotsavam and Panchami Theertham bathing ritual.",
          "Intricate brass and silver vahanams preserved for festival processions."
        ],
        historyText: [
          "Inscriptions date back to the early Chola period under Parantaka I.",
          "Administered under TTD governance since the early 20th century.",
          "Tradition dictates visiting Tiruchanur after darshan at Tirumala."
        ]
      }
    ]
  },
  {
    districtSlug: "nandyal",
    districtName: "Nandyal",
    districtNameTe: "నంద్యాల",
    centroidLat: 15.4875,
    centroidLng: 78.4800,
    temples: [
      {
        name: "Srisailam Bhramaramba Mallikarjuna Temple",
        nameTe: "శ్రీశైల భ్రమరాంబ మల్లికార్జున స్వామి దేవస్థానం",
        locality: "Srisailam",
        deity: "Shiva",
        setting: "Forest",
        offsetLat: 0.12,
        offsetLng: 0.08,
        overview: "A rare sacred site that is simultaneously one of the 12 Jyotirlingas and one of the 18 Maha Shakti Peethas, set deep in the Nallamala forest above the Krishna river.",
        features: ["annadanam", "accommodation", "major_festival", "step_free_approach"],
        specialities: [
          "Simultaneous Jyotirlinga and Shakti Peetha status.",
          "Massive stone prakaram fortress wall sculpted with epic mythological friezes.",
          "Pathala Ganga sacred bathing ghat reached by ropeway and ancient steps."
        ],
        historyText: [
          "Ikshvaku and Vishnukundina inscriptions trace worship to the 4th century CE.",
          "Prolaya Vema Reddi of Kondaveedu constructed the monumental stone steps (Sopana-marga) from the Krishna river; later Anavema Reddi built the Veerasiro Mandapam.",
          "Royal patrons also included Kakatiya Prataparudra and Vijayanagara emperor Harihara II; Adi Shankara composed the Sivanandalahari here."
        ]
      },
      {
        name: "Mahanandi Temple",
        nameTe: "మహానంది ఆలయం",
        locality: "Mahanandi",
        deity: "Shiva",
        setting: "River",
        offsetLat: -0.02,
        offsetLng: 0.04,
        overview: "One of the Nava Nandi shrines surrounded by dense forests, famous for crystal-clear perennial freshwater springs flowing out of the sanctum.",
        features: ["annadanam", "step_free_approach"],
        specialities: [
          "Perennial spring pool (Rudra Gundam) with pristine, warm natural mineral water.",
          "Unique rough-hewn swayambhu Shiva lingam in the central garbhagriha.",
          "Nava Nandi pilgrimage circuit hub spanning the Nallamala foothills."
        ],
        historyText: [
          "Renovated by the Chalukyas of Badami in the 7th century CE.",
          "Epigraphs record restorations by Nanda dynasty and Vijayanagara kings.",
          "Oral lore notes water spring temperature remains constant in all seasons."
        ]
      },
      {
        name: "Ahobilam Nava Narasimha Temples",
        nameTe: "అహోబిలం నవ నరసింహ క్షేత్రం",
        locality: "Ahobilam",
        deity: "Narasimha",
        setting: "Hill",
        offsetLat: -0.09,
        offsetLng: 0.02,
        overview: "The primary seat of the 9 Narasimha forms spread across Lower and Upper Ahobilam along forested mountain ridges of the Eastern Ghats.",
        features: ["annadanam", "accommodation", "major_festival"],
        specialities: [
          "Nine independent shrines set in rock shelters, caves, and mountain summits.",
          "Ugra Stambham monolithic peak where the pillar manifestation is venerated.",
          "Seat of the historic Ahobila Matha established in the 14th century."
        ],
        historyText: [
          "Mentioned in the 100 Divya Desams praised by the Tamil Alwars.",
          "Substantial architectural expansion under King Bukka I and Kakatiya kings.",
          "Legend marks this as the actual royal court location of Hiranyakashipu."
        ]
      }
    ]
  },
  {
    districtSlug: "east-godavari",
    districtName: "East Godavari",
    districtNameTe: "తూర్పు గోదావరి",
    centroidLat: 16.8073,
    centroidLng: 81.8537,
    temples: [
      {
        name: "Kotilingeswara Temple",
        nameTe: "కోటిలింగేశ్వర స్వామి ఆలయం",
        locality: "Rajahmundry",
        deity: "Shiva",
        setting: "River",
        offsetLat: 0.02,
        offsetLng: 0.01,
        overview: "Historic temple on the sacred Kotilingala Ghat of River Godavari in Rajahmundry, sacred for Godavari Pushkaram baths.",
        features: ["annadanam", "step_free_approach", "major_festival"],
        specialities: [
          "Direct access to Godavari River bathing ghats.",
          "Ancient lingam worshipped during Maha Shivaratri and Pushkarams.",
          "Cultural epicenter of Andhra literature and music festivals."
        ],
        historyText: [
          "Inscriptions connect shrine to the Eastern Chalukya king Rajaraja Narendra.",
          "Mentioned in Nannayya Bhatta's introductory verses to Andhra Mahabharatam.",
          "Sthala purana says sage Gautama installed one crore lingams here."
        ]
      },
      {
        name: "Markandeya Temple",
        nameTe: "మార్కండేయస్వామి ఆలయం",
        locality: "Rajahmundry",
        deity: "Shiva",
        setting: "River",
        offsetLat: 0.01,
        offsetLng: -0.01,
        overview: "Revered temple associated with the legend of sage Markandeya conquering death through steadfast Shiva devotion.",
        features: ["step_free_approach"],
        specialities: [
          "Ancient sculpted panel depicting Yama and Shiva saving Markandeya.",
          "Bathing steps descending directly into the Akhanda Godavari stream.",
          "Special Mrityunjaya homams performed for longevity and health."
        ],
        historyText: [
          "Structural foundations date to medieval Chalukya rebuilding phases.",
          "Rebuilt after Godavari floods across historical records.",
          "Mythological association with Markandeya's immortality boon."
        ]
      },
      {
        name: "Korukonda Narasimha Temple",
        nameTe: "కోరుకొండ లక్ష్మీనరసింహస్వామి ఆలయం",
        locality: "Korukonda",
        deity: "Narasimha",
        setting: "Hill",
        offsetLat: 0.08,
        offsetLng: 0.03,
        overview: "A scenic hill shrine accessible via 615 stone steps, housing a self-manifested Narasimha icon venerated by medieval Reddi kings.",
        features: ["annadanam", "major_festival"],
        specialities: [
          "Hilltop vantage point offering views over Godavari canal deltas.",
          "Dual shrines for Svayambhu deity on hill and Utsava deity at base.",
          "Annual Pushya Sudha Ekadashi festival drawing rural communities."
        ],
        historyText: [
          "Famous Korukonda inscription of 1368 CE by Mummadi Nayaka.",
          "Reddi dynasty royal patronage well attested in epigraphs.",
          "Folklore tells of cowherd discovering the glowing stone idol."
        ]
      }
    ]
  },
  {
    districtSlug: "west-godavari",
    districtName: "West Godavari",
    districtNameTe: "పశ్చిమ గోదావరి",
    centroidLat: 16.5784,
    centroidLng: 81.3687,
    temples: [
      {
        name: "Somarama Temple",
        nameTe: "సోమారామ భీమేశ్వరస్వామి ఆలయం",
        locality: "Bhimavaram",
        deity: "Shiva",
        setting: "Town",
        offsetLat: 0.01,
        offsetLng: 0.02,
        overview: "One of the five Pancharama Kshetras consecrated when the giant lingam carried by Tarakasura shattered into five pieces.",
        features: ["annadanam", "step_free_approach", "major_festival"],
        specialities: [
          "The lingam changes color according to lunar phases (white on Purnima, dark on Amavasya).",
          "Two-tier temple structure with Annapurna shrine on the upper level.",
          "Chandra Pushkarini tank located directly in front of the temple."
        ],
        historyText: [
          "Built by Eastern Chalukya King Chalukya Bhima I in the late 9th century CE.",
          "Epigraphical mentions in Draksharamam pillar inscriptions.",
          "Mythology attributes the installation to the Moon god (Chandra)."
        ]
      },
      {
        name: "Ksheerarama Temple",
        nameTe: "క్షీరారామ రామలింగేశ్వరస్వామి ఆలయం",
        locality: "Palakollu",
        deity: "Shiva",
        setting: "Town",
        offsetLat: -0.04,
        offsetLng: 0.04,
        overview: "Pancharama shrine featuring one of the tallest gopuram structures in Andhra Pradesh (120 feet), with a milky-white crystal lingam.",
        features: ["annadanam", "major_festival"],
        specialities: [
          "Tall 9-tiered Rajagopuram constructed in the classical Chalukya style.",
          "Milky white lingam (Ksheera Lingam) installed by Lord Rama.",
          "Perennial holy water spring known as Ksheera Gundam."
        ],
        historyText: [
          "9th century CE construction corroborated by Eastern Chalukya records.",
          "Later additions by Reddy kings and Tanjore Nayaks.",
          "Local tradition says sage Upamanyu received divine boons here."
        ]
      },
      {
        name: "Juttiga Someswara Temple",
        nameTe: "జుత్తిగ సోమేశ్వరస్వామి ఆలయం",
        locality: "Juttiga",
        deity: "Shiva",
        setting: "River",
        offsetLat: 0.03,
        offsetLng: -0.02,
        overview: "An atmospheric rural temple situated near Godavari tributaries, revered for ancient stone lingam and tranquil garden precinct.",
        features: ["annadanam"],
        specialities: [
          "Ancient stepwell structure beside the sanctum.",
          "Rural heritage temple surrounded by coconut and paddy landscape.",
          "Karthika Masa deepotsavam celebrated with traditional oil lamps."
        ],
        historyText: [
          "Medieval Chalukyan architectural fragments documented on site.",
          "Maintained by regional farming communities over centuries.",
          "Associated with local legends of Godavari river seers."
        ]
      }
    ]
  },
  {
    districtSlug: "krishna",
    districtName: "Krishna",
    districtNameTe: "కృష్ణా",
    centroidLat: 16.1167,
    centroidLng: 81.0333,
    temples: [
      {
        name: "Mopidevi Subramanyeswara Temple",
        nameTe: "మోపిదేవి సుబ్రహ్మణ్యేశ్వరస్వామి ఆలయం",
        locality: "Mopidevi",
        deity: "Subrahmanya",
        setting: "Town",
        offsetLat: 0.02,
        offsetLng: 0.02,
        overview: "A renowned pilgrimage center dedicated to Lord Subrahmanya in the form of a self-manifested anthill icon, revered for Rahu-Ketu and marriage blessings.",
        features: ["annadanam", "accommodation", "step_free_approach", "major_festival"],
        specialities: [
          "Swayambhu linga-shaped anthill venerated as Lord Subrahmanya.",
          "Ear-boring and child-naming ceremonies conducted extensively.",
          "Ancient sacred banyan tree within the outer courtyard."
        ],
        historyText: [
          "Recorded grants from the Challapalli zamindars dating to the 18th century.",
          "Oral accounts describe four potter brothers discovering the icon in an anthill.",
          "Documented as one of Coastal Andhra's major snake-deity shrines."
        ]
      },
      {
        name: "Hamsaladeevi Venugopala Temple",
        nameTe: "హంసలదీవి వేణుగోపాలస్వామి ఆలయం",
        locality: "Hamsaladeevi",
        deity: "Vishnu",
        setting: "Coast",
        offsetLat: -0.06,
        offsetLng: 0.04,
        overview: "Situated at Sagara Sangamam where the Krishna River meets the Bay of Bengal, surrounded by serene mangrove estuaries.",
        features: ["major_festival"],
        specialities: [
          "Sagara Sangamam confluence point located just 3 km from the shrine.",
          "Magha Purnima festival of holy sea bathing.",
          "Historic wooden chariot preserved for coastal procession."
        ],
        historyText: [
          "Chola and Kakatiya trading records note the coastal confluence.",
          "Renovated by local fishing community heads across generations.",
          "Legend tells of swans bathing at the river confluence attaining liberation."
        ]
      },
      {
        name: "Srikakulam Andhra Mahavishnu Temple",
        nameTe: "శ్రీకాకుళం ఆంధ్ర మహావిష్ణువు ఆలయం",
        locality: "Srikakulam (Krishna)",
        deity: "Vishnu",
        setting: "River",
        offsetLat: 0.04,
        offsetLng: -0.03,
        overview: "The ancient shrine where King Krishnadevaraya received the divine vision to compose his Telugu epic masterpiece 'Amuktamalyada'.",
        features: ["annadanam", "step_free_approach"],
        specialities: [
          "Birthplace inspiration for the seminal Telugu epic Amuktamalyada.",
          "One of the earliest recorded temples to Andhra Mahavishnu.",
          "Spacious riverbank prakaram with ornate stone pillars."
        ],
        historyText: [
          "Inscriptions dating from Satavahana period through Vijayanagara reign.",
          "Krishnadevaraya's own verses record his night stay and dream in this temple in 1509 CE.",
          "Considered the historical cradle of classical Telugu Vaishnava poetry."
        ]
      }
    ]
  },
  {
    districtSlug: "guntur",
    districtName: "Guntur",
    districtNameTe: "గుంటూరు",
    centroidLat: 16.3007,
    centroidLng: 80.4639,
    temples: [
      {
        name: "Panakala Narasimha Temple",
        nameTe: "మంగళగిరి పానకాల నరసింహస్వామి ఆలయం",
        locality: "Mangalagiri",
        deity: "Narasimha",
        setting: "Hill",
        offsetLat: 0.05,
        offsetLng: 0.04,
        overview: "Famous hill temple where the deity drinks sweet jaggery water (panakam) poured into the idol's mouth, with a gargling sound heard at conclusion.",
        features: ["annadanam", "step_free_approach", "major_festival"],
        specialities: [
          "The Panakam miracle: deity drinks exactly half of any amount offered.",
          "Volcanic hill structure shaped like an elephant's head.",
          "Tall 153-foot Gali Gopuram at the foot temple built in 1807 CE."
        ],
        historyText: [
          "Inscriptions from Kakatiya, Vijayanagara, and Vasireddy Venkatadri Nayudu eras.",
          "Stone pillar inscription of Krishnadevaraya dated 1515 CE.",
          "Ancient puranic belief that the hill was a dormant volcano appeased by sweet water."
        ]
      },
      {
        name: "Pedakakani Malleswara Temple",
        nameTe: "పెదకాకాని మల్లేశ్వరస్వామి ఆలయం",
        locality: "Pedakakani",
        deity: "Shiva",
        setting: "Town",
        offsetLat: -0.02,
        offsetLng: 0.01,
        overview: "A celebrated Shaivite shrine renowned for Rahu-Ketu healing and vibrant Maha Shivaratri fairs drawing thousands from across Guntur district.",
        features: ["annadanam", "major_festival"],
        specialities: [
          "Ancient Rahu-Ketu puja mandapam for astrological remedies.",
          "Sacred temple tank known for curing ailments.",
          "Intricately carved stone Nandi situated outside the sanctum."
        ],
        historyText: [
          "Epigraphical records indicate 12th century Chalukya-Chola establishment.",
          "Patronized by medieval Velanati Choda kings.",
          "Oral lore attributes healing miracles to the presiding deity."
        ]
      },
      {
        name: "Chebrolu Brahma Temple",
        nameTe: "చేబ్రోలు చతుర్ముఖ బ్రహ్మలింగేశ్వరాలయం",
        locality: "Chebrolu",
        deity: "Shiva",
        setting: "Town",
        offsetLat: -0.06,
        offsetLng: -0.02,
        overview: "One of the extremely rare four-faced Brahma shrines in India, surrounded by ancient stepwells and medieval fortress temples.",
        features: ["step_free_approach"],
        specialities: [
          "Rare four-faced idol of Lord Brahma enshrined in the central complex.",
          "Historic Reddi-era stepwell reservoir surrounding the complex.",
          "Archaeological site with over 100 ancient Shaivite and Jain ruins."
        ],
        historyText: [
          "Chebrolu was the military capital (Sambhole) under Eastern Chalukyas and Kakatiyas.",
          "Inscriptions of Kakatiya Ganapati Deva and General Jayappa Senani (1213 CE).",
          "Noted in cultural records as a major center of Sanskrit learning."
        ]
      }
    ]
  },
  {
    districtSlug: "kurnool",
    districtName: "Kurnool",
    districtNameTe: "కర్నూలు",
    centroidLat: 15.8222,
    centroidLng: 78.0350,
    temples: [
      {
        name: "Mantralayam Raghavendra Swamy Mutt",
        nameTe: "మంత్రాలయం రాఘవేంద్రస్వామి మఠం",
        locality: "Mantralayam",
        deity: "Vishnu",
        setting: "River",
        offsetLat: 0.12,
        offsetLng: -0.22,
        overview: "The sacred Brindavan where the 17th-century Dvaita saint Sri Raghavendra Swamy entered Jeeva Samadhi, set peacefully on the Tungabhadra River.",
        features: ["annadanam", "accommodation", "step_free_approach", "major_festival"],
        specialities: [
          "Mula Brindavanam consecrated with stones consecrated from the Treta Yuga.",
          "Tungabhadra River sacred bathing ghats at the rear of the mutt.",
          "Uninterrupted Anna Dana serving millions of devotees annually."
        ],
        historyText: [
          "Grant of Manchale village by Nawab Siddi Masud of Adoni in 1671 CE.",
          "Confirmed in Madras District Gazetteers authored by Thomas Munro in 1800.",
          "Saint entered live samadhi after blessing the assembled devotees."
        ]
      },
      {
        name: "Sri Ranganayaka Temple",
        nameTe: "శ్రీ రంగనాయకస్వామి దేవాలయం",
        locality: "Kurnool Old City",
        deity: "Vishnu",
        setting: "River",
        offsetLat: 0.01,
        offsetLng: 0.01,
        overview: "Ancient reclining Vishnu shrine on the confluence of Hundri and Tungabhadra rivers, dating to the Vijayanagara period.",
        features: ["annadanam", "step_free_approach"],
        specialities: [
          "12-foot reclining black stone idol of Lord Ranganatha on Adishesha.",
          "View over the historic Hundri river confluence.",
          "Carved pillars depicting scenes from Srimad Bhagavatam."
        ],
        historyText: [
          "Vijayanagara stone carvings confirm 16th century royal construction.",
          "Surviving records mention protection during Deccan Sultanate campaigns.",
          "Local tradition says the deity was consecrated by sage Agastya."
        ]
      },
      {
        name: "Sangameswara Temple",
        nameTe: "సంగమేశ్వర దేవాలయం",
        locality: "Muchumarri",
        deity: "Shiva",
        setting: "River",
        offsetLat: 0.08,
        offsetLng: 0.14,
        overview: "A miraculous submerged temple at the confluence of seven sacred rivers (Saptakanya), which surfaces for only a few months each year when reservoir waters recede.",
        features: ["major_festival"],
        specialities: [
          "Remains submerged under Srisailam reservoir for nearly 8 months a year.",
          "Wooden Dharu Lingam believed to be installed by the Pandava prince Dharmaraja.",
          "Confluence point of Krishna, Tungabhadra, Bhavanasi, and 4 other subterranean streams."
        ],
        historyText: [
          "Chalukyan architecture dated to the 8th century CE.",
          "Submerged in 1981 following the construction of Srisailam Dam.",
          "Pilgrims travel by boats during summer months to perform puja."
        ]
      }
    ]
  },
  {
    districtSlug: "prakasam",
    districtName: "Prakasam",
    districtNameTe: "ప్రకాశం",
    centroidLat: 15.5000,
    centroidLng: 79.5000,
    temples: [
      {
        name: "Tripurantakam Temple",
        nameTe: "త్రిపురాంతకేశ్వరస్వామి ఆలయం",
        locality: "Tripurantakam",
        deity: "Shiva",
        setting: "Hill",
        offsetLat: 0.12,
        offsetLng: -0.08,
        overview: "Considered the eastern gateway (Purva Dvara) to the sacred Srisailam Kshetra, featuring a hilltop Tripurantakeswara temple and a cave Bala Tripurasundari shrine.",
        features: ["annadanam", "major_festival"],
        specialities: [
          "Purva Dvara (Eastern Gateway) of Srisailam pilgrimage mandala.",
          "Underground secret tunnel network dating to the Kakatiya period.",
          "Bala Tripurasundari devi shrine set in a natural cavern on the hill tank."
        ],
        historyText: [
          "Over 80 Kakatiya inscriptions from Ganapati Deva, Rudrama Devi, and Prataparudra.",
          "Major military and spiritual outpost along the medieval Deccan trade routes.",
          "Puranas celebrate Lord Shiva destroying the three demon cities from this hill."
        ]
      },
      {
        name: "Bhairavakona Cave Temples",
        nameTe: "భైరవకోన గుహాలయాలు",
        locality: "Bhairavakona",
        deity: "Shiva",
        setting: "Forest",
        offsetLat: -0.14,
        offsetLng: -0.12,
        overview: "Eight rock-cut rock cave temples carved into single monolithic rock faces deep inside the Nallamala forest, beside a perpetual cascading mountain waterfall.",
        features: ["step_free_approach"],
        specialities: [
          "Eight monolithic rock-cut cave temples dating to the early Pallava-Chalukya era.",
          "Perennial waterfall cascading directly in front of the rock-cut sanctums.",
          "Full moon night alignment where moonlight falls directly on the deity."
        ],
        historyText: [
          "Dated by art historians to 7th-8th century CE Pallava architectural style.",
          "Inscriptions in archaic Telugu-Kannada characters record royal sculptors.",
          "Preserved in pristine forest wilderness away from human habitation."
        ]
      },
      {
        name: "Singarayakonda Lakshmi Narasimha Temple",
        nameTe: "సింగరాయకొండ లక్ష్మీనరసింహస్వామి ఆలయం",
        locality: "Singarayakonda",
        deity: "Narasimha",
        setting: "Hill",
        offsetLat: -0.08,
        offsetLng: 0.09,
        overview: "A coastal hill temple dedicated to Varaha Narasimha, built by the Vijayanagara ruler Sri Krishnadevaraya overlooking the Coromandel coast.",
        features: ["annadanam", "step_free_approach"],
        specialities: [
          "Hilltop sanctuary overlooking the nearby Bay of Bengal coastline.",
          "Swayambhu rock idol flanked by Goddess Lakshmi.",
          "Historic Kalyana Mandapam with sculpted musical stone pillars."
        ],
        historyText: [
          "Stone inscription of 1520 CE records donations by Krishnadevaraya.",
          "Mentioned in British East India coastal survey documents.",
          "Associated with ancient coastal navigation landmarks."
        ]
      }
    ]
  },
  {
    districtSlug: "ysr-kadapa",
    districtName: "YSR Kadapa",
    districtNameTe: "వైఎస్ఆర్ కడప",
    centroidLat: 14.4674,
    centroidLng: 78.8242,
    temples: [
      {
        name: "Vontimitta Kodandarama Temple",
        nameTe: "ఒంటిమిట్ట కోదండరామస్వామి ఆలయం",
        locality: "Vontimitta",
        deity: "Rama",
        setting: "Town",
        offsetLat: 0.05,
        offsetLng: 0.06,
        overview: "A grand 16th-century temple where Rama, Sita, and Lakshmana are carved out of a single monolithic stone without an image of Hanuman, praised by French traveler Tavernier.",
        features: ["annadanam", "step_free_approach", "major_festival"],
        specialities: [
          "Single composite stone carving of Rama, Sita, and Lakshmana.",
          "Andhra Pradesh state official venue for Sri Rama Navami Sita Rama Kalyanam.",
          "32-pillared Ranga Mandapa with life-size dancing maiden sculptures."
        ],
        historyText: [
          "Built in the 16th century during the reign of Vijayanagara King Bukka I.",
          "Celebrated Telugu poet Bammera Potana composed his Andhra Maha Bhagavatam here.",
          "Jean-Baptiste Tavernier admired this temple as one of the finest in India in 1652."
        ]
      },
      {
        name: "Devuni Kadapa Sri Lakshmi Venkateswara Temple",
        nameTe: "దేవుని కడప శ్రీ లక్ష్మీ వేంకటేశ్వరస్వామి ఆలయం",
        locality: "Kadapa",
        deity: "Vishnu",
        setting: "Town",
        offsetLat: 0.01,
        offsetLng: -0.01,
        overview: "Known as the threshold (Gadapa/Kadapa) of Tirumala, where pilgrims traditionally pray before ascending the Tirumala hills.",
        features: ["annadanam", "step_free_approach"],
        specialities: [
          "Historic threshold gateway temple to Lord Venkateswara of Tirumala.",
          "Ancient Someswara Shiva shrine within the same outer courtyard.",
          "Sacred Hanuman shrine installed by sage Vyasaraja."
        ],
        historyText: [
          "Inscriptions date from the Kakatiya and early Vijayanagara eras.",
          "Patronized by Pemmasani Nayaks of Gandikota.",
          "Believed that Kripacharya established the primary deity."
        ]
      },
      {
        name: "Pushpagiri Temple Complex",
        nameTe: "పుష్పగిరి ఆలయ సముదాయం",
        locality: "Pushpagiri",
        deity: "Shiva",
        setting: "River",
        offsetLat: 0.08,
        offsetLng: -0.05,
        overview: "Known as the 'Kashi of the South' (Dakshina Kashi) on the banks of River Pennar, featuring a cluster of 15 ornate medieval temples and an Advaita Matha.",
        features: ["annadanam", "major_festival"],
        specialities: [
          "Harmonious cluster of both Shaivite and Vaishnavite medieval stone temples.",
          "Seat of the historic Pushpagiri Shankaracharya Matha.",
          "Scenic Pennar river gorge with ancient stepped stone bathing ghats."
        ],
        historyText: [
          "Over 30 inscriptions spanning Rashtrakuta, Western Chalukya, Yadava, and Vijayanagara eras.",
          "Documented as a flourishing monastic and Vedic center since the 10th century CE.",
          "Mythology relates Garuda dropped a divine flower here, which turned into a sacred hill."
        ]
      }
    ]
  },
  {
    districtSlug: "anantapur",
    districtName: "Anantapur",
    districtNameTe: "అనంతపురం",
    centroidLat: 14.6819,
    centroidLng: 77.6000,
    temples: [
      {
        name: "Bugga Ramalingeswara Temple",
        nameTe: "బుగ్గ రామలింగేశ్వరస్వామి ఆలయం",
        locality: "Tadipatri",
        deity: "Shiva",
        setting: "River",
        offsetLat: 0.12,
        offsetLng: 0.15,
        overview: "A spectacular Vijayanagara temple on the Pennar River known for a perpetual underground spring (Bugga) that trickles water constantly onto the Shiva lingam.",
        features: ["annadanam", "step_free_approach"],
        specialities: [
          "Perpetual freshwater spring bubbling directly over the Shiva lingam.",
          "Exquisite Vijayanagara bas-relief stone carvings depicting Ramayana and Mahabharata.",
          "Unfinished massive North Gopuram admired by architectural historian Fergusson."
        ],
        historyText: [
          "Constructed between 1490 and 1509 CE by Pemmasani Ramalinga Nayadu.",
          "Inscriptions praise the royal master sculptors who carved the granite ceilings.",
          "Tradition states sage Parasurama performed penance at this spring."
        ]
      },
      {
        name: "Chintala Venkataramana Temple",
        nameTe: "చింతల వేంకటరమణస్వామి ఆలయం",
        locality: "Tadipatri",
        deity: "Vishnu",
        setting: "Town",
        offsetLat: 0.11,
        offsetLng: 0.14,
        overview: "An architectural gem built according to strict Shilpa Shastra guidelines, featuring a stone chariot with rotating wheels and delicate granite filigree.",
        features: ["step_free_approach"],
        specialities: [
          "Stone chariot mandapam facing the sanctum with functional stone wheels.",
          "Sun rays penetrate through the gopuram to illuminate the deity's feet twice a year.",
          "Continuous sculpted narrative panels wrapping the entire temple exterior."
        ],
        historyText: [
          "Built by Pemmasani Timma Nayadu in the early 16th century CE.",
          "Documented by James Fergusson as a pinnacle of Vijayanagara architectural precision.",
          "Local lore records the idol was discovered inside a hollow tamarind (Chinta) tree."
        ]
      },
      {
        name: "Kasapuram Nettikanti Anjaneya Temple",
        nameTe: "కసపురం నెట్టికంటి ఆంజనేయస్వామి ఆలయం",
        locality: "Kasapuram",
        deity: "Hanuman",
        setting: "Town",
        offsetLat: -0.12,
        offsetLng: 0.08,
        overview: "A celebrated Hanuman shrine established by the saint Sri Vyasaraja, renowned for healing psychological distress and conferring courage.",
        features: ["annadanam", "accommodation", "major_festival"],
        specialities: [
          "Single-eye (Nettikanti) Hanuman form installed by saint Vyasaraja.",
          "Holy water well (Koneru) known for restorative spiritual properties.",
          "Vibrant Saturday congregational prayers and continuous devotional chant."
        ],
        historyText: [
          "Consecrated in 1512 CE by Sri Vyasaraja Thirtha, rajaguru of Krishnadevaraya.",
          "Maintained by the Madhwa lineage traditions with deep regional devotion.",
          "Historical accounts document thousands seeking mental relief through temple seva."
        ]
      }
    ]
  },
  {
    districtSlug: "sri-sathya-sai",
    districtName: "Sri Sathya Sai",
    districtNameTe: "శ్రీ సత్యసాయి",
    centroidLat: 14.0500,
    centroidLng: 77.7500,
    temples: [
      {
        name: "Veerabhadra Temple, Lepakshi",
        nameTe: "లేపాక్షి వీరభద్రస్వామి ఆలయం",
        locality: "Lepakshi",
        deity: "Shiva",
        setting: "Town",
        offsetLat: -0.15,
        offsetLng: -0.08,
        overview: "World-famous 16th-century Vijayanagara architectural masterpiece featuring the world's largest monolithic Nandi bull, the Hanging Pillar, and ceiling mural frescoes.",
        features: ["step_free_approach", "major_festival"],
        specialities: [
          "The Hanging Pillar of Lepakshi that does not touch the stone floor.",
          "Monolithic colossal Nandi bull carved from a single granite boulder.",
          "Asia's largest ceiling fresco (24 x 14 feet) depicting 14 avatars of Shiva."
        ],
        historyText: [
          "Built around 1530–1538 CE by royal treasurer Virupanna and Veeranna under the imperial sanction of Vijayanagara Emperor Achyuta Deva Raya (SII Vol. IX).",
          "Detailed epigraphs describe royal endowments and tax concessions for temple craftsmen and dancers.",
          "Legend connects the sacred site to Jatayu falling here after fighting Ravana ('Le Pakshi - Rise Bird')."
        ]
      },
      {
        name: "Kadiri Lakshmi Narasimha Temple",
        nameTe: "కదిరి లక్ష్మీనరసింహస్వామి ఆలయం",
        locality: "Kadiri",
        deity: "Narasimha",
        setting: "Town",
        offsetLat: 0.06,
        offsetLng: 0.12,
        overview: "A grand svayambhu Narasimha temple where sweat is said to emerge from the deity's stone idol following abhishekam, with a historic 120-foot wooden chariot.",
        features: ["annadanam", "accommodation", "major_festival"],
        specialities: [
          "Svayambhu idol depicting Narasimha emerging from the pillar to vanquish Hiranyakashipu.",
          "Annual Brahma Rathotsavam featuring the massive Kadiri wooden chariot.",
          "Proximity to the world's largest Banyan tree reserve, Thimmamma Marrimanu."
        ],
        historyText: [
          "Inscriptions of Vijayanagara king Bukka Raya I dated 1352 CE.",
          "Patronized continuously by Nayak kings and local palegars.",
          "Puranic lore identifies the site as the forest where Lord Narasimha calmed his fury."
        ]
      },
      {
        name: "Penukonda Fort Temples",
        nameTe: "పెనుకొండ కోట దేవాలయాలు",
        locality: "Penukonda",
        deity: "Rama",
        setting: "Hill",
        offsetLat: 0.03,
        offsetLng: -0.06,
        overview: "A historic hilltop fortress and second capital of the Vijayanagara Empire, preserving the Gagan Mahal palace and royal Ramaswamy and Kashi Vishwanatha shrines.",
        features: ["step_free_approach"],
        specialities: [
          "Second royal capital of Vijayanagara after the fall of Hampi in 1565 CE.",
          "Kumbhakarna-sized monolithic statue of Lord Hanuman at the fort gate.",
          "Gagan Mahal royal pavilion showcasing Indo-Islamic synthesis architecture."
        ],
        historyText: [
          "Built in the 14th century under King Bukka I; became capital under Tirumala Deva Raya.",
          "Rich collection of epigraphical records detailing military defenses and palace rituals.",
          "Oral histories celebrate the resilience of the Vijayanagara court in exile."
        ]
      }
    ]
  },
  {
    districtSlug: "nellore",
    districtName: "Nellore",
    districtNameTe: "నెల్లూరు",
    centroidLat: 14.4426,
    centroidLng: 79.9865,
    temples: [
      {
        name: "Talpagiri Ranganathaswamy Temple",
        nameTe: "తల్పగిరి రంగనాథస్వామి దేవస్థానం",
        locality: "Nellore City",
        deity: "Vishnu",
        setting: "River",
        offsetLat: 0.01,
        offsetLng: 0.02,
        overview: "One of the oldest temples in Andhra Pradesh situated on the southern banks of the Pennar River, featuring a magnificent 7-tiered Rajagopuram.",
        features: ["annadanam", "step_free_approach", "major_festival"],
        specialities: [
          "Reclining Ranganatha form resting upon the seven-hooded Adishesha.",
          "Galigopuram reflecting classic Pallava and Chola architectural proportions.",
          "Major spiritual center where poet Tikkana Somayaji meditated while translating the Mahabharata."
        ],
        historyText: [
          "Constructed in the 12th century CE under the Telugu Choda rulers.",
          "Mentioned in royal palm-leaf manuscripts and copper plate grants.",
          "Legend connects the site to sage Kashyapa performing a grand yajna here."
        ]
      },
      {
        name: "Jonnawada Kamakshi Temple",
        nameTe: "జొన్నవాడ కామాక్షితాయి దేవస్థానం",
        locality: "Jonnawada",
        deity: "Shakti",
        setting: "River",
        offsetLat: 0.05,
        offsetLng: -0.04,
        overview: "A revered Shakta shrine situated on the Pennar River where Goddess Kamakshi was pacified by Adi Shankaracharya installing a Sri Chakra.",
        features: ["annadanam", "accommodation", "major_festival"],
        specialities: [
          "Sri Chakra Yantra installed directly in front of the sanctum sanctorum.",
          "Continuous Akhanda Deepam burning in the sanctum.",
          "Holy Pennar river bath preceding temple darshan."
        ],
        historyText: [
          "Established in 1150 CE during the reign of Kulottunga Chola.",
          "Epigraphs record visits by medieval pontiffs of the Kanchi Kamakoti Peetham.",
          "Local tradition says sage Kasyapa consecrated both Shiva and Shakti here."
        ]
      },
      {
        name: "Penchalakona Lakshmi Narasimha Temple",
        nameTe: "పెంచలకోన లక్ష్మీనరసింహస్వామి ఆలయం",
        locality: "Penchalakona",
        deity: "Narasimha",
        setting: "Forest",
        offsetLat: -0.08,
        offsetLng: -0.12,
        overview: "Nestled in a picturesque valley of the Veligonda hill ranges, where the deity is worshipped in a naturally formed rock cave (Kanva Ashram).",
        features: ["annadanam", "major_festival"],
        specialities: [
          "Swayambhu rock-shelf sanctum enclosed by ancient natural forest.",
          "Kandaleru stream flowing adjacent to the temple premises.",
          "Annual Narasimha Jayanti Brahmotsavams drawing pilgrims across Rayalaseema."
        ],
        historyText: [
          "Earliest structural shrines built by the Vijayanagara kings in the 15th century.",
          "Preserved as a protected forest sanctuary in the Eastern Ghats.",
          "Sthala purana narrates sage Kanva performed penance here."
        ]
      }
    ]
  },
  {
    districtSlug: "chittoor",
    districtName: "Chittoor",
    districtNameTe: "చిత్తూరు",
    centroidLat: 13.2171,
    centroidLng: 79.0373,
    temples: [
      {
        name: "Kanipakam Varasiddhi Vinayaka Temple",
        nameTe: "కాణిపాకం వరసిద్ధి వినాయకస్వామి ఆలయం",
        locality: "Kanipakam",
        deity: "Ganapati",
        setting: "River",
        offsetLat: 0.04,
        offsetLng: 0.05,
        overview: "A miraculous temple where the swayambhu Ganesha idol inside an ancient well is documented to be constantly growing in size over decades.",
        features: ["annadanam", "accommodation", "step_free_approach", "major_festival"],
        specialities: [
          "Swayambhu idol situated in a perennial freshwater well.",
          "Documented gradual physical growth of the deity's stone idol.",
          "Famous Kanipakam 'Pramanam' (Truth Oath) court tradition."
        ],
        historyText: [
          "Constructed in the early 11th century CE by Kulottunga Chola I.",
          "Expanded during the Vijayanagara reign with mandapams and gopurams.",
          "Discovered by three impaired farmers whose ailments disappeared upon striking the idol."
        ]
      },
      {
        name: "Mogili Mogileeswara Temple",
        nameTe: "మొగిలి మొగిలీశ్వరస్వామి ఆలయం",
        locality: "Mogili",
        deity: "Shiva",
        setting: "Forest",
        offsetLat: -0.05,
        offsetLng: -0.06,
        overview: "An ancient Shiva shrine surrounded by Mogili (Ketaki / screw-pine) flower groves, known for natural perennial water spouts springing from Nandi's mouth.",
        features: ["annadanam", "step_free_approach"],
        specialities: [
          "Ketaki (Mogili) flower gardens historically preserved around the sanctum.",
          "Continuous water stream flowing from the mouth of the stone Nandi statue.",
          "Chola-era stone pillars with mythological animal friezes."
        ],
        historyText: [
          "Inscriptions from Rajendra Chola I period (11th century CE).",
          "Maintained by local palegars during the medieval centuries.",
          "Mythology states Lord Shiva accepted the Ketaki flower here as an exception."
        ]
      },
      {
        name: "Boyakonda Gangamma Temple",
        nameTe: "బోయకొండ గంగమ్మ ఆలయం",
        locality: "Diguvapalli",
        deity: "Shakti",
        setting: "Hill",
        offsetLat: 0.08,
        offsetLng: -0.09,
        overview: "A powerful hill shrine nestled in the Eastern Ghats forests, worshipped by centuries of tribal and agricultural communities for prosperity and protection.",
        features: ["annadanam", "major_festival"],
        specialities: [
          "Hilltop sacred shrine with natural forest surroundings.",
          "Navaratri Brahmotsavam with traditional tribal folk performances.",
          "Holy water well at the hill summit believed to never dry up."
        ],
        historyText: [
          "Traced to the 16th century Boya warrior clans of the Rayalaseema hill tracts.",
          "Recognized as a premier regional pilgrimage center of southern Andhra.",
          "Oral traditions celebrate the goddess protecting forest dwellers from invaders."
        ]
      }
    ]
  },
  {
    districtSlug: "annamayya",
    districtName: "Annamayya",
    districtNameTe: "అన్నమయ్య",
    centroidLat: 13.9750,
    centroidLng: 78.7500,
    temples: [
      {
        name: "Tallapaka Chennakesava & Siddheswara Temples",
        nameTe: "తాళ్ళపాక చెన్నకేశవస్వామి ఆలయం",
        locality: "Tallapaka",
        deity: "Vishnu",
        setting: "Town",
        offsetLat: 0.02,
        offsetLng: 0.02,
        overview: "The birthplace of Saint Annamacharya, the 15th-century Telugu Pada Kavita Pitamaha who composed 32,000 sankirtanas dedicated to Lord Venkateswara.",
        features: ["annadanam", "step_free_approach", "major_festival"],
        specialities: [
          "Birthplace and memorial shrine of Saint Poet Sri Tallapaka Annamacharya.",
          "108-foot colossal statue of Annamacharya overlooking the town.",
          "Ancient twin shrines of Chennakesava and Siddheswara."
        ],
        historyText: [
          "Archaeological survey dates the twin temples to the 10th-11th century CE.",
          "Copper plate inscriptions of Annamacharya's sankirtanas preserved.",
          "Annual Annamacharya Jayanti celebrated with mass classical concerts."
        ]
      },
      {
        name: "Rayachoti Veerabhadra Temple",
        nameTe: "రాయచోటి వీరభద్రస్వామి ఆలయం",
        locality: "Rayachoti",
        deity: "Shiva",
        setting: "Town",
        offsetLat: -0.01,
        offsetLng: -0.02,
        overview: "A massive medieval shrine housing a fierce yet graceful svayambhu Veerabhadra statue with Bhadrakali, famous for the annual Car Festival.",
        features: ["annadanam", "major_festival"],
        specialities: [
          "Magnificent stone carvings dating from the Kakatiya to Vijayanagara periods.",
          "Sunlight illuminates the sanctum deity's feet directly during March.",
          "Vibrant Brahmotsavam featuring unique Rayalaseema chariot traditions."
        ],
        historyText: [
          "Inscriptions of King Krishnadevaraya and Achyuta Deva Raya recorded on temple walls.",
          "Mentions of royal grants from the Matli chiefs of Siddhavatam.",
          "Local sthala purana traces worship to sage Mandavya."
        ]
      },
      {
        name: "Attirala Parasurama Temple",
        nameTe: "అత్తిరాల పరశురామాలయం",
        locality: "Attirala",
        deity: "Vishnu",
        setting: "River",
        offsetLat: 0.06,
        offsetLng: 0.04,
        overview: "Situated on the scenic Cheyyeru River, this rare shrine dedicated to sage Parasurama is where he was absolved of his sins after bathing in the holy waters.",
        features: ["step_free_approach"],
        specialities: [
          "One of the exceedingly rare temples in India dedicated to Parasurama.",
          "Cheyyeru (Bahuda) River bathing ghat revered for pitru tharpanam.",
          "Historic rock-cut inscriptions in archaic Grantha script."
        ],
        historyText: [
          "Chola and Western Chalukya inscriptions line the river steps.",
          "Documented by epigraphists as an ancient Vedic pitru tirtha.",
          "Puranic lore relates Parasurama washed his battle axe in this stream."
        ]
      }
    ]
  },
  {
    districtSlug: "kakinada",
    districtName: "Kakinada",
    districtNameTe: "కాకినాడ",
    centroidLat: 16.9891,
    centroidLng: 82.2475,
    temples: [
      {
        name: "Annavaram Satyanarayana Swamy Temple",
        nameTe: "అన్నవరం శ్రీ వీరవెంకట సత్యనారాయణ స్వామి ఆలయం",
        locality: "Annavaram",
        deity: "Vishnu",
        setting: "Hill",
        offsetLat: 0.12,
        offsetLng: 0.08,
        overview: "Situated atop the Ratnagiri Hill on the banks of Pampa River, this is the world's foremost pilgrimage shrine for performing the Sri Satyanarayana Vratam.",
        features: ["annadanam", "accommodation", "step_free_approach", "major_festival"],
        specialities: [
          "World capital of the sacred Sri Satyanarayana Vratam performed by millions of couples.",
          "Unique two-tiered sanctum architecture designed like a sacred chariot.",
          "Pampa river reservoir and botanical gardens surrounding the hill."
        ],
        historyText: [
          "Established in 1891 by local zamindar Raja Ramanarayana of Gorasa.",
          "The idol was discovered following divine guidance on Ratnagiri hill.",
          "Described in the Skanda Purana Revakhanda as a paramount Kaliyuga tirtha."
        ]
      },
      {
        name: "Kumararama Bhimeswara Temple",
        nameTe: "కుమారారామ భీమేశ్వరస్వామి ఆలయం",
        locality: "Samalkota",
        deity: "Shiva",
        setting: "Town",
        offsetLat: -0.02,
        offsetLng: -0.04,
        overview: "A monolithic Pancharama Kshetra featuring a two-storeyed sanctum with a 14-foot limestone Shiva lingam that ascends through the first floor.",
        features: ["annadanam", "step_free_approach", "major_festival"],
        specialities: [
          "14-foot tall crystalline limestone lingam worshipped across two floors.",
          "100-pillared hall built by Eastern Chalukya King Chalukya Bhima I.",
          "Pushkarini tank known as Mandavya Gundam facing the east entrance."
        ],
        historyText: [
          "Built between 892 and 922 CE by Eastern Chalukya King Chalukya Bhima I.",
          "Epigraphs record continuous patronage from Kakatiyas and Velanati Chodas.",
          "Identified as Kumararama, where Kartikeya installed the lingam piece."
        ]
      },
      {
        name: "Kukkuteswara Swamy Temple",
        nameTe: "పిఠాపురం కుక్కుటేశ్వరస్వామి ఆలయం",
        locality: "Pithapuram",
        deity: "Shiva",
        setting: "Town",
        offsetLat: 0.05,
        offsetLng: -0.02,
        overview: "One of the 18 Maha Shakti Peethas (Puruhutika Devi) and Pada Gaya Kshetra where pilgrims perform sacred ancestral rites at the Pada Gaya tank.",
        features: ["annadanam", "accommodation", "major_festival"],
        specialities: [
          "Padagaya Kshetra, one of the three Gaya tirthas for ancestral pindadanam.",
          "Maha Shakti Peetha shrine of Goddess Puruhutika.",
          "Swayambhu Spatika Lingam shaped like a rooster (Kukkuta)."
        ],
        historyText: [
          "Inscriptions date back to the 6th century Vishnukundina dynasty.",
          "Birthplace of Sri Sripada Srivallabha, the first Dattatreya avatar in Kaliyuga.",
          "Described in Mahabharata and puranic geography as an ancient tirtha."
        ]
      }
    ]
  },
  {
    districtSlug: "konaseema",
    districtName: "Konaseema",
    districtNameTe: "కోనసీమ",
    centroidLat: 16.5784,
    centroidLng: 82.0075,
    temples: [
      {
        name: "Draksharamam Bhimeswara Temple",
        nameTe: "ద్రాక్షారామం భీమేశ్వరస్వామి ఆలయం",
        locality: "Draksharamam",
        deity: "Shiva",
        setting: "Town",
        offsetLat: 0.08,
        offsetLng: 0.05,
        overview: "Known as the 'Dakshina Kashi', this grand Pancharama Kshetra and Manikyamba Shakti Peetha houses a 14-foot black crystal lingam in a fortified stone complex.",
        features: ["annadanam", "accommodation", "step_free_approach", "major_festival"],
        specialities: [
          "Simultaneous Pancharama Kshetra and 12th Maha Shakti Peetha (Manikyamba).",
          "Sapta Godavari sacred theertham tank created by sage Vyasa.",
          "Two-storeyed sanctum where priests climb to the first floor to perform abhishekam."
        ],
        historyText: [
          "Over 400 stone inscriptions dating from the 9th to 16th century CE.",
          "Extensive patronage by Eastern Chalukyas, Cholas, Kakatiyas, and Reddy kings.",
          "Praised in classical Telugu poetry by Srinatha and Vemana."
        ]
      },
      {
        name: "Ainavilli Siddhi Vinayaka Temple",
        nameTe: "ఐనవిల్లి సిద్ధి వినాయకస్వామి ఆలయం",
        locality: "Ainavilli",
        deity: "Ganapati",
        setting: "River",
        offsetLat: -0.04,
        offsetLng: -0.03,
        overview: "A celebrated Ganesha temple nestled in the lush coconut delta of Konaseema, revered as a fulfiller of wishes (Siddhi Vinayaka) installed by sage Vyasa.",
        features: ["annadanam", "step_free_approach", "major_festival"],
        specialities: [
          "Swayambhu Ganesha idol installed before initiating the Mahabharata writing.",
          "Picturesque delta location surrounded by Godavari backwaters and orchards.",
          "Grand Vinayaka Chavithi nine-day festival with elaborate boat processions."
        ],
        historyText: [
          "Epigraphical grants recorded from Eastern Chalukya and Rajahmundry Reddy kings.",
          "Maintained as a premier agraharam pilgrimage center across centuries.",
          "Tradition states Lord Rama worshipped here on his journey south."
        ]
      },
      {
        name: "Ryali Jaganmohini Kesava Swamy Temple",
        nameTe: "ర్యాలి జగన్మోహిని కేశవస్వామి ఆలయం",
        locality: "Ryali",
        deity: "Vishnu",
        setting: "River",
        offsetLat: 0.02,
        offsetLng: -0.06,
        overview: "Houses an awe-inspiring 5-foot single saligrama stone carving depicting Lord Kesava in front and the enchanting female form of Jaganmohini at the back.",
        features: ["annadanam", "step_free_approach"],
        specialities: [
          "Exquisite double-sided monolithic idol: Lord Kesava in front, Mohini at the rear.",
          "Perpetual holy water trickles naturally from the divine idol's feet.",
          "Intricate stone filigree depicting Ganga, Narada, and the 10 avatars."
        ],
        historyText: [
          "Constructed in the 11th century CE by Chola king Vikrama Deva.",
          "Rediscovered buried in the ground under a divine dream indication.",
          "Recognized as a supreme masterwork of Indian medieval stone sculpture."
        ]
      }
    ]
  },
  {
    districtSlug: "eluru",
    districtName: "Eluru",
    districtNameTe: "ఏలూరు",
    centroidLat: 16.7107,
    centroidLng: 81.0952,
    temples: [
      {
        name: "Dwaraka Tirumala Temple",
        nameTe: "ద్వారకా తిరుమల చినవెంకన్న ఆలయం",
        locality: "Dwaraka Tirumala",
        deity: "Vishnu",
        setting: "Hill",
        offsetLat: 0.14,
        offsetLng: 0.12,
        overview: "Revered as 'Chinna Tirupati' (Mini Tirupati), this ancient hill shrine on Seshachala hill is where Sage Dwaraka consecrated the self-manifested Venkateswara idol.",
        features: ["annadanam", "accommodation", "step_free_approach", "major_festival"],
        specialities: [
          "Chinna Tirupati: pilgrims who cannot climb Tirumala fulfill vows here.",
          "Svayambhu idol visible only up to the chest; full idol installed behind.",
          "Scenic hill path and historic Kalyana Mandapa halls."
        ],
        historyText: [
          "Stone inscriptions from the Mylavaram and Nuzvid zamindars dating to the 17th century.",
          "Expanded under regional Reddy and Vijayanagara patrons.",
          "Puranas celebrate sage Dwaraka's rigorous tapas on the hill."
        ]
      },
      {
        name: "Maddi Anjaneya Temple",
        nameTe: "మద్ది ఆంజనేయస్వామి ఆలయం",
        locality: "Guravayagudem",
        deity: "Hanuman",
        setting: "River",
        offsetLat: -0.06,
        offsetLng: 0.04,
        overview: "A miraculous Hanuman temple located on the bank of River Yerrakaluva, where the deity emerged from a Maddi tree trunk to grant relief to devotees.",
        features: ["annadanam", "step_free_approach", "major_festival"],
        specialities: [
          "Idol formed within the trunk of an ancient Maddi (Terminalia) tree.",
          "Yerrakaluva river sacred bathing ghats.",
          "Tuesday and Saturday pradakshina vows practiced by thousands."
        ],
        historyText: [
          "Recorded in local district gazetteers since the 19th century.",
          "Surviving banyan and Maddi grove preserved around the sanctum.",
          "Oral histories relate immediate fulfillment of pradakshina vows."
        ]
      },
      {
        name: "Pedavegi Temple Remains",
        nameTe: "పెదవేగి ప్రాచీన ఆలయాలు",
        locality: "Pedavegi",
        deity: "Shiva",
        setting: "Town",
        offsetLat: 0.08,
        offsetLng: -0.05,
        overview: "The historic capital (Vengipura) of the Salankayana and Vishnukundina dynasties, home to ASI-protected rock temple basements and ancient lingams.",
        features: ["step_free_approach"],
        specialities: [
          "Ancient capital of the Vengi Empire dating from the 4th to 11th century CE.",
          "Exquisite carved stone pillars, chaturmukha lingams, and Nandi sculptures.",
          "ASI archaeological site museum preserving Vengi artifacts."
        ],
        historyText: [
          "Salankayana copper plates and Vishnukundina coins excavated here.",
          "Described by Chinese traveler Xuanzang (Hiuen Tsang) in the 7th century CE.",
          "Historical cradle of early Telugu and Sanskrit royal inscriptions."
        ]
      }
    ]
  },
  {
    districtSlug: "ntr",
    districtName: "NTR",
    districtNameTe: "ఎన్టీఆర్",
    centroidLat: 16.5667,
    centroidLng: 80.6167,
    temples: [
      {
        name: "Kanaka Durga Temple",
        nameTe: "విజయవాడ కనకదుర్గ అమ్మవారి దేవస్థానం",
        locality: "Vijayawada",
        deity: "Shakti",
        setting: "Hill",
        offsetLat: 0.02,
        offsetLng: -0.01,
        overview: "Perched high on the Indrakeeladri Hill overlooking the Krishna River, this is the paramount Shakta pilgrimage center of coastal Andhra Pradesh.",
        features: ["annadanam", "accommodation", "step_free_approach", "major_festival"],
        specialities: [
          "Indrakeeladri hill setting overlooking the majestic Prakasam Barrage.",
          "World-famous Dasara Navaratri festival with daily Alankaram avatars.",
          "Sacred Teppotsavam (boat festival) on the Krishna River on Vijayadashami."
        ],
        historyText: [
          "Mentioned in Mahabharata as the hill where Arjuna received the Pasupatastra.",
          "Stone inscriptions of Kakatiya Prataparudra and Reddy kings.",
          "Adi Shankara installed the Sri Chakra to pacify the fierce form of the goddess."
        ]
      },
      {
        name: "Paritala Anjaneya Temple",
        nameTe: "పారితాల ఆంజనేయస్వామి ఆలయం",
        locality: "Paritala",
        deity: "Hanuman",
        setting: "Town",
        offsetLat: 0.04,
        offsetLng: -0.12,
        overview: "Home to the colossal 135-foot monolithic Veera Abhaya Anjaneya Hanuman statue, one of the tallest standing statues of Lord Hanuman in the world.",
        features: ["step_free_approach", "annadanam"],
        specialities: [
          "135-foot (41 meters) colossal statue of Lord Hanuman visible from miles away.",
          "Spacious temple complex along the National Highway 65 corridor.",
          "Extensive floral alankaram performed during Hanuman Jayanti."
        ],
        historyText: [
          "Inaugurated in 2003 as a landmark modern cultural monument.",
          "Architectural marvel constructed using reinforced concrete and granite relief.",
          "A popular milestone for travelers along the Vijayawada-Hyderabad route."
        ]
      },
      {
        name: "Vedadri Narasimha Temple",
        nameTe: "వేదాద్రి లక్ష్మీనరసింహస్వామి ఆలయం",
        locality: "Vedadri",
        deity: "Narasimha",
        setting: "River",
        offsetLat: 0.12,
        offsetLng: -0.24,
        overview: "A Pancha Narasimha Kshetra situated directly on the tranquil banks of the Krishna River, where the four Vedas are believed to have taken the form of the hill.",
        features: ["annadanam", "major_festival"],
        specialities: [
          "Pancha Narasimha forms present within the single temple precinct.",
          "Krishna river bathing ghats where water touches the temple foundations.",
          "Veda Parayana tradition maintained continuously by hereditary scholars."
        ],
        historyText: [
          "Inscriptions dating to the Reddi kings of Kondaveedu (14th century CE).",
          "Renovated under Krishnadevaraya's patronage in 1520 CE.",
          "Puranic lore holds the Vedas took refuge as this hill to escape demon Somakasura."
        ]
      }
    ]
  },
  {
    districtSlug: "palnadu",
    districtName: "Palnadu",
    districtNameTe: "పల్నాడు",
    centroidLat: 16.3500,
    centroidLng: 79.9333,
    temples: [
      {
        name: "Amaralingeswara Temple",
        nameTe: "అమరావతి అమరలింగేశ్వరస్వామి ఆలయం",
        locality: "Amaravathi",
        deity: "Shiva",
        setting: "River",
        offsetLat: 0.22,
        offsetLng: 0.42,
        overview: "The primary Pancharama Kshetra (Aramarama) on the sacred Krishna River, with a 15-foot marble-white Shiva lingam in an ancient town steeped in Buddhist and Hindu history.",
        features: ["annadanam", "accommodation", "step_free_approach", "major_festival"],
        specialities: [
          "Pancharama Kshetra with 15-foot high white marble lingam.",
          "Three-tiered stone prakaram fortress on the Krishna river bank.",
          "Proximity to the world-famous Great Amaravati Buddhist Stupa ruins."
        ],
        historyText: [
          "Inscriptions from Satavahana, Ikshvaku, Eastern Chalukya, and Vijayanagara kings.",
          "Raja Vasireddy Venkatadri Nayudu rebuilt the modern temple complex in the 1790s.",
          "Mythology states Lord Indra installed the lingam to atone for slaying Vritra."
        ]
      },
      {
        name: "Kotappakonda Trikoteswara Temple",
        nameTe: "కోటప్పకొండ త్రికోటేశ్వరస్వామి ఆలయం",
        locality: "Kotappakonda",
        deity: "Shiva",
        setting: "Hill",
        offsetLat: -0.15,
        offsetLng: 0.12,
        overview: "A grand three-peaked hill temple (Trikuta Parvatha) famous for the spectacle of giant illuminated bamboo towers (Prabhalu) during Maha Shivaratri.",
        features: ["annadanam", "step_free_approach", "major_festival"],
        specialities: [
          "Three distinct hill peaks representing Brahma, Vishnu, and Rudra.",
          "Spectacular Prabhalu festival: 100-foot tall illuminated bamboo chariot towers.",
          "Ancient deer sanctuary and medicinal herb gardens across the hill slopes."
        ],
        historyText: [
          "Epigraphs date worship to the Western Chalukyas and Velanati Chodas.",
          "Patronized by Vijayanagara rulers who laid the stone approach stairway.",
          "Legend connects the shrine to saint Koteswara and his disciple Anandavalli."
        ]
      },
      {
        name: "Macherla Chennakesava Temple",
        nameTe: "మాచర్ల చెన్నకేశవస్వామి ఆలయం",
        locality: "Macherla",
        deity: "Vishnu",
        setting: "River",
        offsetLat: 0.14,
        offsetLng: -0.52,
        overview: "The historic epic center of the 12th-century Palnadu Battle (Palnati Yuddham), celebrated in Telugu ballads for hero worship and intricate Haihaya stone carving.",
        features: ["step_free_approach", "major_festival"],
        specialities: [
          "Epic center of the Battle of Palnadu celebrated by poet Srinatha.",
          "Chandra Vanka river flowing beside the outer temple walls.",
          "Stone pillars carved with vivid episodes of the Mahabharata and local heroes."
        ],
        historyText: [
          "Built in 1111 CE by Haihaya King Bramha Nayudu's minister.",
          "Immortalized in the Palnati Vira Charitra classical Telugu ballad.",
          "Renovated by Kakatiya king Prataparudra in the 13th century."
        ]
      }
    ]
  },
  {
    districtSlug: "bapatla",
    districtName: "Bapatla",
    districtNameTe: "బాపట్ల",
    centroidLat: 15.9044,
    centroidLng: 80.4676,
    temples: [
      {
        name: "Bhavanarayana Swamy Temple",
        nameTe: "బాపట్ల భావనారాయణస్వామి ఆలయం",
        locality: "Bapatla Town",
        deity: "Vishnu",
        setting: "Town",
        offsetLat: 0.01,
        offsetLng: 0.01,
        overview: "A grand 6th-century Chola and Kakatiya temple that gave the town its name (Bhavapuri -> Bapatla), featuring exquisite stone mandapams and a peaceful courtyard.",
        features: ["annadanam", "step_free_approach", "major_festival"],
        specialities: [
          "Historical namesake shrine of Bapatla town (ancient Bhavapuri).",
          "Kalyana Mandapam with musical pillars and delicate floral ceiling rosettes.",
          "Suryanarayana and Lakshmi sub-shrines within the stone courtyard."
        ],
        historyText: [
          "Inscriptions of Chola king Kulottunga I (11th c.) and Kakatiya Ganapati Deva.",
          "Stone records document royal endowments for feeding travelers.",
          "Local tradition says the deity manifested to sage Agastya."
        ]
      },
      {
        name: "Ponnur Anjaneya & Sakshi Bhavanarayana Temple",
        nameTe: "పొన్నూరు ఆంజనేయస్వామి ఆలయం",
        locality: "Ponnur",
        deity: "Hanuman",
        setting: "Town",
        offsetLat: 0.12,
        offsetLng: 0.08,
        overview: "Famous for its monolithic 24-foot tall idol of Lord Anjaneya and the unique companion shrine of Sakshi Bhavanarayana Swamy.",
        features: ["annadanam", "step_free_approach", "major_festival"],
        specialities: [
          "24-foot monolithic black stone statue of Lord Hanuman.",
          "Garuda statue standing 29 feet tall in the companion shrine.",
          "Historic Ponnur kalyana pushkarini tank in front of the gopuram."
        ],
        historyText: [
          "Consecrated in the 18th century by the renowned saint Sri Palaparthi Krishnamacharyulu.",
          "Documented as a primary Hanuman pilgrimage hub of coastal Andhra.",
          "Annual Hanumath Jayanti celebrations drawing over 200,000 devotees."
        ]
      },
      {
        name: "Suryalanka Beach Coastal Shrines",
        nameTe: "సూర్యలంక తీర దేవాలయాలు",
        locality: "Suryalanka",
        deity: "Sun",
        setting: "Coast",
        offsetLat: -0.06,
        offsetLng: 0.04,
        overview: "Atmospheric coastal shrines situated along the golden sands of Suryalanka Beach on the Bay of Bengal, known for sunrise rituals and ocean prayers.",
        features: ["step_free_approach"],
        specialities: [
          "Direct beachfront location offering sunrise prayer ceremonies.",
          "Traditional sea-bathing rituals during auspicious solar transitions.",
          "Tranquil coastal environment amidst casuarina plantations."
        ],
        historyText: [
          "Historical maritime trading markers noted in coastal surveys.",
          "Maintained by local coastal fishing and agrarian families.",
          "Revered for protective ocean rites before voyages."
        ]
      }
    ]
  },
  {
    districtSlug: "anakapalli",
    districtName: "Anakapalli",
    districtNameTe: "అనకాపల్లి",
    centroidLat: 17.6913,
    centroidLng: 83.0039,
    temples: [
      {
        name: "Nookambika Temple",
        nameTe: "అనకాపల్లి నూకాంబిక అమ్మవారి ఆలయం",
        locality: "Anakapalli Town",
        deity: "Shakti",
        setting: "Town",
        offsetLat: 0.01,
        offsetLng: 0.01,
        overview: "The revered Shakta guardian deity of Anakapalli, celebrated during the famous one-month Nookalamma Jathara beginning on Kottha Amavasya.",
        features: ["annadanam", "major_festival", "step_free_approach"],
        specialities: [
          "Grand Nookalamma Jathara spanning an entire lunar month.",
          "Ancient goddess idol adorned in pure silver and turmeric coatings.",
          "Historic regional trade fair linked with Anakapalli jaggery market."
        ],
        historyText: [
          "Built in the 16th century by Kakarlapudi Appala Raju Payakarao.",
          "Historically venerated by Andhra rulers before administrative decisions.",
          "Folklore recounts the goddess manifesting in the old fort ramparts."
        ]
      },
      {
        name: "Upamaka Venkateswara Temple",
        nameTe: "ఉపమాక వేంకటేశ్వరస్వామి ఆలయం",
        locality: "Upamaka",
        deity: "Vishnu",
        setting: "Hill",
        offsetLat: -0.18,
        offsetLng: -0.14,
        overview: "One of the most ancient svayambhu Venkateswara temples in India, set against the backdrop of the Garudadri hill with no footwear allowed on the entire hill.",
        features: ["annadanam", "accommodation", "major_festival"],
        specialities: [
          "Swayambhu deity idol seated on horseback holding a bow and arrow.",
          "Garudadri hill path where stepping with shoes is traditionally forbidden.",
          "Ancient copper plate inscriptions preserved at the temple office."
        ],
        historyText: [
          "Inscriptions of Eastern Ganga King Anantavarma Chodaganga (11th century CE).",
          "Ramanujacharya visited and affirmed the antiquity of the svayambhu deity.",
          "Puranic lore states Garuda brought the deity here after the cosmic churning."
        ]
      },
      {
        name: "Panchadarla Dharmalingeswara Temple",
        nameTe: "పంచదార్ల ధర్మలింగేశ్వరస్వామి ఆలయం",
        locality: "Panchadarla",
        deity: "Shiva",
        setting: "Forest",
        offsetLat: 0.05,
        offsetLng: -0.06,
        overview: "An ancient 9th-century temple nestled in serene forest hills, named after five perennial freshwater streams (Pancha Dharalu) flowing continuously into the temple pond.",
        features: ["annadanam", "step_free_approach"],
        specialities: [
          "Five natural mountain springs (Koti, Kanaka, Yagna, Radha, and Sarada) merging on site.",
          "Octagonal stone pillar lingam with 12 rows of carved miniature lingams.",
          "Scenic forest sanctuary preserved in pristine nature."
        ],
        historyText: [
          "Eastern Chalukya inscriptions dating from the 9th to 14th century CE.",
          "Inscribed pillar of 1407 CE mentions donations by local Choda rulers.",
          "Sacred retreat where ancient seers conducted continuous Panchakshari japa."
        ]
      }
    ]
  },
  {
    districtSlug: "parvathipuram-manyam",
    districtName: "Parvathipuram Manyam",
    districtNameTe: "పార్వతీపురం మన్యం",
    centroidLat: 18.7842,
    centroidLng: 83.4257,
    temples: [
      {
        name: "Kurupam Neelakantheswara Temple",
        nameTe: "కురుపాం నీలకంఠేశ్వరస్వామి ఆలయం",
        locality: "Kurupam",
        deity: "Shiva",
        setting: "Hill",
        offsetLat: 0.05,
        offsetLng: 0.04,
        overview: "A scenic hill shrine venerated by both the Kurupam royal family and local indigenous Manyam tribes, nestled in dense teak forests.",
        features: ["annadanam", "major_festival"],
        specialities: [
          "Harmonious tribal-classical syncretic rituals observed during Shivaratri.",
          "Hilltop pavilion overlooking the Nagavali river valley.",
          "Ancient natural stone lingam surrounded by forest stream channels."
        ],
        historyText: [
          "Patronage records of the Kurupam Zamindari dating back to the 16th century.",
          "Documented in British ethnographic records of the Vizagapatam Agency.",
          "Oral traditions preserve songs of the goddess protecting hill communities."
        ]
      },
      {
        name: "Gummalakshmipuram Shrines",
        nameTe: "గుమ్మలక్ష్మీపురం దేవాలయాలు",
        locality: "Gummalakshmipuram",
        deity: "Shakti",
        setting: "Forest",
        offsetLat: 0.12,
        offsetLng: -0.08,
        overview: "Deep forest shrines honoring ancient mother goddesses in the heart of the Eastern Ghats hill tracts, surrounded by bamboo groves and hill streams.",
        features: ["step_free_approach"],
        specialities: [
          "Sacred groves preserved intact under customary indigenous stewardship.",
          "Annual tribal harvesting festivals celebrating fertility and forest abundance.",
          "Unique stone votive offerings carved by traditional hill artisans."
        ],
        historyText: [
          "Oral histories preserved for centuries across Konda Dora and Savara lineages.",
          "Documented by anthropological surveys of Andhra tribal cultural heritage.",
          "Maintained without modern concrete intrusion in natural forest settings."
        ]
      },
      {
        name: "Parvathipuram Venkateswara Temple",
        nameTe: "పార్వతీపురం వేంకటేశ్వరస్వామి ఆలయం",
        locality: "Parvathipuram Town",
        deity: "Vishnu",
        setting: "Town",
        offsetLat: -0.02,
        offsetLng: 0.01,
        overview: "The central spiritual hub of the Manyam agency region, built by the Belgaum and Parvathipuram rajas with classical stone mandapams.",
        features: ["annadanam", "step_free_approach", "major_festival"],
        specialities: [
          "Main Vaishnava temple serving the northern Agency border districts.",
          "Dhanurmasa festivities and Vaikunta Ekadashi Uttara Dvara darshan.",
          "Spacious temple tank and community prayer hall."
        ],
        historyText: [
          "Established in the 18th century by the local royal zamindars.",
          "Continuous records of endowments for public education and anna dana.",
          "A uniting center for both urban and agency rural populations."
        ]
      }
    ]
  },
  {
    districtSlug: "alluri-sitarama-raju",
    districtName: "Alluri Sitarama Raju",
    districtNameTe: "అల్లూరి సీతారామరాజు",
    centroidLat: 17.7377,
    centroidLng: 82.0340,
    temples: [
      {
        name: "Modakondamma Temple",
        nameTe: "పాడేరు మోదకొండమ్మ అమ్మవారి ఆలయం",
        locality: "Paderu",
        deity: "Shakti",
        setting: "Hill",
        offsetLat: 0.08,
        offsetLng: 0.05,
        overview: "The supreme presiding goddess of the entire Eastern Ghats tribal agency region, visited by thousands of tribal families during the grand annual Jathara.",
        features: ["annadanam", "major_festival", "step_free_approach"],
        specialities: [
          "Apex deity of all Agency tribes across Visakhapatnam and ASR hill tracts.",
          "Annual three-day Modakondamma Jathara in May drawing massive tribal congregations.",
          "Sacred trees and hill streams venerated as part of the living temple precinct."
        ],
        historyText: [
          "Revered for centuries as the celestial protector of the Manyam forests.",
          "Alluri Sitarama Raju prayed here before leading the 1922 Rampa Rebellion.",
          "Institutionalized with modern temple infrastructure while preserving tribal rights."
        ]
      },
      {
        name: "Araku Matsyagundam Temple",
        nameTe: "మత్స్యగుండం దేవాలయం",
        locality: "Paderu-Araku Road",
        deity: "Shiva",
        setting: "River",
        offsetLat: 0.18,
        offsetLng: 0.12,
        overview: "A sacred mountain stream pool where hundreds of giant holy fish (Matsya) swim freely and are hand-fed by pilgrims, protected by divine custom.",
        features: ["step_free_approach"],
        specialities: [
          "Sacred pool filled with giant protected fish that eat directly from devotees' hands.",
          "Ancient stone Shiva lingam on the rock shelf above the cascading pool.",
          "Maha Shivaratri night fair celebrated under the stars in the mountain valley."
        ],
        historyText: [
          "Ancient customary taboo against fishing observed unbroken for generations.",
          "Documented in early British ethnographic surveys of the Araku Valley.",
          "Mythology states Lord Shiva placed the fish under divine sanctuary."
        ]
      },
      {
        name: "Chintapalli Sitaramaswamy Temple",
        nameTe: "చింతపల్లి సీతారామస్వామి ఆలయం",
        locality: "Chintapalli",
        deity: "Rama",
        setting: "Forest",
        offsetLat: -0.12,
        offsetLng: -0.08,
        overview: "A serene forest temple steeped in memories of the freedom movement, surrounded by cloud-kissed mountain peaks and coffee plantations.",
        features: ["annadanam", "step_free_approach"],
        specialities: [
          "Historic pilgrimage spot in the scenic high-altitude Chintapalli hills.",
          "Celebrated for Sri Rama Navami kalyanotsavam and community feasts.",
          "Panoramic mountain vistas over the surrounding reserve forests."
        ],
        historyText: [
          "Established during the Vijayanagara presence in the hill agency tracts.",
          "Historical association with the tribal freedom struggle leaders.",
          "Maintained with deep reverence by the local forest communities."
        ]
      }
    ]
  }
];

export function getAllMockTemples(): Record<string, TempleDetail> {
  const result: Record<string, TempleDetail> = {};

  for (const d of DISTRICT_TEMPLE_RAW) {
    d.temples.forEach((t) => {
      const id = `${d.districtSlug}-${t.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
      result[id] = {
        id,
        slug: id,
        name: t.name,
        nameTe: t.nameTe,
        locality: t.locality,
        districtName: d.districtName,
        districtSlug: d.districtSlug,
        districtNameTe: d.districtNameTe,
        deity: t.deity,
        deityTe: DEITY_TE[t.deity] || t.deity,
        setting: t.setting,
        settingIcon: SETTING_ICONS[t.setting] || "building-2",
        lat: d.centroidLat + t.offsetLat,
        lng: d.centroidLng + t.offsetLng,
        overview: t.overview,
        features: t.features,
        specialities: t.specialities,
        history: [
          {
            kind: "inscription",
            label: "Inscription",
            text: t.historyText[0],
            confidence: "high",
          },
          {
            kind: "scholarly_interpretation",
            label: "Scholarly interpretation",
            text: t.historyText[1],
            confidence: "medium",
          },
          {
            kind: "oral_tradition",
            label: "Oral tradition",
            text: t.historyText[2],
            confidence: "low",
          },
        ],
        visit: {
          morning: "06:00 AM – 12:30 PM",
          evening: "04:30 PM – 08:30 PM",
          bestWindow: "Early morning darshan, outside major festival rush days.",
          etiquette: "Modest traditional attire recommended. Remove footwear before temple threshold.",
          accessibility: "Step-free approach available via main temple ramps; special assistance on request.",
          transport: `Nearest railway and bus connectivity available directly via ${d.districtName} hub.`,
        },
        sourceStatus: "Illustrative record — verification required for production",
      };
    });
  }

  // Common aliases — must have distinct `id` and be excluded from district rails to avoid duplicate React keys
  if (result["tirupati-sri-venkateswara-temple"]) {
    result["tirumala"] = {
      ...result["tirupati-sri-venkateswara-temple"],
      id: "tirumala",
      slug: "tirumala",
    };
  }
  if (result["nandyal-srisailam-bhramaramba-mallikarjuna-temple"]) {
    result["nandyal-srisailam-temple"] = {
      ...result["nandyal-srisailam-bhramaramba-mallikarjuna-temple"],
      id: "nandyal-srisailam-temple",
      slug: "nandyal-srisailam-temple",
    };
  }

  return result;
}

export const ALL_MOCK_TEMPLES = getAllMockTemples();

const ALIAS_IDS = new Set(["tirumala", "nandyal-srisailam-temple"]);

export function getTemplesForDistrict(districtSlug: string): TempleDetail[] {
  const seen = new Set<string>();
  const out: TempleDetail[] = [];
  for (const t of Object.values(ALL_MOCK_TEMPLES)) {
    if (t.districtSlug !== districtSlug) continue;
    if (ALIAS_IDS.has(t.id)) continue;
    if (seen.has(t.id)) continue;
    seen.add(t.id);
    out.push(t);
  }
  return out;
}
