import { PilgrimageRoute } from "@/types";

export const ROUTES_DATA: PilgrimageRoute[] = [
  {
    id: "route-pancharama-kshetrams",
    slug: "pancharama-kshetrams",
    title: {
      en: "Pancharama Kshetrams Pilgrimage Circuit",
      te: "పంచారామ క్షేత్రాల దర్శన యాత్ర",
    },
    description:
      "A sacred Shaivite pilgrimage circuit across the coastal delta connecting the five holy shrines where the shattered pieces of Tarakasura's crystal Atmalinga were consecrated by deities: Draksharamam (Lord Surya), Somarama (Chandra), Ksheerarama (Lord Rama), Amararama (Lord Indra), and Kumararama (Lord Kartikeya).",
    descriptionTe:
      "తారకాసురుని ఆత్మలింగ శకలాలు ప్రతిష్ఠించబడిన పవిత్ర పంచారామ క్షేత్రాల దివ్య యాత్ర: ద్రాక్షారామం, సోమారామం (భీమవరం), క్షీరారామం (పాలకొల్లు), అమరారామం (అమరావతి), కుమారారామం (సామర్లకోట).",
    theme: "Shaivite Heritage & Pancharama Mystery",
    geographicSpan: "Coastal Andhra (Kakinada, West Godavari, Bapatla)",
    waypoints: [
      {
        templeId: "temple-amaravati-amareswara",
        templeSlug: "amaravati-amareswara-temple",
        templeName: {
          en: "Amararama (Sri Amareswara Swamy)",
          te: "అమరారామం (అమరావతి)",
        },
        order: 1,
        recommendedStay: "Half Day (Morning Abhishekam & Krishna Bath)",
        coordinates: { lat: 16.5833, lng: 80.3667 },
        notes: "Start with holy bath in the Uttaravahini Krishna River.",
      },
      {
        templeId: "temple-bhimavaram-somarama",
        templeSlug: "bhimavaram-somarama-temple",
        templeName: {
          en: "Somarama (Sri Someswara Swamy)",
          te: "సోమారామం (భీమవరం)",
        },
        order: 2,
        recommendedStay: "Half Day",
        coordinates: { lat: 16.5417, lng: 81.525 },
        notes: "Witness the color-changing crystal lingam and Chandra Pushkarini.",
      },
      {
        templeId: "temple-palakollu-ksheerarama",
        templeSlug: "palakollu-ksheerarama-temple",
        templeName: {
          en: "Ksheerarama (Sri Ksheera Ramalingeswara)",
          te: "క్షీరారామం (పాలకొల్లు)",
        },
        order: 3,
        recommendedStay: "Half Day",
        coordinates: { lat: 16.5167, lng: 81.7333 },
        notes: "Marvel at the 120-foot tall 9-story gopuram.",
      },
      {
        templeId: "temple-draksharamam-bhimeswara",
        templeSlug: "draksharamam-bhimeswara-temple",
        templeName: {
          en: "Draksharama (Sri Bhimeswara Swamy)",
          te: "ద్రాక్షారామం (దక్షిణ కాశి)",
        },
        order: 4,
        recommendedStay: "Full Day (Maha Shakti Peetha & 14ft Lingam)",
        coordinates: { lat: 16.7833, lng: 82.0667 },
        notes: "Perform Sparsha Abhishekam on upper gallery and visit Goddess Manikyamba.",
      },
      {
        templeId: "temple-samarlakota-kumararama",
        templeSlug: "samarlakota-kumararama-temple",
        templeName: {
          en: "Kumararama (Sri Kumara Bhimeswara)",
          te: "కుమారారామం (సామర్లకోట)",
        },
        order: 5,
        recommendedStay: "Half Day (Two-Storey Mandapam & Monolithic Spatika Lingam)",
        coordinates: { lat: 17.05, lng: 82.1667 },
        notes: "Consecrated by Lord Kartikeya, built by Eastern Chalukya King Chalukya Bhima I in 892 CE.",
      },
    ],
    totalDistanceKm: 345,
    estimatedDays: 3,
    transportAdvice:
      "Easily covered via National Highway 16 and Godavari delta coastal roads. Best visited during Karthika Masam and Maha Shivaratri seasons. Midday closures observed strictly 12:30 PM - 4:00 PM.",
    status: "published",
    isFeatured: true,
  },
  {
    id: "route-ahobilam-nava-narasimha",
    slug: "ahobilam-nava-narasimha-circuit",
    title: {
      en: "Ahobilam Nava Narasimha Forest Circuit",
      te: "అహోబిలం నవ నారసింహ గిరి ప్రదక్షిణ యాత్ర",
    },
    description:
      "A mystical pilgrimage circuit in the dense Nallamala forest covering all nine self-manifested forms of Lord Narasimha across Upper and Lower Ahobilam along the Bhavanasini river gorge.",
    descriptionTe:
      "నల్లమల అరణ్యాలలో తొమ్మిది నారసింహ రూపాల (జ్చ్వాలా, అహోబిల, మాలోల, వరాహ, కరంజ, భార్గవ, యోగానంద, ఛత్రవట, పావన) దివ్య దర్శన యాత్ర.",
    theme: "Vaishnava Forest Trek & Divya Desam",
    geographicSpan: "Rayalaseema (Nandyal District)",
    waypoints: [
      {
        templeId: "temple-ahobilam-nava-narasimha",
        templeSlug: "ahobilam-nava-narasimha-temple",
        templeName: {
          en: "Lower Ahobilam (Lakshmi Narasimha)",
          te: "దిగువ అహోబిలం",
        },
        order: 1,
        recommendedStay: "Morning",
        coordinates: { lat: 15.1333, lng: 78.7167 },
        notes: "Visit the grand Vijayanagara mandapam and seek blessings from Ahobila Mutt.",
      },
      {
        templeId: "temple-ahobilam-nava-narasimha",
        templeSlug: "ahobilam-nava-narasimha-temple",
        templeName: {
          en: "Upper Ahobilam (Ahobila & Varaha Cave Shrines)",
          te: "ఎగువ అహోబిలం",
        },
        order: 2,
        recommendedStay: "Full Day (Trek to Jwala & Ugra Sthambham)",
        coordinates: { lat: 15.15, lng: 78.7333 },
        notes: "Mountain trek to Jwala Narasimha waterfall and Ugra Sthambham cleft cliff.",
      },
    ],
    totalDistanceKm: 45,
    estimatedDays: 2,
    transportAdvice:
      "Lower Ahobilam is motorable. Upper shrines require mountain trekking and local 4x4 forest jeeps for remote shrines like Pavana Narasimha.",
    status: "published",
    isFeatured: true,
  },
  {
    id: "route-jyotirlinga-shakti-axis",
    slug: "sacred-jyotirlinga-shakti-axis",
    title: {
      en: "Sacred Jyotirlinga & Shakti Axis",
      te: "శ్రీశైలం - శ్రీకాళహస్తి - తిరుమల మహా పుణ్యయాత్ర",
    },
    description:
      "The premier grand spiritual circuit of Andhra Pradesh connecting the Jyotirlinga of Srisailam, the Vayu Lingam of Srikalahasti, and Kaliyuga Vaikuntham Tirumala.",
    descriptionTe:
      "ఆంధ్రప్రదేశ్ యొక్క అత్యంత మహిమాన్విత ఆధ్యాత్మిక మార్గం: శ్రీశైల జ్యోతిర్లింగం, శ్రీకాళహస్తి వాయు లింగం మరియు తిరుమల వేంకటేశ్వర స్వామి దివ్య దర్శనం.",
    theme: "Supreme Shaiva & Vaishnava Maha Kshetras",
    geographicSpan: "Nandyal, Tirupati",
    waypoints: [
      {
        templeId: "temple-srisailam-mallikarjuna",
        templeSlug: "srisailam-mallikarjuna-temple",
        templeName: {
          en: "Srisailam Mallikarjuna & Bhramaramba",
          te: "శ్రీశైలం (జ్యోతిర్లింగం & శక్తిపీఠం)",
        },
        order: 1,
        recommendedStay: "1-2 Days",
        coordinates: { lat: 16.074, lng: 78.868 },
        notes: "Sparsha Darshan of Mallikarjuna and Pathala Ganga bath.",
      },
      {
        templeId: "temple-mahanandi",
        templeSlug: "mahanandi-temple",
        templeName: {
          en: "Mahanandi (Rudra Gundam)",
          te: "మహానంది",
        },
        order: 2,
        recommendedStay: "Half Day",
        coordinates: { lat: 15.4833, lng: 78.6167 },
        notes: "Holy dip in the mineral springs of Rudra Gundam.",
      },
      {
        templeId: "temple-srikalahasti-kalahasteeswara",
        templeSlug: "srikalahasti-kalahasteeswara-temple",
        templeName: {
          en: "Srikalahasteeswara (Vayu Lingam)",
          te: "శ్రీకాళహస్తి (వాయు లింగం)",
        },
        order: 3,
        recommendedStay: "1 Day",
        coordinates: { lat: 13.75, lng: 79.7 },
        notes: "Rahu-Ketu Sarpa Dosha puja and Swarnamukhi river view.",
      },
      {
        templeId: "temple-tirumala-venkateswara",
        templeSlug: "tirumala-venkateswara-temple",
        templeName: {
          en: "Sri Venkateswara Temple, Tirumala",
          te: "తిరుమల శ్రీ వేంకటేశ్వర స్వామి",
        },
        order: 4,
        recommendedStay: "1-2 Days",
        coordinates: { lat: 13.6833, lng: 79.35 },
        notes: "Conclude with Vaikunta Darshan and Srivari Laddu Prasadam.",
      },
    ],
    totalDistanceKm: 460,
    estimatedDays: 4,
    transportAdvice:
      "Good highway connectivity across Nallamala ghats via Dornala to Kadapa and Tirupati.",
    status: "published",
    isFeatured: true,
  },
  {
    id: "route-rayalaseema-heritage-trail",
    slug: "rayalaseema-heritage-sculpture-trail",
    title: {
      en: "Rayalaseema Vijayanagara Sculpture & Heritage Trail",
      te: "రాయలసీమ విజయనగర శిల్పకళా పుణ్యయాత్ర",
    },
    description:
      "An architectural and cultural journey through the timeless stone marvels of the Vijayanagara Empire across Rayalaseema, including the Hanging Pillar of Lepakshi, Tadipatri Bugga Ramalingeswara, Kadiri, and Vontimitta.",
    descriptionTe:
      "విజయనగర శిల్పకళా వైభవాన్ని ఆవిష్కరించే అద్భుత మార్గం: లేపాక్షి వేలాడే స్తంభం, తాడిపత్రి, కదిరి నరసింహ స్వామి మరియు ఒంటిమిట్ట కోదండరామాలయం.",
    theme: "Vijayanagara Imperial Architecture & Literature",
    geographicSpan: "Anantapur, Sri Sathya Sai, YSR Kadapa",
    waypoints: [
      {
        templeId: "temple-lepakshi-veerabhadra",
        templeSlug: "lepakshi-veerabhadra-temple",
        templeName: {
          en: "Lepakshi Veerabhadra Temple",
          te: "లేపాక్షి వీరభద్రస్వామి ఆలయం",
        },
        order: 1,
        recommendedStay: "Half Day",
        coordinates: { lat: 13.8044, lng: 77.6067 },
        notes: "Inspect the Hanging Pillar, monolithic Nandi, and ceiling murals.",
      },
      {
        templeId: "temple-kadiri-lakshmi-narasimha",
        templeSlug: "kadiri-lakshmi-narasimha-temple",
        templeName: {
          en: "Kadiri Lakshmi Narasimha Swamy",
          te: "కదిరి లక్ష్మీనరసింహస్వామి",
        },
        order: 2,
        recommendedStay: "Half Day",
        coordinates: { lat: 14.1167, lng: 78.1667 },
        notes: "Darshan of Swayambhu idol and Brahma Ratham chariot.",
      },
      {
        templeId: "temple-tadipatri-bugga-ramalingeswara",
        templeSlug: "tadipatri-bugga-ramalingeswara-temple",
        templeName: {
          en: "Tadipatri Bugga Ramalingeswara",
          te: "తాడిపత్రి బుగ్గ రామలింగేశ్వరాలయం",
        },
        order: 3,
        recommendedStay: "Half Day",
        coordinates: { lat: 14.9167, lng: 78.0167 },
        notes: "Exquisite stone relief carving and natural spring sanctum.",
      },
      {
        templeId: "temple-vontimitta-kodandarama",
        templeSlug: "vontimitta-kodandarama-temple",
        templeName: {
          en: "Vontimitta Kodandarama Swamy",
          te: "ఒంటిమిట్ట కోదండరామస్వామి",
        },
        order: 4,
        recommendedStay: "Half Day",
        coordinates: { lat: 14.3833, lng: 79.0333 },
        notes: "Single-rock monolithic deities and Pothana Bhagavatam site.",
      },
    ],
    totalDistanceKm: 280,
    estimatedDays: 2,
    transportAdvice: "NH 44 and Kadapa-Tadipatri highway corridor with comfortable overnight stays in Kadapa or Anantapur.",
    status: "published",
    isFeatured: true,
  },
  {
    id: "route-uttarandhra-coastal-shrines",
    slug: "uttarandhra-coastal-shrines",
    title: {
      en: "Uttarandhra Coastal & Kalinga Shrines",
      te: "ఉత్తరాంధ్ర కళింగ శిల్పకళా సాగర తీర యాత్ర",
    },
    description:
      "A coastal expedition discovering the unique Sun temple of Arasavalli, the world's only Kurma avatar temple at Srikurmam, and the hilltop lion sanctuary of Simhachalam.",
    descriptionTe:
      "ఉత్తరాంధ్ర కళింగ శిల్పకళా సంపద మరియు సాగర తీర పుణ్యక్షేత్రాలు: అరసవల్లి సూర్య దేవాలయం, శ్రీకూర్మం కూర్మనాథుడు మరియు సింహాచలం వరాహ లక్ష్మీనరసింహస్వామి క్షేత్రం.",
    theme: "Ancient Kalinga Architecture & Coastal Avatars",
    geographicSpan: "Srikakulam, Visakhapatnam",
    waypoints: [
      {
        templeId: "temple-arasavalli-sun",
        templeSlug: "arasavalli-sun-temple",
        templeName: {
          en: "Arasavalli Sun Temple",
          te: "అరసవల్లి సూర్యనారాయణ స్వామి",
        },
        order: 1,
        recommendedStay: "Morning (Sunrise Darshan)",
        coordinates: { lat: 18.2917, lng: 83.9167 },
        notes: "Morning Aditya Gayatri and bath in Indra Pushkarini.",
      },
      {
        templeId: "temple-srikurmam-kurmanatha",
        templeSlug: "srikurmam-kurmanatha-temple",
        templeName: {
          en: "Srikurmam Kurmanatha Swamy",
          te: "శ్రీకూర్మం కూర్మనాథస్వామి",
        },
        order: 2,
        recommendedStay: "Half Day",
        coordinates: { lat: 18.2667, lng: 84.0167 },
        notes: "View ancient inscriptions and star tortoise sanctuary.",
      },
      {
        templeId: "temple-simhachalam-varaha-narasimha",
        templeSlug: "simhachalam-varaha-narasimha-temple",
        templeName: {
          en: "Simhachalam Varaha Lakshmi Narasimha",
          te: "సింహాచలం వరాహ నరసింహస్వామి",
        },
        order: 3,
        recommendedStay: "Full Day",
        coordinates: { lat: 17.7667, lng: 83.25 },
        notes: "Climb the sacred hill, Gangadhara spring, and Natya Mandapa.",
      },
    ],
    totalDistanceKm: 140,
    estimatedDays: 2,
    transportAdvice: "NH 16 four-lane highway connecting Visakhapatnam and Srikakulam with frequent express trains and buses.",
    status: "published",
    isFeatured: true,
  },
];

export const PILGRIMAGE_ROUTES = ROUTES_DATA;
export default ROUTES_DATA;
