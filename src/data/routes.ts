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
        notes:
          "Witness the color-changing crystal lingam and Chandra Pushkarini.",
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
        notes:
          "Perform Sparsha Abhishekam on upper gallery and visit Goddess Manikyamba.",
      },
      {
        templeId: "temple-samarlakota-kumararama",
        templeSlug: "samarlakota-kumararama-temple",
        templeName: {
          en: "Kumararama (Sri Kumara Bhimeswara)",
          te: "కుమారారామం (సామర్లకోట)",
        },
        order: 5,
        recommendedStay:
          "Half Day (Two-Storey Mandapam & Monolithic Spatika Lingam)",
        coordinates: { lat: 17.05, lng: 82.1667 },
        notes:
          "Consecrated by Lord Kartikeya, built by Eastern Chalukya King Chalukya Bhima I in 892 CE.",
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
        notes:
          "Visit the grand Vijayanagara mandapam and seek blessings from Ahobila Mutt.",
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
        notes:
          "Mountain trek to Jwala Narasimha waterfall and Ugra Sthambham cleft cliff.",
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
        notes:
          "Inspect the Hanging Pillar, monolithic Nandi, and ceiling murals.",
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
    transportAdvice:
      "NH 44 and Kadapa-Tadipatri highway corridor with comfortable overnight stays in Kadapa or Anantapur.",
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
    transportAdvice:
      "NH 16 four-lane highway connecting Visakhapatnam and Srikakulam with frequent express trains and buses.",
    status: "published",
    isFeatured: true,
  },
  {
    id: "route-arupadai-veedu",
    slug: "arupadai-veedu-six-abodes-of-murugan",
    stateSlug: "tamil-nadu",
    title: {
      en: "Arupadai Veedu (Six Abodes of Murugan)",
      te: "ఆరుపడై వీడు (మురుగన్ ఆరు క్షేత్రాలు)",
    },
    description:
      "The traditional Tamil pilgrimage circuit linking the six sacred abodes of Lord Murugan (Arupadai Veedu) across Tamil Nadu: Thiruparankundram, Tiruchendur, Palani, Swamimalai, Tiruttani, and Pazhamudircholai.",
    descriptionTe:
      "తమిళనాడులోని మురుగన్ ఆరు పవిత్ర క్షేత్రాలను (తిరుప్పరంకుండ్రం, తిరుచెందూర్, పళని, స్వామిమలై, తిరుత్తణి, పళముదిర్చోలై) కలిపే సంప్రదాయ ఆరుపడై వీడు యాత్ర.",
    theme: "Kaumaram Pilgrimage & Sangam Heritage",
    geographicSpan:
      "Madurai, Thoothukudi, Dindigul, Thanjavur, Tiruvallur (Tamil Nadu)",
    sources: [
      {
        title: "Six Abodes of Murugan (Wikipedia)",
        url: "https://en.wikipedia.org/wiki/Six_Abodes_of_Murugan",
      },
    ],
    waypoints: [
      {
        templeId: "temple-thiruparankundram-subramaniya",
        templeSlug: "subramaniya-swamy-temple-thiruparankundram",
        templeName: {
          en: "Arulmigu Subramaniya Swamy Temple, Thiruparankundram",
          te: "తిరుప్పరంకుండ్రం సుబ్రహ్మణ్య స్వామి ఆలయం",
        },
        order: 1,
        coordinates: { lat: 9.8798, lng: 78.0711 },
        notes:
          "First abode of the Arupadai Veedu, a rock-cut shrine near Madurai.",
      },
      {
        templeId: "temple-tiruchendur-subramaniya",
        templeSlug: "subramaniya-swamy-temple-tiruchendur",
        templeName: {
          en: "Arulmigu Subramaniya Swamy Temple, Tiruchendur",
          te: "తిరుచెందూర్ సుబ్రహ్మణ్య స్వామి ఆలయం",
        },
        order: 2,
        coordinates: { lat: 8.49583, lng: 78.12917 },
        notes:
          "Second abode of the Arupadai Veedu, situated on the Gulf of Mannar coast.",
      },
      {
        templeId: "temple-palani-dhandayuthapani",
        templeSlug: "arulmigu-dhandayuthapani-swamy-temple-palani",
        templeName: {
          en: "Arulmigu Dhandayuthapani Swamy Temple, Palani",
          te: "పళని దండాయుధపాణి స్వామి ఆలయం",
        },
        order: 3,
        coordinates: { lat: 10.438805, lng: 77.520261 },
        notes:
          "Third abode of the Arupadai Veedu, set atop Sivagiri hill in Dindigul district.",
      },
      {
        templeId: "temple-swamimalai-murugan",
        templeSlug: "swamimalai-murugan-temple-thanjavur",
        templeName: {
          en: "Swamimalai Murugan Temple",
          te: "స్వామిమలై మురుగన్ ఆలయం",
        },
        order: 4,
        coordinates: { lat: 10.9568, lng: 79.3258 },
        notes:
          "Fourth abode of the Arupadai Veedu, located near Kumbakonam in the Kaveri delta.",
      },
      {
        templeId: "temple-tiruttani-subramaniya",
        templeSlug: "subramaniya-swamy-temple-tiruttani-tamil-nadu",
        templeName: {
          en: "Subramaniya Swamy Temple, Tiruttani",
          te: "తిరుత్తణి సుబ్రహ్మణ్య స్వామి ఆలయం",
        },
        order: 5,
        coordinates: { lat: 13.1718, lng: 79.6038 },
        notes:
          "Fifth abode of the Arupadai Veedu, situated on a hill in Tiruvallur district.",
      },
      {
        templeId: "temple-pazhamudircholai-solaimalai",
        templeSlug: "solaimalai-murugan-temple-pazhamudircholai",
        templeName: {
          en: "Arulmigu Solaimalai Murugan Temple, Pazhamudircholai",
          te: "పళముదిర్చోలై సోలైమలై మురుగన్ ఆలయం",
        },
        order: 6,
        coordinates: { lat: 10.094069, lng: 78.223445 },
        notes:
          "Sixth abode of the Arupadai Veedu, located in the wooded hills north of Madurai.",
      },
    ],
    estimatedDays: 5,
    transportAdvice:
      "Connected across Tamil Nadu by state highways and rail corridors linking Madurai, Thoothukudi, Dindigul, Kumbakonam, and Tiruttani.",
    status: "published",
    isFeatured: true,
  },
  {
    id: "route-chota-char-dham",
    slug: "chota-char-dham-uttarakhand",
    stateSlug: "uttarakhand",
    title: {
      en: "Chota Char Dham Yatra",
      te: "ఛోటా చార్ ధామ్ యాత్ర",
    },
    description:
      "The recognised Himalayan pilgrimage circuit of Uttarakhand connecting the four high-altitude Garhwal shrines traditionally visited west to east: Yamunotri, Gangotri, Kedarnath, and Badrinath.",
    descriptionTe:
      "ఉత్తరాఖండ్ గర్వాల్ హిమాలయాలలోని నాలుగు ప్రసిద్ధ క్షేత్రాలైన యమునోత్రి, గంగోత్రి, కేదార్‌నాథ్ మరియు బద్రీనాథ్‌లను కలిపే పవిత్ర ఛోటా చార్ ధామ్ యాత్ర.",
    theme: "Himalayan Pilgrimage Circuit",
    geographicSpan:
      "Uttarkashi, Rudraprayag, Chamoli (Garhwal Himalayas, Uttarakhand)",
    sources: [
      {
        title: "Chota Char Dham (Wikipedia)",
        url: "https://en.wikipedia.org/wiki/Chota_Char_Dham",
      },
    ],
    waypoints: [
      {
        templeId: "temple-yamunotri",
        templeSlug: "yamunotri-temple-uttarkashi",
        templeName: {
          en: "Yamunotri Temple",
          te: "యమునోత్రి ఆలయం",
        },
        order: 1,
        coordinates: { lat: 31.0167, lng: 78.45 },
        notes:
          "Traditional first stop, dedicated to Goddess Yamuna near the source of the Yamuna River.",
      },
      {
        templeId: "temple-gangotri",
        templeSlug: "gangotri-temple-uttarkashi",
        templeName: {
          en: "Gangotri Temple",
          te: "గంగోత్రి ఆలయం",
        },
        order: 2,
        coordinates: { lat: 30.994, lng: 78.941 },
        notes:
          "Second stop, dedicated to Goddess Ganga along the Bhagirathi River.",
      },
      {
        templeId: "temple-kedarnath",
        templeSlug: "kedarnath-temple-rudraprayag-rudraprayag",
        templeName: {
          en: "Kedarnath Temple",
          te: "కేదార్‌నాథ్ ఆలయం",
        },
        order: 3,
        coordinates: { lat: 30.733335, lng: 79.066659 },
        notes:
          "Third stop, a high-altitude Jyotirlinga shrine of Lord Shiva in the Mandakini valley.",
      },
      {
        templeId: "temple-badrinath",
        templeSlug: "badrinath-temple-chamoli",
        templeName: {
          en: "Badrinath Temple",
          te: "బద్రీనాథ్ ఆలయం",
        },
        order: 4,
        coordinates: { lat: 30.744695, lng: 79.491175 },
        notes:
          "Fourth stop, dedicated to Lord Vishnu along the Alaknanda River.",
      },
    ],
    estimatedDays: 10,
    transportAdvice:
      "Accessed via mountain highways from Haridwar and Rishikesh, with pedestrian treks required for Yamunotri and Kedarnath. Shrines are seasonal and close during winter snowfall.",
    status: "published",
    isFeatured: true,
  },
  {
    id: "route-panch-kedar",
    slug: "panch-kedar-circuit",
    stateSlug: "uttarakhand",
    title: {
      en: "Panch Kedar Pilgrimage Circuit",
      te: "పంచ కేదార్ యాత్ర",
    },
    description:
      "The five sacred Himalayan shrines of Lord Shiva in Uttarakhand's Garhwal region—Kedarnath, Tungnath, Rudranath, Madhyamaheshwar, and Kalpeshwar—linked in tradition with the Pandavas.",
    descriptionTe:
      "ఉత్తరాఖండ్ గర్వాల్ హిమాలయాలలో పాండవులతో అనుబంధం కలిగిన ఐదు శివ క్షేత్రాలైన కేదార్‌నాథ్, తుంగనాథ్, రుద్రనాథ్, మధ్యమహేశ్వర్ మరియు కల్పేశ్వర్‌లను కలిపే పంచ కేదార్ యాత్ర.",
    theme: "Shaivite Himalayan Trekking Circuit",
    geographicSpan: "Rudraprayag, Chamoli (Garhwal Himalayas, Uttarakhand)",
    sources: [
      {
        title: "Panch Kedar (Wikipedia)",
        url: "https://en.wikipedia.org/wiki/Panch_Kedar",
      },
    ],
    waypoints: [
      {
        templeId: "temple-kedarnath",
        templeSlug: "kedarnath-temple-rudraprayag-rudraprayag",
        templeName: {
          en: "Kedarnath Temple",
          te: "కేదార్‌నాథ్ ఆలయం",
        },
        order: 1,
        coordinates: { lat: 30.733335, lng: 79.066659 },
        notes:
          "First of the Panch Kedar shrines, situated in the Mandakini valley.",
      },
      {
        templeId: "temple-tungnath",
        templeSlug: "tungnath-temple-rudraprayag",
        templeName: {
          en: "Tungnath Temple",
          te: "తుంగనాథ్ ఆలయం",
        },
        order: 2,
        coordinates: { lat: 30.4894, lng: 79.2153 },
        notes:
          "High-altitude shrine in Rudraprayag district reached by a mountain trail from Chopta.",
      },
      {
        templeId: "temple-rudranath",
        templeSlug: "rudranath-chamoli",
        templeName: {
          en: "Rudranath Temple",
          te: "రుద్రనాథ్ ఆలయం",
        },
        order: 3,
        coordinates: { lat: 30.533333, lng: 79.333333 },
        notes:
          "Natural rock shrine set amid alpine meadows in Chamoli district.",
      },
      {
        templeId: "temple-madhyamaheshwar",
        templeSlug: "madhyamaheshwar-uttarakhand",
        templeName: {
          en: "Madhyamaheshwar Temple",
          te: "మధ్యమహేశ్వర్ ఆలయం",
        },
        order: 4,
        coordinates: { lat: 30.636944, lng: 79.216111 },
        notes:
          "Mountain shrine in the Mansoona valley reached by trek from Ransi.",
      },
      {
        templeId: "temple-kalpeshwar",
        templeSlug: "kalpeshwar-temple-uttarakhand-chamoli",
        templeName: {
          en: "Kalpeshwar Temple",
          te: "కల్పేశ్వర్ ఆలయం",
        },
        order: 5,
        coordinates: { lat: 30.549806, lng: 79.449111 },
        notes: "Cave shrine in the Urgam valley of Chamoli district.",
      },
    ],
    estimatedDays: 12,
    transportAdvice:
      "Requires mountain road travel between base villages in Rudraprayag and Chamoli combined with multi-day high-altitude treks.",
    status: "published",
    isFeatured: false,
  },
  {
    id: "route-nalambalam-kerala",
    slug: "nalambalam-yatra-kerala",
    stateSlug: "kerala",
    title: {
      en: "Nalambalam Yatra (Four Temples of Rama and His Brothers)",
      te: "నాలంబలం యాత్ర (కేరళ)",
    },
    description:
      "The traditional Kerala pilgrimage undertaken in the Malayalam month of Karkidakam visiting four temples dedicated to Lord Rama and his brothers—Thriprayar (Rama), Koodalmanikyam (Bharata), Thirumoozhikkulam (Lakshmana), and Payammal (Shatrughna).",
    descriptionTe:
      "కేరళలో కర్కడక మాసంలో శ్రీరాముడు మరియు ఆయన సోదరుల నాలుగు ఆలయాలను (త్రిప్రయార్, కూడల్‌మాణిక్యం, తిరుమూళిక్కులం, పయమ్మల్) దర్శించే సంప్రదాయ నాలంబలం యాత్ర.",
    theme: "Vaishnava Ramayana Circuit",
    geographicSpan: "Thrissur, Ernakulam (Central Kerala)",
    sources: [
      {
        title: "Nalambalam (Wikipedia)",
        url: "https://en.wikipedia.org/wiki/Nalambalam",
      },
    ],
    waypoints: [
      {
        templeId: "temple-triprayar-rama",
        templeSlug: "triprayar-sree-rama-temple",
        templeName: {
          en: "Thriprayar Sree Rama Temple",
          te: "త్రిప్రయార్ శ్రీ రామ ఆలయం",
        },
        order: 1,
        coordinates: { lat: 10.414159, lng: 76.115486 },
        notes:
          "First stop of the Nalambalam circuit, dedicated to Lord Rama on the banks of the Theevra River.",
      },
      {
        templeId: "temple-koodalmanikyam",
        templeSlug: "koodalmanikyam-temple-irinjalakuda",
        templeName: {
          en: "Koodalmanikyam Temple (Bharata)",
          te: "కూడల్‌మాణిక్యం భరత ఆలయం",
        },
        order: 2,
        coordinates: { lat: 10.3466, lng: 76.2012 },
        notes:
          "Second stop, dedicated to Bharata at Irinjalakuda in Thrissur district.",
      },
      {
        templeId: "temple-thirumoozhikkulam",
        templeSlug: "thirumoozhikkulam-lakshmana-perumal-temple-kerala",
        templeName: {
          en: "Thirumoozhikkulam Lakshmana Perumal Temple",
          te: "తిరుమూళిక్కులం లక్ష్మణ ఆలయం",
        },
        order: 3,
        coordinates: { lat: 10.1878, lng: 76.3278 },
        notes: "Third stop, dedicated to Lakshmana in Ernakulam district.",
      },
      {
        templeId: "temple-payammal-shatrughna",
        templeSlug: "payammal-shatrughna-swamy-temple-thrissur",
        templeName: {
          en: "Payammal Sree Shatrughna Swamy Temple",
          te: "పయమ్మల్ శత్రుఘ్న స్వామి ఆలయం",
        },
        order: 4,
        coordinates: { lat: 10.3239, lng: 76.2211 },
        notes: "Fourth stop, dedicated to Shatrughna near Irinjalakuda.",
      },
    ],
    estimatedDays: 1,
    transportAdvice:
      "All four shrines lie within Thrissur and Ernakulam districts and are linked by paved state roads, making the circuit feasible in a single day.",
    status: "published",
    isFeatured: true,
  },
  {
    id: "route-himachal-shakti-peethas",
    slug: "himachal-shakti-peethas-circuit",
    stateSlug: "himachal-pradesh",
    title: {
      en: "Himachal Shakti Peethas Circuit",
      te: "హిమాచల్ శక్తి పీఠాల యాత్ర",
    },
    description:
      "A Shakta pilgrimage circuit across the Shivalik and Dhauladhar foothills of Himachal Pradesh connecting five prominent Devi shrines: Naina Devi, Chintpurni, Jwalamukhi, Brajeshwari Devi, and Chamunda Devi.",
    descriptionTe:
      "హిమాచల్ ప్రదేశ్‌లోని ఐదు ప్రముఖ దేవీ క్షేత్రాలైన నైనా దేవి, చింతపూర్ణి, జ్వాలాముఖి, బ్రజేశ్వరి దేవి మరియు చాముండా దేవి ఆలయాలను కలిపే శక్తి పీఠాల యాత్ర.",
    theme: "Shakta Devi Pilgrimage",
    geographicSpan: "Bilaspur, Una, Kangra (Himachal Pradesh)",
    sources: [
      {
        title: "Shakti Pitha (Wikipedia)",
        url: "https://en.wikipedia.org/wiki/Shakti_Pitha",
      },
    ],
    waypoints: [
      {
        templeId: "temple-naina-devi",
        templeSlug: "naina-devi-temple-bilaspur",
        templeName: {
          en: "Shri Naina Devi Temple",
          te: "శ్రీ నైనా దేవి ఆలయం",
        },
        order: 1,
        coordinates: { lat: 31.306, lng: 76.5364 },
        notes:
          "Hilltop Devi shrine overlooking Gobind Sagar in Bilaspur district.",
      },
      {
        templeId: "temple-chintpurni",
        templeSlug: "chintpurni-temple-una",
        templeName: {
          en: "Mata Chintpurni Temple",
          te: "మాతా చింతపూర్ణి ఆలయం",
        },
        order: 2,
        coordinates: { lat: 31.8086, lng: 76.1029 },
        notes: "Shakta shrine of Chhinnamastika Devi in Una district.",
      },
      {
        templeId: "temple-jwalamukhi",
        templeSlug: "jwalamukhi-temple-kangra",
        templeName: {
          en: "Jwalamukhi Temple",
          te: "జ్వాలాముఖి ఆలయం",
        },
        order: 3,
        coordinates: { lat: 31.8752, lng: 76.3243 },
        notes:
          "Shrine revered for its natural eternal flames in Kangra district.",
      },
      {
        templeId: "temple-brajeshwari-devi",
        templeSlug: "brajeshwari-devi-temple-kangra",
        templeName: {
          en: "Brajeshwari Devi Temple",
          te: "బ్రజేశ్వరి దేవి ఆలయం",
        },
        order: 4,
        coordinates: { lat: 32.1018, lng: 76.2699 },
        notes: "Historic Devi shrine in Kangra town.",
      },
      {
        templeId: "temple-chamunda-devi",
        templeSlug: "chamunda-devi-temple-kangra",
        templeName: {
          en: "Shri Chamunda Devi Temple",
          te: "శ్రీ చాముండా దేవి ఆలయం",
        },
        order: 5,
        coordinates: { lat: 32.1483, lng: 76.4192 },
        notes:
          "Devi shrine situated along the Baner Khad stream in Kangra valley.",
      },
    ],
    estimatedDays: 3,
    transportAdvice:
      "Connected by national and state hill highways linking Bilaspur, Una, Jwalamukhi, Kangra, and Dharamshala.",
    status: "published",
    isFeatured: false,
  },
  {
    id: "route-mp-jyotirlinga",
    slug: "madhya-pradesh-jyotirlinga-circuit",
    stateSlug: "madhya-pradesh",
    title: {
      en: "Madhya Pradesh Jyotirlinga Circuit",
      te: "మధ్యప్రదేశ్ జ్యోతిర్లింగ యాత్ర",
    },
    description:
      "A Shaivite pilgrimage circuit in Madhya Pradesh connecting the state's two revered Jyotirlinga shrines: Mahakaleshwar on the Shipra River in Ujjain and Omkareshwar on Mandhata island in the Narmada River.",
    descriptionTe:
      "మధ్యప్రదేశ్‌లోని రెండు పవిత్ర జ్యోతిర్లింగ క్షేత్రాలైన ఉజ్జయిని మహాకాళేశ్వర్ మరియు నర్మదా తీరంలోని ఓంకారేశ్వర్‌లను కలిపే శైవ పుణ్యయాత్ర.",
    theme: "Shaivite Jyotirlinga Heritage",
    geographicSpan: "Ujjain, Khandwa (Malwa & Narmada Valley, Madhya Pradesh)",
    sources: [
      {
        title: "Jyotirlinga (Wikipedia)",
        url: "https://en.wikipedia.org/wiki/Jyotirlinga",
      },
    ],
    waypoints: [
      {
        templeId: "temple-mahakaleshwar-ujjain",
        templeSlug: "mahakaleshwar-jyotirlinga-ujjain",
        templeName: {
          en: "Mahakaleshwar Jyotirlinga",
          te: "మహాకాళేశ్వర్ జ్యోతిర్లింగం",
        },
        order: 1,
        coordinates: { lat: 23.18278, lng: 75.76833 },
        notes:
          "South-facing Jyotirlinga shrine in Ujjain near the Shipra River.",
      },
      {
        templeId: "temple-omkareshwar",
        templeSlug: "omkareshwar-jyotirlinga-temple-omkareshwar",
        templeName: {
          en: "Omkareshwar Jyotirlinga Temple",
          te: "ఓంకారేశ్వర్ జ్యోతిర్లింగ ఆలయం",
        },
        order: 2,
        coordinates: { lat: 22.24558, lng: 76.15106 },
        notes:
          "Island Jyotirlinga shrine situated at Mandhata in the Narmada River.",
      },
    ],
    estimatedDays: 2,
    transportAdvice:
      "Connected via Indore by paved highways and regional rail links serving Ujjain and Omkareshwar Road.",
    status: "published",
    isFeatured: true,
  },
];

export const PILGRIMAGE_ROUTES = ROUTES_DATA;
export default ROUTES_DATA;
