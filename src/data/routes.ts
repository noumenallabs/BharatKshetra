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
    id: "route-konaseema-godavari-delta-sacred-circuit",
    slug: "konaseema-godavari-delta-sacred-circuit",
    title: {
      en: "Konaseema Godavari Delta Sacred Circuit",
      te: "కోనసీమ గోదావరి డెల్టా పుణ్యక్షేత్రాల యాత్ర",
    },
    description:
      "Winding through the lush coconut groves and distributaries of the Godavari delta, the Konaseema Sacred Circuit connects six celebrated kshetras: Ryali's iconic Jaganmohini Kesava Swamy, Mandapalli's Shani (Mandeswara) shrine, Ainavilli's self-manifested Siddhi Vinayaka, Appanapalli's Bala Balaji, Muramalla's Bhadrakali-Veerabhadra temple, and Kotipalli's ancient Someswara Swamy on the Gautami Godavari.",
    theme: "shaiva-vaishnava-ganapatya",
    geographicSpan:
      "Ryali → Mandapalli → Ainavilli → Appanapalli → Muramalla → Kotipalli, Dr. B.R. Ambedkar Konaseema District, Andhra Pradesh",
    waypoints: [
      {
        templeId: "temple-sri-jaganmohini-kesava-swamy-temple-ryali",
        templeSlug: "sri-jaganmohini-kesava-swamy-temple-ryali",
        templeName: {
          en: "Sri Jaganmohini Kesava Swamy Temple, Ryali",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 16.7279,
          lng: 81.8323,
        },
        notes:
          "Start from Rajahmundry (40 km); features a monolithic black-stone saligrama murti depicting Maha Vishnu in front and Mohini on the reverse.",
      },
      {
        templeId: "temple-mandapalli-mandeswara-swamy-temple",
        templeSlug: "mandapalli-mandeswara-swamy-temple",
        templeName: {
          en: "Sri Mandeswara (Shani) Swamy Temple, Mandapalli",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 16.7165,
          lng: 81.9197,
        },
        notes:
          "Major parihara kshetra for Lord Shani (Mandeswara), where devotees perform tailabhishekam on Saturdays.",
      },
      {
        templeId:
          "temple-andhra-pradesh-konaseema-ainavilli-siddhi-vinayaka-temple",
        templeSlug: "andhra-pradesh-konaseema-ainavilli-siddhi-vinayaka-temple",
        templeName: {
          en: "Sri Vigneswara (Siddhi Vinayaka) Swamy Temple, Ainavilli",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 16.6261,
          lng: 82.0631,
        },
        notes:
          "One of the oldest Ganapati shrines in coastal Andhra, revered as Dakshina Siddhi Vinayaka; Amalapuram (14 km) is a convenient base for lunch or overnight stay.",
      },
      {
        templeId:
          "temple-appanapalli-bala-balaji-venkateswara-temple-konaseema",
        templeSlug: "appanapalli-bala-balaji-venkateswara-temple-konaseema",
        templeName: {
          en: "Sri Bala Balaji (Venkateswara) Swamy Temple, Appanapalli",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 16.4733,
          lng: 81.925,
        },
        notes:
          "Set on the banks of the Vainateya Godavari amid tranquil coconut palms; widely known as Konaseema Tirupati.",
      },
      {
        templeId: "temple-veerabhadra-swamy-temple-muramalla",
        templeSlug: "veerabhadra-swamy-temple-muramalla",
        templeName: {
          en: "Sri Bhadrakali Sametha Veerabhadra Swamy Temple, Muramalla",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 16.6525,
          lng: 82.2121,
        },
        notes:
          "Famous for the daily Nitya Kalyanam ritual performed for Lord Veerabhadra and Goddess Bhadrakali.",
      },
      {
        templeId:
          "temple-someswara-swamy-temple-kotipalli-dr-b-r-ambedkar-konaseema",
        templeSlug:
          "someswara-swamy-temple-kotipalli-dr-b-r-ambedkar-konaseema",
        templeName: {
          en: "Sri Someswara Swamy Temple, Kotipalli",
          te: "",
        },
        order: 6,
        coordinates: {
          lat: 16.6976,
          lng: 82.065,
        },
        notes:
          "Ancient riverside shrine on the Gautami Godavari where Lord Indra and Chandra are believed to have worshipped Shiva; road and ferry links connect onward toward Kakinada or Rajahmundry.",
      },
    ],
    status: "published",
    isFeatured: false,
    stateSlug: "andhra-pradesh",
    totalDistanceKm: 132,
    estimatedDays: 2,
    suggestedDuration: "2 days",
    transportAdvice:
      "Rajahmundry (airport and major railhead) and Kakinada are the nearest hubs. Narrow scenic delta roads connect all six temples; hiring a local sedan or tempo traveller from Rajahmundry or Amalapuram is ideal.",
  },
  {
    id: "route-krishna-godavari-devi-vaishnava-circuit",
    slug: "krishna-godavari-devi-vaishnava-circuit",
    title: {
      en: "Krishna-Godavari Devi & Vaishnava Circuit",
      te: "కృష్ణా-గోదావరి దేవీ మరియు వైష్ణవ యాత్ర",
    },
    description:
      "Uniting the foremost Shakti and Vaishnava shrines of the Krishna and Godavari basins, this coastal Andhra circuit links Indrakeeladri's Kanaka Durga and Pithapuram's Puruhutika Shakti Peetha with the revered hill shrines of Dwaraka Tirumala (Chinna Tirupati) and Annavaram Satyanarayana, along with the coastal confluence shrine of Antarvedi Lakshmi Narasimha.",
    theme: "shakti-vaishnava",
    geographicSpan:
      "Vijayawada (NTR) → Dwaraka Tirumala (Eluru) → Antarvedi (Konaseema) → Pithapuram (Kakinada) → Annavaram (Kakinada), Andhra Pradesh",
    waypoints: [
      {
        templeId: "temple-kanaka-durga-temple-vijayawada",
        templeSlug: "kanaka-durga-temple-vijayawada",
        templeName: {
          en: "Sri Kanaka Durga Temple, Indrakeeladri, Vijayawada",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 16.5151,
          lng: 80.6061,
        },
        notes:
          "Begin with morning darshan atop Indrakeeladri overlooking the Krishna River and Prakasam Barrage; ample accommodation in Vijayawada.",
      },
      {
        templeId: "temple-andhra-pradesh-dwaraka-tirumala-venkateswara-temple",
        templeSlug: "andhra-pradesh-dwaraka-tirumala-venkateswara-temple",
        templeName: {
          en: "Sri Venkateswara Swamy Temple, Dwaraka Tirumala",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 16.9532,
          lng: 81.2587,
        },
        notes:
          "Popularly known as Chinna Tirupati, featuring two self-manifested idols of Lord Venkateswara; temple choultries and guest houses are available nearby.",
      },
      {
        templeId: "temple-konaseema-antarvedi-lakshmi-narasimha-swamy-temple",
        templeSlug: "konaseema-antarvedi-lakshmi-narasimha-swamy-temple",
        templeName: {
          en: "Sri Lakshmi Narasimha Swamy Temple, Antarvedi",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 16.3324,
          lng: 81.7276,
        },
        notes:
          "Situated where the Vasishta Godavari meets the Bay of Bengal; visit the adjacent Vasishta Ashram, then stay overnight in Amalapuram or Rajahmundry.",
      },
      {
        templeId: "temple-kakinada-pithapuram-puruhutika-devi-temple",
        templeSlug: "kakinada-pithapuram-puruhutika-devi-temple",
        templeName: {
          en: "Sri Kukkuteswara Swamy & Puruhutika Devi Shakti Peetha, Pithapuram",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 17.1167,
          lng: 82.2533,
        },
        notes:
          "Revered as Pada Gaya and one of the 18 Maha Shakti Peethas (Puruhutika Devi), as well as the birthplace of Sri Pada Sri Vallabha; Kakinada (20 km) offers comfortable stays.",
      },
      {
        templeId: "temple-annavaram-satyanarayana-temple-annavaram",
        templeSlug: "annavaram-satyanarayana-temple-annavaram",
        templeName: {
          en: "Sri Veera Venkata Satyanarayana Swamy Temple, Annavaram",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 17.2836,
          lng: 82.405,
        },
        notes:
          "Perched on Ratnagiri Hill above the Pampa River; devotees perform the sacred Satyanarayana Vratam and receive the famous wheat-jaggery prasadam.",
      },
    ],
    status: "published",
    isFeatured: false,
    stateSlug: "andhra-pradesh",
    totalDistanceKm: 347,
    estimatedDays: 3,
    suggestedDuration: "3 days",
    transportAdvice:
      "NH16 connects Vijayawada, Eluru, Rajahmundry, and Annavaram smoothly, with state highways branching to Dwaraka Tirumala and Antarvedi. A hired car from Vijayawada to Annavaram is the most practical option.",
  },
  {
    id: "route-pancha-narasimha-kshetras-circuit",
    slug: "pancha-narasimha-kshetras-circuit",
    title: {
      en: "Pancha Narasimha Kshetras of Andhra-Telangana",
      te: "ఆంధ్ర-తెలంగాణ పంచ నరసింహ క్షేత్రాలు",
    },
    description:
      "Grand interstate Vaishnava pilgrimage uniting five preeminent Swayambhu Narasimha kshetras across Andhra Pradesh and Telangana—stretching from Ahobilam in the Nallamala hills through Yadadri in the Deccan plateau, Vedadri and Mangalagiri along the Krishna valley, to Simhachalam overlooking the Bay of Bengal.",
    theme: "Vaishnava / Pancha Narasimha",
    geographicSpan:
      "Nandyal (AP), Yadadri Bhuvanagiri (Telangana), NTR, Guntur & Visakhapatnam Districts (AP)",
    waypoints: [
      {
        templeId: "temple-sri-lakshmi-narasimha-swamy-temple-ahobilam-kurnool",
        templeSlug: "sri-lakshmi-narasimha-swamy-temple-ahobilam-kurnool",
        templeName: {
          en: "Sri Ahobila Narasimha Swamy Temple, Ahobilam",
          te: "శ్రీ అహోబిల నరసింహ స్వామి ఆలయం, అహోబిలం",
        },
        order: 1,
        coordinates: {
          lat: 15.134,
          lng: 78.6742,
        },
        notes:
          "Overnight stay at Lower Ahobilam or Nandyal; allow at least a full day to visit Lower and Upper Ahobilam shrines.",
      },
      {
        templeId: "temple-yadadri-lakshmi-narasimha-temple",
        templeSlug: "yadadri-lakshmi-narasimha-temple",
        templeName: {
          en: "Sri Lakshmi Narasimha Swamy Temple, Yadadri",
          te: "శ్రీ లక్ష్మీ నరసింహ స్వామి ఆలయం, యాదాద్రి",
        },
        order: 2,
        coordinates: {
          lat: 17.5886,
          lng: 78.9439,
        },
        notes:
          "Stay at Yadadri temple cottages or Hyderabad (62 km away); hilltop cave temple housing five manifestations of Narasimha.",
      },
      {
        templeId: "temple-vedadri-lakshmi-narasimha-swamy-temple-ntr",
        templeSlug: "vedadri-lakshmi-narasimha-swamy-temple-ntr",
        templeName: {
          en: "Sri Yogananda Lakshmi Narasimha Swamy Temple, Vedadri",
          te: "శ్రీ యోగానంద లక్ష్మీ నరసింహ స్వామి ఆలయం, వేదాద్రి",
        },
        order: 3,
        coordinates: {
          lat: 16.7277,
          lng: 80.1292,
        },
        notes:
          "Day stop along the Krishna river near Jaggayyapeta off NH 65; continue onward to Vijayawada or Mangalagiri for overnight stay.",
      },
      {
        templeId: "temple-lakshmi-narasimha-temple-mangalagiri-guntur",
        templeSlug: "lakshmi-narasimha-temple-mangalagiri-guntur",
        templeName: {
          en: "Sri Panakala Lakshmi Narasimha Swamy Temple, Mangalagiri",
          te: "శ్రీ పానకాల లక్ష్మీ నరసింహ స్వామి ఆలయం, మంగళగిరి",
        },
        order: 4,
        coordinates: {
          lat: 16.4357,
          lng: 80.5675,
        },
        notes:
          "Stay in Vijayawada (15 km) or Guntur (22 km); visit the hilltop Panakala Narasimha shrine in the morning as it closes by afternoon.",
      },
      {
        templeId: "temple-simhachalam-temple-visakhapatnam",
        templeSlug: "simhachalam-temple-visakhapatnam",
        templeName: {
          en: "Sri Varaha Lakshmi Narasimha Swamy Temple, Simhachalam",
          te: "శ్రీ వరాహ లక్ష్మీ నరసింహ స్వామి ఆలయం, సింహాచలం",
        },
        order: 5,
        coordinates: {
          lat: 17.7664,
          lng: 83.2506,
        },
        notes:
          "Stay in Visakhapatnam (16 km); hilltop shrine where the deity remains covered in sandalwood paste year-round except on Akshaya Tritiya (Chandanotsavam).",
      },
    ],
    status: "published",
    isFeatured: true,
    stateSlug: "andhra-pradesh",
    totalDistanceKm: 910,
    estimatedDays: 6,
    suggestedDuration: "5-6 days",
    transportAdvice:
      "Best completed as a 5-6 day road trip by private car/SUV starting from Nandyal/Ahobilam (or in reverse from Visakhapatnam airport). Major highway corridors include NH 44 (Kurnool–Hyderabad), NH 65 (Hyderabad–Vedadri–Vijayawada), and NH 16 (Vijayawada–Visakhapatnam). Overnight express trains also link Nandyal, Secunderabad, Vijayawada, and Visakhapatnam.",
  },
  {
    id: "route-uttarandhra-surya-narasimha-shakti-circuit",
    slug: "uttarandhra-surya-narasimha-shakti-circuit",
    title: {
      en: "Uttarandhra Coastal Shakti, Surya & Narasimha Circuit",
      te: "ఉత్తరాంధ్ర శక్తి, సూర్య మరియు నరసింహ క్షేత్రాల యాత్ర",
    },
    description:
      "Tracing the ancient Kalinga-Andhra sacred corridor of Uttarandhra, this coastal pilgrimage links Visakhapatnam's Sri Kanaka Mahalakshmi and hilltop Simhachalam Varaha Lakshmi Narasimha with Vizianagaram's Paidithalli Ammavari and Srikakulam's remarkable triad—Arasavalli's Surya Narayana temple, Srikurmam (India's sole major Kurma Avatar shrine), and the Kalinga-style Madhukeswara temple at Srimukhalingam.",
    theme: "shakti-vaishnava-surya",
    geographicSpan:
      "Visakhapatnam → Simhachalam → Vizianagaram → Arasavalli (Srikakulam) → Srikurmam → Srimukhalingam, North Coastal Andhra Pradesh",
    waypoints: [
      {
        templeId: "temple-visakhapatnam-burujupeta-kanaka-mahalakshmi-temple",
        templeSlug: "visakhapatnam-burujupeta-kanaka-mahalakshmi-temple",
        templeName: {
          en: "Sri Kanaka Mahalakshmi Ammavari Temple, Visakhapatnam",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 17.6989,
          lng: 83.2974,
        },
        notes:
          "Located in Burujupeta in old Visakhapatnam; devotees offer direct abhishekam to the open-air presiding goddess. Base yourself in Visakhapatnam.",
      },
      {
        templeId: "temple-simhachalam-temple-visakhapatnam",
        templeSlug: "simhachalam-temple-visakhapatnam",
        templeName: {
          en: "Sri Varaha Lakshmi Narasimha Swamy Temple, Simhachalam",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 17.7664,
          lng: 83.2506,
        },
        notes:
          "Atop Simhagiri Hill; the deity remains covered in sandalwood paste year-round except on Akshaya Tritiya (Chandanotsavam).",
      },
      {
        templeId:
          "temple-paidithalli-ammavari-temple-vizianagaram-vizianagaram",
        templeSlug: "paidithalli-ammavari-temple-vizianagaram-vizianagaram",
        templeName: {
          en: "Sri Paidithalli Ammavari Temple, Vizianagaram",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 18.1124,
          lng: 83.4046,
        },
        notes:
          "Revered guardian goddess of Vizianagaram, famed for the annual Sirimanotsavam festival following Vijayadashami.",
      },
      {
        templeId: "temple-arasavalli-suryanarayana-temple-srikakulam",
        templeSlug: "arasavalli-suryanarayana-temple-srikakulam",
        templeName: {
          en: "Sri Suryanarayana Swamy Temple, Arasavalli",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 18.2969,
          lng: 83.9114,
        },
        notes:
          "One of the oldest Sun temples in India (7th-century Eastern Ganga era), aligned so sunrise rays touch the deity's feet near the equinoxes; overnight in Srikakulam.",
      },
      {
        templeId:
          "temple-andhra-pradesh-srikakulam-srikurmam-kurmanatha-swamy-temple",
        templeSlug:
          "andhra-pradesh-srikakulam-srikurmam-kurmanatha-swamy-temple",
        templeName: {
          en: "Sri Kurmanatha Swamy Temple, Srikurmam",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 18.2683,
          lng: 84.0108,
        },
        notes:
          "Unique temple dedicated to Lord Vishnu's Kurma (Tortoise) Avatar with two dwajasthambams and rare 11th–13th century murals.",
      },
      {
        templeId: "temple-mukhalingeswara-swamy-temple-srimukhalingam",
        templeSlug: "mukhalingeswara-swamy-temple-srimukhalingam",
        templeName: {
          en: "Sri Mukhalingeswara Swamy Temple, Srimukhalingam",
          te: "",
        },
        order: 6,
        coordinates: {
          lat: 18.5967,
          lng: 83.8965,
        },
        notes:
          "Situated on the banks of the Vamsadhara River; showcases classic 9th-century Kalinga rekha-deula architecture built by the Eastern Gangas.",
      },
    ],
    status: "published",
    isFeatured: false,
    stateSlug: "andhra-pradesh",
    totalDistanceKm: 204,
    estimatedDays: 3,
    suggestedDuration: "3 days",
    transportAdvice:
      "Visakhapatnam International Airport and railway junction serve as the primary gateway. Travel north along NH16 to Vizianagaram and Srikakulam by private cab or APSRTC bus, with Srikakulam Road offering rail connections.",
  },
  {
    id: "route-assam-northeast-shakti-satra-circuit",
    slug: "assam-northeast-shakti-satra-circuit",
    title: {
      en: "Assam & Northeast Shakti-Satra Circuit",
      te: "",
    },
    description:
      "A signature Northeast India sacred itinerary linking Guwahati's ancient Shakti and Shaiva hills and Hajo's Hayagriva Madhava with Majuli's living Neo-Vaishnavite Satra monasteries and Tripura's renowned Tripura Sundari Shakti Peetha.",
    theme: "Shakti Peethas, Brahmaputra Shrines & Neo-Vaishnavite Satras",
    geographicSpan: "Kamrup, Majuli (Assam) & Gomati District (Tripura)",
    waypoints: [
      {
        templeId: "temple-kamakhya-temple-guwahati",
        templeSlug: "kamakhya-temple-guwahati",
        templeName: {
          en: "Kamakhya Temple",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 26.1664,
          lng: 91.7055,
        },
        notes:
          "Premier Shakti Peetha atop Nilachal Hill; stay in Guwahati (Paltan Bazar or Maligaon) and arrive before 7:00 AM for general or VIP darshan.",
      },
      {
        templeId: "temple-umananda-temple-guwahati",
        templeSlug: "umananda-temple-guwahati",
        templeName: {
          en: "Umananda Temple",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 26.1964,
          lng: 91.745,
        },
        notes:
          "Historic Shiva shrine on Peacock Island in the Brahmaputra; reached by a 10-minute ferry from Uzan Bazar (Kachari) Ghat in Guwahati.",
      },
      {
        templeId: "temple-ugratara-temple",
        templeSlug: "ugratara-temple",
        templeName: {
          en: "Ugratara Temple",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 26.1886,
          lng: 91.7564,
        },
        notes:
          "Important Shakti shrine in Uzan Bazar dedicated to Goddess Tara; easily combined with Umananda and Navagraha on the same morning.",
      },
      {
        templeId: "temple-navagraha-temple-guwahati",
        templeSlug: "navagraha-temple-guwahati",
        templeName: {
          en: "Navagraha Temple, Guwahati",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 26.1869,
          lng: 91.7662,
        },
        notes:
          "Ancient nine-planet shrine atop Chitrachal Hill overlooking Guwahati; short uphill drive from Uzan Bazar.",
      },
      {
        templeId: "temple-hayagriva-madhava-temple-hajo",
        templeSlug: "hayagriva-madhava-temple-hajo",
        templeName: {
          en: "Hayagriva Madhava Temple, Hajo",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 26.2452,
          lng: 91.5276,
        },
        notes:
          "Revered hilltop Vishnu shrine sacred to both Hindus and Buddhists on Monikut Hill; easy half-day excursion from Guwahati.",
      },
      {
        templeId: "temple-kamalabari-satra-majuli",
        templeSlug: "kamalabari-satra-majuli",
        templeName: {
          en: "Kamalabari Satra, Majuli",
          te: "",
        },
        order: 6,
        coordinates: {
          lat: 26.9242,
          lng: 94.1567,
        },
        notes:
          "Renowned Neo-Vaishnavite monastery founded in the Srimanta Sankardeva tradition; stay at bamboo eco-cottages or satra guesthouses in Kamalabari or Garamur.",
      },
      {
        templeId: "temple-tripura-sundari-temple-udaipur",
        templeSlug: "tripura-sundari-temple-udaipur",
        templeName: {
          en: "Tripura Sundari Temple (Matabari), Udaipur",
          te: "",
        },
        order: 7,
        coordinates: {
          lat: 23.5117,
          lng: 91.4981,
        },
        notes:
          "One of the 51 Shakti Peethas beside Kalyan Sagar lake; stay at Tripura Tourism Matabari Lodge or hotels in Agartala (55 km away).",
      },
    ],
    status: "published",
    isFeatured: true,
    stateSlug: "assam",
    totalDistanceKm: 1020,
    estimatedDays: 6,
    suggestedDuration: "6 days",
    transportAdvice:
      "Begin at Lokpriya Gopinath Bordoloi International Airport (GAU) or Guwahati Railway Station. Cover Guwahati's shrines and Hajo in 2 days by cab and Brahmaputra river ferry. Travel to Jorhat (by overnight train, road via NH27/NH715, or short flight) and take the Nimati Ghat ferry to Majuli. For Tripura Sundari (Matabari), fly from Guwahati or Jorhat to Agartala (IXA) and drive 55 km south to Udaipur rather than attempting the long overland route.",
  },
  {
    id: "route-bihar-jharkhand-sacred-circuit",
    slug: "bihar-jharkhand-sacred-circuit",
    title: {
      en: "Bihar & Jharkhand Sacred Circuit",
      te: "",
    },
    description:
      "An ancient interstate pilgrimage across Magadha, Kaimur, Chota Nagpur, and Santhal Pargana connecting Patna's revered Mahavir Mandir, the 4th–7th century hilltop Mundeshwari Devi shrine, the ancestral moksha kshetra of Vishnupad in Gaya, the Tantric river-confluence shrine of Chhinnamasta at Rajrappa, and the twin Shaiva tirthas of Baba Baidyanath Jyotirlinga (Deoghar) and Baba Basukinath (Dumka).",
    theme: "Jyotirlinga, Shakti Peethas, Ancestral Moksha & Bhakti",
    geographicSpan:
      "Bihar & Jharkhand (Patna, Kaimur, Gaya, Ramgarh, Deoghar & Dumka districts)",
    waypoints: [
      {
        templeId: "temple-mahavir-mandir-patna",
        templeSlug: "mahavir-mandir-patna",
        templeName: {
          en: "Mahavir Mandir, Patna",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 25.60389,
          lng: 85.13639,
        },
        recommendedStay: "1–2 Hours",
        notes:
          "Situated directly outside Patna Junction; one of North India's most visited Hanuman shrines, noted for its twin Sankat Mochan idols and famed Naivedyam laddoo prasad.",
      },
      {
        templeId: "temple-mundeshwari-devi-kaimur",
        templeSlug: "mundeshwari-devi-kaimur",
        templeName: {
          en: "Mundeshwari Devi Temple, Kaimur",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 24.9834,
          lng: 83.56469,
        },
        recommendedStay: "2–3 Hours",
        notes:
          "~195 km southwest of Patna atop Mundeshwari (Paunra) Hill near Bhabua; an octagonal stone temple with Gupta/post-Gupta inscriptions, widely regarded as one of India's oldest continuously active shrines.",
      },
      {
        templeId: "temple-vishnupad-temple-gaya",
        templeSlug: "vishnupad-temple-gaya",
        templeName: {
          en: "Vishnupad Temple, Gaya",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 24.7777,
          lng: 85.0079,
        },
        recommendedStay: "Half Day",
        notes:
          "~175 km east on the banks of the Falgu River; houses Lord Vishnu's 40 cm Dharmashila footprint inside an octagonal silver-plated basin, central to Pitru Paksha and Pind Daan rites.",
      },
      {
        templeId: "temple-chhinnamasta-rajrappa-ramgarh",
        templeSlug: "chhinnamasta-rajrappa-ramgarh",
        templeName: {
          en: "Chhinnamasta Temple, Rajrappa",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 23.63222,
          lng: 85.71056,
        },
        recommendedStay: "2–3 Hours",
        notes:
          "~180 km south into Jharkhand's Ramgarh district at the dramatic rocky confluence of the Damodar and Bhairavi (Bhera) rivers; a major Tantric Shakti shrine.",
      },
      {
        templeId: "temple-baidyanath-jyotirlinga-deoghar",
        templeSlug: "baidyanath-jyotirlinga-deoghar",
        templeName: {
          en: "Baba Baidyanath Jyotirlinga, Deoghar",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 24.4925,
          lng: 86.7,
        },
        recommendedStay: "Half Day to 1 Day",
        notes:
          "~190 km northeast in Santhal Pargana; revered simultaneously as one of the twelve Jyotirlingas (Kamna Lingam) and a Shakti Peetha (Hriday Peetha), famed for the Shravani Mela Kanwar Yatra from Sultanganj.",
      },
      {
        templeId: "temple-basukinath-dumka",
        templeSlug: "basukinath-dumka",
        templeName: {
          en: "Baba Basukinath Temple, Dumka",
          te: "",
        },
        order: 6,
        coordinates: {
          lat: 24.39,
          lng: 87.08,
        },
        recommendedStay: "2–3 Hours",
        notes:
          "45 km east of Deoghar; by unbroken pilgrimage tradition, darshan at Baba Baidyanath Dham is considered complete only after offering prayers at Baba Basukinath.",
      },
    ],
    status: "published",
    isFeatured: true,
    stateSlug: "bihar",
    totalDistanceKm: 785,
    estimatedDays: 5,
    suggestedDuration: "5–6 Days",
    transportAdvice:
      "Start from Patna (PAT airport / Patna Junction) and conclude at Deoghar (DGH airport / Jasidih Junction on the Howrah–Delhi main line) for an efficient one-way route without backtracking. Travel by hired SUV along NH-139/NH-19 to Kaimur and Gaya, south via NH-22/NH-20 to Rajrappa, and northeast via Giridih/Dumri to Deoghar and Basukinath. Best season: October to March (or Shravan month for Kanwar Yatra, expecting heavy crowds).",
  },
  {
    id: "route-chhattisgarh-shakti-peetha-bhoramdeo-sirpur-trail",
    slug: "chhattisgarh-shakti-peetha-bhoramdeo-sirpur-trail",
    title: {
      en: "Chhattisgarh Shakti & Ancient Temple Trail",
      te: "",
    },
    description:
      "A comprehensive south-to-north sacred journey across Chhattisgarh uniting the Bastar Shakti Peetha of Maa Danteshwari, the Triveni Sangam shrines of Rajim, Sirpur's 7th-century brick Laxman Temple, Kalachuri-era Mahamaya Ratanpur, the sculptural splendor of Bhoramdeo, and Dongargarh's hilltop Maa Bambleshwari Temple.",
    theme:
      "Shakti Peetha, Ancient Brick Architecture & Kalachuri-Nagavanshi Shaiva Heritage",
    geographicSpan:
      "Dantewada, Gariaband, Mahasamund, Bilaspur, Kabirdham & Rajnandgaon districts (Chhattisgarh)",
    waypoints: [
      {
        templeId: "temple-danteshwari-temple-dantewada",
        templeSlug: "danteshwari-temple-dantewada",
        templeName: {
          en: "Maa Danteshwari Temple, Dantewada",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 18.8962,
          lng: 81.3474,
        },
        notes:
          "Base in Jagdalpur or Dantewada (1 night); visit this revered Bastar Shakti Peetha situated at the confluence of the Shankhini and Dankini rivers.",
      },
      {
        templeId: "temple-rajiv-lochan-temple-rajim",
        templeSlug: "rajiv-lochan-temple-rajim",
        templeName: {
          en: "Rajiv Lochan Temple, Rajim",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 20.9675,
          lng: 81.8781,
        },
        notes:
          "Base in Raipur (45 km away) or Rajim; explore the 8th-century Pancharatna Vishnu shrine at the Triveni Sangam of the Mahanadi, Pairi, and Sondur rivers.",
      },
      {
        templeId: "temple-gandheshwar-mahadev-temple-sirpur",
        templeSlug: "gandheshwar-mahadev-temple-sirpur",
        templeName: {
          en: "Laxman Temple, Sirpur",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 21.3444,
          lng: 82.1783,
        },
        notes:
          "Half-day heritage visit from Raipur/Mahasamund; admire the finely carved 7th-century red-brick Vishnu temple commissioned by Queen Vasata, plus nearby Gandheshwar Mahadev.",
      },
      {
        templeId: "temple-mahamaya-temple-ratanpur",
        templeSlug: "mahamaya-temple-ratanpur",
        templeName: {
          en: "Maa Mahamaya Temple, Ratanpur",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 22.2903,
          lng: 82.1647,
        },
        notes:
          "Overnight in Bilaspur (25 km south); seek darshan at the 11th-century Kalachuri Shakti temple dedicated to Adi Shakti Mahamaya and Saraswati.",
      },
      {
        templeId: "temple-bhoramdeo-temple-kabirdham",
        templeSlug: "bhoramdeo-temple-kabirdham",
        templeName: {
          en: "Bhoramdeo Temple, Kawardha",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 22.1167,
          lng: 81.1489,
        },
        notes:
          "Stay near Kawardha at the foothills of the Maikal Range; explore the 11th-century Nagavanshi Shiva temple celebrated as the Khajuraho of Chhattisgarh.",
      },
      {
        templeId: "temple-chhoti-bamleshwari-temple-dongargarh-rajnandgaon",
        templeSlug: "chhoti-bamleshwari-temple-dongargarh-rajnandgaon",
        templeName: {
          en: "Maa Bambleshwari Temple, Dongargarh",
          te: "",
        },
        order: 6,
        coordinates: {
          lat: 21.1869,
          lng: 80.7586,
        },
        notes:
          "Ascend roughly 1,000 steps or take the ropeway to the hilltop sanctum, and visit Chhoti Bambleshwari at the base before departing via Dongargarh railhead or Raipur.",
      },
    ],
    status: "published",
    isFeatured: false,
    stateSlug: "chhattisgarh",
    totalDistanceKm: 815,
    estimatedDays: 6,
    suggestedDuration: "6 days",
    transportAdvice:
      "Fly into Jagdalpur (JGB) or Raipur (RPR). A hired SUV or sedan is ideal for connecting Dantewada through NH30 to Raipur, Rajim, Sirpur, Bilaspur/Ratanpur, Kawardha/Bhoramdeo, and Dongargarh, ending near Raipur Airport or Dongargarh railway station.",
  },
  {
    id: "route-delhi-ncr-sacred-heritage-circuit",
    slug: "delhi-ncr-sacred-heritage-circuit",
    title: {
      en: "Delhi-NCR Sacred Shakti & Heritage Circuit",
      te: "",
    },
    description:
      "A metropolitan pilgrimage circuit across ancient Indraprastha and the National Capital Region, uniting monumental modern temple architecture at Akshardham and Birla Mandir with Delhi's oldest living Devi shrines—Jhandewalan, Kalkaji, Mehrauli's Mahabharata-era Yogmaya Temple, Chhatarpur's Katyayani Shakti Peeth, and Gurugram's revered Sheetla Mata Mandir.",
    theme: "Shakti & Urban Sacred Heritage",
    geographicSpan:
      "East Delhi, Central Delhi, South Delhi (Kalkaji, Mehrauli, Chhatarpur), and Gurugram (Haryana)",
    waypoints: [
      {
        templeId: "temple-swaminarayan-akshardham-delhi",
        templeSlug: "swaminarayan-akshardham-delhi",
        templeName: {
          en: "Swaminarayan Akshardham Temple",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 28.6127,
          lng: 77.2773,
        },
        notes:
          "Closed on Mondays; arrive early to view the carved sandstone Mandir, Sahajanand Darshan, and the evening Sahaj Anand water show.",
      },
      {
        templeId: "temple-laxminarayan-birla-mandir-delhi",
        templeSlug: "laxminarayan-birla-mandir-delhi",
        templeName: {
          en: "Birla Mandir (Sri Lakshmi Narayan Temple)",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 28.6328,
          lng: 77.1989,
        },
        notes:
          "Iconic 1939 Nagara-style temple on Mandir Marg dedicated to Lakshmi-Narayan with lush Geeta Bhawan gardens.",
      },
      {
        templeId: "temple-jhandewalan-devi-mandir-delhi",
        templeSlug: "jhandewalan-devi-mandir-delhi",
        templeName: {
          en: "Jhandewalan Devi Mandir",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 28.6451,
          lng: 77.2028,
        },
        notes:
          "Ancient Adi Shakti shrine in Karol Bagh featuring a subterranean Gufa sanctum; vibrant morning and evening aartis.",
      },
      {
        templeId: "temple-kalkaji-mandir-delhi",
        templeSlug: "kalkaji-mandir-delhi",
        templeName: {
          en: "Kalkaji Mandir",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 28.5494,
          lng: 77.2607,
        },
        notes:
          "Venerated Manokamna Siddha Peetha dedicated to Goddess Kali, linked to Mahabharata traditions in South Delhi.",
      },
      {
        templeId: "temple-yogmaya-temple-mehrauli",
        templeSlug: "yogmaya-temple-mehrauli",
        templeName: {
          en: "Yogmaya Temple (Mehrauli)",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 28.5236,
          lng: 77.1818,
        },
        notes:
          "One of the oldest surviving temples in Delhi, dedicated to Goddess Yogmaya (sister of Sri Krishna) and linked to the Pandavas.",
      },
      {
        templeId: "temple-chhatarpur-katyayani-mandir-delhi",
        templeSlug: "chhatarpur-katyayani-mandir-delhi",
        templeName: {
          en: "Sri Adya Katyayani Shakti Peeth (Chhatarpur Mandir)",
          te: "",
        },
        order: 6,
        coordinates: {
          lat: 28.5036,
          lng: 77.1812,
        },
        notes:
          "Expansive South- and North-Indian marble temple complex dedicated to Goddess Katyayani, with Shivalaya and Markandeya shrines.",
      },
      {
        templeId: "temple-sheetla-mata-mandir-gurugram",
        templeSlug: "sheetla-mata-mandir-gurugram",
        templeName: {
          en: "Sheetla Mata Mandir (Gurugram)",
          te: "",
        },
        order: 7,
        coordinates: {
          lat: 28.4744,
          lng: 77.0285,
        },
        notes:
          "Historic Shakti shrine dedicated to Mata Kripi (wife of Guru Dronacharya), revered across Haryana and NCR especially during Chaitra Mela.",
      },
    ],
    status: "published",
    isFeatured: false,
    stateSlug: "delhi",
    totalDistanceKm: 57,
    estimatedDays: 2,
    suggestedDuration: "2 days",
    transportAdvice:
      "All Delhi waypoints lie near Delhi Metro stations (Blue, Violet, and Yellow lines) with short auto or cab transfers; use a cab or NH-48 to reach Sheetla Mata Mandir in Old Gurugram.",
  },
  {
    id: "route-goa-antruz-coastal-temple-heritage-circuit",
    slug: "goa-antruz-coastal-temple-heritage-circuit",
    title: {
      en: "Goa Antruz & Coastal Temple Heritage Circuit",
      te: "",
    },
    description:
      "A compact yet culturally rich temple trail through Ponda taluka (historically Antruz Mahal) and the Western Ghats foothills of Goa. The circuit links the iconic Saraswat devasthans relocated in the 16th century—Mangueshi, Mahalasa Narayani, Nagueshi, and Shantadurga—before venturing east into Bhagwan Mahaveer Wildlife Sanctuary to Goa's oldest surviving 12th-century Kadamba stone temple at Tambdi Surla.",
    theme: "Goan Saraswat Devasthan & Kadamba Heritage",
    geographicSpan:
      "Ponda Taluka (Antruz Mahal) & Bhagwan Mahaveer Sanctuary, Goa",
    waypoints: [
      {
        templeId: "temple-shree-mangueshi-temple-priol",
        templeSlug: "shree-mangueshi-temple-priol",
        templeName: {
          en: "Shree Mangueshi Temple",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 15.4454,
          lng: 73.9669,
        },
        recommendedStay: "1-1.5 hours",
        notes:
          "At Mangeshi village, Priol (21 km east of Panaji); Goa's most celebrated Shiva shrine with an iconic seven-storey white Deepastambha.",
      },
      {
        templeId: "temple-mahalasa-narayani-mardol",
        templeSlug: "mahalasa-narayani-mardol",
        templeName: {
          en: "Shri Mahalasa Narayani Temple",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 15.44045,
          lng: 73.97253,
        },
        recommendedStay: "1 hour",
        notes:
          "Just 1.5 km southeast at Mardol; revered shrine of Goddess Mahalasa (Mohini) noted for its ornate wooden carvings and brass Garuda pillar.",
      },
      {
        templeId: "temple-shree-nagesh-temple-nagueshi",
        templeSlug: "shree-nagesh-temple-nagueshi",
        templeName: {
          en: "Shree Nagesh Devasthan (Nagueshi Temple)",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 15.407469,
          lng: 73.983742,
        },
        recommendedStay: "1 hour",
        notes:
          "About 5 km south at Bandode; serene Shiva devasthan fronting a lotus-filled sacred tank with a 15th-century stone inscription.",
      },
      {
        templeId: "temple-shree-shantadurga-temple-kavlem",
        templeSlug: "shree-shantadurga-temple-kavlem",
        templeName: {
          en: "Shree Shantadurga Temple",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 15.395832,
          lng: 73.967768,
        },
        recommendedStay: "1-1.5 hours",
        notes:
          "About 4 km southwest at Kavlem; grand 18th-century Indo-Portuguese domed complex set in forested hills, dedicated to Goddess Shantadurga.",
      },
      {
        templeId: "temple-tambdi-surla-mahadev",
        templeSlug: "tambdi-surla-mahadev",
        templeName: {
          en: "Mahadev Temple, Tambdi Surla",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 15.43907,
          lng: 74.25256,
        },
        recommendedStay: "1-1.5 hours",
        notes:
          "About 42 km east via Mollem inside Bhagwan Mahaveer Wildlife Sanctuary; 12th-century Kadamba-Yadava basalt temple in Hemadpanti style.",
      },
    ],
    status: "published",
    isFeatured: false,
    stateSlug: "goa",
    totalDistanceKm: 65,
    estimatedDays: 1,
    suggestedDuration: "1-2 days",
    transportAdvice:
      "Easily completed in a single full-day loop by private car or taxi from Panaji (21 km to Mangueshi), Margao (25 km to Kavlem), or Goa's airports (Dabolim GOI / Mopa GOX). Visit the four Ponda shrines in the morning (modest dress covering shoulders and knees is strictly enforced), then drive east via NH 748 and Mollem to Tambdi Surla before dusk (sanctuary entry closes around 5:30 PM). Best season is October-March.",
  },
  {
    id: "route-goa-navadurga-kuladevata-shakti-trail",
    slug: "goa-navadurga-kuladevata-shakti-trail",
    title: {
      en: "Goa Navadurga & Kuladevata Shakti Trail",
      te: "",
    },
    description:
      "A devotional Shakti pilgrimage linking seven revered Devi and Kuladevata temples across Pernem, Bicholim, Panaji, and Ponda. From the ancient Kalikadevi of Kansarpal and Pernem's Bhagwati to the celebrated Navadurga shrines of Madkai and Borim, the route illuminates Goa's unbroken Goddess worship traditions.",
    theme: "Goan Shakti & Navadurga Devotion",
    geographicSpan:
      "Kansarpal – Pernem – Panaji – Marcel – Madkai – Kerim – Borim (North Goa & Ponda)",
    waypoints: [
      {
        templeId: "temple-shri-kalikadevi-temple-kansarpal",
        templeSlug: "shri-kalikadevi-temple-kansarpal",
        templeName: {
          en: "Shri Kalikadevi Temple, Kansarpal",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 15.6542,
          lng: 73.9278,
        },
        notes:
          "Ancient 14th-century Devi shrine in Bicholim taluka known for its five-day Navaratri festivities.",
      },
      {
        templeId: "temple-shri-bhagwati-temple-pernem",
        templeSlug: "shri-bhagwati-temple-pernem",
        templeName: {
          en: "Shri Bhagwati Temple, Pernem",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 15.7225,
          lng: 73.7955,
        },
        notes:
          "Historic 500-year-old temple guarded by twin stone elephants; Pernem and Mandrem offer nearby lodging.",
      },
      {
        templeId: "temple-mahalaxmi-panaji",
        templeSlug: "mahalaxmi-panaji",
        templeName: {
          en: "Shri Mahalaxmi Temple, Panaji",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 15.498,
          lng: 73.829,
        },
        notes:
          "First Hindu temple constructed in Panaji (1818); ideal overnight base in the state capital.",
      },
      {
        templeId: "temple-devkikrishna-ravalnath-temple-marcel",
        templeSlug: "devkikrishna-ravalnath-temple-marcel",
        templeName: {
          en: "Shri Devkikrishna Temple, Marcel",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 15.5159,
          lng: 73.9567,
        },
        notes:
          "Rare temple dedicated to Mother Devaki and infant Krishna, anchored by subsidiary shrines of Bhumika and Ravalnath.",
      },
      {
        templeId: "temple-shri-narayan-dev-temple-madkai",
        templeSlug: "shri-narayan-dev-temple-madkai",
        templeName: {
          en: "Shri Navadurga Temple, Madkai",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 15.4215,
          lng: 73.9478,
        },
        notes:
          "Revered for its uniquely tilted Mahishasuramardini murti and grand Kartik Shukla Zatra.",
      },
      {
        templeId: "temple-shri-vijayadurga-temple-kerim",
        templeSlug: "shri-vijayadurga-temple-kerim",
        templeName: {
          en: "Shri Vijayadurga Temple, Kerim",
          te: "",
        },
        order: 6,
        coordinates: {
          lat: 15.4259,
          lng: 74.0226,
        },
        notes:
          "Tranquil Shakti shrine set amid lush spice plantations in Kerim, Ponda.",
      },
      {
        templeId: "temple-navdurga-temple-borim-ponda",
        templeSlug: "navdurga-temple-borim-ponda",
        templeName: {
          en: "Shri Navadurga Temple, Borim",
          te: "",
        },
        order: 7,
        coordinates: {
          lat: 15.349,
          lng: 74.0112,
        },
        notes:
          "Historic Kuladevata shrine near the Zuari River in Borim; easy return to Ponda or Margao.",
      },
    ],
    status: "published",
    isFeatured: false,
    stateSlug: "goa",
    totalDistanceKm: 104,
    estimatedDays: 2,
    suggestedDuration: "2 days",
    transportAdvice:
      "Travel by car or two-wheeler starting from Mapusa or Panaji; day 1 covers Pernem, Kansarpal, and Panaji, and day 2 covers Marcel, Madkai, Kerim, and Borim.",
  },
  {
    id: "route-goa-ponda-antruz-temple-circuit",
    slug: "goa-ponda-antruz-temple-circuit",
    title: {
      en: "Goa Ponda (Antruz) Temple Circuit",
      te: "",
    },
    description:
      "Explore the cultural heartland of Antruz Mahal in Ponda taluka, where centuries-old Saraswat Kuladevata shrines were re-established in the 16th century. This compact sacred trail showcases iconic Goan temple architecture with towering deepastambhas, octagonal water tanks, and serene betel-nut groves across seven revered shrines.",
    theme: "Goan Kuladevata & Antruz Heritage",
    geographicSpan:
      "Priol – Mardol – Bandora – Kavlem – Shiroda (Ponda Taluka, Goa)",
    waypoints: [
      {
        templeId: "temple-shree-mangueshi-temple-priol",
        templeSlug: "shree-mangueshi-temple-priol",
        templeName: {
          en: "Shri Mangueshi Temple, Priol",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 15.4467,
          lng: 73.9672,
        },
        notes:
          "Begin early morning at Goa's most celebrated Shiva shrine; temple agrashalas and Ponda town hotels are nearby.",
      },
      {
        templeId: "temple-mahalasa-narayani-mardol",
        templeSlug: "mahalasa-narayani-mardol",
        templeName: {
          en: "Shri Mahalsa Narayani Temple, Mardol",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 15.4375,
          lng: 73.9776,
        },
        notes:
          "Famous for its brass Garuda pillar and ornate wooden carvings; quick 5-minute drive from Mangueshi.",
      },
      {
        templeId: "temple-shree-nagesh-temple-nagueshi",
        templeSlug: "shree-nagesh-temple-nagueshi",
        templeName: {
          en: "Shri Nagueshi Temple, Bandora",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 15.417,
          lng: 73.9873,
        },
        notes:
          "Peaceful 15th-century Shiva shrine overlooking a large reflective temple tank surrounded by palms.",
      },
      {
        templeId: "temple-shree-mahalaxmi-temple-bandora-north-goa",
        templeSlug: "shree-mahalaxmi-temple-bandora-north-goa",
        templeName: {
          en: "Shri Mahalaxmi Temple, Bandora",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 15.4148,
          lng: 73.9896,
        },
        notes:
          "Noted for its Sabhamandap gallery of wooden Vaishnava images and traditional Mahaprasad.",
      },
      {
        templeId: "temple-shree-mahalaxmi-temple-bandora-north-goa",
        templeSlug: "shree-mahalaxmi-temple-bandora-north-goa",
        templeName: {
          en: "Shri Ramnathi Temple, Bandora",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 15.4083,
          lng: 73.9839,
        },
        notes:
          "Dedicated to Lord Ramnath along with Shantadurga and Lakshminarayan; offers clean temple guestrooms (agrashala).",
      },
      {
        templeId: "temple-shantadurga-temple-kavlem-north-goa",
        templeSlug: "shantadurga-temple-kavlem-north-goa",
        templeName: {
          en: "Shri Shanta Durga Temple, Kavlem",
          te: "",
        },
        order: 6,
        coordinates: {
          lat: 15.3947,
          lng: 73.9963,
        },
        notes:
          "Grand Indo-Portuguese domed shrine of Goddess Shanta Durga; overnight stay available at the spacious temple agrashala.",
      },
      {
        templeId: "temple-kamakshi-shiroda",
        templeSlug: "kamakshi-shiroda",
        templeName: {
          en: "Shri Kamakshi Temple, Shiroda",
          te: "",
        },
        order: 7,
        coordinates: {
          lat: 15.3168,
          lng: 74.0273,
        },
        notes:
          "Conclude the Antruz circuit at this serene hilltop-backed Shakti shrine in Shiroda before returning to Ponda or Margao.",
      },
    ],
    status: "published",
    isFeatured: false,
    stateSlug: "goa",
    totalDistanceKm: 28,
    estimatedDays: 2,
    suggestedDuration: "1-2 days",
    transportAdvice:
      "Hire a private cab or self-drive scooter/car from Panaji (22 km) or Margao (18 km); all seven shrines lie along well-paved highways and village roads around Ponda town.",
  },
  {
    id: "route-north-south-goa-heritage-shrines-circuit",
    slug: "north-south-goa-heritage-shrines-circuit",
    title: {
      en: "North & South Goa Heritage Shrines Circuit",
      te: "",
    },
    description:
      "Journey from the historic Kadamba and Maratha-era Shaiva shrines of Bicholim and the Western Ghats foothills down to the sacred riverine and forest temples of South Goa. This north-to-south pilgrimage links Goa's oldest surviving stone temple at Tambdi Surla with revered Kuladevata shrines in Zambaulim, Fatorpa, and Canacona.",
    theme: "Ancient Kadamba & Regional Heritage Shrines",
    geographicSpan:
      "Narve – Harvalem – Tambdi Surla – Zambaulim – Fatorpa – Canacona (North to South Goa)",
    waypoints: [
      {
        templeId: "temple-saptakoteshwar-narve",
        templeSlug: "saptakoteshwar-narve",
        templeName: {
          en: "Shri Saptakoteshwar Temple, Narve",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 15.5688,
          lng: 73.9304,
        },
        notes:
          "Historic Kadamba royal deity shrine rebuilt by Chhatrapati Shivaji Maharaj in 1668; stay in Panaji or Mapusa before starting.",
      },
      {
        templeId: "temple-shri-rudreshwar-temple-harvalem",
        templeSlug: "shri-rudreshwar-temple-harvalem",
        templeName: {
          en: "Shri Rudreshwar Temple, Harvalem",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 15.5553,
          lng: 74.0258,
        },
        notes:
          "Sacred Shiva shrine beside the scenic Harvalem waterfalls and ancient rock-cut Pandava caves in Sanquelim.",
      },
      {
        templeId: "temple-tambdi-surla-mahadev",
        templeSlug: "tambdi-surla-mahadev",
        templeName: {
          en: "Shri Mahadev Temple, Tambdi Surla",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 15.4391,
          lng: 74.2524,
        },
        notes:
          "12th-century Kadamba basalt temple nestled inside Bhagwan Mahaveer Wildlife Sanctuary; eco-resorts available near Mollem.",
      },
      {
        templeId: "temple-shri-damodar-temple-zambaulim",
        templeSlug: "shri-damodar-temple-zambaulim",
        templeName: {
          en: "Shri Damodar Temple, Zambaulim",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 15.2225,
          lng: 74.1292,
        },
        notes:
          "Venerated shrine of Lord Damodar on the banks of the Kushavati River; temple agrashala and Margao stays are convenient.",
      },
      {
        templeId: "temple-shri-shantadurga-kunkallikarin-fatorpa",
        templeSlug: "shri-shantadurga-kunkallikarin-fatorpa",
        templeName: {
          en: "Shri Shantadurga Kunkallikarin Temple, Fatorpa",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 15.1489,
          lng: 73.9912,
        },
        notes:
          "Prominent South Goa Devi shrine famed for its annual Pausha Zatra; located 18 km south of Margao.",
      },
      {
        templeId: "temple-mallikarjuna-canacona",
        templeSlug: "mallikarjuna-canacona",
        templeName: {
          en: "Shri Mallikarjuna Temple, Canacona",
          te: "",
        },
        order: 6,
        coordinates: {
          lat: 15.0169,
          lng: 74.0518,
        },
        notes:
          "One of Goa's oldest Shiva temples with 60 carved wooden pillars in Shristhal; overnight stays readily available near Palolem and Chaudi.",
      },
    ],
    status: "published",
    isFeatured: false,
    stateSlug: "goa",
    totalDistanceKm: 138,
    estimatedDays: 3,
    suggestedDuration: "2-3 days",
    transportAdvice:
      "Best covered by hired car over 2 to 3 days via Bicholim, Dharbandora, Quepem, and NH-66 to Canacona; carry cash and water for the forested stretch to Tambdi Surla.",
  },
  {
    id: "route-gujarat-shakti-peetha-devi-circuit",
    slug: "gujarat-shakti-peetha-devi-circuit",
    title: {
      en: "Gujarat Shakti Peetha & Devi Circuit",
      te: "",
    },
    description:
      "A statewide Shakta yatra linking Gujarat's three celebrated Shakti Peethas—Pavagadh Mahakali, Arasuri Ambaji, and Bahucharaji—with the iconic hilltop shrine of Chotila Chamunda in Saurashtra and Ashapura Mata at Mata no Madh in Kutch.",
    theme: "Shakti Peetha & Devi Worship",
    geographicSpan:
      "Panchmahal & Banaskantha to Surendranagar & Kutch, Gujarat",
    waypoints: [
      {
        templeId: "temple-kalika-mata-temple-pavagadh",
        templeSlug: "kalika-mata-temple-pavagadh",
        templeName: {
          en: "Kalika Mata Temple, Pavagadh",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 22.461111,
          lng: 73.511667,
        },
        recommendedStay: "Half day",
        notes:
          "Hilltop Shakti Peetha overlooking the UNESCO-listed Champaner-Pavagadh Archaeological Park, 46 km from Vadodara; newly redeveloped shrine complex reachable by ropeway or steps.",
      },
      {
        templeId: "temple-ambaji-mata-temple-banaskantha",
        templeSlug: "ambaji-mata-temple-banaskantha",
        templeName: {
          en: "Arasuri Ambaji Mata Temple",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 24.33,
          lng: 72.85,
        },
        recommendedStay: "Half day (include Gabbar Hill)",
        notes:
          "Major Shakti Peetha in the Aravalli hills of Banaskantha where the Goddess is worshipped as the sacred Shree Visa Yantra rather than an idol; pair with Gabbar Hill 4 km away.",
      },
      {
        templeId: "temple-bahuchara-mata-temple-becharaji",
        templeSlug: "bahuchara-mata-temple-becharaji",
        templeName: {
          en: "Bahuchara Mata Temple, Becharaji",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 23.498,
          lng: 72.043,
        },
        recommendedStay: "2 hours",
        notes:
          "Third of Gujarat's principal Shakti Peethas, located in Mehsana district; notable for its pink-sandstone architecture and veneration of Goddess Bahuchara.",
      },
      {
        templeId: "temple-chamunda-mata-temple-chotila",
        templeSlug: "chamunda-mata-temple-chotila",
        templeName: {
          en: "Shri Chamunda Mata Temple, Chotila",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 22.41987,
          lng: 71.2101,
        },
        recommendedStay: "2–3 hours",
        notes:
          "Prominent hilltop shrine on NH-47 between Ahmedabad and Rajkot featuring a steep staircase climb; note that no one stays atop the hill after sunset aarti per local tradition.",
      },
      {
        templeId: "temple-ashapura-mata-matano-madh",
        templeSlug: "ashapura-mata-matano-madh",
        templeName: {
          en: "Ashapura Mata Temple, Mata no Madh",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 23.54,
          lng: 68.94,
        },
        recommendedStay: "Half day",
        notes:
          "Revered Kuldevi shrine of Kutch located 95 km northwest of Bhuj, featuring a self-manifested swayambhu murti and drawing lakhs of padayatris each Navratri.",
      },
    ],
    status: "published",
    isFeatured: true,
    stateSlug: "gujarat",
    totalDistanceKm: 865,
    estimatedDays: 5,
    suggestedDuration: "5–6 days",
    transportAdvice:
      "Best completed by hired car or SUV starting from Vadodara or Ahmedabad (nearest major airports and rail hubs) and ending at Bhuj for return flights or trains. At Pavagadh, use the Udan Khatola ropeway to avoid the steep climb; at Chotila, start early morning to climb the 600+ steps before midday heat. Expect heavy pilgrim crowds during Chaitra and Ashwin Navratri.",
  },
  {
    id: "route-north-central-gujarat-heritage-circuit",
    slug: "north-central-gujarat-heritage-circuit",
    title: {
      en: "North & Central Gujarat Heritage Circuit",
      te: "",
    },
    description:
      "A compact heritage and Vaishnava-Saura loop radiating from Gandhinagar and Ahmedabad, pairing the 11th-century Solanki architectural masterpiece of Modhera Sun Temple with Swaminarayan Akshardham, the ancient Gadadhar Vishnu shrine at Shamlaji, and the revered Krishna tirtha of Ranchhodraiji at Dakor.",
    theme: "Solanki Architecture & Vaishnava Heritage",
    geographicSpan: "Mehsana, Gandhinagar, Aravalli & Kheda, Gujarat",
    waypoints: [
      {
        templeId: "temple-sun-temple-modhera",
        templeSlug: "sun-temple-modhera",
        templeName: {
          en: "Sun Temple, Modhera",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 23.583806,
          lng: 72.132686,
        },
        recommendedStay: "2–3 hours",
        notes:
          "1026 CE Solanki-era temple on the Pushpavati River featuring the stepped Surya Kund, carved Sabha Mandapa, and Guda Mandapa; protected ASI monument with an on-site museum.",
      },
      {
        templeId: "temple-swaminarayan-akshardham-gandhinagar",
        templeSlug: "swaminarayan-akshardham-gandhinagar",
        templeName: {
          en: "Swaminarayan Akshardham, Gandhinagar",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 23.22917,
          lng: 72.67417,
        },
        recommendedStay: "Half day (closed Mondays)",
        notes:
          "Monumental pink-sandstone BAPS Swaminarayan complex in Sector 20, Gandhinagar, featuring exhibition halls, Sahajanand Van gardens, and the evening Sat-Chit-Anand Water Show.",
      },
      {
        templeId: "temple-shamlaji-vishnu-temple-aravalli",
        templeSlug: "shamlaji-vishnu-temple-aravalli",
        templeName: {
          en: "Shamlaji Vishnu Temple",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 23.68806,
          lng: 73.38694,
        },
        recommendedStay: "2 hours",
        notes:
          "Ancient white-sandstone Vishnu (Gadadhar) shrine along the Meshwo River in Aravalli district, celebrated for its sculptural friezes and the Kartik Purnima fair.",
      },
      {
        templeId: "temple-ranchhodraiji-temple-dakor",
        templeSlug: "ranchhodraiji-temple-dakor",
        templeName: {
          en: "Shree Ranchhodraiji Maharaj Temple, Dakor",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 22.754478,
          lng: 73.148853,
        },
        recommendedStay: "2–3 hours",
        notes:
          "Major Vaishnava tirtha beside Gomti Lake in Kheda district, enshrining Lord Krishna as Ranchhodrai; especially vibrant on Sharad Purnima and every full moon (Poonam).",
      },
    ],
    status: "published",
    isFeatured: false,
    stateSlug: "gujarat",
    totalDistanceKm: 320,
    estimatedDays: 3,
    suggestedDuration: "2–3 days",
    transportAdvice:
      "Base yourself in Ahmedabad or Gandhinagar, both connected by Sardar Vallabhbhai Patel International Airport and major rail lines. All four stops are linked by well-paved state highways and NH-48. Note that Swaminarayan Akshardham Gandhinagar is closed on Mondays and prohibits phones/cameras inside; plan Modhera for morning or late-afternoon golden light.",
  },
  {
    id: "route-saurashtra-coastal-pilgrimage-circuit",
    slug: "saurashtra-coastal-pilgrimage-circuit",
    title: {
      en: "Saurashtra Coastal Pilgrimage",
      te: "",
    },
    description:
      "A sacred Arabian Sea coastal yatra across Gujarat's Saurashtra peninsula linking two revered Jyotirlingas (Somnath and Nageshwar) with the principal Krishna and Sudama kshetras of Prabhas Patan, Porbandar, Dwarka, and Bet Dwarka.",
    theme: "Shaiva, Vaishnava & Jyotirlinga Coastal Pilgrimage",
    geographicSpan:
      "Gir Somnath, Porbandar & Devbhumi Dwarka districts, Gujarat",
    waypoints: [
      {
        templeId: "temple-somnath-temple-prabhas-patan",
        templeSlug: "somnath-temple-prabhas-patan",
        templeName: {
          en: "Somnath Jyotirlinga Temple",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 20.888,
          lng: 70.4012,
        },
        notes:
          "Stay in Somnath Trust guesthouses (Sagar Darshan, Lilavati, or Maheshwari Bhavan) or hotels in Prabhas Patan/Veraval; attend the evening aarti and light-and-sound show.",
      },
      {
        templeId: "temple-bhalka-tirtha-veraval",
        templeSlug: "bhalka-tirtha-veraval",
        templeName: {
          en: "Bhalka Tirth Temple",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 20.9102,
          lng: 70.3755,
        },
        notes:
          "Easy 15-minute morning visit from Somnath; marks the sacred site where Lord Krishna concluded his earthly leela.",
      },
      {
        templeId: "temple-sudama-temple-porbandar",
        templeSlug: "sudama-temple-porbandar",
        templeName: {
          en: "Sudama Temple, Porbandar",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 21.6417,
          lng: 69.6019,
        },
        notes:
          "Ideal midday halt en route to Dwarka or optional overnight stay in Porbandar; visit early to also see nearby Kirti Mandir.",
      },
      {
        templeId: "temple-dwarkadhish-temple-dwarka",
        templeSlug: "dwarkadhish-temple-dwarka",
        templeName: {
          en: "Dwarkadhish Temple (Jagat Mandir)",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 22.2376,
          lng: 68.9674,
        },
        notes:
          "Base yourself in Dwarka for 2 nights near Gomti Ghat or the temple corridor; plan around Mangala and Sandhya aarti timings.",
      },
      {
        templeId: "temple-rukmini-devi-temple-dwarka",
        templeSlug: "rukmini-devi-temple-dwarka",
        templeName: {
          en: "Rukmini Devi Temple",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 22.2577,
          lng: 68.9721,
        },
        notes:
          "Short auto or cab ride from Dwarkadhish Temple; pilgrims traditionally offer jal-daan here before completing their Dwarka yatra.",
      },
      {
        templeId: "temple-nageshwar-jyotirlinga-temple-dwarka",
        templeSlug: "nageshwar-jyotirlinga-temple-dwarka",
        templeName: {
          en: "Nageshwar Jyotirlinga Temple",
          te: "",
        },
        order: 6,
        coordinates: {
          lat: 22.3358,
          lng: 69.0869,
        },
        notes:
          "Visit in the morning on the Dwarka-Okha highway as part of a half-day excursion combined with Gopi Talav and Bet Dwarka.",
      },
      {
        templeId: "temple-shankh-narayan-temple-bet-dwarka-taluka",
        templeSlug: "shankh-narayan-temple-bet-dwarka-taluka",
        templeName: {
          en: "Bet Dwarka Temple",
          te: "",
        },
        order: 7,
        coordinates: {
          lat: 22.4447,
          lng: 69.1031,
        },
        notes:
          "Cross from Okha via Sudarshan Setu or ferry before midday temple closure (typically 1:00 PM to 5:00 PM) and return to Dwarka for the night.",
      },
    ],
    status: "published",
    isFeatured: true,
    stateSlug: "gujarat",
    totalDistanceKm: 281,
    estimatedDays: 4,
    suggestedDuration: "4 days",
    transportAdvice:
      "Start from Veraval Railway Station (VRL) or Diu/Rajkot airports and travel northwest along the scenic NH 51 coastal highway by private cab or GSRTC Volvo buses. Bet Dwarka is now directly reachable by road via the Sudarshan Setu cable-stayed bridge from Okha as well as traditional ferry boats. Return via Dwarka Railway Station (DWK) or Jamnagar Airport.",
  },
  {
    id: "route-haryana-mahabharata-vedic-tirtha-circuit",
    slug: "haryana-mahabharata-vedic-tirtha-circuit",
    title: {
      en: "Haryana Mahabharata & Vedic Tirtha Circuit",
      te: "",
    },
    description:
      "A central and southern Haryana pilgrimage loop tracing Pandava and Vedic-sage traditions beyond Kurukshetra—from the ancestral Pind Daan tank of Pandu-Pindara, Jayanti Devi, and Parashurama's Ramrai Tirtha in Jind, westward to Agroha Dham, and south to the Pandava Kuldevi shrine of Bhimeshwari Devi at Beri and Chyavana Rishi's hilltop ashram at Dhosi Hill.",
    theme: "Mahabharata, Shakti & Vedic Sages",
    geographicSpan:
      "Jind, Agroha (Hisar), Beri (Jhajjar), and Dhosi Hill (Narnaul, Mahendragarh, Haryana)",
    waypoints: [
      {
        templeId: "temple-pandu-pindara-tirtha-jind",
        templeSlug: "pandu-pindara-tirtha-jind",
        templeName: {
          en: "Pandu-Pindara Tirtha",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 29.2775,
          lng: 76.3867,
        },
        notes:
          "Sacred sarovar where the Pandavas waited for Somavati Amavasya to offer Pind Daan for their fallen kin; known as the Laghu Haridwar of Haryana.",
      },
      {
        templeId: "temple-jayanti-devi-temple-jind",
        templeSlug: "jayanti-devi-temple-jind",
        templeName: {
          en: "Jayanti Devi Mandir (Jind)",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 29.3167,
          lng: 76.315,
        },
        notes:
          "Founded by the Pandavas to invoke Goddess Jayanti (Victory) before the Kurukshetra war, giving Jind its ancient name Jayantapuri.",
      },
      {
        templeId: "temple-ramrai-parashurama-temple-jind",
        templeSlug: "ramrai-parashurama-temple-jind",
        templeName: {
          en: "Ramrai (Ramahrada) Tirtha",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 29.2981,
          lng: 76.2244,
        },
        notes:
          "Southwestern boundary tirtha of the 48 Kos Kurukshetra Parikrama associated with Bhagavan Parashurama, featuring Surya Kund and Sanehit tank.",
      },
      {
        templeId: "temple-agroha-dham-hisar",
        templeSlug: "agroha-dham-hisar",
        templeName: {
          en: "Agroha Dham (Mahalakshmi Temple)",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 29.3278,
          lng: 75.6272,
        },
        notes:
          "Grand temple complex dedicated to Goddess Mahalakshmi, Saraswati, and Maharaja Agrasen; clean dharamshala accommodation available on-site.",
      },
      {
        templeId: "temple-bhimeshwari-devi-temple-jhajjar",
        templeSlug: "bhimeshwari-devi-temple-jhajjar",
        templeName: {
          en: "Mata Bhimeshwari Devi Mandir (Beri)",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 28.7039,
          lng: 76.5789,
        },
        notes:
          "Revered Shakti shrine where Bhima is said to have installed the Kuldevi idol brought from Hinglaj; features inner and outer sanctums.",
      },
      {
        templeId: "temple-chyavan-rishi-mandir-dhosi-hill-mahendragarh",
        templeSlug: "chyavan-rishi-mandir-dhosi-hill-mahendragarh",
        templeName: {
          en: "Dhosi Hill (Chyavan Rishi Ashram & Shiv Kund)",
          te: "",
        },
        order: 6,
        coordinates: {
          lat: 28.0628,
          lng: 76.0322,
        },
        notes:
          "Extinct Aravalli volcanic hill near Narnaul revered as the tapasya sthal of Vedic sage Chyavana and birthplace of Chyawanprash; climb early morning.",
      },
    ],
    status: "published",
    isFeatured: false,
    stateSlug: "haryana",
    totalDistanceKm: 304,
    estimatedDays: 3,
    suggestedDuration: "3 days",
    transportAdvice:
      "Best completed by private car along NH-352, NH-9, and NH-148B. Plan overnight halts in Jind or Hisar on Day 1 and Rohtak/Jhajjar or Narnaul on Day 2; Dhosi Hill involves a steep stone stairway climb of roughly 450 steps.",
  },
  {
    id: "route-haryana-shivalik-shakti-saraswati-circuit",
    slug: "haryana-shivalik-shakti-saraswati-circuit",
    title: {
      en: "Haryana Shivalik Shakti & Saraswati Heritage Circuit",
      te: "",
    },
    description:
      "A scenic foothills pilgrimage across northern Haryana's Shivalik belt from Panchkula to Yamunanagar, connecting the famed Shakti shrines of Mata Mansa Devi and Chandi Mandir, the medieval temple ruins of Bhima Devi at Pinjore, the sacred Saraswati river origin site at Adi Badri, the ancient tri-kund tirtha of Kapal Mochan, and Panchmukhi Hanuman Mandir.",
    theme: "Shakti, Saraswati & Foothills Heritage",
    geographicSpan:
      "Panchkula, Pinjore, Adi Badri, Bilaspur, and Chhachhrauli (Panchkula & Yamunanagar districts, Haryana)",
    waypoints: [
      {
        templeId: "temple-mata-mansa-devi-panchkula",
        templeSlug: "mata-mansa-devi-panchkula",
        templeName: {
          en: "Sri Mata Mansa Devi Mandir",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 30.7204,
          lng: 76.8594,
        },
        notes:
          "Major North Indian Shakti shrine in the Shivalik foothills of Panchkula; stay in Panchkula or Chandigarh.",
      },
      {
        templeId: "temple-chandi-mata-temple-panchkula",
        templeSlug: "chandi-mata-temple-panchkula",
        templeName: {
          en: "Chandi Mandir",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 30.7248,
          lng: 76.8931,
        },
        notes:
          "Ancient shrine of Goddess Chandi from which the city of Chandigarh takes its name; quick stop on the Panchkula–Pinjore road.",
      },
      {
        templeId: "temple-bhima-devi-temple-complex-panchkula",
        templeSlug: "bhima-devi-temple-complex-panchkula",
        templeName: {
          en: "Bhima Devi Temple Complex (Pinjore)",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 30.7997,
          lng: 76.915,
        },
        notes:
          "8th–11th century Gurjara-Pratihara temple site known as the Khajuraho of North India, with an open-air archaeological sculpture museum.",
      },
      {
        templeId: "temple-adi-badri-narayan-temple-bilaspur-yamunanagar",
        templeSlug: "adi-badri-narayan-temple-bilaspur-yamunanagar",
        templeName: {
          en: "Adi Badri Narayan & Mantra Devi Temple",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 30.4278,
          lng: 77.3164,
        },
        notes:
          "Traditional emergence point of the sacred Saraswati River on the Somb stream, with Narayana, Kedar Nath, and hilltop Mantra Devi shrines.",
      },
      {
        templeId: "temple-kapal-mochan-yamunanagar",
        templeSlug: "kapal-mochan-yamunanagar",
        templeName: {
          en: "Kapal Mochan Tirtha (Gopal Mochan & Rin Mochan)",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 30.3125,
          lng: 77.3119,
        },
        notes:
          "Ancient Puranic tirtha near Bilaspur revered by Hindus and Sikhs alike, where Lord Shiva and later the Pandavas bathed after battle.",
      },
      {
        templeId: "temple-panchmukhi-hanuman-mandir-yamunanagar",
        templeSlug: "panchmukhi-hanuman-mandir-yamunanagar",
        templeName: {
          en: "Panchmukhi Hanuman Mandir (Basatianwala)",
          te: "",
        },
        order: 6,
        coordinates: {
          lat: 30.2647,
          lng: 77.3592,
        },
        notes:
          "Popular five-faced Hanuman shrine near Chhachhrauli; overnight stay available in Yamunanagar/Jagadhri.",
      },
    ],
    status: "published",
    isFeatured: false,
    stateSlug: "haryana",
    totalDistanceKm: 103,
    estimatedDays: 2,
    suggestedDuration: "2 days",
    transportAdvice:
      "Start from Chandigarh/Panchkula (well connected by air, rail, and NH-5/NH-7). A private car is recommended for the Shivalik foothills stretch via Naraingarh and Bilaspur to Adi Badri and Kapal Mochan.",
  },
  {
    id: "route-kurukshetra-48-kos-mahabharata-circuit",
    slug: "kurukshetra-48-kos-mahabharata-circuit",
    title: {
      en: "Kurukshetra Mahabharata 48 Kos Parikrama Circuit",
      te: "",
    },
    description:
      "A foundational Mahabharata and Vedic pilgrimage circuit across the sacred 48 Kos Kurukshetra Bhoomi in Haryana, linking the solar-eclipse bathing tank of Brahma Sarovar, the ancient Shaiva shrine of Sthaneshwar Mahadev, the Shakti Peetha of Devi Koop Bhadrakali, the Bhagavad Gita discourse site at Jyotisar, the ancestral Saraswati tirtha of Pehowa (Prithudak), and Abhimanyu's battlefield fort at Amin.",
    theme: "Mahabharata & Vedic Tirtha",
    geographicSpan:
      "Kurukshetra, Thanesar, Jyotisar, Pehowa, and Amin (Kurukshetra district, Haryana)",
    waypoints: [
      {
        templeId: "temple-brahma-sarovar-tirtha-kurukshetra",
        templeSlug: "brahma-sarovar-tirtha-kurukshetra",
        templeName: {
          en: "Brahma Sarovar & Sarveshwar Mahadev Temple",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 29.9695,
          lng: 76.8261,
        },
        notes:
          "Base in Kurukshetra near Brahma Sarovar; attend the evening Maha Aarti along the illuminated ghats.",
      },
      {
        templeId: "temple-sthaneshwar-mahadev-kurukshetra",
        templeSlug: "sthaneshwar-mahadev-kurukshetra",
        templeName: {
          en: "Sthaneshwar Mahadev Temple",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 29.9794,
          lng: 76.8172,
        },
        notes:
          "Ancient Thanesar shrine where the Pandavas prayed to Lord Shiva for victory before the Mahabharata war; easy morning visit from Brahma Sarovar.",
      },
      {
        templeId: "temple-bhadrakali-shakti-peetha-kurukshetra",
        templeSlug: "bhadrakali-shakti-peetha-kurukshetra",
        templeName: {
          en: "Sri Devi Koop Bhadrakali Shakti Peeth",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 29.9756,
          lng: 76.8336,
        },
        notes:
          "One of the 51 Shakti Peethas where Devi Sati's right ankle fell; devotees traditionally offer terracotta horses here.",
      },
      {
        templeId: "temple-jyotisar-krishna-arjuna-shrine-kurukshetra",
        templeSlug: "jyotisar-krishna-arjuna-shrine-kurukshetra",
        templeName: {
          en: "Jyotisar Gita Upadesh Sthal",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 29.9633,
          lng: 76.7689,
        },
        notes:
          "Sacred banyan tree and marble chariot marking where Sri Krishna delivered the Bhagavad Gita to Arjuna; stay for the evening light-and-sound show.",
      },
      {
        templeId: "temple-prithudaka-saraswati-tirtha-pehowa-kurukshetra",
        templeSlug: "prithudaka-saraswati-tirtha-pehowa-kurukshetra",
        templeName: {
          en: "Pehowa Prithudak (Saraswati) Tirtha",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 29.9806,
          lng: 76.5833,
        },
        notes:
          "Revered Vedic tirtha on the ancient Saraswati channel, famous for Pind Daan, Saraswati Mata Temple, and Kartikeya Temple.",
      },
      {
        templeId: "temple-aditi-kund-surya-mandir-amin-kurukshetra",
        templeSlug: "aditi-kund-surya-mandir-amin-kurukshetra",
        templeName: {
          en: "Amin (Abhimanyupur) Aditi Kund & Surya Kund",
          te: "",
        },
        order: 6,
        coordinates: {
          lat: 29.8825,
          lng: 76.8542,
        },
        notes:
          "Historic mound associated with Abhimanyu's Chakravyuha stand and Mata Aditi's tapasya; return to Kurukshetra city for overnight stay.",
      },
    ],
    status: "published",
    isFeatured: false,
    stateSlug: "haryana",
    totalDistanceKm: 61,
    estimatedDays: 2,
    suggestedDuration: "2 days",
    transportAdvice:
      "Kurukshetra Junction (KKDE) sits on the Delhi–Ambala mainline and NH-44 (160 km north of Delhi). Hire a local taxi or e-rickshaw for Thanesar shrines, and a car for the Jyotisar–Pehowa–Amin loop.",
  },
  {
    id: "route-chamba-bharmour-chaurasi-manimahesh-circuit",
    slug: "chamba-bharmour-chaurasi-manimahesh-circuit",
    title: {
      en: "Chamba-Bharmour Chaurasi & Manimahesh Sacred Circuit",
      te: "",
    },
    description:
      "A deeply storied Shaiva-Shakti pilgrimage ascending the Ravi and Budhil valleys from historic Chamba town to ancient Brahmapura (Bharmour) and the sacred glacial tarn of Manimahesh Kailash. Encompassing 7th-to-10th century Shikhara stone temples, exquisite Pahari wood carvings at Chhatrari, the 84-shrine Chaurasi ensemble, and Bharmani Mata, this trail preserves one of the Himalayas' oldest living temple traditions.",
    theme: "Ancient Shikhara Heritage & Himalayan Shaiva-Shakti Pilgrimage",
    geographicSpan:
      "Ravi & Budhil River Valleys — Chamba, Chhatrari, Bharmour, and Manimahesh",
    waypoints: [
      {
        templeId: "temple-lakshmi-narayan-temple-chamba",
        templeSlug: "lakshmi-narayan-temple-chamba",
        templeName: {
          en: "Lakshmi Narayan Temple Complex, Chamba",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 32.5567,
          lng: 76.1258,
        },
        notes:
          "Overnight in Chamba town; explore all six 10th-century Shikhara shrines dedicated to Vishnu and Shiva in the main courtyard.",
      },
      {
        templeId: "temple-chamunda-devi-temple-chamba",
        templeSlug: "chamunda-devi-temple-chamba",
        templeName: {
          en: "Chamunda Devi Temple, Chamba",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 32.5632,
          lng: 76.1324,
        },
        notes:
          "Short drive or steep 400-step climb above Chamba town for panoramic valley views and carved Pahari wooden ceilings.",
      },
      {
        templeId: "temple-shakti-devi-temple-chhatrari-chamba",
        templeSlug: "shakti-devi-temple-chhatrari-chamba",
        templeName: {
          en: "Shakti Devi Temple, Chhatrari",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 32.4447,
          lng: 76.3736,
        },
        notes:
          "Detour off the Chamba-Bharmour highway to see Master Gugga's 7th-century ashtadhatu idol and historic Pahari murals.",
      },
      {
        templeId: "temple-chaurasi-temple-complex-bharmour",
        templeSlug: "chaurasi-temple-complex-bharmour",
        templeName: {
          en: "Chaurasi Temple Complex, Bharmour",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 32.4426,
          lng: 76.5335,
        },
        notes:
          "Stay in Bharmour (2,195 m) to acclimatize; visit Manimahesh, Lakshana Devi, Narasimha, and Dharmeshwar Mahadev shrines.",
      },
      {
        templeId: "temple-bharmani-mata-temple-bharmour-chamba",
        templeSlug: "bharmani-mata-temple-bharmour-chamba",
        templeName: {
          en: "Bharmani Mata Temple, Bharmour",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 32.4563,
          lng: 76.5442,
        },
        notes:
          "Located 4 km uphill from Bharmour; tradition holds that a holy dip and darshan here are essential before proceeding to Manimahesh.",
      },
      {
        templeId: "temple-manimahesh-kailash-chamba",
        templeSlug: "manimahesh-kailash-chamba",
        templeName: {
          en: "Manimahesh Lake (Dal Lake) via Hadsar",
          te: "",
        },
        order: 6,
        coordinates: {
          lat: 32.3958,
          lng: 76.6478,
        },
        notes:
          "Drive 13 km from Bharmour to Hadsar, then trek 13 km via Dhancho and Gauri Kund to the sacred alpine lake at 4,080 m; allow 2 days round-trip.",
      },
    ],
    status: "published",
    isFeatured: false,
    stateSlug: "himachal-pradesh",
    totalDistanceKm: 112,
    estimatedDays: 5,
    suggestedDuration: "5 days",
    transportAdvice:
      "Reach Chamba via Pathankot railway station (120 km) or Gaggal airport (170 km). Local taxis and HRTC buses connect Chamba to Chhatrari, Bharmour, and Hadsar. Beyond Hadsar, Manimahesh Lake (4,080 m) requires a steep 13 km mountain trek on foot (or seasonal helicopter shuttle from Bharmour during the official yatra).",
  },
  {
    id: "route-himachal-navdevi-shakti-peetha-circuit",
    slug: "himachal-navdevi-shakti-peetha-circuit",
    title: {
      en: "Himachal Navdevi Shakti Peetha Circuit",
      te: "",
    },
    description:
      "A revered Shakti pilgrimage across the Shivalik foothills and Kangra Valley of Himachal Pradesh, linking five major Devi shrines and the Tantric Mahavidya seat of Baglamukhi at Bankhandi. Devotees traditionally begin at hilltop Naina Devi and travel northwest through Chintpurni and the eternal flames of Jwalamukhi before concluding at Brajeshwari Devi and Chamunda Devi beneath the Dhauladhar range.",
    theme: "Shakti Peetha & Devi Pilgrimage",
    geographicSpan: "Bilaspur, Una & Kangra Valleys, Himachal Pradesh",
    waypoints: [
      {
        templeId: "temple-naina-devi-temple-bilaspur",
        templeSlug: "naina-devi-temple-bilaspur",
        templeName: {
          en: "Shri Naina Devi Temple",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 31.306,
          lng: 76.5364,
        },
        recommendedStay: "2-3 hours",
        notes:
          "Hilltop Shakti Peetha overlooking Gobind Sagar reservoir; accessible via cable car or stepped footpath from the base.",
      },
      {
        templeId: "temple-chintpurni-temple-una",
        templeSlug: "chintpurni-temple-una",
        templeName: {
          en: "Mata Chintpurni Temple",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 31.8086,
          lng: 76.1029,
        },
        recommendedStay: "2-3 hours",
        notes:
          "About 110 km northwest of Naina Devi via Una and Amb; sacred Chhinnamastika Shakti Peetha in Una district.",
      },
      {
        templeId: "temple-jwalamukhi-temple-kangra",
        templeSlug: "jwalamukhi-temple-kangra",
        templeName: {
          en: "Jwalamukhi Temple",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 31.8752,
          lng: 76.3243,
        },
        recommendedStay: "2-3 hours (overnight option)",
        notes:
          "About 32 km northeast of Chintpurni via Bharwain; worshipped as eternal natural blue flames emerging from rock fissures.",
      },
      {
        templeId: "temple-bagalamukhi-temple-bankhandi-kangra",
        templeSlug: "bagalamukhi-temple-bankhandi-kangra",
        templeName: {
          en: "Bagalamukhi Temple, Bankhandi",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 31.968,
          lng: 76.207,
        },
        recommendedStay: "1-2 hours",
        notes:
          "About 25 km northwest on NH 503 between Dehra and Kangra; famed Mahavidya shrine where yellow offerings are traditional.",
      },
      {
        templeId: "temple-brajeshwari-devi-temple-kangra",
        templeSlug: "brajeshwari-devi-temple-kangra",
        templeName: {
          en: "Brajeshwari Devi Temple",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 32.1018,
          lng: 76.2699,
        },
        recommendedStay: "2 hours (overnight in Kangra/Dharamshala)",
        notes:
          "About 26 km north in Kangra town; ancient Shakti Peetha rebuilt after the 1905 earthquake, close to Kangra Fort.",
      },
      {
        templeId: "temple-chamunda-devi-temple-kangra",
        templeSlug: "chamunda-devi-temple-kangra",
        templeName: {
          en: "Shri Chamunda Devi Temple",
          te: "",
        },
        order: 6,
        coordinates: {
          lat: 32.1483,
          lng: 76.4192,
        },
        recommendedStay: "2 hours",
        notes:
          "About 25 km east along the Baner River near Dharamshala; dramatic Dhauladhar backdrop and sacred kund.",
      },
    ],
    status: "published",
    isFeatured: true,
    stateSlug: "himachal-pradesh",
    totalDistanceKm: 220,
    estimatedDays: 3,
    suggestedDuration: "3-4 days",
    transportAdvice:
      "Start from Chandigarh (105 km to Naina Devi) or Una Himachal railway station (50 km to Chintpurni). Kangra Airport (DHM) at Gaggal is 13 km from Brajeshwari Devi and 28 km from Chamunda Devi. Travel by private cab or HRTC buses along NH 503 and NH 154; a ropeway operates at Naina Devi. Expect heavy pilgrimage crowds during Chaitra and Sharad Navaratri.",
  },
  {
    id: "route-kullu-mandi-dev-bhoomi-temple-circuit",
    slug: "kullu-mandi-dev-bhoomi-temple-circuit",
    title: {
      en: "Kullu-Mandi Dev Bhoomi Ancient Temple Circuit",
      te: "",
    },
    description:
      "An atmospheric journey through the Valley of the Gods, linking Mandi—known as Chhoti Kashi for its historic stone Shikhara shrines—with the cedar-framed pagoda temples of Kullu and Manali. Highlights include the 16th-century Bhootnath shrine, alpine Prashar Rishi Lake, lightning-blessed Bijli Mahadev, Lord Raghunath of Kullu Dussehra, and the towering wooden pagoda of Hadimba Devi.",
    theme: "Himalayan Shaiva, Vaishnava & Pahari Wood Architecture",
    geographicSpan:
      "Mandi, Prashar Ridge, Kullu Valley, and Manali along the Beas River",
    waypoints: [
      {
        templeId: "temple-bhootnath-temple-mandi",
        templeSlug: "bhootnath-temple-mandi",
        templeName: {
          en: "Bhootnath Temple, Mandi",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 31.7096,
          lng: 76.9318,
        },
        notes:
          "Base in Mandi town (Chhoti Kashi); explore the historic marketplace and attend morning abhishekam.",
      },
      {
        templeId: "temple-triloknath-temple-mandi",
        templeSlug: "triloknath-temple-mandi",
        templeName: {
          en: "Triloknath Temple, Mandi",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 31.7145,
          lng: 76.9333,
        },
        notes:
          "Located across the Victoria Bridge on the Beas bank; easily covered on foot from Bhootnath Temple.",
      },
      {
        templeId: "temple-prashar-rishi-temple-mandi",
        templeSlug: "prashar-rishi-temple-mandi",
        templeName: {
          en: "Prashar Rishi Temple",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 31.7544,
          lng: 77.1011,
        },
        notes:
          "Visit the 14th-century three-tiered pagoda beside the sacred floating-island lake; stay in PWD/Forest rest houses or return to Mandi/Bajaura.",
      },
      {
        templeId: "temple-bijli-mahadev-temple-kullu",
        templeSlug: "bijli-mahadev-temple-kullu",
        templeName: {
          en: "Bijli Mahadev Temple",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 31.9332,
          lng: 77.1753,
        },
        notes:
          "Drive from Kullu to Chansari village and trek 3 km through deodar forests to the 2,460 m summit shrine; overnight in Kullu.",
      },
      {
        templeId: "temple-raghunath-temple-kullu",
        templeSlug: "raghunath-temple-kullu",
        templeName: {
          en: "Raghunath Temple, Sultanpur (Kullu)",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 31.9579,
          lng: 77.1095,
        },
        notes:
          "Morning darshan of Kullu's presiding deity, brought from Ayodhya in the 17th century, before driving up the Beas valley to Manali.",
      },
      {
        templeId: "temple-hidimba-devi-temple-dhungri-manali-kullu",
        templeSlug: "hidimba-devi-temple-dhungri-manali-kullu",
        templeName: {
          en: "Hadimba Devi Temple (Dhungri), Manali",
          te: "",
        },
        order: 6,
        coordinates: {
          lat: 32.2484,
          lng: 77.1809,
        },
        notes:
          "Overnight in Manali; visit early morning to admire the 1553 CE carved cedar pagoda in Dhungri Van Vihar before crowds arrive.",
      },
      {
        templeId: "temple-vashisht-temple-manali",
        templeSlug: "vashisht-temple-manali",
        templeName: {
          en: "Vashisht Rishi Temple & Hot Springs, Manali",
          te: "",
        },
        order: 7,
        coordinates: {
          lat: 32.2654,
          lng: 77.1878,
        },
        notes:
          "Conclude with a dip in the natural sulfur hot-water kunds and darshan of Sage Vashisht and Lord Rama.",
      },
    ],
    status: "published",
    isFeatured: false,
    stateSlug: "himachal-pradesh",
    totalDistanceKm: 203,
    estimatedDays: 5,
    suggestedDuration: "5 days",
    transportAdvice:
      "Fly into Bhuntar (Kullu-Manali) airport or drive north via the Kiratpur-Manali four-lane highway (NH-3). A high-clearance vehicle is advisable for the steep mountain road up to Prashar Lake and the trailhead for Bijli Mahadev (which involves a 3 km uphill walk).",
  },
  {
    id: "route-shimla-kinnaur-bhimakali-hatkoti-circuit",
    slug: "shimla-kinnaur-bhimakali-hatkoti-circuit",
    title: {
      en: "Shimla, Pabbar Valley & Kinnaur Shakti-Hanuman Circuit",
      te: "",
    },
    description:
      "A scenic high-altitude pilgrimage tracing the historic Hindustan-Tibet and Pabbar Valley routes from Shimla's sacred hilltops to the timber-and-stone Kath-Kuni marvels of Bushahr and Kinnaur. Pilgrims begin at Sankat Mochan, Tara Devi, and Jakhoo Hanuman in Shimla before crossing pine ridges to Hatkoti's ancient Hateshwari Mata, the towering Bhimakali Shakti Peetha at Sarahan, and Chandika Devi overlooking the Kinner Kailash massif.",
    theme: "Kath-Kuni Hill Shrines, Shakti Peetha & Sutlej-Pabbar Heritage",
    geographicSpan:
      "Shimla Ridge, Jubbal-Hatkoti (Pabbar Valley), Sarahan, and Kalpa (Kinnaur)",
    waypoints: [
      {
        templeId: "temple-sankat-mochan-temple-shimla",
        templeSlug: "sankat-mochan-temple-shimla",
        templeName: {
          en: "Sankat Mochan Temple, Shimla",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 31.0933,
          lng: 77.1436,
        },
        notes:
          "Begin just outside Shimla on NH-5 at the serene Hanuman complex established by Baba Neeb Karori Ji.",
      },
      {
        templeId: "temple-tara-devi-temple-shimla",
        templeSlug: "tara-devi-temple-shimla",
        templeName: {
          en: "Tara Devi Temple, Shimla",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 31.0731,
          lng: 77.1319,
        },
        notes:
          "Drive up through oak and rhododendron forests to the 250-year-old Shakti shrine atop Tara Parvat.",
      },
      {
        templeId: "temple-jakhoo-hanuman-temple-shimla",
        templeSlug: "jakhoo-hanuman-temple-shimla",
        templeName: {
          en: "Jakhoo Hanuman Temple, Shimla",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 31.1008,
          lng: 77.1844,
        },
        notes:
          "Take the Jakhoo Ropeway from The Ridge or walk up to Shimla's highest peak (2,455 m); overnight in Shimla.",
      },
      {
        templeId: "temple-hatkoti-hateshwari-mata-temple-shimla",
        templeSlug: "hatkoti-hateshwari-mata-temple-shimla",
        templeName: {
          en: "Maa Hateshwari Temple, Hatkoti",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 31.1322,
          lng: 77.7447,
        },
        notes:
          "Cross Kharapathar into the Pabbar Valley to visit the 8th-century stone temple complex of Mahishasuramardini; overnight at Hatkoti or Rohru.",
      },
      {
        templeId: "temple-bhimakali-temple-sarahan",
        templeSlug: "bhimakali-temple-sarahan",
        templeName: {
          en: "Shri Bhimakali Temple, Sarahan",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 31.5112,
          lng: 77.7955,
        },
        notes:
          "Travel via Sungri and Rampur to Sarahan (2,165 m); stay at the temple trust guesthouse or HPTDC Shrikhand and attend evening aarti.",
      },
      {
        templeId: "temple-chandika-devi-temple-kothi-kinnaur",
        templeSlug: "chandika-devi-temple-kothi-kinnaur",
        templeName: {
          en: "Chandika Devi Temple, Kothi (Kalpa, Kinnaur)",
          te: "",
        },
        order: 6,
        coordinates: {
          lat: 31.5293,
          lng: 78.2571,
        },
        notes:
          "Drive up the Sutlej gorge to Reckong Peo and Kothi village; conclude with darshan of the intricately carved Kinnauri Shakti temple facing Kinner Kailash.",
      },
    ],
    status: "published",
    isFeatured: false,
    stateSlug: "himachal-pradesh",
    totalDistanceKm: 316,
    estimatedDays: 5,
    suggestedDuration: "5 days",
    transportAdvice:
      "Start from Shimla (accessible via Kalka-Shimla heritage railway or Chandigarh). Hire a local hill driver for the winding mountain roads through Kharapathar, Sungri Pass, Rampur Bushahr, Jeori, and NH-5 into Kinnaur; check road status during monsoon and winter.",
  },
  {
    id: "route-shimla-kullu-chamba-himalayan-shrine-circuit",
    slug: "shimla-kullu-chamba-himalayan-shrine-circuit",
    title: {
      en: "Shimla, Kullu & Chamba Himalayan Shrine Circuit",
      te: "",
    },
    description:
      "A grand cross-Himalayan temple circuit showcasing Himachal Pradesh's finest Pahari wooden pagoda, Kath-Kuni timber-stone, and classical stone Shikhara traditions. Starting atop Shimla's Jakhu Hill, the route winds east to Sarahan's Bhimakali Temple, crosses into the Kullu Valley for Bijli Mahadev and Manali's Hidimba Devi, and concludes at Chamba's 10th-century Lakshmi Narayan complex.",
    theme: "Himalayan Heritage & Pahari Architecture",
    geographicSpan:
      "Shimla, Rampur-Sarahan, Kullu Valley & Chamba, Himachal Pradesh",
    waypoints: [
      {
        templeId: "temple-jakhoo-hanuman-temple-shimla",
        templeSlug: "jakhoo-hanuman-temple-shimla",
        templeName: {
          en: "Jakhoo Hanuman Temple",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 31.1012,
          lng: 77.1818,
        },
        recommendedStay: "2 hours (overnight in Shimla)",
        notes:
          "Perched on Shimla's highest peak (2,455 m) with a 108-foot Hanuman statue; reachable via Jakhu Ropeway from The Ridge.",
      },
      {
        templeId: "temple-bhimakali-temple-sarahan",
        templeSlug: "bhimakali-temple-sarahan",
        templeName: {
          en: "Bhimakali Temple",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 31.51,
          lng: 77.795,
        },
        recommendedStay: "Half day (overnight in Sarahan)",
        notes:
          "About 165 km northeast of Shimla via Narkanda and Rampur Bushahr; former Bushahr royal shrine exemplifying Kath-Kuni architecture.",
      },
      {
        templeId: "temple-bijli-mahadev-temple-kullu",
        templeSlug: "bijli-mahadev-temple-kullu",
        templeName: {
          en: "Bijli Mahadev Temple",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 31.9234,
          lng: 77.1503,
        },
        recommendedStay: "Half day (overnight in Kullu)",
        notes:
          "About 225 km northwest via Jalori Pass (seasonal) or Mandi-Kullu; requires a scenic 3 km uphill trek from Chansari roadhead.",
      },
      {
        templeId: "temple-hidimba-devi-temple-manali",
        templeSlug: "hidimba-devi-temple-manali",
        templeName: {
          en: "Hidimba Devi Temple",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 32.2423,
          lng: 77.1874,
        },
        recommendedStay: "2 hours (overnight in Manali)",
        notes:
          "About 55 km north of Kullu amid deodar groves at Dhungri, Manali; 1553 CE four-tiered timber pagoda built by Raja Bahadur Singh.",
      },
      {
        templeId: "temple-lakshmi-narayan-temple-chamba",
        templeSlug: "lakshmi-narayan-temple-chamba",
        templeName: {
          en: "Lakshmi Narayan Temple",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 32.5574,
          lng: 76.1245,
        },
        recommendedStay: "2-3 hours (overnight in Chamba)",
        notes:
          "About 320 km west via Mandi, Palampur, and Banikhet; 10th-century group of six stone Shikhara shrines dedicated to Vishnu and Shiva.",
      },
    ],
    status: "published",
    isFeatured: false,
    stateSlug: "himachal-pradesh",
    totalDistanceKm: 765,
    estimatedDays: 7,
    suggestedDuration: "6-8 days",
    transportAdvice:
      "Fly into Shimla (SLV), Kullu-Manali (KUU), or Chandigarh, and exit via Pathankot railway station (120 km from Chamba) or Kangra Airport. Mountain highways (NH 5, NH 3, NH 154A) are best covered by private SUV or HRTC deluxe buses. Ideal season is April-June and September-November; avoid peak monsoon landslides (July-August) and winter snow closures near Sarahan and Jalori Pass.",
  },
  {
    id: "route-jammu-chhota-kashi-kathua-shakti-circuit",
    slug: "jammu-chhota-kashi-kathua-shakti-circuit",
    title: {
      en: "Jammu Chhota Kashi & Kathua Shakti Circuit",
      te: "",
    },
    description:
      "An off-the-beaten-path pilgrimage through the sacred Devika river shrines of Purmandal and Utterbehni (known as Chhota Kashi), Samba's Chichi Mata, the medieval Babor temple group, and the revered Shivalik Devi shrines of Bala Sundari and Sukrala Mata in Billawar.",
    theme: "Devika River Shaiva & Shivalik Shakti Pilgrimage",
    geographicSpan:
      "Samba, Udhampur (Manwal) & Kathua (Billawar) Districts, Jammu & Kashmir",
    waypoints: [
      {
        templeId: "temple-purmandal-temple-complex-samba",
        templeSlug: "purmandal-temple-complex-samba",
        templeName: {
          en: "Purmandal (Umapati Mahadev / Chhota Kashi)",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 32.6947,
          lng: 75.0592,
        },
        notes:
          "Morning drive from Jammu to the subterranean Devika riverbanks lined with naturally formed Shiva lingams and Dogra-period frescoed shrines.",
      },
      {
        templeId: "temple-utterbehni-devika-temples-samba",
        templeSlug: "utterbehni-devika-temples-samba",
        templeName: {
          en: "Utterbehni Temples, Samba",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 32.6581,
          lng: 75.0603,
        },
        notes:
          "Visit the companion Chhota Kashi complex where the Devika flows northward, featuring ancient Gadadhar and Shiva shrines.",
      },
      {
        templeId: "temple-chichi-mata-temple-samba",
        templeSlug: "chichi-mata-temple-samba",
        templeName: {
          en: "Chichi Mata Temple, Samba",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 32.5612,
          lng: 75.0865,
        },
        notes:
          "Stop along NH-44 near Samba for darshan at this revered Shakti shrine dedicated to Goddess Durga, especially vibrant during Navaratri.",
      },
      {
        templeId: "temple-babor-temples-manwal",
        templeSlug: "babor-temples-manwal",
        templeName: {
          en: "Babor Temples, Manwal",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 32.7426,
          lng: 75.2392,
        },
        notes:
          "Explore the 10th-11th century carved stone Shiva and Devi temple group at ancient Babhapura before continuing east along the Dhar road.",
      },
      {
        templeId: "temple-shiv-temple-billawar-kathua",
        templeSlug: "shiv-temple-billawar-kathua",
        templeName: {
          en: "Mata Bala Sundari Temple, Billawar",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 32.6152,
          lng: 75.6058,
        },
        notes:
          "Stay in Billawar; ascend to the hillside shrine of Goddess Bala Sundari, a major Shakti pilgrimage center of Kathua district.",
      },
      {
        templeId: "temple-sukrala-mata-temple-billawar",
        templeSlug: "sukrala-mata-temple-billawar",
        templeName: {
          en: "Sukrala Mata Temple, Billawar",
          te: "",
        },
        order: 6,
        coordinates: {
          lat: 32.6194,
          lng: 75.6897,
        },
        notes:
          "Conclude at the hilltop shrine of Goddess Mal Devi (reincarnation of Sharda Devi) set amid pine-clad hills overlooking the Ujh valley.",
      },
    ],
    status: "published",
    isFeatured: false,
    stateSlug: "jammu-and-kashmir",
    totalDistanceKm: 134,
    estimatedDays: 3,
    suggestedDuration: "3 days",
    transportAdvice:
      "Start from Jammu city by hired taxi or private car. Roads between Purmandal, Samba, Manwal, and Billawar wind through scenic Shivalik foothills; daytime driving is recommended.",
  },
  {
    id: "route-jammu-kashmir-sacred-pilgrimage-circuit",
    slug: "jammu-kashmir-sacred-pilgrimage-circuit",
    title: {
      en: "Jammu & Kashmir Sacred Pilgrimage Circuit",
      te: "",
    },
    description:
      "The iconic pilgrimage corridor spanning the Jammu plains, the Trikuta Hills, and the Kashmir Valley. Beginning at Jammu's royal Raghunath Temple and the cave shrine of Mata Vaishno Devi above Katra, the journey crosses the Pir Panjal into Srinagar's hilltop Shankaracharya Temple, the sacred spring of Mata Kheer Bhawani, and the high-altitude ice Shivlinga at Amarnath Cave.",
    theme: "Shakti, Shaiva & Vaishnava Himalayan Pilgrimage",
    geographicSpan:
      "Jammu, Katra (Reasi), Srinagar, Ganderbal & Pahalgam/Anantnag, Jammu & Kashmir",
    waypoints: [
      {
        templeId: "temple-raghunath-temple-jammu",
        templeSlug: "raghunath-temple-jammu",
        templeName: {
          en: "Raghunath Temple",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 32.7304,
          lng: 74.8623,
        },
        recommendedStay: "1-2 hours",
        notes:
          "19th-century Dogra royal temple complex in Jammu city housing seven shrines dedicated to Lord Rama and Vishnu.",
      },
      {
        templeId: "temple-vaishno-devi-katra-reasi",
        templeSlug: "vaishno-devi-katra-reasi",
        templeName: {
          en: "Shri Mata Vaishno Devi Temple",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 33.0299,
          lng: 74.9482,
        },
        recommendedStay: "1-2 days (including Katra trek)",
        notes:
          "About 45 km north of Jammu to Katra base camp, followed by a 13 km uphill trek (or helicopter to Sanjichhat) to the Trikuta cave shrine.",
      },
      {
        templeId: "temple-shankaracharya-temple-srinagar",
        templeSlug: "shankaracharya-temple-srinagar",
        templeName: {
          en: "Shankaracharya Temple (Jyeshteshwara)",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 34.0789,
          lng: 74.8436,
        },
        recommendedStay: "2 hours (overnight in Srinagar)",
        notes:
          "About 230 km north of Katra via NH 44; ancient stone Shiva shrine atop Gopadri Hill overlooking Dal Lake and Srinagar.",
      },
      {
        templeId: "temple-kheer-bhawani-tullamulla-ganderbal",
        templeSlug: "kheer-bhawani-tullamulla-ganderbal",
        templeName: {
          en: "Mata Kheer Bhawani Temple",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 34.2211,
          lng: 74.73,
        },
        recommendedStay: "2 hours",
        notes:
          "About 27 km northwest of Srinagar at Tullamulla, Ganderbal; sacred spring shrine of Goddess Ragnya Devi revered on Jyeshtha Ashtami.",
      },
      {
        templeId: "temple-amarnath-cave-anantnag",
        templeSlug: "amarnath-cave-anantnag",
        templeName: {
          en: "Shri Amarnath Cave Temple",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 34.2149,
          lng: 75.5008,
        },
        recommendedStay: "2-3 days (seasonal yatra trek)",
        notes:
          "Reached via Pahalgam-Chandanwari (~95 km SE of Srinagar) or Baltal (~90 km NE) followed by a high-altitude trek (3,888 m); open only during Shravani Mela (June-August).",
      },
    ],
    status: "published",
    isFeatured: true,
    stateSlug: "jammu-and-kashmir",
    totalDistanceKm: 420,
    estimatedDays: 6,
    suggestedDuration: "6-8 days",
    transportAdvice:
      "Jammu Tawi (JAT) and Shri Mata Vaishno Devi Katra (SVDK) are major railheads, while Jammu (IXJ) and Srinagar (SXR) airports offer quick air hops between the two regions. Advance registration is mandatory for Vaishno Devi (Shrine Board RFID card) and Amarnath Yatra (health certificate & permit; open only ~45-60 days in June-August). Outside the Amarnath season, the other four shrines are best visited April-October.",
  },
  {
    id: "route-jammu-trikuta-vaishno-devi-shaiva-circuit",
    slug: "jammu-trikuta-vaishno-devi-shaiva-circuit",
    title: {
      en: "Jammu & Trikuta Shakti-Shaiva Pilgrimage",
      te: "",
    },
    description:
      "A classic pilgrimage across the Jammu region uniting Dogra-era royal shrines, the sacred Trikuta hill cave of Mata Vaishno Devi, the natural stalagmite Shiva lingam of Shiv Khori, medieval stone temples at Krimchi, and the Himalayan trident shrine of Sudh Mahadev.",
    theme: "Shakti-Shaiva Himalayan Pilgrimage",
    geographicSpan:
      "Jammu, Katra (Trikuta), Reasi & Udhampur Districts, Jammu & Kashmir",
    waypoints: [
      {
        templeId: "temple-raghunath-temple-jammu",
        templeSlug: "raghunath-temple-jammu",
        templeName: {
          en: "Raghunath Temple, Jammu",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 32.7294,
          lng: 74.8647,
        },
        notes:
          "Base in Jammu city; visit the 19th-century Dogra temple complex dedicated to Lord Rama and housing shrines to numerous Vedic deities.",
      },
      {
        templeId: "temple-bawe-wali-mata-bahu-fort-jammu",
        templeSlug: "bawe-wali-mata-bahu-fort-jammu",
        templeName: {
          en: "Bawe Wali Mata Temple (Bahu Fort), Jammu",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 32.7273,
          lng: 74.8802,
        },
        notes:
          "Short drive across the Tawi River to the historic Bahu Fort complex enshrining Goddess Mahakali, revered as the presiding deity of Jammu.",
      },
      {
        templeId: "temple-vaishno-devi-katra-reasi",
        templeSlug: "vaishno-devi-katra-reasi",
        templeName: {
          en: "Shri Mata Vaishno Devi Shrine, Trikuta",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 33.0308,
          lng: 74.949,
        },
        notes:
          "Stay overnight in Katra; obtain RFID Yatra Parchi before beginning the 13 km uphill trek from Banganga to the holy cave Bhawan.",
      },
      {
        templeId: "temple-shiv-khori-reasi",
        templeSlug: "shiv-khori-reasi",
        templeName: {
          en: "Shiv Khori Cave Shrine, Ransoo",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 33.1492,
          lng: 74.602,
        },
        notes:
          "Drive from Katra via Reasi and Pouni to Ransoo base camp, followed by a 3.5 km trek to the natural cave housing a self-manifested Shiva lingam.",
      },
      {
        templeId: "temple-krimchi-temples-udhampur",
        templeSlug: "krimchi-temples-udhampur",
        templeName: {
          en: "Krimchi Temples (Pandava Temples), Udhampur",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 32.9762,
          lng: 75.118,
        },
        notes:
          "Stop en route near Udhampur to explore the 8th-9th century Nagara-style stone temples dedicated to Shiva, Ganesha, and Parvati.",
      },
      {
        templeId: "temple-sudh-mahadev-udhampur",
        templeSlug: "sudh-mahadev-udhampur",
        templeName: {
          en: "Sudh Mahadev Temple, Chenani",
          te: "",
        },
        order: 6,
        coordinates: {
          lat: 33.0258,
          lng: 75.36,
        },
        notes:
          "Stay near Chenani or Patnitop; visit the sacred black marble Shiva lingam and the ancient broken trident associated with Goddess Parvati's birthplace Mantalai nearby.",
      },
    ],
    status: "published",
    isFeatured: false,
    stateSlug: "jammu-and-kashmir",
    totalDistanceKm: 303,
    estimatedDays: 5,
    suggestedDuration: "5 days",
    transportAdvice:
      "Arrive by rail or air in Jammu. Hire a local cab for Jammu-Katra-Ransoo-Udhampur-Sudh Mahadev. Katra to Vaishno Devi Bhawan is a 13 km paved trek (ponies, battery cars from Adhkuwari, and helicopters to Sanjichhat available); Ransoo to Shiv Khori is a 3.5 km paved walk.",
  },
  {
    id: "route-kashmir-martand-shaiva-heritage-circuit",
    slug: "kashmir-martand-shaiva-heritage-circuit",
    title: {
      en: "Kashmir Ancient Martand & Shaiva Heritage Circuit",
      te: "",
    },
    description:
      "A spiritual and architectural journey through the Kashmir Valley tracing Karkota and Utpala dynasty stone temples, Kashmiri Pandit Shakti devotion at Kheer Bhawani, and the Lidder Valley Shaiva gateway to the sacred Amarnath Yatra.",
    theme: "Ancient Kashmiri Shaivism, Surya & Shakti Heritage",
    geographicSpan:
      "Srinagar, Ganderbal, Pulwama & Anantnag (Pahalgam), Jammu & Kashmir",
    waypoints: [
      {
        templeId: "temple-shankaracharya-temple-srinagar",
        templeSlug: "shankaracharya-temple-srinagar",
        templeName: {
          en: "Shankaracharya Temple (Jyeshteshwara), Srinagar",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 34.0792,
          lng: 74.8434,
        },
        notes:
          "Base in Srinagar; drive up Gopadri Hill and climb 243 stone steps to the hilltop Shiva shrine overlooking Dal Lake (mobile phones not permitted inside).",
      },
      {
        templeId: "temple-kheer-bhawani-tullamulla-ganderbal",
        templeSlug: "kheer-bhawani-tullamulla-ganderbal",
        templeName: {
          en: "Mata Kheer Bhawani Temple, Tulmulla",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 34.2198,
          lng: 74.7327,
        },
        notes:
          "Half-day excursion north from Srinagar to the sacred spring shrine of Ragnya Devi in Ganderbal, famous for the color-changing waters of its kund.",
      },
      {
        templeId: "temple-avanti-swami-temple-awantipora-tehsil",
        templeSlug: "avanti-swami-temple-awantipora-tehsil",
        templeName: {
          en: "Avantiswami Temple, Awantipora",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 33.9228,
          lng: 75.0124,
        },
        notes:
          "En route toward Anantnag on NH-44, explore the 9th-century carved stone temple ruins built by King Avantivarman of the Utpala dynasty.",
      },
      {
        templeId: "temple-martand-sun-temple-anantnag",
        templeSlug: "martand-sun-temple-anantnag",
        templeName: {
          en: "Martand Sun Temple, Mattan",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 33.7457,
          lng: 75.2202,
        },
        notes:
          "Visit the monumental 8th-century Surya temple commissioned by King Lalitaditya Muktapida on the Karewa plateau, along with the nearby Mattan Surya spring.",
      },
      {
        templeId: "temple-mamaleshwar-temple-pahalgam-anantnag",
        templeSlug: "mamaleshwar-temple-pahalgam-anantnag",
        templeName: {
          en: "Mamleshwar Temple, Pahalgam (Amarnath Gateway)",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 34.0128,
          lng: 75.3189,
        },
        notes:
          "Stay overnight in Pahalgam; visit the 12th-century stone Shiva shrine across the Lidder River at the traditional starting gateway for the Amarnath Yatra.",
      },
    ],
    status: "published",
    isFeatured: false,
    stateSlug: "jammu-and-kashmir",
    totalDistanceKm: 158,
    estimatedDays: 4,
    suggestedDuration: "4 days",
    transportAdvice:
      "Fly into Srinagar International Airport and hire a private taxi for day excursions and the overnight Pahalgam leg. Carry government photo ID for temple security checkpoints at Shankaracharya Hill and Kheer Bhawani.",
  },
  {
    id: "route-jharkhand-baidyanath-rajrappa-shakti-circuit",
    slug: "jharkhand-baidyanath-rajrappa-shakti-circuit",
    title: {
      en: "Jharkhand Baidyanath & Shakti Circuit",
      te: "",
    },
    description:
      "A deeply revered Chotanagpur and Santhal Pargana yatra beginning at Baba Baidyanath Jyotirlinga in Deoghar and its mandatory companion shrine at Basukinath, continuing to the Tantric Mahavidya seat of Maa Chhinnamasta at Rajrappa, Ranchi's hilltop Pahari and Jagannath temples, and the ancient Maa Bhadrakali complex at Itkhori.",
    theme: "Jyotirlinga, Mahavidya Shakti & Chotanagpur Temple Pilgrimage",
    geographicSpan:
      "Deoghar, Dumka, Ramgarh, Ranchi & Chatra districts (Jharkhand)",
    waypoints: [
      {
        templeId: "temple-baidyanath-jyotirlinga-deoghar",
        templeSlug: "baidyanath-jyotirlinga-deoghar",
        templeName: {
          en: "Baba Baidyanath Dham, Deoghar",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 24.4925,
          lng: 86.6999,
        },
        notes:
          "Base in Deoghar (1-2 nights); start before dawn for darshan at this sacred Jyotirlinga and Shakti Peetha complex of 22 shrines.",
      },
      {
        templeId: "temple-basukinath-dumka",
        templeSlug: "basukinath-dumka",
        templeName: {
          en: "Baba Basukinath Dham, Dumka",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 24.3849,
          lng: 87.0785,
        },
        notes:
          "Traditional essential companion pilgrimage after Deoghar, revered as the court of Lord Shiva; easily completed as a half-day excursion from Deoghar.",
      },
      {
        templeId: "temple-chhinnamasta-temple-rajrappa",
        templeSlug: "chhinnamasta-temple-rajrappa",
        templeName: {
          en: "Maa Chhinnamasta Temple, Rajrappa",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 23.6317,
          lng: 85.7114,
        },
        notes:
          "Visit the striking Damodar-Bhairavi river confluence dedicated to the Mahavidya Chhinnamasta, then continue 70 km southwest to Ranchi for an overnight stay.",
      },
      {
        templeId: "temple-pahari-mandir-ranchi",
        templeSlug: "pahari-mandir-ranchi",
        templeName: {
          en: "Pahari Mandir, Ranchi",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 23.3755,
          lng: 85.3106,
        },
        notes:
          "Base in Ranchi (1-2 nights); climb roughly 468 steps up Ranchi Hill for morning Shiva darshan and sweeping city views.",
      },
      {
        templeId: "temple-jagannath-mandir-ranchi",
        templeSlug: "jagannath-mandir-ranchi",
        templeName: {
          en: "Jagannath Temple, Ranchi",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 23.3168,
          lng: 85.2816,
        },
        notes:
          "Explore the 1691 hilltop temple built in the Kalinga style of Puri's Jagannath Mandir; famous for its grand annual Rath Yatra.",
      },
      {
        templeId:
          "temple-maa-bhadrakali-temple-itkhori-north-chotanagpur-division",
        templeSlug: "maa-bhadrakali-temple-itkhori-north-chotanagpur-division",
        templeName: {
          en: "Maa Bhadrakali Temple, Itkhori",
          te: "",
        },
        order: 6,
        coordinates: {
          lat: 24.2933,
          lng: 85.1583,
        },
        notes:
          "Conclude at the serene heritage complex in Chatra district housing the 9th-century Pala-era Maa Bhadrakali sanctum and Sahasralingam.",
      },
    ],
    status: "published",
    isFeatured: false,
    stateSlug: "jharkhand",
    totalDistanceKm: 490,
    estimatedDays: 5,
    suggestedDuration: "5 days",
    transportAdvice:
      "Arrive via Deoghar Airport (DGH) or Jasidih Junction railway station. Use a hired car to visit Basukinath, then drive via Jamtara and Bokaro to Rajrappa and Ranchi (Ranchi Airport IXR), finishing with a day trip or onward drive north to Itkhori.",
  },
  {
    id: "route-chalukya-sacred-architecture-trail",
    slug: "chalukya-sacred-architecture-trail",
    title: {
      en: "Chalukya Sacred Architecture Trail",
      te: "",
    },
    description:
      "Cradle of Deccan temple architecture in the Malaprabha River valley, tracing the evolution from Badami's sandstone rock-cut caves and living Banashankari and Mahakuta sanctuaries to the structural temples of Pattadakal and Aihole.",
    theme: "Early Western Chalukya Rock-Cut & Structural Temple Heritage",
    geographicSpan:
      "Bagalkot District (Malaprabha River Valley, North Karnataka)",
    waypoints: [
      {
        templeId: "temple-banashankari-amma-temple-badami-bagalkote",
        templeSlug: "banashankari-amma-temple-badami-bagalkote",
        templeName: {
          en: "Banashankari Amma Temple, Cholachagudda",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 15.8825,
          lng: 75.7024,
        },
        notes:
          "Active Shakti shrine beside the Haridra Tirtha tank, 5 km south of Badami; stay in Badami where heritage resorts and KSTDC Mayura Chalukya are located.",
      },
      {
        templeId: "temple-badami-cave-temples-bagalkote",
        templeSlug: "badami-cave-temples-bagalkote",
        templeName: {
          en: "Badami Cave Temples",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 15.9189,
          lng: 75.6852,
        },
        notes:
          "Badami town is the best overnight hub for the entire circuit; climb to the four 6th-century sandstone caves in early morning or late afternoon to avoid midday heat.",
      },
      {
        templeId: "temple-mahakuta-group-of-temples-bagalkote",
        templeSlug: "mahakuta-group-of-temples-bagalkote",
        templeName: {
          en: "Mahakuta Group of Temples",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 15.9367,
          lng: 75.7366,
        },
        notes:
          "Forested Shaiva complex built around the natural spring-fed Vishnu Pushkarini tank; no on-site lodging, best visited as a serene morning stop en route to Pattadakal.",
      },
      {
        templeId: "temple-virupaksha-temple-pattadakal",
        templeSlug: "virupaksha-temple-pattadakal",
        templeName: {
          en: "Pattadakal Group of Monuments (Virupaksha & Mallikarjuna Temples)",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 15.9489,
          lng: 75.8165,
        },
        notes:
          "UNESCO World Heritage coronation site blending Nagara and Dravida temple forms along the Malaprabha River; easily toured as a half-day excursion from Badami.",
      },
      {
        templeId: "temple-durga-temple-aihole-bagalkote",
        templeSlug: "durga-temple-aihole-bagalkote",
        templeName: {
          en: "Aihole Temple Complex (Durga & Lad Khan Temples)",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 16.0191,
          lng: 75.8832,
        },
        notes:
          "Houses over 120 early Chalukyan temples including the apsidal Durga Temple and Lad Khan Temple; basic KSTDC lodging exists locally, or return to Badami (35 km) for the night.",
      },
    ],
    status: "published",
    isFeatured: true,
    stateSlug: "karnataka",
    totalDistanceKm: 49,
    estimatedDays: 2,
    suggestedDuration: "2 days",
    transportAdvice:
      "Hubballi Airport (HBX, ~105 km) and Badami Railway Station (BDM, on the Hubballi-Solapur line) are the primary gateways. Base yourself in Badami and hire a local taxi or auto for two unhurried days: Day 1 covering Banashankari and the Badami Cave Temples, and Day 2 looping through Mahakuta, Pattadakal, and Aihole.",
  },
  {
    id: "route-hampi-tungabhadra-sacred-trail",
    slug: "hampi-tungabhadra-sacred-trail",
    title: {
      en: "Hampi & Tungabhadra Sacred Trail",
      te: "",
    },
    description:
      "A riverine pilgrimage following the sacred Tungabhadra from the Kalyani Chalukya shrine at Kuruvatti through the Vijayanagara imperial temples of Hampi and Kishkindha's Anjanadri Hill in Anegundi, culminating at the renowned Sri Raghavendra Swamy Mutt gateway in Mantralayam.",
    theme: "Vijayanagara & Tungabhadra River Pilgrimage",
    geographicSpan:
      "Vijayanagara, Koppal & Raichur districts (Tungabhadra Basin, Karnataka–Mantralayam Gateway)",
    waypoints: [
      {
        templeId: "temple-kuruvatti-mallikarjuna-temple",
        templeSlug: "kuruvatti-mallikarjuna-temple",
        templeName: {
          en: "Sri Mallikarjuna Swamy Temple, Kuruvatti",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 14.9228,
          lng: 75.7365,
        },
        notes:
          "11th-century Kalyani Chalukya Shaiva shrine on the Tungabhadra riverbank; stay overnight in Ranebennur or Hosapete.",
      },
      {
        templeId: "temple-virupaksha-temple-hampi",
        templeSlug: "virupaksha-temple-hampi",
        templeName: {
          en: "Sri Virupaksha Temple, Hampi",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 15.335,
          lng: 76.46,
        },
        notes:
          "Living 7th-century Shaiva kshetra and spiritual heart of Hampi; base at Hampi or Hosapete for two nights.",
      },
      {
        templeId:
          "temple-tiruvengalanatha-achyutaraya-temple-hampi-vijayanagara",
        templeSlug: "tiruvengalanatha-achyutaraya-temple-hampi-vijayanagara",
        templeName: {
          en: "Hazara Rama Temple, Hampi",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 15.3208,
          lng: 76.4714,
        },
        notes:
          "Royal Vijayanagara shrine famed for its continuous Ramayana narrative bas-reliefs in the Royal Enclosure.",
      },
      {
        templeId: "temple-vittala-temple-hampi",
        templeSlug: "vittala-temple-hampi",
        templeName: {
          en: "Sri Vijaya Vittala Temple, Hampi",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 15.3422,
          lng: 76.475,
        },
        notes:
          "Iconic 15th-century Vaishnava monument housing the stone chariot and musical pillars along the Tungabhadra.",
      },
      {
        templeId: "temple-anjanadri-hill-hanuman-temple-anegundi",
        templeSlug: "anjanadri-hill-hanuman-temple-anegundi",
        templeName: {
          en: "Anjanadri Betta Sri Anjaneya Swamy Temple, Anegundi",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 15.3672,
          lng: 76.4792,
        },
        notes:
          "Revered birthplace of Lord Hanuman in Kishkindha (~575 stone steps); climb early morning for sunrise darshan.",
      },
      {
        templeId: "temple-mantralayam-sri-raghavendra-swamy-mutt",
        templeSlug: "mantralayam-sri-raghavendra-swamy-mutt",
        templeName: {
          en: "Sri Raghavendra Swamy Mutt, Mantralayam",
          te: "",
        },
        order: 6,
        coordinates: {
          lat: 15.9467,
          lng: 77.4242,
        },
        notes:
          "Major Dvaita Vaishnava pilgrimage gateway on the Tungabhadra banks; mutt guest rooms and hotels available.",
      },
    ],
    status: "published",
    isFeatured: false,
    stateSlug: "karnataka",
    totalDistanceKm: 272,
    estimatedDays: 4,
    suggestedDuration: "4 days",
    transportAdvice:
      "Start from Hubballi, Davanagere, or Hosapete Junction (railhead 13 km from Hampi). Hire a cab for Kuruvatti and Mantralayam, and use local autos or bicycles around Hampi. Anjanadri Hill is reached via the Gangavathi–Anegundi bridge by road.",
  },
  {
    id: "route-hoysala-temple-heritage-trail",
    slug: "hoysala-temple-heritage-trail",
    title: {
      en: "Hoysala Temple Heritage Trail",
      te: "",
    },
    description:
      "Architectural pilgrimage across the star-shaped soapstone masterpieces of the Hoysala dynasty, connecting Arsikere, Belavadi, and the UNESCO Sacred Ensembles of Halebidu, Belur, and Somanathapura.",
    theme:
      "UNESCO Sacred Ensembles of the Hoysalas & Soapstone Temple Architecture",
    geographicSpan:
      "Hassan, Chikkamagaluru & Mysuru (Old Mysuru & Malnad Foothills)",
    waypoints: [
      {
        templeId: "temple-karnataka-ishwara-temple-arsikere-hassan",
        templeSlug: "karnataka-ishwara-temple-arsikere-hassan",
        templeName: {
          en: "Ishvara Temple, Arsikere",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 13.3143,
          lng: 76.2564,
        },
        notes:
          "Arsikere has basic town lodges near the railway junction; most visitors tour this unique 16-pointed star mandapa en route and overnight in Belur or Hassan.",
      },
      {
        templeId: "temple-veeranarayana-temple-belavadi-chikkamagaluru",
        templeSlug: "veeranarayana-temple-belavadi-chikkamagaluru",
        templeName: {
          en: "Sri Veeranarayana Temple, Belavadi",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 13.2856,
          lng: 75.9963,
        },
        notes:
          "Quiet rural trikuta temple with minimal local lodging; continue 12 km south to Halebidu or stay in Chikkamagaluru (29 km).",
      },
      {
        templeId: "temple-hoysaleswara-temple-halebidu",
        templeSlug: "hoysaleswara-temple-halebidu",
        templeName: {
          en: "Hoysaleswara Temple, Halebidu",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 13.2131,
          lng: 75.9942,
        },
        notes:
          "KSTDC Mayura Shantala and nearby coffee-estate homestays offer pleasant stays; hire an ASI guide to decode the twin-shrine mythological friezes.",
      },
      {
        templeId: "temple-chennakeshava-temple-belur",
        templeSlug: "chennakeshava-temple-belur",
        templeName: {
          en: "Chennakeshava Temple, Belur",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 13.1629,
          lng: 75.8606,
        },
        notes:
          "Living UNESCO temple on the Yagachi River; KSTDC Mayura Velapuri, boutique resorts in Belur, and city hotels in Hassan (38 km) make strong overnight bases.",
      },
      {
        templeId: "temple-chennakeshava-temple-somanathapura",
        templeSlug: "chennakeshava-temple-somanathapura",
        templeName: {
          en: "Chennakeshava Temple, Somanathapura",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 12.2757,
          lng: 76.8819,
        },
        notes:
          "Immaculately preserved UNESCO trikuta temple on the Kaveri plains; stay in Mysuru (35 km west) for the widest range of hotels and dining.",
      },
    ],
    status: "published",
    isFeatured: true,
    stateSlug: "karnataka",
    totalDistanceKm: 242,
    estimatedDays: 3,
    suggestedDuration: "2-3 days",
    transportAdvice:
      "Start from Bengaluru (170 km to Arsikere via NH 75/206) or arrive by train at Arsikere Junction or Hassan Junction. A private vehicle is strongly recommended since Belavadi and Somanathapura sit off rail corridors; the trail concludes 35 km from Mysuru for convenient onward train, expressway, or flight connections.",
  },
  {
    id: "route-kalyana-karnataka-sharana-datta-circuit",
    slug: "kalyana-karnataka-sharana-datta-circuit",
    title: {
      en: "Kalyana Karnataka Sharana & Datta Pilgrimage Circuit",
      te: "",
    },
    description:
      "A deeply devotional North-East Karnataka circuit connecting the Lingayat Vachana movement's sacred confluence at Kudalasangama and Basavakalyan with the ancient Shakti shrine of Sannati, the foremost Dattatreya kshetra at Ganagapur, Kalaburagi's Sharanabasaveshwara Temple, and Bidar's subterranean Narasimha Jhira cave temple.",
    theme: "Sharana Bhakti, Dattatreya & Deccan Shakti-Shaiva Shrines",
    geographicSpan:
      "Bagalkote, Kalaburagi & Bidar districts (Krishna–Bhima Basins, North-East Karnataka)",
    waypoints: [
      {
        templeId: "temple-kudalasangama-sangameshwara-temple",
        templeSlug: "kudalasangama-sangameshwara-temple",
        templeName: {
          en: "Sri Sangameshwara Temple & Aikya Mantapa, Kudalasangama",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 16.2044,
          lng: 76.0669,
        },
        notes:
          "Sacred Krishna–Malaprabha confluence and Aikya Sthala of Jagajyothi Basavanna; yatri nivas available on-site.",
      },
      {
        templeId: "temple-chandralamba-parameshwari-temple-sannati",
        templeSlug: "chandralamba-parameshwari-temple-sannati",
        templeName: {
          en: "Sri Chandralamba Parameshwari Temple, Sannati",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 16.8228,
          lng: 76.925,
        },
        notes:
          "Ancient riverbank Shakti shrine on the Bhima river near the historic Satavahana-era archaeological site.",
      },
      {
        templeId: "temple-dattatreya-temple-ganagapur-kalaburagi",
        templeSlug: "dattatreya-temple-ganagapur-kalaburagi",
        templeName: {
          en: "Sri Kshetra Ganagapur Dattatreya Temple",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 17.1725,
          lng: 76.5356,
        },
        notes:
          "Foremost Dattatreya pilgrimage centre associated with Sri Narasimha Saraswati at the Bhima–Amarja Sangama; base at Kalaburagi or Ganagapur.",
      },
      {
        templeId: "temple-saibaba-navagraha-temple-vidyanagar-kalaburagi",
        templeSlug: "saibaba-navagraha-temple-vidyanagar-kalaburagi",
        templeName: {
          en: "Sri Sharanabasaveshwara Temple, Kalaburagi",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 17.3264,
          lng: 76.8264,
        },
        notes:
          "Revered 19th-century Sharana saint's samadhi temple with a carved garuda-pillar sabha mandapa; stay overnight in Kalaburagi.",
      },
      {
        templeId: "temple-tripurantakeshwara-temple-basavakalyan",
        templeSlug: "tripurantakeshwara-temple-basavakalyan",
        templeName: {
          en: "Sri Tripurantakeshwara Temple & Anubhava Mantapa, Basavakalyan",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 17.8758,
          lng: 76.9508,
        },
        notes:
          "Historic spiritual capital of the 12th-century Sharana movement and Chalukyan Shaiva shrine.",
      },
      {
        templeId: "temple-narasimha-jhira-cave-temple-bidar",
        templeSlug: "narasimha-jhira-cave-temple-bidar",
        templeName: {
          en: "Sri Narasimha Jhira Cave Temple, Bidar",
          te: "",
        },
        order: 6,
        coordinates: {
          lat: 17.9106,
          lng: 77.5297,
        },
        notes:
          "Unique subterranean Vaishnava cave shrine where devotees wade through waist-deep spring water for darshan; stay in Bidar.",
      },
    ],
    status: "published",
    isFeatured: false,
    stateSlug: "karnataka",
    totalDistanceKm: 442,
    estimatedDays: 4,
    suggestedDuration: "4 days",
    transportAdvice:
      "Start from Vijayapura or Bagalkote and finish at Bidar or Kalaburagi (both connected by rail and airport). Hire a sedan or SUV for smooth highway connectivity across NH-50 and NH-65.",
  },
  {
    id: "route-malnad-sringeri-sharada-peetham-circuit",
    slug: "malnad-sringeri-sharada-peetham-circuit",
    title: {
      en: "Malnad & Sringeri Sharada Peetham Circuit",
      te: "",
    },
    description:
      "A serene Western Ghats pilgrimage circuit through the mist-clad Malnad hills of Chikkamagaluru and Kodagu, uniting Adi Shankaracharya's first cardinal matha at Sringeri with Horanadu Annapoorneshwari, the ancient Pancha Kshetra shrine of Kalasa, and Talacauvery, the sacred mountain source of the River Kaveri.",
    theme: "Advaita Peetham, Shakta & Sacred River Sources",
    geographicSpan: "Malnad & Kodagu (Chikkamagaluru & Kodagu Districts)",
    waypoints: [
      {
        templeId: "temple-sringeri-sharadamba-temple",
        templeSlug: "sringeri-sharadamba-temple",
        templeName: {
          en: "Sringeri Sharadamba Temple",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 13.418,
          lng: 75.252,
        },
        recommendedStay:
          "1 Night (Evening Rathotsava, Tunga Arati & Vidyashankara Temple)",
        notes:
          "Dakshinamnaya Sri Sharada Peetham established by Adi Shankaracharya in the 8th century on the banks of the Tunga river; visit the adjacent 14th-century Vidyashankara Temple with its 12 zodiac pillars.",
      },
      {
        templeId: "temple-horanadu-annapoorneshwari-temple",
        templeSlug: "horanadu-annapoorneshwari-temple",
        templeName: {
          en: "Sri Annapoorneshwari Temple, Horanadu",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 13.2705,
          lng: 75.3414,
        },
        recommendedStay: "Half Day (Darshan & sacred Annaprasadam)",
        notes:
          "75 km by winding ghat road southeast of Sringeri in the Kudremukh valley; revered for Adi Shaktyatmaka Sri Annapoorneshwari and complimentary Annaprasadam served to all devotees.",
      },
      {
        templeId: "temple-kalasa-kalaseshwara-temple",
        templeSlug: "kalasa-kalaseshwara-temple",
        templeName: {
          en: "Sri Kalaseshwara Swamy Temple, Kalasa",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 13.2292,
          lng: 75.3578,
        },
        recommendedStay:
          "2–3 Hours (Hilltop Shaiva shrine & Bhadra River views)",
        notes:
          "8 km south of Horanadu; ancient Pancha Kshetra Shaiva shrine revered as Dakshina Kashi, traditionally linked to Sage Agastya and surrounded by coffee and areca plantations.",
      },
      {
        templeId: "temple-talacauvery-temple-kodagu",
        templeSlug: "talacauvery-temple-kodagu",
        templeName: {
          en: "Talacauvery (Sri Agastheeswara & Kaveri Kundike)",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 12.3853,
          lng: 75.4911,
        },
        recommendedStay:
          "Half Day (Brahmakundike, Brahmagiri viewpoint & Bhagamandala Sangama)",
        notes:
          "175 km south via Mudigere, Sakleshpur, and Madikeri; sacred source of the River Kaveri at 1,276 m on Brahmagiri Hill. Stop at Bhagamandala Triveni Sangama 8 km below before ascending.",
      },
    ],
    status: "published",
    isFeatured: true,
    stateSlug: "karnataka",
    totalDistanceKm: 260,
    estimatedDays: 3,
    suggestedDuration: "3 Days",
    transportAdvice:
      "Traverses scenic ghat and plantation highways through Chikkamagaluru, Hassan, and Kodagu. A private vehicle with an experienced hill driver is strongly recommended; nearest airports are Mangaluru (IXE) and Kannur (CNN), with railheads at Shivamogga, Kadur, Hassan, and Mysuru. Best visited October to March (Tula Sankramana in mid-October is especially auspicious at Talacauvery); avoid night travel during heavy monsoon mist (June–September).",
  },
  {
    id: "route-mysuru-mandya-chamarajanagar-sacred-trail",
    slug: "mysuru-mandya-chamarajanagar-sacred-trail",
    title: {
      en: "Mysuru–Mandya–Chamarajanagar Sacred Trail",
      te: "",
    },
    description:
      "A classic Old Mysuru pilgrimage uniting the Srivaishnava centres of Melukote and Adi Ranga at Srirangapatna with Mysuru's presiding Shakti shrine on Chamundi Hill, Dakshina Kashi at Nanjangud, and the forested hill kshetras of Biligirirangana Betta and Male Mahadeshwara Hills.",
    theme: "Old Mysuru Shakti, Vaishnava & Shaiva Hill Shrines",
    geographicSpan:
      "Mandya, Mysuru & Chamarajanagar districts, Southern Karnataka",
    waypoints: [
      {
        templeId: "temple-cheluvanarayana-swamy-temple-melukote",
        templeSlug: "cheluvanarayana-swamy-temple-melukote",
        templeName: {
          en: "Sri Cheluvanarayana Swamy Temple, Melukote",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 12.6606,
          lng: 76.6497,
        },
        notes:
          "Major Srivaishnava hill shrine associated with Sri Ramanujacharya; visit Yoganarasimha hilltop temple nearby.",
      },
      {
        templeId: "temple-ranganathaswamy-temple-srirangapatna",
        templeSlug: "ranganathaswamy-temple-srirangapatna",
        templeName: {
          en: "Sri Ranganathaswamy Temple, Srirangapatna",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 12.4244,
          lng: 76.6789,
        },
        notes:
          "Adi Ranga among the Pancharanga Kshetras on the Kaveri river island; convenient stop en route to Mysuru.",
      },
      {
        templeId: "temple-chamundeshwari-temple-mysuru",
        templeSlug: "chamundeshwari-temple-mysuru",
        templeName: {
          en: "Sri Chamundeshwari Temple, Chamundi Hill",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 12.2725,
          lng: 76.6708,
        },
        notes:
          "Revered Shakti shrine overlooking Mysuru; stay overnight in Mysuru city.",
      },
      {
        templeId: "temple-srikanteshwara-temple-nanjangud",
        templeSlug: "srikanteshwara-temple-nanjangud",
        templeName: {
          en: "Sri Srikanteshwara (Nanjundeshwara) Temple, Nanjangud",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 12.1211,
          lng: 76.6836,
        },
        notes:
          "Known as Dakshina Kashi on the banks of the Kapila (Kabini) river; famous for its grand Dravidian gopuram.",
      },
      {
        templeId: "temple-biligirirangana-swamy-temple-chamarajanagar",
        templeSlug: "biligirirangana-swamy-temple-chamarajanagar",
        templeName: {
          en: "Sri Biligirirangana Swamy Temple, BR Hills",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 11.995,
          lng: 77.1419,
        },
        notes:
          "Hilltop Vaishnava shrine perched on a white cliff inside BRT Tiger Reserve; stay at KSTDC or forest lodges.",
      },
      {
        templeId: "temple-male-mahadeshwara-temple",
        templeSlug: "male-mahadeshwara-temple",
        templeName: {
          en: "Sri Male Mahadeshwara Swamy Temple, MM Hills",
          te: "",
        },
        order: 6,
        coordinates: {
          lat: 12.0333,
          lng: 77.5944,
        },
        notes:
          "Celebrated Shaiva hill pilgrimage site surrounded by 77 hills; temple authority cottages available for overnight stay.",
      },
    ],
    status: "published",
    isFeatured: false,
    stateSlug: "karnataka",
    totalDistanceKm: 280,
    estimatedDays: 4,
    suggestedDuration: "4 days",
    transportAdvice:
      "Mysuru Junction and Mysuru Airport serve as the central hub. Travel by private car or KSRTC buses along NH-275 and NH-766; note forest checkpost daylight entry rules for BR Hills and MM Hills.",
  },
  {
    id: "route-north-karnataka-chalukya-hampi-circuit",
    slug: "north-karnataka-chalukya-hampi-circuit",
    title: {
      en: "North Karnataka Chalukya & Hampi Circuit",
      te: "",
    },
    description:
      "A monumental Deccan pilgrimage and architectural circuit from the Vijayanagara imperial capital at Hampi northwest through the Malaprabha River cradle of Early Chalukya temple art—Aihole, Pattadakal, and Badami Banashankari—concluding at the revered Shakta hill shrine of Renuka Yellamma at Saundatti.",
    theme: "Vijayanagara & Early Chalukya Heritage & Shakta Pilgrimage",
    geographicSpan:
      "North Karnataka (Vijayanagara, Bagalkote & Belagavi Districts)",
    waypoints: [
      {
        templeId: "temple-virupaksha-temple-hampi",
        templeSlug: "virupaksha-temple-hampi",
        templeName: {
          en: "Virupaksha Temple, Hampi",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 15.335165,
          lng: 76.458727,
        },
        recommendedStay:
          "1 Day (Virupaksha darshan, Tungabhadra ghat & Hampi UNESCO ruins)",
        notes:
          "Continuously worshipped since the 7th century CE on the banks of the Tungabhadra river; anchor of the UNESCO World Heritage Hampi Group of Monuments with its towering Vijayanagara Rajagopura.",
      },
      {
        templeId: "temple-aihole-durga-temple",
        templeSlug: "aihole-durga-temple",
        templeName: {
          en: "Durga Temple, Aihole",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 16.020667,
          lng: 75.88194,
        },
        recommendedStay:
          "Half Day (Durga Temple apsidal gallery & Lad Khan complex)",
        notes:
          "135 km northwest of Hampi; iconic 7th–8th century apsidal Early Chalukya monument standing at the heart of Aihole, celebrated as the cradle of Indian stone temple architecture.",
      },
      {
        templeId: "temple-virupaksha-temple-pattadakal",
        templeSlug: "virupaksha-temple-pattadakal",
        templeName: {
          en: "Virupaksha Temple, Pattadakal",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 15.95139,
          lng: 75.81472,
        },
        recommendedStay: "2–3 Hours (UNESCO Chalukya temple ensemble)",
        notes:
          "14 km southwest of Aihole; UNESCO World Heritage Site built c. 740 CE by Queen Lokamahadevi to commemorate Vikramaditya II's victory over Kanchipuram, harmonizing Dravida and Nagara styles.",
      },
      {
        templeId: "temple-banashankari-amma-temple-badami",
        templeSlug: "banashankari-amma-temple-badami",
        templeName: {
          en: "Banashankari Amma Temple, Badami",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 15.88722,
          lng: 75.705,
        },
        recommendedStay:
          "Half Day (Banashankari darshan, Haridra Tirtha & nearby Badami Caves)",
        notes:
          "22 km southwest of Pattadakal (5 km from Badami town); revered 7th-century Chalukya Shakta shrine of Goddess Shakambhari beside the stepped Haridra Tirtha tank.",
      },
      {
        templeId: "temple-renuka-yellamma-temple-saundatti",
        templeSlug: "renuka-yellamma-temple-saundatti",
        templeName: {
          en: "Renuka Yellamma Temple, Saundatti",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 15.754,
          lng: 75.16,
        },
        recommendedStay: "Half Day (Yellamma Gudda hill darshan)",
        notes:
          "85 km west of Badami; major North Karnataka Shakta pilgrimage center atop Yellamma Gudda dedicated to Goddess Renuka (Yellamma), drawing vast congregations during Banada and Bharata Hunnime.",
      },
    ],
    status: "published",
    isFeatured: true,
    stateSlug: "karnataka",
    totalDistanceKm: 260,
    estimatedDays: 3,
    suggestedDuration: "3–4 Days",
    transportAdvice:
      "Accessible via Hosapete Junction (13 km from Hampi), Badami railway station, and Hubballi Airport (HBX, ~65 km from Saundatti / ~105 km from Badami). Well-paved state highways link Hosapete–Ilkal–Aihole–Pattadakal–Badami–Saundatti; private car is the most efficient way to cover all five sites. Best visited October to February as North Karnataka summers (March–June) are intensely hot.",
  },
  {
    id: "route-sapta-mukti-kshetras-parashurama-circuit",
    slug: "sapta-mukti-kshetras-parashurama-circuit",
    title: {
      en: "Sapta Mukti Kshetras of Parashurama",
      te: "",
    },
    description:
      "Sacred seven-shrine liberation pilgrimage across coastal Karnataka (Parashurama Srishti), linking Kukke Subrahmanya, Udupi, Kumbhashi, Koteshwara, Shankaranarayana, Kollur, and Gokarna along the Western Ghats foothills and Arabian Sea coast.",
    theme: "Parashurama Kshetra & Sapta Mukti Liberation Pilgrimage",
    geographicSpan:
      "Dakshina Kannada, Udupi & Uttara Kannada (Coastal Karnataka)",
    waypoints: [
      {
        templeId: "temple-kukke-subrahmanya-temple",
        templeSlug: "kukke-subrahmanya-temple",
        templeName: {
          en: "Kukke Sri Subrahmanya Temple",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 12.6644,
          lng: 75.6164,
        },
        notes:
          "Temple-run choultry guesthouses and lodges are available near Rathabeedi; stay overnight if performing early-morning Ashlesha Bali or Sarpa Samskara rituals.",
      },
      {
        templeId: "temple-udupi-sri-krishna-matha",
        templeSlug: "udupi-sri-krishna-matha",
        templeName: {
          en: "Udupi Sri Krishna Matha",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 13.3409,
          lng: 74.7521,
        },
        notes:
          "Udupi has the widest choice of hotels and matha guesthouses on the coast, making it a convenient central base for Kumbhashi, Koteshwara, and Shankaranarayana.",
      },
      {
        templeId: "temple-anegudde-vinayaka-temple-kumbhashi",
        templeSlug: "anegudde-vinayaka-temple-kumbhashi",
        templeName: {
          en: "Anegudde Sri Vinayaka Temple, Kumbhashi",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 13.5754,
          lng: 74.6968,
        },
        notes:
          "Quick hilltop darshan stop just off NH 66; most pilgrims stay at Udupi or Kundapura (10 km north).",
      },
      {
        templeId: "temple-kotilingeshwara-temple-koteshwara-udupi",
        templeSlug: "kotilingeshwara-temple-koteshwara-udupi",
        templeName: {
          en: "Koteshwara Sri Kotilingeshwara Temple",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 13.5975,
          lng: 74.6889,
        },
        notes:
          "Situated near Kundapura; comfortable business hotels and family lodges are available in Kundapura town 4 km away.",
      },
      {
        templeId: "temple-shankaranarayana-temple-shankaranarayana-udupi",
        templeSlug: "shankaranarayana-temple-shankaranarayana-udupi",
        templeName: {
          en: "Sri Shankaranarayana Temple",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 13.6213,
          lng: 74.8886,
        },
        notes:
          "Serene inland shrine worshipping the unified Harihara form; local lodging is limited, so base yourself in Kundapura or continue onward to Kollur.",
      },
      {
        templeId: "temple-kollur-mookambika-temple",
        templeSlug: "kollur-mookambika-temple",
        templeName: {
          en: "Kollur Sri Mookambika Temple",
          te: "",
        },
        order: 6,
        coordinates: {
          lat: 13.8639,
          lng: 74.8141,
        },
        notes:
          "Temple-managed guesthouses (Sowparnika, Lalithambika) and private lodges sit within walking distance of the sanctum; stay overnight for evening deeparadhana and morning darshan.",
      },
      {
        templeId: "temple-mahabaleshwar-temple-gokarna",
        templeSlug: "mahabaleshwar-temple-gokarna",
        templeName: {
          en: "Gokarna Sri Mahabaleshwar Temple",
          te: "",
        },
        order: 7,
        coordinates: {
          lat: 14.544,
          lng: 74.3168,
        },
        notes:
          "Stay near Car Street for early-morning Atmalinga sparsha darshan (traditional attire required), or choose coastal stays near Kudle and Om Beach 10-15 minutes away.",
      },
    ],
    status: "published",
    isFeatured: true,
    stateSlug: "karnataka",
    totalDistanceKm: 398,
    estimatedDays: 4,
    suggestedDuration: "4-5 days",
    transportAdvice:
      "Fly into Mangaluru International Airport (IXE) or arrive by train at Mangaluru Junction or Subrahmanya Road; the Konkan Railway connects Udupi, Kundapura, Byndoor (for Kollur), and Gokarna Road. Hiring a private car from Mangaluru or Udupi is the most practical way to connect inland shrines (Subrahmanya, Shankaranarayana, Kollur) with the NH 66 coastal stretch.",
  },
  {
    id: "route-shivamogga-uttara-kannada-malnad-trail",
    slug: "shivamogga-uttara-kannada-malnad-trail",
    title: {
      en: "Shivamogga & Uttara Kannada Malnad Sacred Trail",
      te: "",
    },
    description:
      "A scenic Western Ghats and Karavali pilgrimage tracing Karnataka's earliest Kadamba temple town at Banavasi, the Keladi Nayaka architectural gems of Keladi and Ikkeri, the backwater Shakti shrine of Sigandur, and the coastal kshetras of Idagunji and Murudeshwar.",
    theme: "Kadamba, Keladi Nayaka & Malnad–Coastal Shrines",
    geographicSpan:
      "Uttara Kannada & Shivamogga districts (Malnad & Karavali, Karnataka)",
    waypoints: [
      {
        templeId: "temple-madhukeshwara-temple-banavasi",
        templeSlug: "madhukeshwara-temple-banavasi",
        templeName: {
          en: "Sri Madhukeshwara Temple, Banavasi",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 14.5342,
          lng: 75.0172,
        },
        notes:
          "Ancient Kadamba capital shrine dedicated to Lord Shiva with a honey-coloured lingam; base at Sirsi.",
      },
      {
        templeId: "temple-ramesvara-temple-keladi-shivamogga",
        templeSlug: "ramesvara-temple-keladi-shivamogga",
        templeName: {
          en: "Sri Rameshwara Temple, Keladi",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 14.2225,
          lng: 75.0156,
        },
        notes:
          "16th-century Keladi Nayaka shrine blending Hoysala and Dravidian styles; stay in Sagara town.",
      },
      {
        templeId: "temple-aghoreshwara-temple-ikkeri",
        templeSlug: "aghoreshwara-temple-ikkeri",
        templeName: {
          en: "Sri Aghoreshwara Temple, Ikkeri",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 14.1292,
          lng: 75.0189,
        },
        notes:
          "Granite Keladi Nayaka masterpiece dedicated to Lord Shiva with a finely sculpted Nandi pavilion.",
      },
      {
        templeId: "temple-chowdeshwari-temple-sigandur",
        templeSlug: "chowdeshwari-temple-sigandur",
        templeName: {
          en: "Sri Chowdeshwari Temple, Sigandur",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 14.0728,
          lng: 74.8886,
        },
        notes:
          "Powerful Malnad Shakti kshetra accessed by ferry across the Linganamakki (Sharavathi) backwaters; check ferry timings.",
      },
      {
        templeId: "temple-idagunji-mahaganapati-temple",
        templeSlug: "idagunji-mahaganapati-temple",
        templeName: {
          en: "Sri Mahaganapati Temple, Idagunji",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 14.1972,
          lng: 74.4775,
        },
        notes:
          "Revered standing two-armed Ganesha kshetra near Honnavar along the coastal highway.",
      },
      {
        templeId: "temple-murudeshwara-temple",
        templeSlug: "murudeshwara-temple",
        templeName: {
          en: "Sri Murudeshwara Temple, Murudeshwar",
          te: "",
        },
        order: 6,
        coordinates: {
          lat: 14.0942,
          lng: 74.4847,
        },
        notes:
          "Arabian Sea headland shrine tied to the Atmalinga legend, famed for its towering Raja Gopuram; beachfront hotels available.",
      },
    ],
    status: "published",
    isFeatured: false,
    stateSlug: "karnataka",
    totalDistanceKm: 198,
    estimatedDays: 3,
    suggestedDuration: "3 days",
    transportAdvice:
      "Reach Sirsi or Sagara Jambagaru railway station as the entry hub. A private vehicle is ideal for combining Malnad ghat roads, the Holebagilu–Sigandur barge ferry across Sharavathi backwaters, and the NH-66 coastal stretch to Murudeshwar.",
  },
  {
    id: "route-talakadu-pancha-linga-darshana-circuit",
    slug: "talakadu-pancha-linga-darshana-circuit",
    title: {
      en: "Pancha Linga Darshana — Talakadu Circuit",
      te: "",
    },
    description:
      "Historic Shaiva pilgrimage along the sand-swept Kaveri river bend at Talakadu and nearby Mudukuthore, uniting the five Pancha Linga shrines representing the five cosmic faces of Lord Shiva.",
    theme: "Pancha Linga Shaiva Pilgrimage & Kaveri River Heritage",
    geographicSpan: "Mysuru District (Talakadu & Mudukuthore Kaveri Bend)",
    waypoints: [
      {
        templeId: "temple-talakadu-vaidyanatheswara-temple",
        templeSlug: "talakadu-vaidyanatheswara-temple",
        templeName: {
          en: "Sri Vaidyanatheswara Temple, Talakadu",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 12.1924,
          lng: 77.0329,
        },
        notes:
          "Modest guesthouses and Kaveri riverside resorts are available around Talakadu, while Mysuru (45 km) offers full hotel choices for an overnight base.",
      },
      {
        templeId: "temple-kirtinarayana-temple-talakadu-mysuru",
        templeSlug: "kirtinarayana-temple-talakadu-mysuru",
        templeName: {
          en: "Sri Pataleshwara Temple, Talakadu",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 12.1897,
          lng: 77.0298,
        },
        notes:
          "Located in the sand-dune precinct within walking distance of Vaidyanatheswara Temple; best visited in the morning before the sand warms up.",
      },
      {
        templeId: "temple-kirtinarayana-temple-talakadu-mysuru",
        templeSlug: "kirtinarayana-temple-talakadu-mysuru",
        templeName: {
          en: "Sri Maruleshwara Temple, Talakadu",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 12.1889,
          lng: 77.0282,
        },
        notes:
          "Adjacent to Pataleshwara in the excavated dune zone; wear slip-on footwear for walking between shrines.",
      },
      {
        templeId: "temple-vijayapura-arkeshwara-temple",
        templeSlug: "vijayapura-arkeshwara-temple",
        templeName: {
          en: "Sri Arkeshwara Temple, Vijayapura",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 12.1986,
          lng: 77.0155,
        },
        notes:
          "Situated in Vijayapura village on the outskirts of Talakadu; no tourist lodging on site, covered easily by auto or car within the day circuit.",
      },
      {
        templeId: "temple-mudukuthore-mallikarjuna-temple-talakadu-mysuru",
        templeSlug: "mudukuthore-mallikarjuna-temple-talakadu-mysuru",
        templeName: {
          en: "Sri Mallikarjuna Swamy Temple, Mudukuthore",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 12.2127,
          lng: 77.0241,
        },
        notes:
          "Hilltop shrine on Somagiri overlooking a dramatic bend of the Kaveri, accessible by steps or road; return to Talakadu resorts or Mysuru for the night.",
      },
    ],
    status: "published",
    isFeatured: true,
    stateSlug: "karnataka",
    totalDistanceKm: 9,
    estimatedDays: 1,
    suggestedDuration: "1 day",
    transportAdvice:
      "Talakadu lies 45 km southeast of Mysuru and 130 km southwest of Bengaluru via Kanakapura and Malavalli. A private cab from Mysuru or Bengaluru is the easiest way to reach; local autos connect the sand-dune shrines with Vijayapura (Arkeshwara) and Mudukuthore hill. All five temples are open daily, while the grand Pancha Linga Darshana festival is held periodically on rare Kartika Amavasya alignments.",
  },
  {
    id: "route-central-kerala-guruvayur-thrissur-circuit",
    slug: "central-kerala-guruvayur-thrissur-circuit",
    title: {
      en: "Central Kerala Guruvayur & Thrissur Circuit",
      te: "",
    },
    description:
      "Central Kerala's quintessential pilgrimage corridor linking the 'Bhooloka Vaikuntam' of Guruvayur and the ancient Shaiva cultural heart of Thrissur's Vadakkunnathan with the powerful Shakti shrines of Kodungallur and Chottanikkara, concluding at the celebrated Shaiva Kshetras of Vaikom and Ettumanoor in Kottayam.",
    theme: "Bhakti, Shakta & Classical Kerala Temple Architecture",
    geographicSpan: "Central Kerala (Thrissur, Ernakulam, Kottayam)",
    waypoints: [
      {
        templeId: "temple-guruvayur-sri-krishna-temple",
        templeSlug: "guruvayur-sri-krishna-temple",
        templeName: {
          en: "Guruvayur Sri Krishna Temple",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 10.5945,
          lng: 76.039,
        },
        recommendedStay: "Half Day (Early Morning Nirmalya Darshan)",
        notes:
          "Begin with the 3:00 AM Nirmalya Darshanam. Traditional dress (mundu for men; saree/salwar/long skirt for women) is strictly enforced. Optionally pair with nearby Mammiyoor Mahadeva Temple.",
      },
      {
        templeId: "temple-vadakkunnathan-temple",
        templeSlug: "vadakkunnathan-temple",
        templeName: {
          en: "Vadakkunnathan Temple, Thrissur",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 10.52444,
          lng: 76.21444,
        },
        recommendedStay: "2-3 Hours",
        notes:
          "Set atop Thekkinkadu Maidan in central Thrissur; renowned for its ghee-covered Shiva lingam, classical Koothambalam theatre, ancient murals, and the annual Thrissur Pooram.",
      },
      {
        templeId: "temple-kodungallur-sree-kurumba-bhagavathy-temple",
        templeSlug: "kodungallur-sree-kurumba-bhagavathy-temple",
        templeName: {
          en: "Kodungallur Sree Kurumba Bhagavathy Temple",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 10.226833,
          lng: 76.198425,
        },
        recommendedStay: "2 Hours",
        notes:
          "Historic mother-shrine of Kerala's Bhadrakali tradition at ancient Muziris (Kodungallur), celebrated for the Bharani and Thalappoli festivals.",
      },
      {
        templeId: "temple-chottanikkara-bhagavathy-temple",
        templeSlug: "chottanikkara-bhagavathy-temple",
        templeName: {
          en: "Chottanikkara Bhagavathy Temple",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 9.933167,
          lng: 76.391417,
        },
        recommendedStay: "Half Day (Morning or Evening Guruthi)",
        notes:
          "Devi is worshipped as Saraswati in white (morning), Lakshmi in crimson (noon), and Durga in blue (evening). Visit both Melkkavu (Rajarajeswari) and Keezhkavu (Bhadrakali) shrines.",
      },
      {
        templeId: "temple-vaikom-mahadeva-temple",
        templeSlug: "vaikom-mahadeva-temple",
        templeName: {
          en: "Vaikom Sree Mahadeva Temple",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 9.749944,
          lng: 76.395972,
        },
        recommendedStay: "2-3 Hours",
        notes:
          "Known as Dakshina Kashi and part of the sacred Khara Pratishtha Shaiva triad with Ettumanoor and Kaduthuruthy; famed for Vaikathashtami and Prathal Annadanam.",
      },
      {
        templeId: "temple-ettumanoor-mahadeva-temple",
        templeSlug: "ettumanoor-mahadeva-temple",
        templeName: {
          en: "Ettumanoor Mahadeva Temple",
          te: "",
        },
        order: 6,
        coordinates: {
          lat: 9.67375,
          lng: 76.561194,
        },
        recommendedStay: "2-3 Hours",
        notes:
          "Renowned for the iconic 16th-century Pradosha Nritham mural, the perennial oil lamp (Thookkuvilakku), and the golden Ezharaponnana elephants displayed during the Kumbham festival.",
      },
    ],
    status: "published",
    isFeatured: true,
    stateSlug: "kerala",
    totalDistanceKm: 185,
    estimatedDays: 3,
    suggestedDuration: "3 Days / 2 Nights",
    transportAdvice:
      "Well connected via Kochi International Airport (COK) and railheads at Thrissur, Ernakulam, and Kottayam. Travel south along NH 66 and SH 15 by car or KSRTC buses. Plan darshan around strict Kerala temple timings (4:00 AM - 11:30 AM and 5:00 PM - 8:00 PM) and carry traditional attire (mundu/saree) for inner sanctum entry.",
  },
  {
    id: "route-kasaragod-kannur-sacred-temple-circuit",
    slug: "kasaragod-kannur-sacred-temple-circuit",
    title: {
      en: "Kasaragod & North Kannur Coastal Temple Trail",
      te: "",
    },
    description:
      "A serene coastal pilgrimage through northernmost Kerala where Tulu Nadu and Kolathunadu temple traditions meet, visiting Kerala's only lake temple at Ananthapura, the apsidal-roofed Siddhivinayaka shrine of Madhur, the timber-carved Madiyan Kulom temple, Payyanur's ancient Subrahmanya shrine, and Trichambaram Sri Krishna Temple.",
    theme: "Tulu Nadu–Malabar Vaishnava, Ganapati & Subrahmanya Heritage",
    geographicSpan: "Kasaragod & northern Kannur districts, North Kerala",
    waypoints: [
      {
        templeId: "temple-ananthapura-lake-temple-kasaragod",
        templeSlug: "ananthapura-lake-temple-kasaragod",
        templeName: {
          en: "Ananthapura Lake Temple",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 12.5841,
          lng: 74.9817,
        },
        notes:
          "Near Kumbla in Kasaragod; Kerala's only lake temple, revered as the moolasthanam (original seat) of Sree Padmanabhaswamy of Thiruvananthapuram.",
      },
      {
        templeId: "temple-madhur-siddhivinayaka-temple",
        templeSlug: "madhur-siddhivinayaka-temple",
        templeName: {
          en: "Madhur Sri Madanantheshwara Siddhivinayaka Temple",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 12.5432,
          lng: 75.0185,
        },
        notes:
          "Located on the banks of the Madhuvahini River near Kasaragod town; renowned for its three-tiered copper-roofed Gajarishta architecture and Appa prasadam.",
      },
      {
        templeId:
          "temple-madiyan-koolom-kshetrapalaka-temple-kanhangad-municipality",
        templeSlug:
          "madiyan-koolom-kshetrapalaka-temple-kanhangad-municipality",
        templeName: {
          en: "Madiyan Kulom Kshetrapala Temple",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 12.3455,
          lng: 75.0837,
        },
        notes:
          "Stay in Kanhangad or Bekal; celebrated for intricate wooden sculptures depicting Ramayana and Puranic episodes alongside traditional Theyyam rituals.",
      },
      {
        templeId:
          "temple-payyannur-subrahmanya-swamy-temple-payyannur-municipality",
        templeSlug: "payyannur-subrahmanya-swamy-temple-payyannur-municipality",
        templeName: {
          en: "Payyanur Sree Subrahmanya Swami Temple",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 12.1045,
          lng: 75.2036,
        },
        notes:
          "Historic Murugan shrine in Payyanur, Kannur district, noted for its traditional Kerala architecture and Aradhana Mahotsavam.",
      },
      {
        templeId: "temple-trichambaram-sri-krishna-temple-kannur",
        templeSlug: "trichambaram-sri-krishna-temple-kannur",
        templeName: {
          en: "Trichambaram Sri Krishna Temple",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 12.0372,
          lng: 75.3679,
        },
        notes:
          "Located in Taliparamba, Kannur district; revered as 'Dakshina Brindavanam' with 15th–16th century murals and the vibrant 14-day Thidambu Nritham festival.",
      },
    ],
    status: "published",
    isFeatured: false,
    stateSlug: "kerala",
    totalDistanceKm: 95,
    estimatedDays: 2,
    suggestedDuration: "2 days",
    transportAdvice:
      "Start from Kasaragod or Mangaluru (IXE airport is ~60 km north of Ananthapura) and travel south along NH 66 toward Payyanur and Taliparamba. Regular trains and buses connect Kasaragod, Kanhangad, Payyanur, and Kannur.",
  },
  {
    id: "route-kerala-108-shivalayas-thrissur-palakkad-trail",
    slug: "kerala-108-shivalayas-thrissur-palakkad-trail",
    title: {
      en: "Kerala 108 Shivalayas — Thrissur & Palakkad Sacred Shaiva Trail",
      te: "",
    },
    description:
      "A heritage Shaiva pilgrimage tracing legendary Parasurama-era 108 Shivalaya shrines from coastal Kodungallur and the cultural heart of Thrissur through rock-cut cave sanctuaries into the Bharathapuzha valley and Palakkad's historic Dakshina Kashi at Kalpathy.",
    theme: "Parasurama 108 Shivalaya Shaiva Heritage",
    geographicSpan: "Thrissur & Palakkad districts, Central Kerala",
    waypoints: [
      {
        templeId: "temple-thiruvanchikulam-mahadeva-temple-thrissur",
        templeSlug: "thiruvanchikulam-mahadeva-temple-thrissur",
        templeName: {
          en: "Thiruvanchikulam Mahadeva Temple",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 10.2108,
          lng: 76.2028,
        },
        notes:
          "Accessible from Kodungallur or Thrissur (38 km); among the oldest Shiva temples in Kerala and the state's sole Paadal Petra Sthalam.",
      },
      {
        templeId: "temple-kerala-peruvanam-mahadeva-temple",
        templeSlug: "kerala-peruvanam-mahadeva-temple",
        templeName: {
          en: "Peruvanam Mahadeva Temple",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 10.4278,
          lng: 76.2153,
        },
        notes:
          "Located in Cherpu (12 km south of Thrissur); renowned for its rare two-tiered Madathilappan sanctum and Peruvanam Pooram.",
      },
      {
        templeId: "temple-vadakkunnathan-temple",
        templeSlug: "vadakkunnathan-temple",
        templeName: {
          en: "Vadakkunnathan Temple, Thrissur",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 10.5244,
          lng: 76.2144,
        },
        notes:
          "Overnight in Thrissur city center; foremost of the 108 Shivalayas, celebrated for its UNESCO-recognized timber architecture and ghee-mounded lingam.",
      },
      {
        templeId: "temple-thrikkur-mahadeva-cave-temple-vendore",
        templeSlug: "thrikkur-mahadeva-cave-temple-vendore",
        templeName: {
          en: "Thrikkur Mahadeva Cave Temple",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 10.4631,
          lng: 76.2928,
        },
        notes:
          "Short drive southeast of Thrissur; an ancient hilltop rock-cut cave Shiva shrine listed in the 108 Shivalaya canon.",
      },
      {
        templeId: "temple-killikurrissimangalam-mahadeva-temple-palakkad",
        templeSlug: "killikurrissimangalam-mahadeva-temple-palakkad",
        templeName: {
          en: "Killikkurissimangalam Mahadeva Temple",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 10.7685,
          lng: 76.4335,
        },
        notes:
          "Near Ottapalam (8 km) on the Bharathapuzha banks; canonical 108 Shivalaya shrine also famed as the birthplace of poet Kunchan Nambiar.",
      },
      {
        templeId: "temple-thrippalur-mahadeva-temple-palakkad",
        templeSlug: "thrippalur-mahadeva-temple-palakkad",
        templeName: {
          en: "Thrippalur Mahadeva Temple",
          te: "",
        },
        order: 6,
        coordinates: {
          lat: 10.6542,
          lng: 76.5447,
        },
        notes:
          "Located near Alathur (5 km) beside the Gayathripuzha; a serene Parasurama 108 Shivalaya shrine with classic Kerala copper-roofed architecture.",
      },
      {
        templeId: "temple-kalpathy-viswanathaswamy-temple",
        templeSlug: "kalpathy-viswanathaswamy-temple",
        templeName: {
          en: "Kalpathy Sree Viswanathaswamy Temple",
          te: "",
        },
        order: 7,
        coordinates: {
          lat: 10.785,
          lng: 76.6475,
        },
        notes:
          "Stay in Palakkad town (3 km); revered as Dakshina Kashi in Kerala's oldest Agraharam heritage village, famous for the Kalpathy Ratholsavam.",
      },
    ],
    status: "published",
    isFeatured: true,
    stateSlug: "kerala",
    totalDistanceKm: 152,
    estimatedDays: 2,
    suggestedDuration: "2 days",
    transportAdvice:
      "Use Thrissur (TCR) and Palakkad Junction (PGT) as rail anchors, with Cochin (COK) or Coimbatore (CJB) as nearest airports. A hired car along NH-66 and NH-544 lets you cover the four Thrissur shrines on Day 1 and the three Palakkad shrines on Day 2 within standard morning and evening temple hours.",
  },
  {
    id: "route-kerala-bhagavathy-devi-shakti-circuit",
    slug: "kerala-bhagavathy-devi-shakti-circuit",
    title: {
      en: "Kerala Maha Bhagavathy & Devi Shakti Circuit",
      te: "",
    },
    description:
      "A statewide Shakti and sacred grove pilgrimage spanning Kerala from Malabar to Travancore, uniting revered Bhagavathy shrines—Kadampuzha, Kodungallur, Chottanikkara, Chettikulangara, and Attukal—with the ancient Nagaraja sacred grove of Mannarasala.",
    theme: "Bhagavathy, Shakti & Sacred Grove Worship",
    geographicSpan:
      "Malappuram, Thrissur, Ernakulam, Alappuzha & Thiruvananthapuram districts, Kerala",
    waypoints: [
      {
        templeId: "temple-kadampuzha-bhagavathy-temple",
        templeSlug: "kadampuzha-bhagavathy-temple",
        templeName: {
          en: "Kadampuzha Bhagavathy Temple",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 10.9467,
          lng: 76.0462,
        },
        notes:
          "Located near Valanchery in Malappuram district; consecrated by Adi Shankaracharya and known for the Muttarukkal (coconut-breaking) offering to remove obstacles.",
      },
      {
        templeId: "temple-kodungallur-sree-kurumba-bhagavathy-temple",
        templeSlug: "kodungallur-sree-kurumba-bhagavathy-temple",
        templeName: {
          en: "Kodungallur Sree Kurumba Bhagavathy Temple",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 10.2219,
          lng: 76.1972,
        },
        notes:
          "Ancient Bhadrakali shrine in historic Muziris/Kodungallur, Thrissur district; stop en route to Kochi with lodging available in Kodungallur or Thrissur.",
      },
      {
        templeId: "temple-chottanikkara-bhagavathy-temple",
        templeSlug: "chottanikkara-bhagavathy-temple",
        templeName: {
          en: "Chottanikkara Bhagavathy Temple",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 9.9327,
          lng: 76.3917,
        },
        notes:
          "Stay in Ernakulam/Kochi; the Goddess is worshipped as Saraswathy in the morning, Lakshmi at noon, and Durga in the evening, followed by Guruthi pooja at Keezhkavu.",
      },
      {
        templeId: "temple-mannarasala-sree-nagaraja-temple",
        templeSlug: "mannarasala-sree-nagaraja-temple",
        templeName: {
          en: "Mannarasala Sree Nagaraja Temple",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 9.2981,
          lng: 76.4622,
        },
        notes:
          "Set amid a dense sacred serpent grove (kavu) near Haripad, Alappuzha district; uniquely officiated by a chief priestess known as Mannarasala Valiya Amma.",
      },
      {
        templeId: "temple-chettikulangara-devi-temple-alappuzha",
        templeSlug: "chettikulangara-devi-temple-alappuzha",
        templeName: {
          en: "Chettikulangara Sree Bhagavathy Temple",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 9.2422,
          lng: 76.5042,
        },
        notes:
          "Located near Mavelikkara, Alappuzha district; celebrated for its towering stone lamp (Chanthattam/Aalvilakku) and the Kumbha Bharani Kettukazhcha pageant.",
      },
      {
        templeId: "temple-attukal-bhagavathy-temple",
        templeSlug: "attukal-bhagavathy-temple",
        templeName: {
          en: "Attukal Bhagavathy Temple",
          te: "",
        },
        order: 6,
        coordinates: {
          lat: 8.4694,
          lng: 76.9522,
        },
        notes:
          "Conclude in Thiruvananthapuram; revered as the 'Sabarimala of Women' and host to the massive annual Attukal Pongala offering.",
      },
    ],
    status: "published",
    isFeatured: false,
    stateSlug: "kerala",
    totalDistanceKm: 352,
    estimatedDays: 4,
    suggestedDuration: "4 days",
    transportAdvice:
      "Well connected along NH 66 and Kerala's main railway corridor (Tirur, Thrissur, Ernakulam, Haripad, Kayamkulam, and Thiruvananthapuram). Hire a private car for flexible early-morning darshan timings.",
  },
  {
    id: "route-kerala-nalambalam-ramayana-circuit",
    slug: "kerala-nalambalam-ramayana-circuit",
    title: {
      en: "Kerala Nalambalam Ramayana Circuit",
      te: "",
    },
    description:
      "The sacred one-day Ramayana pilgrimage of Kerala dedicated to the four sons of King Dasharatha—Lord Rama at Thriprayar, Bharata at Irinjalakuda Koodalmanikyam, Lakshmana at Thirumoozhikkulam, and Shatrughna at Payammal—traditionally undertaken in strict canonical sequence during the monsoon month of Karkidakam (Ramayana Masam).",
    theme: "Ramayana Heritage & Karkidakam Single-Day Yatra",
    geographicSpan: "Central Kerala (Thrissur & Ernakulam Districts)",
    waypoints: [
      {
        templeId: "temple-triprayar-sree-rama-temple",
        templeSlug: "triprayar-sree-rama-temple",
        templeName: {
          en: "Thriprayar Sree Rama Temple",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 10.414159,
          lng: 76.115486,
        },
        recommendedStay: "1-2 Hours (Early Morning / Usha Pooja)",
        notes:
          "First mandatory stop of the Nalambalam Yatra on the banks of the Theevra River. Worship Lord Rama (Trimurti aspect) before sunrise; Meenoottu (feeding sacred river fish) and Vedi Vazhipadu are traditional offerings.",
      },
      {
        templeId: "temple-koodalmanikyam-temple-irinjalakuda",
        templeSlug: "koodalmanikyam-temple-irinjalakuda",
        templeName: {
          en: "Koodalmanikyam Temple, Irinjalakuda",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 10.3466,
          lng: 76.2012,
        },
        recommendedStay: "1-2 Hours (Before Pantheeradi Pooja)",
        notes:
          "Second stop, dedicated to Lord Bharata (Sangameswara)—the only major ancient temple in India exclusively for Bharata. Noted for its lotus-garland offering and absence of camphor or incense in worship.",
      },
      {
        templeId:
          "temple-thirumoozhikkulam-sree-lakshmanaperumal-temple-ernakulam",
        templeSlug: "thirumoozhikkulam-sree-lakshmanaperumal-temple-ernakulam",
        templeName: {
          en: "Thirumoozhikkulam Sree Lakshmanaperumal Temple",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 10.187891,
          lng: 76.325305,
        },
        recommendedStay: "1-2 Hours (Before Ucha Pooja)",
        notes:
          "Third stop, a revered Malai Nadu Divya Desam on the Chalakudy River dedicated to Lord Lakshmana. Located near Nedumbassery/Angamaly.",
      },
      {
        templeId: "temple-payammal-shatrughna-swamy-temple-thrissur",
        templeSlug: "payammal-shatrughna-swamy-temple-thrissur",
        templeName: {
          en: "Payammal Sree Shatrughna Swamy Temple",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 10.3239,
          lng: 76.2211,
        },
        recommendedStay: "1-2 Hours (Afternoon / Evening)",
        notes:
          "Fourth and concluding stop near Irinjalakuda, dedicated to Lord Shatrughna holding the Sudarshana Chakra. Many devotees return briefly to Thriprayar in the evening to complete the auspicious circle.",
      },
    ],
    status: "published",
    isFeatured: true,
    stateSlug: "kerala",
    totalDistanceKm: 85,
    estimatedDays: 1,
    suggestedDuration: "1 Full Day (4:30 AM - 6:00 PM)",
    transportAdvice:
      "Start from Thriprayar by 4:30-5:00 AM by private cab or KSRTC special Nalambalam pilgrimage buses (widely operated during Karkidakam, mid-July to mid-August) to complete all four temples before midday Ucha Pooja or evening Athazha Pooja. Nearest airport is Kochi (COK, ~10 km from Thirumoozhikkulam) and major railheads are Thrissur and Irinjalakuda.",
  },
  {
    id: "route-kottayam-shiva-saraswathy-devi-circuit",
    slug: "kottayam-shiva-saraswathy-devi-circuit",
    title: {
      en: "Kottayam Tri-Shivalaya & Dakshina Mookambika Circuit",
      te: "",
    },
    description:
      "A compact Central Kerala pilgrimage combining the revered same-day Khara Pratishtha Shiva triad—Vaikom, Kaduthuruthy, and Ettumanoor—with the Karthyayani Devi shrine of Kumaranalloor and Kerala's foremost Saraswathy temple at Panachikkadu (Dakshina Mookambika).",
    theme: "Central Kerala Shaiva & Saraswathy–Bhagavathy Worship",
    geographicSpan: "Kottayam district, Central Kerala",
    waypoints: [
      {
        templeId: "temple-vaikom-mahadeva-temple",
        templeSlug: "vaikom-mahadeva-temple",
        templeName: {
          en: "Vaikom Sree Mahadeva Temple",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 9.7478,
          lng: 76.3953,
        },
        notes:
          "Begin at dawn in Vaikom near Vembanad Lake; revered as Dakshina Kashi and the first of the three Khara Pratishtha Shiva shrines.",
      },
      {
        templeId: "temple-kaduthuruthy-thaliyil-mahadeva-temple-vaikom",
        templeSlug: "kaduthuruthy-thaliyil-mahadeva-temple-vaikom",
        templeName: {
          en: "Kaduthuruthy Thaliyil Mahadeva Temple",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 9.7667,
          lng: 76.4892,
        },
        notes:
          "Hilltop Shiva shrine in Kaduthuruthy forming the central link of the Vaikom–Kaduthuruthy–Ettumanoor morning darshan tradition.",
      },
      {
        templeId: "temple-ettumanoor-mahadeva-temple",
        templeSlug: "ettumanoor-mahadeva-temple",
        templeName: {
          en: "Ettumanoor Sree Mahadeva Temple",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 9.6708,
          lng: 76.5608,
        },
        notes:
          "Complete the triad before noon; renowned for its 16th-century Pradosha Nritham mural on the gopuram and the golden Ezharaponnana (seven-and-a-half elephants).",
      },
      {
        templeId: "temple-kerala-kumaranalloor-devi-temple",
        templeSlug: "kerala-kumaranalloor-devi-temple",
        templeName: {
          en: "Kumaranalloor Devi Temple",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 9.6223,
          lng: 76.5335,
        },
        notes:
          "Stay in Kottayam town; ancient Karthyayani Bhagavathy temple featuring rare nalambalam architecture and celebrated for the Thrikkarthika lamp festival.",
      },
      {
        templeId:
          "temple-panachikkadu-dakshina-mookambika-temple-pallam-block-panchayat",
        templeSlug:
          "panachikkadu-dakshina-mookambika-temple-pallam-block-panchayat",
        templeName: {
          en: "Panachikkadu Dakshina Mookambika Saraswathy Temple",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 9.5356,
          lng: 76.5602,
        },
        notes:
          "Serene creekside shrine near Kottayam consecrated to Goddess Saraswathy, visited year-round for Vidyarambham (initiation into learning).",
      },
    ],
    status: "published",
    isFeatured: false,
    stateSlug: "kerala",
    totalDistanceKm: 49,
    estimatedDays: 2,
    suggestedDuration: "1–2 days",
    transportAdvice:
      "Easily accessed from Kottayam Railway Station or Cochin International Airport (COK, ~70 km from Vaikom). Devotees traditionally start at Vaikom at dawn to complete Vaikom, Kaduthuruthy, and Ettumanoor before Uchapooja (noon), then visit Kumaranalloor and Panachikkadu in the evening or next morning.",
  },
  {
    id: "route-malai-nadu-divya-desams-central-kerala",
    slug: "malai-nadu-divya-desams-central-kerala",
    title: {
      en: "Malai Nadu Divya Desams — Central Kerala Circuit",
      te: "",
    },
    description:
      "A sacred Vaishnava pilgrimage covering six of the thirteen Malai Nadu Divya Desams sung by the Azhwars across central Kerala, from the banks of the Bharathapuzha at Thirunavaya and Thirumittacode through Kochi's Vamanamoorthy and Lakshmana shrines down to the Pamba basin at Thiruvalla and Aranmula.",
    theme: "Vaishnava Divya Desam Pilgrimage (Malai Nadu)",
    geographicSpan:
      "Malappuram, Palakkad, Ernakulam & Pathanamthitta districts, Central Kerala",
    waypoints: [
      {
        templeId: "temple-thirunavaya-navamukunda-temple-malappuram",
        templeSlug: "thirunavaya-navamukunda-temple-malappuram",
        templeName: {
          en: "Thirunavaya Navamukunda Temple",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 10.8672,
          lng: 75.9844,
        },
        notes:
          "Base in Tirur (10 km) or Kuttippuram (12 km); revered Vaishnava shrine on the banks of the Bharathapuzha famous for Karkidaka Vavu rituals.",
      },
      {
        templeId: "temple-thirumittacode-uyyavantha-perumal-temple",
        templeSlug: "thirumittacode-uyyavantha-perumal-temple",
        templeName: {
          en: "Thirumittacode Uyyavantha Perumal Temple (Anchumoorthy)",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 10.7689,
          lng: 76.1436,
        },
        notes:
          "Easily reached from Pattambi (8 km) or Shoranur Junction (20 km); associated with Arjuna in the Kerala Pandava tradition.",
      },
      {
        templeId: "temple-kerala-thirumoozhikkulam-lakshmana-temple",
        templeSlug: "kerala-thirumoozhikkulam-lakshmana-temple",
        templeName: {
          en: "Thirumoozhikkulam Sree Lakshmana Perumal Temple",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 10.1937,
          lng: 76.3315,
        },
        notes:
          "Stay near Angamaly (10 km), Aluva (15 km), or Nedumbassery; situated on the Chalakudy River and also part of the Nalambalam circuit.",
      },
      {
        templeId: "temple-thrikkakara-vamanamoorthy-temple",
        templeSlug: "thrikkakara-vamanamoorthy-temple",
        templeName: {
          en: "Thrikkakara Vamanamoorthy Temple",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 10.0322,
          lng: 76.3278,
        },
        notes:
          "Overnight in Kochi or Edappally (5 km); celebrated as the focal temple of Onam and King Mahabali's legend.",
      },
      {
        templeId:
          "temple-thiru-alamthuruthy-mahamaya-temple-thiruvalla-pathanamthitta",
        templeSlug:
          "thiru-alamthuruthy-mahamaya-temple-thiruvalla-pathanamthitta",
        templeName: {
          en: "Thiruvalla Sree Vallabha Temple",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 9.3833,
          lng: 76.5742,
        },
        notes:
          "Comfortable hotel options in Thiruvalla town; noted for its monolithic granite Garuda flagstaff (Garudakambam) and nightly Kathakali offering.",
      },
      {
        templeId: "temple-aranmula-parthasarathy-temple",
        templeSlug: "aranmula-parthasarathy-temple",
        templeName: {
          en: "Aranmula Parthasarathy Temple",
          te: "",
        },
        order: 6,
        coordinates: {
          lat: 9.3276,
          lng: 76.6889,
        },
        notes:
          "Stay in Chengannur (10 km) or Thiruvalla (18 km); set on the Pamba River and renowned for the Vallasadya feast and Aranmula Kannadi craft.",
      },
    ],
    status: "published",
    isFeatured: true,
    stateSlug: "kerala",
    totalDistanceKm: 256,
    estimatedDays: 3,
    suggestedDuration: "3 days",
    transportAdvice:
      "Fly into Kozhikode (CCJ) or Cochin International Airport (COK), or use rail hubs at Tirur, Shoranur, Aluva, Ernakulam, and Thiruvalla. A hired cab or self-drive car via NH-66, NH-544, and MC Road (SH-1) is best to align with Kerala temple darshan hours (typically 5:00 AM–11:30 AM and 5:00 PM–8:00 PM).",
  },
  {
    id: "route-malai-nadu-divya-desams-south-kerala-kanyakumari",
    slug: "malai-nadu-divya-desams-south-kerala-kanyakumari",
    title: {
      en: "Malai Nadu Divya Desams — South Kerala & Kanyakumari Circuit",
      te: "",
    },
    description:
      "The southern half of the 13 Malai Nadu Divya Desams, linking the four Panchapandava Vaishnava shrines around Changanassery and Chengannur with Sree Padmanabhaswamy in Thiruvananthapuram and the historic Venad-era shrines of Thiruvattar and Thirupathisaram in Kanyakumari district.",
    theme: "Vaishnava Divya Desam Pilgrimage (Panchapandava & Venad Shrines)",
    geographicSpan:
      "Kottayam, Alappuzha, Thiruvananthapuram (Kerala) & Kanyakumari (Tamil Nadu)",
    waypoints: [
      {
        templeId: "temple-thrikkodithanam-mahavishnu-temple-kottayam",
        templeSlug: "thrikkodithanam-mahavishnu-temple-kottayam",
        templeName: {
          en: "Thirukkadithanam Mahavishnu Temple",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 9.4525,
          lng: 76.5578,
        },
        notes:
          "Base in Changanassery (3 km) or Thiruvalla (10 km); revered as the Sahadeva shrine among the Panchapandava temples.",
      },
      {
        templeId: "temple-thiruvanvandoor-mahavishnu-temple-chengannur-taluk",
        templeSlug: "thiruvanvandoor-mahavishnu-temple-chengannur-taluk",
        templeName: {
          en: "Thiruvanvandoor Mahavishnu Temple (Pambanaiyappan)",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 9.3497,
          lng: 76.5975,
        },
        notes:
          "Close to Chengannur (6 km) and Thiruvalla (8 km); associated with Nakula and praised in Nammazhwar's Thiruvaimozhi.",
      },
      {
        templeId: "temple-thrichittatt-mahavishnu-temple-chengannur",
        templeSlug: "thrichittatt-mahavishnu-temple-chengannur",
        templeName: {
          en: "Thrichittatt Mahavishnu Temple (Imayavarappar)",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 9.3159,
          lng: 76.6152,
        },
        notes:
          "Located 2 km from Chengannur railway station; associated with Yudhishthira and easy to pair with Thirupuliyoor.",
      },
      {
        templeId: "temple-thirupuliyoor-mahavishnu-temple-alappuzha",
        templeSlug: "thirupuliyoor-mahavishnu-temple-alappuzha",
        templeName: {
          en: "Thirupuliyoor Mahavishnu Temple (Mayapiran)",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 9.3122,
          lng: 76.5889,
        },
        notes:
          "4 km west of Chengannur; associated with Bhima and conveniently visited in the same morning loop.",
      },
      {
        templeId: "temple-sree-padmanabhaswamy-temple",
        templeSlug: "sree-padmanabhaswamy-temple",
        templeName: {
          en: "Sree Padmanabhaswamy Temple, Thiruvananthapuram",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 8.4828,
          lng: 76.9436,
        },
        notes:
          "Overnight in Thiruvananthapuram near East Fort; strict traditional dress code (mundu/dhoti for men, saree/mundu for women) is mandatory.",
      },
      {
        templeId: "temple-thiruvattar-adikesava-perumal-temple",
        templeSlug: "thiruvattar-adikesava-perumal-temple",
        templeName: {
          en: "Thiruvattar Adikesava Perumal Temple",
          te: "",
        },
        order: 6,
        coordinates: {
          lat: 8.3292,
          lng: 77.2669,
        },
        notes:
          "Visit from Thiruvananthapuram or Nagercoil (30 km); celebrated for its 22-foot reclining Adikesava Perumal and Travancore-style wood carvings.",
      },
      {
        templeId: "temple-thirupathisaram-thiruvazhmarban-temple",
        templeSlug: "thirupathisaram-thiruvazhmarban-temple",
        templeName: {
          en: "Thirupathisaram Thiruvazhmarban Temple",
          te: "",
        },
        order: 7,
        coordinates: {
          lat: 8.2108,
          lng: 77.4547,
        },
        notes:
          "Stay in Nagercoil (6 km) or Kanyakumari (22 km); revered as the ancestral village of Nammazhwar's mother, Udayanangai.",
      },
    ],
    status: "published",
    isFeatured: true,
    stateSlug: "kerala",
    totalDistanceKm: 233,
    estimatedDays: 3,
    suggestedDuration: "3 days",
    transportAdvice:
      "Use Chengannur Railway Station as the base to cover the four Panchapandava shrines in one morning by cab or auto, then continue south by road (MC Road/NH-66) or train to Thiruvananthapuram Central (TVC) and onward by car to Thiruvattar and Thirupathisaram near Nagercoil. Nearest airport is Trivandrum International Airport (TRV).",
  },
  {
    id: "route-north-malabar-sacred-pilgrimage-circuit",
    slug: "north-malabar-sacred-pilgrimage-circuit",
    title: {
      en: "North Malabar Sacred Heritage Circuit",
      te: "",
    },
    description:
      "An authentic pilgrimage across North Kerala's Malabar heartland, linking the royal Shaiva seat of Rajarajeshwara at Taliparamba and the egalitarian Theyyam shrine of Parassinikadavu Muthappan with the forest shrines of Kottiyoor and Thirunelli in the Western Ghats, before descending to Vatakara's Kalaripayattu heritage shrine at Lokanarkavu and the Zamorins' historic Tali Mahakshetram in Kozhikode.",
    theme: "Shaiva, Vaishnava & Malabar Theyyam Heritage",
    geographicSpan: "Kannur, Wayanad & Kozhikode districts, North Kerala",
    waypoints: [
      {
        templeId: "temple-rajarajeshwara-temple-taliparamba",
        templeSlug: "rajarajeshwara-temple-taliparamba",
        templeName: {
          en: "Sree Rajarajeshwara Temple, Taliparamba",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 12.0436,
          lng: 75.3607,
        },
        notes:
          "Base in Taliparamba or Kannur; one of the 108 ancient Shivalayas of Kerala where Neyyvilakku (ghee lamp) offerings are traditional.",
      },
      {
        templeId: "temple-parassinikkadavu-muthappan-temple",
        templeSlug: "parassinikkadavu-muthappan-temple",
        templeName: {
          en: "Parassinikadavu Sree Muthappan Temple",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 11.9852,
          lng: 75.3948,
        },
        notes:
          "Located on the Valapattanam River; attend the dawn or evening Muthappan Theyyam ritual, with free meals (annadanam) and riverside lodges available.",
      },
      {
        templeId: "temple-kottiyoor-mahadeva-temple-kannur",
        templeSlug: "kottiyoor-mahadeva-temple-kannur",
        templeName: {
          en: "Kottiyoor Mahadeva Temple",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 11.8744,
          lng: 75.8622,
        },
        notes:
          "Twin shrines (Ikkare and Akkare Kottiyoor) on the Bavali River associated with Daksha Yaga; Ikkare Kottiyoor is open year-round while Akkare opens during Vaishakha Mahotsavam.",
      },
      {
        templeId: "temple-thirunelli-maha-vishnu-temple",
        templeSlug: "thirunelli-maha-vishnu-temple",
        templeName: {
          en: "Thirunelli Mahavishnu Temple",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 11.9114,
          lng: 75.9958,
        },
        notes:
          "Stay overnight near Thirunelli or Mananthavady in Wayanad; revered as Dakshina Kashi for ancestral rites along the Papanasini stream in the Brahmagiri Hills.",
      },
      {
        templeId: "temple-lokanarkavu-temple-vatakara",
        templeSlug: "lokanarkavu-temple-vatakara",
        templeName: {
          en: "Lokanarkavu Temple, Vatakara",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 11.6083,
          lng: 75.6226,
        },
        notes:
          "Stop at Memunda near Vatakara; famed Bhagavathy shrine associated with Thacholi Othenan and the martial tradition of Kalaripayattu.",
      },
      {
        templeId: "temple-tali-mahakshetram-kozhikode",
        templeSlug: "tali-mahakshetram-kozhikode",
        templeName: {
          en: "Tali Mahakshetram (Tali Shiva Temple), Kozhikode",
          te: "",
        },
        order: 6,
        coordinates: {
          lat: 11.2488,
          lng: 75.7867,
        },
        notes:
          "Conclude in Kozhikode city; 14th-century granite-and-laterite shrine patronized by the Zamorins and famous for the annual Revathi Pattathanam scholarly assembly.",
      },
    ],
    status: "published",
    isFeatured: false,
    stateSlug: "kerala",
    totalDistanceKm: 253,
    estimatedDays: 4,
    suggestedDuration: "4 days",
    transportAdvice:
      "Fly into Kannur International Airport (CNN) or arrive at Kannur Railway Station to begin at Taliparamba, and depart from Kozhikode (CCJ/CLT). A hired car or taxi is ideal for the Western Ghats stretches between Kottiyoor, Thirunelli, and Vatakara.",
  },
  {
    id: "route-travancore-south-kerala-maha-kshetra-circuit",
    slug: "travancore-south-kerala-maha-kshetra-circuit",
    title: {
      en: "Travancore & South Kerala Maha Kshetra Circuit",
      te: "",
    },
    description:
      "A grand South Kerala pilgrimage traversing the historic Travancore heartland from Thiruvananthapuram's royal Divya Desam of Sree Padmanabhaswamy and the Attukal Shakti shrine northward through the ancient serpent grove of Mannarasala and the Pamba-side Parthasarathy shrine at Aranmula, culminating in the forest-hill ascent to Sabarimala Sree Dharma Sastha.",
    theme: "Royal Travancore Vaishnava, Shakta, Naga & Ayyappa Heritage",
    geographicSpan:
      "South Kerala (Thiruvananthapuram, Alappuzha, Pathanamthitta)",
    waypoints: [
      {
        templeId: "temple-sree-padmanabhaswamy-temple",
        templeSlug: "sree-padmanabhaswamy-temple",
        templeName: {
          en: "Sree Padmanabhaswamy Temple, Thiruvananthapuram",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 8.48278,
          lng: 76.94361,
        },
        recommendedStay: "Half Day (Morning Darshan)",
        notes:
          "Strict traditional dress code applies (mundu/dhoti for men with bare upper torso; saree or set-mundu for women). View the 18-foot reclining Ananthasayanam murti through three sacred doorways.",
      },
      {
        templeId: "temple-attukal-bhagavathy-temple",
        templeSlug: "attukal-bhagavathy-temple",
        templeName: {
          en: "Attukal Bhagavathy Temple",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 8.469861,
          lng: 76.9555,
        },
        recommendedStay: "2 Hours",
        notes:
          "Located 2 km southeast of East Fort; famed as the 'Sabarimala of Women' for the annual Attukal Pongala festival in Kumbham (Feb-Mar).",
      },
      {
        templeId: "temple-mannarasala-sree-nagaraja-temple",
        templeSlug: "mannarasala-sree-nagaraja-temple",
        templeName: {
          en: "Mannarasala Sree Nagaraja Temple",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 9.28975,
          lng: 76.445667,
        },
        recommendedStay: "Half Day (Morning Pooja)",
        notes:
          "Ancient sacred serpent grove (Kavu) near Haripad, uniquely presided over by the matriarchal chief priestess (Mannarasala Amma). Famous for Uruli Kamazhthal vow and Ayilyam festivals.",
      },
      {
        templeId: "temple-aranmula-parthasarathy-temple",
        templeSlug: "aranmula-parthasarathy-temple",
        templeName: {
          en: "Aranmula Parthasarathy Temple",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 9.328111,
          lng: 76.687889,
        },
        recommendedStay: "Half Day",
        notes:
          "One of the Malai Nadu Divya Desams on the banks of the Pamba River; custodian of the sacred Thanka Anki procession to Sabarimala and host of the Valla Sadya feast.",
      },
      {
        templeId: "temple-sabarimala-sree-dharma-sastha-temple",
        templeSlug: "sabarimala-sree-dharma-sastha-temple",
        templeName: {
          en: "Sabarimala Sree Dharma Sastha Temple",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 9.434611,
          lng: 77.081389,
        },
        recommendedStay: "1-2 Days (Trek via Pamba & Sannidhanam)",
        notes:
          "Open only during Mandala-Makaravilakku (mid-Nov to mid-Jan), Vishu, Onam, and the first five days of each Malayalam month. Online Virtual-Q booking is mandatory; private vehicles stop at Nilakkal with KSRTC shuttles to Pamba for the 4.5 km forest climb.",
      },
    ],
    status: "published",
    isFeatured: true,
    stateSlug: "kerala",
    totalDistanceKm: 265,
    estimatedDays: 4,
    suggestedDuration: "4 Days / 3 Nights",
    transportAdvice:
      "Start from Thiruvananthapuram (TRV airport / TVC railhead) via NH 66 north to Haripad (Mannarasala), then inland via SH 10/MC Road to Aranmula and onward to Nilakkal base camp for Sabarimala. Check the Sabarimala temple calendar before planning, as the shrine remains closed on most days outside monthly poojas and Mandala season. Kerala temples observe midday closures (typically 12:00 PM - 5:00 PM).",
  },
  {
    id: "route-amarkantak-maihar-vindhya-shakti-circuit",
    slug: "amarkantak-maihar-vindhya-shakti-circuit",
    title: {
      en: "Amarkantak, Maihar & Vindhya Shakti-Narmada Circuit",
      te: "",
    },
    description:
      "An uplifting Vindhya and Maikal highland pilgrimage connecting Maihar's hilltop Maa Sharda Devi shrine and Umaria's ancient Maa Birasini Devi temple with the sacred source of the Narmada River and Kalachuri Shaiva temples at Amarkantak, concluding at the 10th-century circular Chausath Yogini Temple above Bheraghat's Marble Rocks.",
    theme: "Vindhya-Maikal Shakti, Narmada Udgam & Kalachuri Yogini Heritage",
    geographicSpan:
      "Maihar, Umaria, Anuppur & Jabalpur districts, Vindhya-Maikal region (Madhya Pradesh)",
    waypoints: [
      {
        templeId: "temple-maa-sharda-devi-temple-maihar",
        templeSlug: "maa-sharda-devi-temple-maihar",
        templeName: {
          en: "Maa Sharda Devi Temple, Maihar",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 24.2654,
          lng: 80.7301,
        },
        notes:
          "Base in Maihar (1 night); ascend Trikuta Hill via 1,063 steps or ropeway for early morning darshan at this celebrated Vindhya Shakti shrine.",
      },
      {
        templeId: "temple-birasini-devi-temple-pali-umaria",
        templeSlug: "birasini-devi-temple-pali-umaria",
        templeName: {
          en: "Maa Birasini Devi Temple, Birsinghpur Pali",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 23.3612,
          lng: 81.0457,
        },
        notes:
          "Stop en route in Umaria district to offer prayers at the Kalachuri-era black-stone Kali shrine, deeply revered across Baghelkhand.",
      },
      {
        templeId: "temple-narmada-udgam-temple-amarkantak",
        templeSlug: "narmada-udgam-temple-amarkantak",
        templeName: {
          en: "Narmada Udgam Temple, Amarkantak",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 22.6746,
          lng: 81.7586,
        },
        notes:
          "Overnight in Amarkantak (1-2 nights) atop the Maikal Hills; attend serene evening Narmada aarti at the sacred kund marking the river's origin.",
      },
      {
        templeId:
          "temple-kalachuri-pataleshwar-mahadev-temple-amarkantak-anuppur",
        templeSlug: "kalachuri-pataleshwar-mahadev-temple-amarkantak-anuppur",
        templeName: {
          en: "Ancient Kalachuri Temples, Amarkantak",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 22.6725,
          lng: 81.7582,
        },
        notes:
          "Short walk south of Narmada Kund; explore the 10th-11th century Pataleshwar Mahadev, Machhendranath, and Karna temples built by Kalachuri kings.",
      },
      {
        templeId: "temple-chausath-yogini-temple-bhedaghat-jabalpur",
        templeSlug: "chausath-yogini-temple-bhedaghat-jabalpur",
        templeName: {
          en: "Chausath Yogini Temple, Bheraghat",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 23.1292,
          lng: 79.8017,
        },
        notes:
          "Conclude in Jabalpur (1 night); climb 108 steps above the Narmada Marble Rocks to the 10th-century open-air circular Yogini shrine with Gaurishankar at its center.",
      },
    ],
    status: "published",
    isFeatured: false,
    stateSlug: "madhya-pradesh",
    totalDistanceKm: 516,
    estimatedDays: 4,
    suggestedDuration: "4 days",
    transportAdvice:
      "Begin by rail at Maihar (MYR) or Katni Junction and travel by private vehicle through Umaria and Shahdol to the Amarkantak plateau, returning west via Dindori to Jabalpur (JLR airport and major railhead).",
  },
  {
    id: "route-khajuraho-orchha-bundelkhand-heritage-trail",
    slug: "khajuraho-orchha-bundelkhand-heritage-trail",
    title: {
      en: "Khajuraho & Bundelkhand Heritage Trail",
      te: "",
    },
    description:
      "A culturally rich pilgrimage across historic Bundelkhand linking the 10th-11th century Chandela Nagara shrines of Khajuraho—including the living Matangeshwar Temple—with the royal Bundela devotional legacy of Orchha's Chaturbhuj Temple and Datia's revered Tantric Shakti seat at Pitambara Peeth.",
    theme: "Chandela & Bundela Temple Architecture and Shakti Heritage",
    geographicSpan:
      "Chhatarpur, Niwari & Datia districts, Bundelkhand (Madhya Pradesh)",
    waypoints: [
      {
        templeId: "temple-kandariya-mahadeva-temple-khajuraho",
        templeSlug: "kandariya-mahadeva-temple-khajuraho",
        templeName: {
          en: "Kandariya Mahadeva Temple, Khajuraho",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 24.853,
          lng: 79.9196,
        },
        notes:
          "Base in Khajuraho (2 nights); begin at sunrise inside the Western Group of Temples to view the 31-meter Nagara shikhara dedicated to Lord Shiva.",
      },
      {
        templeId: "temple-matangeshwar-temple-khajuraho",
        templeSlug: "matangeshwar-temple-khajuraho",
        templeName: {
          en: "Lakshmana Temple, Khajuraho",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 24.852,
          lng: 79.9219,
        },
        notes:
          "Short walk within the Western Group enclosure; houses the sacred Vaikuntha Vishnu image consecrated by Chandela ruler Yashovarman.",
      },
      {
        templeId: "temple-matangeshwar-temple-khajuraho",
        templeSlug: "matangeshwar-temple-khajuraho",
        templeName: {
          en: "Vishwanath Temple, Khajuraho",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 24.8532,
          lng: 79.9222,
        },
        notes:
          "Adjacent inside the Western Group; notable for its twin-pavilion plan and monumental Nandi shrine facing the central Shiva garbhagriha.",
      },
      {
        templeId: "temple-matangeshwar-temple-khajuraho",
        templeSlug: "matangeshwar-temple-khajuraho",
        templeName: {
          en: "Matangeshwar Temple, Khajuraho",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 24.8506,
          lng: 79.9221,
        },
        notes:
          "Khajuraho's primary living temple just south of the ticketed Western Group fence; attend morning or evening aarti before the 2.5-meter Shiva lingam.",
      },
      {
        templeId: "temple-chaturbhuj-temple-orchha",
        templeSlug: "chaturbhuj-temple-orchha",
        templeName: {
          en: "Chaturbhuj Temple, Orchha",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 25.3507,
          lng: 78.6413,
        },
        notes:
          "Overnight in Orchha along the Betwa River; climb the towering 16th-century Bundela temple built for Rama and combine with darshan at adjacent Ram Raja Temple.",
      },
      {
        templeId: "temple-pitambara-peeth-datia",
        templeSlug: "pitambara-peeth-datia",
        templeName: {
          en: "Shri Pitambara Peeth, Datia",
          te: "",
        },
        order: 6,
        coordinates: {
          lat: 25.6656,
          lng: 78.4631,
        },
        notes:
          "Conclude with darshan of Maa Bagalamukhi, Maa Dhumavati (open Saturdays), and the ancient Vankhandeshwar Mahadev shrine inside the complex.",
      },
    ],
    status: "published",
    isFeatured: false,
    stateSlug: "madhya-pradesh",
    totalDistanceKm: 223,
    estimatedDays: 4,
    suggestedDuration: "4 days",
    transportAdvice:
      "Fly into Khajuraho Airport (HJR) or arrive by train at Khajuraho/Jhansi (Virangana Lakshmibai Jhansi Junction). Hire a private cab along NH39 from Khajuraho to Orchha (3.5 hours) and onward to Datia (1 hour), with easy rail departure from Datia or Jhansi.",
  },
  {
    id: "route-malwa-narmada-parikrama-highlights",
    slug: "malwa-narmada-parikrama-highlights",
    title: {
      en: "Malwa & Narmada Parikrama Highlights",
      te: "",
    },
    description:
      "A grand Madhya Pradesh spiritual journey uniting the Malwa plateau, sacred Narmada river ghats, Vindhya hilltop Shakti worship, and Bundelkhand's royal Ram Bhakti—covering Mahakaleshwar, Maheshwar, Omkareshwar, Bhojpur, Maihar Sharda Devi, and Orchha Ram Raja.",
    theme: "Jyotirlinga, Narmada River, Shakti & Ramayana Heritage",
    geographicSpan:
      "Ujjain, Khargone, Khandwa, Raisen, Maihar & Niwari districts, Madhya Pradesh",
    waypoints: [
      {
        templeId: "temple-mahakaleshwar-jyotirlinga-ujjain",
        templeSlug: "mahakaleshwar-jyotirlinga-ujjain",
        templeName: {
          en: "Mahakaleshwar Jyotirlinga Temple",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 23.1828,
          lng: 75.7682,
        },
        notes:
          "Stay 1-2 nights in Ujjain near Mahakal Lok; book Bhasma Aarti permits online in advance and attend Shipra Aarti at Ram Ghat.",
      },
      {
        templeId: "temple-rajarajeshwara-temple-maheshwar-khargone",
        templeSlug: "rajarajeshwara-temple-maheshwar-khargone",
        templeName: {
          en: "Ahilyeshwar Temple, Maheshwar",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 22.1725,
          lng: 75.5882,
        },
        notes:
          "Stay overnight at heritage guesthouses or MPT Narmada Retreat near Ahilya Fort; enjoy sunrise boat rides along the Narmada ghats.",
      },
      {
        templeId: "temple-omkareshwar-jyotirlinga-temple-omkareshwar",
        templeSlug: "omkareshwar-jyotirlinga-temple-omkareshwar",
        templeName: {
          en: "Omkareshwar Jyotirlinga Temple",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 22.2455,
          lng: 76.151,
        },
        notes:
          "Stay at MPT Sailani Island/Omkareshwar guesthouses or return to Indore after darshan; visit both Omkareshwar on Mandhata Island and Mamleshwar on the south bank.",
      },
      {
        templeId: "temple-bhojeshwar-temple-bhojpur",
        templeSlug: "bhojeshwar-temple-bhojpur",
        templeName: {
          en: "Bhojeshwar Temple, Bhojpur",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 23.1004,
          lng: 77.5797,
        },
        notes:
          "Easy 30 km excursion from Bhopal; stay overnight in Bhopal before heading east toward Maihar.",
      },
      {
        templeId: "temple-maa-sharda-devi-temple-maihar",
        templeSlug: "maa-sharda-devi-temple-maihar",
        templeName: {
          en: "Sharda Devi Temple, Maihar",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 24.2602,
          lng: 80.7276,
        },
        notes:
          "Overnight in Maihar town; take the early morning ropeway or climb the 1,063 steps up Trikuta Hill to avoid peak queues.",
      },
      {
        templeId: "temple-ram-raja-temple-orchha",
        templeSlug: "ram-raja-temple-orchha",
        templeName: {
          en: "Ram Raja Temple, Orchha",
          te: "",
        },
        order: 6,
        coordinates: {
          lat: 25.3519,
          lng: 78.6409,
        },
        notes:
          "Stay 1-2 nights in Orchha near the Betwa River; witness the unique armed police Guard of Honor offered to Lord Ram as Raja during aarti.",
      },
    ],
    status: "published",
    isFeatured: true,
    stateSlug: "madhya-pradesh",
    totalDistanceKm: 1175,
    estimatedDays: 8,
    suggestedDuration: "8 days",
    transportAdvice:
      "Start from Indore Airport (IDR) or Ujjain Junction (UJN) and cover Ujjain, Maheshwar, Omkareshwar, and Bhojpur by private car. For the longer eastern leg to Maihar, either drive via Bhopal-Jabalpur or take an overnight train from Bhopal/Rani Kamalapati to Maihar (MYR), then continue via Khajuraho to Orchha and exit via Virangana Lakshmibai Jhansi Junction (VGLJ, 18 km).",
  },
  {
    id: "route-ashtavinayak-circuit",
    slug: "ashtavinayak-circuit",
    title: {
      en: "Ashtavinayak Pilgrimage Circuit",
      te: "",
    },
    description:
      "The revered Ganapatya pilgrimage circuit encircling Pune, Raigad, and Ahilyanagar districts across eight self-manifested (Swayambhu) Ganesha shrines in their traditional shastric sequence: Mayureshwar (Morgaon), Siddhivinayak (Siddhatek), Ballaleshwar (Pali), Varadvinayak (Mahad), Chintamani (Theur), Girijatmaj (Lenyadri), Vighneshwar (Ozar), and Mahaganapati (Ranjangaon). Devotees traditionally conclude the yatra by revisiting Morgaon.",
    theme: "Ganapatya Swayambhu Heritage",
    geographicSpan: "Western Maharashtra (Pune, Raigad, Ahilyanagar)",
    waypoints: [
      {
        templeId: "temple-morgaon-ganesha-temple-maharashtra",
        templeSlug: "morgaon-ganesha-temple-maharashtra",
        templeName: {
          en: "Shri Mayureshwar Temple, Morgaon",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 18.276056,
          lng: 74.321389,
        },
        recommendedStay: "2 Hours (Traditional Starting & Concluding Shrine)",
        notes:
          "First and foremost Ashtavinayak shrine on the Karha River; pilgrims traditionally begin and finish the yatra here.",
      },
      {
        templeId: "temple-siddhivinayak-temple-siddhatek-maharashtra",
        templeSlug: "siddhivinayak-temple-siddhatek-maharashtra",
        templeName: {
          en: "Shri Siddhivinayak Temple, Siddhatek",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 18.444114,
          lng: 74.726258,
        },
        recommendedStay: "2 Hours (Riverfront Darshan & Pradakshina)",
        notes:
          "The only Ashtavinayak murti with a right-curving trunk (Siddhi-vinayak), situated on the banks of the Bhima River.",
      },
      {
        templeId: "temple-ballaleshwar-ashtavinayak-pali",
        templeSlug: "ballaleshwar-ashtavinayak-pali",
        templeName: {
          en: "Shri Ballaleshwar Temple, Pali",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 18.5353,
          lng: 73.2239,
        },
        recommendedStay: "2 Hours",
        notes:
          "The only Ashtavinayak shrine named after a devotee (Ballal) and dressed in Brahmin attire, nestled beneath Sarasgad Fort in Raigad.",
      },
      {
        templeId: "temple-varadvinayak-temple-mahad",
        templeSlug: "varadvinayak-temple-mahad",
        templeName: {
          en: "Shri Varadvinayak Temple, Mahad",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 18.8105,
          lng: 73.30133,
        },
        recommendedStay: "1.5 Hours",
        notes:
          "Located near Khopoli in Khalapur taluka; devotees are permitted direct sanctum darshan alongside an eternal oil lamp (Nandadeep) burning since 1892.",
      },
      {
        templeId: "temple-chintamani-temple-theur-pune",
        templeSlug: "chintamani-temple-theur-pune",
        templeName: {
          en: "Shri Chintamani Temple, Theur",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 18.523797,
          lng: 74.046283,
        },
        recommendedStay: "1.5 Hours",
        notes:
          "Located at the confluence of the Mula, Mutha, and Bhima rivers; closely patronized by Peshwa Madhavrao I.",
      },
      {
        templeId: "temple-lenyadri-pune",
        templeSlug: "lenyadri-pune",
        templeName: {
          en: "Shri Girijatmaj Cave Temple, Lenyadri",
          te: "",
        },
        order: 6,
        coordinates: {
          lat: 19.242778,
          lng: 73.885556,
        },
        recommendedStay: "2.5 Hours (307 Rock-Cut Steps Climb)",
        notes:
          "The only Ashtavinayak enshrined inside an ancient rock-cut Buddhist-era cave complex (Cave 7) in the Sahyadri hills near Junnar.",
      },
      {
        templeId: "temple-vigneshwara-temple-ozar-maharashtra",
        templeSlug: "vigneshwara-temple-ozar-maharashtra",
        templeName: {
          en: "Shri Vighneshwar Temple, Ozar",
          te: "",
        },
        order: 7,
        coordinates: {
          lat: 19.1881,
          lng: 73.9596,
        },
        recommendedStay: "2 Hours",
        notes:
          "Celebrated for its golden shikhara and fortified stone enclosure along the Kukadi River, just 14 km from Lenyadri.",
      },
      {
        templeId: "temple-mahaganapati-temple-ranjangaon",
        templeSlug: "mahaganapati-temple-ranjangaon",
        templeName: {
          en: "Shri Mahaganapati Temple, Ranjangaon",
          te: "",
        },
        order: 8,
        coordinates: {
          lat: 18.75,
          lng: 74.2333,
        },
        recommendedStay: "1.5 Hours",
        notes:
          "East-facing Peshwa-era shrine on the Pune-Ahilyanagar highway where Lord Shiva is believed to have worshipped Ganesha before vanquishing Tripurasura.",
      },
    ],
    status: "published",
    isFeatured: true,
    stateSlug: "maharashtra",
    totalDistanceKm: 650,
    estimatedDays: 3,
    suggestedDuration: "3 Days",
    transportAdvice:
      "Best undertaken by private car or organized Pune-based Ashtavinayak tour buses starting early morning from Pune. Following the strict shastric order adds backtracking across the Western Ghats (Pali and Mahad via Mumbai-Pune Expressway/Khopoli); many modern pilgrims group the Raigad and Pune-Junnar shrines geographically across 2 to 3 days. Avoid Maghi Ganeshotsav and Sankashti Chaturthi peaks if seeking shorter darshan queues.",
  },
  {
    id: "route-konkan-coastal-heritage-temple-circuit",
    slug: "konkan-coastal-heritage-temple-circuit",
    title: {
      en: "Konkan Coastal Heritage Temple Circuit",
      te: "",
    },
    description:
      "A scenic coastal and Sahyadri-foothill pilgrimage along Maharashtra's Konkan seaboard linking five storied Shiva and Ganesha shrines: Dakshin Kashi Harihareshwar in Raigad, the Peshwa-era ten-armed Dashabhuja Ganesh of Hedvi, beachside Swayambhu Ganpatipule, the waterfall-flanked cave shrine of Marleshwar, and the 11th-century coastal Shiva temple of Kunkeshwar.",
    theme: "Konkan Coastal Shaivite & Ganapatya Heritage",
    geographicSpan: "Konkan Coast (Raigad, Ratnagiri, Sindhudurg)",
    waypoints: [
      {
        templeId: "temple-harihareshwar-temple-raigad",
        templeSlug: "harihareshwar-temple-raigad",
        templeName: {
          en: "Shri Harihareshwar Temple",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 17.995,
          lng: 73.025,
        },
        recommendedStay:
          "Half Day (Temple Darshan & Low-Tide Coastal Pradakshina)",
        notes:
          "Revered as Dakshin Kashi at the mouth of the Savitri River; devotees worship Kalbhairav before Harihareshwar and walk the rocky sea-cliff pradakshina at low tide.",
      },
      {
        templeId: "temple-dashabhuja-ganesh-temple-hedvi-ratnagiri",
        templeSlug: "dashabhuja-ganesh-temple-hedvi-ratnagiri",
        templeName: {
          en: "Shri Dashabhuja Laxmi Ganesh Temple, Hedvi",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 17.3675,
          lng: 73.2145,
        },
        recommendedStay: "2 Hours (Combine with Bamanghal Sea Gorge)",
        notes:
          "Peshwa-era shrine in Guhagar taluka housing a rare white-marble ten-armed (Dashabhuja) Ganesha murti near the dramatic Bamanghal coastal gorge.",
      },
      {
        templeId: "temple-ganpatipule-temple-ratnagiri",
        templeSlug: "ganpatipule-temple-ratnagiri",
        templeName: {
          en: "Ganpatipule Temple",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 17.1448,
          lng: 73.2666,
        },
        recommendedStay: "Half Day (Beach Darshan & Hill Pradakshina)",
        notes:
          "400-year-old west-facing Swayambhu Ganesha ('Paschim Dwaradevata') situated directly on the golden sands of the Arabian Sea.",
      },
      {
        templeId: "temple-marleshwar-shiva-temple-ratnagiri",
        templeSlug: "marleshwar-shiva-temple-ratnagiri",
        templeName: {
          en: "Marleshwar Shiva Temple",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 17.05,
          lng: 73.61,
        },
        recommendedStay: "Half Day (500+ Steps Ascent & Dhareshwar Waterfall)",
        notes:
          "Natural Sahyadri rock-cave Shiva shrine in Sangameshwar taluka overlooking a deep valley and seasonal Dhareshwar waterfall.",
      },
      {
        templeId: "temple-kunkeshwar-shiva-temple-sindhudurg",
        templeSlug: "kunkeshwar-shiva-temple-sindhudurg",
        templeName: {
          en: "Shri Kunkeshwar Shiva Temple",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 16.33359,
          lng: 73.389,
        },
        recommendedStay: "Half Day (Sunset Darshan & Devgad Coast)",
        notes:
          "11th-century Yadava-era laterite-and-stone seaside Shiva temple restored by Chhatrapati Shivaji Maharaj, known as the Kashi of South Konkan.",
      },
    ],
    status: "published",
    isFeatured: false,
    stateSlug: "maharashtra",
    totalDistanceKm: 390,
    estimatedDays: 4,
    suggestedDuration: "4 Days",
    transportAdvice:
      "Follow the scenic Maharashtra Coastal Highway (MSH-4) using vehicle ferries at Bagmandala–Bankot, Dhopave–Dabhol, and Tavsal–Jaigad to save hours of inland driving, or use NH-66 (Mumbai–Goa Highway) and Konkan Railway hubs (Mangaon, Chiplun, Sangameshwar, Ratnagiri, Kankavli). Best visited October to March; avoid peak monsoon (June–August) when coastal ferries may pause and the Marleshwar cliff steps become slippery.",
  },
  {
    id: "route-konkan-coastal-temple-trail",
    slug: "konkan-coastal-temple-trail",
    title: {
      en: "Konkan Coastal Temple Circuit",
      te: "",
    },
    description:
      "A scenic coastal and Sahyadri-foothill pilgrimage along Maharashtra's Konkan belt, linking ancient seaside Shiva and Ganpati shrines at Harihareshwar, Velneshwar, Hedvi, Ganpatipule, and Kunkeshwar with the dramatic cave shrine of Marleshwar.",
    theme: "Coastal Shaiva & Ganapatya",
    geographicSpan:
      "Konkan Coastline and Sahyadri Foothills (Raigad, Ratnagiri, and Sindhudurg)",
    waypoints: [
      {
        templeId: "temple-harihareshwar-temple-raigad",
        templeSlug: "harihareshwar-temple-raigad",
        templeName: {
          en: "Shri Harihareshwar Temple, Harihareshwar",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 18.0046,
          lng: 73.0226,
        },
        notes:
          "MTDC Harihareshwar Resort and coastal homestays near the temple provide serene overnight stays; plan the seaside Pradakshina path around low tide.",
      },
      {
        templeId: "temple-velneshwar-shiva-temple-guhagar",
        templeSlug: "velneshwar-shiva-temple-guhagar",
        templeName: {
          en: "Shri Velneshwar Temple, Velneshwar",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 17.3679,
          lng: 73.2044,
        },
        notes:
          "Quiet Konkani homestays and MTDC cottages line Velneshwar Beach, with additional hotels and restaurants in nearby Guhagar (20 km).",
      },
      {
        templeId: "temple-dashabhuja-laxmi-ganesh-temple-hedvi-guhagar",
        templeSlug: "dashabhuja-laxmi-ganesh-temple-hedvi-guhagar",
        templeName: {
          en: "Shri Dashabhuja Laxmi Ganesh Temple, Hedvi",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 17.3456,
          lng: 73.2148,
        },
        notes:
          "Hedvi is a quiet village stop easily paired with an overnight stay in Velneshwar or Guhagar; also visit the nearby Bamanghal coastal gorge.",
      },
      {
        templeId: "temple-ganpatipule-temple-ratnagiri",
        templeSlug: "ganpatipule-temple-ratnagiri",
        templeName: {
          en: "Shri Swayambhu Ganpatipule Temple, Ganpatipule",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 17.1449,
          lng: 73.2696,
        },
        notes:
          "Ganpatipule offers Sansthan Bhakt Niwas, MTDC Resort, and beachfront resorts, making it the ideal midpoint overnight base on the circuit.",
      },
      {
        templeId: "temple-marleshwar-cave-temple-maral-ratnagiri",
        templeSlug: "marleshwar-cave-temple-maral-ratnagiri",
        templeName: {
          en: "Shri Marleshwar Cave Temple, Marleshwar",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 17.0589,
          lng: 73.7327,
        },
        notes:
          "Stay in Devrukh (18 km) or Sangameshwar (35 km); reaching the Sahyadri cave shrine involves an uphill walk of roughly 400 steps near Dhareshwar waterfall.",
      },
      {
        templeId: "temple-kunkeshwar-shiva-temple-devgad-sindhudurg",
        templeSlug: "kunkeshwar-shiva-temple-devgad-sindhudurg",
        templeName: {
          en: "Shri Kunkeshwar Temple, Kunkeshwar",
          te: "",
        },
        order: 6,
        coordinates: {
          lat: 16.3366,
          lng: 73.3905,
        },
        notes:
          "Kunkeshwar offers temple trust Bhakt Niwas and beachside homestays overlooking the Arabian Sea, with additional stays in Devgad (14 km) and Malvan (45 km).",
      },
    ],
    status: "published",
    isFeatured: true,
    stateSlug: "maharashtra",
    totalDistanceKm: 380,
    estimatedDays: 5,
    suggestedDuration: "5 days",
    transportAdvice:
      "Best explored by self-drive car or hired cab along the Maharashtra Coastal Highway (MSH-4) and NH-66, utilizing vehicle-carrying creek ferries at Bagmandala-Bankot, Dabhol-Dhopave, and Tavsal-Jaigad to save driving time (check seasonal monsoon ferry schedules). Konkan Railway stations at Mangaon, Chiplun, Ratnagiri, Sangameshwar, and Kankavli provide convenient access points.",
  },
  {
    id: "route-maharashtra-jyotirlinga-circuit",
    slug: "maharashtra-jyotirlinga-circuit",
    title: {
      en: "Maharashtra Panch Jyotirlinga Circuit",
      te: "",
    },
    description:
      "A grand Shaivite pilgrimage across Western Maharashtra and Marathwada linking the five sacred Jyotirlinga shrines revered in the state: Bhimashankar in the Sahyadri cloud forests, Trimbakeshwar at the source of the Godavari, Grishneshwar beside the Ellora caves, Aundha Nagnath in Hingoli, and Parli Vaijnath in Beed.",
    theme: "Shaivite Jyotirlinga Pilgrimage",
    geographicSpan:
      "Sahyadri & Marathwada (Pune, Nashik, Chhatrapati Sambhajinagar, Hingoli, Beed)",
    waypoints: [
      {
        templeId: "temple-bhimashankar-jyotirlinga-temple-pune",
        templeSlug: "bhimashankar-jyotirlinga-temple-pune",
        templeName: {
          en: "Bhimashankar Jyotirlinga Temple",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 19.072,
          lng: 73.536,
        },
        recommendedStay:
          "Half Day (Morning Darshan & Sahyadri Wildlife Sanctuary)",
        notes:
          "Nagara-style Hemadpanti shrine at the origin of the Bhima River inside Bhimashankar Wildlife Sanctuary.",
      },
      {
        templeId: "temple-trimbakeshwar-shiva-temple-nashik",
        templeSlug: "trimbakeshwar-shiva-temple-nashik",
        templeName: {
          en: "Trimbakeshwar Shiva Temple",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 19.93222,
          lng: 73.53083,
        },
        recommendedStay: "Half Day (Kushavarta Kund & Darshan)",
        notes:
          "Black-basalt Peshwa-era temple at the foothills of Brahmagiri housing a unique triple-embodiment lingam of Brahma, Vishnu, and Mahesh.",
      },
      {
        templeId: "temple-grishneshwar-jyotirlinga-verul",
        templeSlug: "grishneshwar-jyotirlinga-verul",
        templeName: {
          en: "Shree Grishneshwar Jyotirlinga Temple",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 20.024972,
          lng: 75.169917,
        },
        recommendedStay: "Half Day (Combine with Ellora Kailasa Cave)",
        notes:
          "Twelfth Jyotirlinga rebuilt by Ahilyabai Holkar in red basalt less than 1 km from the UNESCO Ellora Caves.",
      },
      {
        templeId: "temple-aundha-nagnath-jyotirlinga-hingoli",
        templeSlug: "aundha-nagnath-jyotirlinga-hingoli",
        templeName: {
          en: "Aundha Nagnath Jyotirlinga Temple",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 19.537087,
          lng: 77.041508,
        },
        recommendedStay: "2 Hours",
        notes:
          "13th-century Yadava-era Hemadpanti temple with an underground garbhagriha; famous for the legend of Sant Namdev turning the temple entrance.",
      },
      {
        templeId: "temple-parli-vaijnath-jyotirlinga-beed",
        templeSlug: "parli-vaijnath-jyotirlinga-beed",
        templeName: {
          en: "Shri Vaijnath Jyotirlinga Temple",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 18.842772,
          lng: 76.535394,
        },
        recommendedStay: "2 Hours",
        notes:
          "Hilltop stone temple reconstructed by Ahilyabai Holkar where devotees are permitted Sparsha Darshan of the Jyotirlinga.",
      },
    ],
    status: "published",
    isFeatured: true,
    stateSlug: "maharashtra",
    totalDistanceKm: 760,
    estimatedDays: 5,
    suggestedDuration: "5 Days",
    transportAdvice:
      "Best covered by private vehicle or MSRTC/rail combinations via Pune, Nashik Road, Chhatrapati Sambhajinagar, and Parli Vaijnath railway stations. The Samruddhi Mahamarg significantly cuts travel time between Nashik and Chhatrapati Sambhajinagar. Note traditional dress codes (men must remove upper-body shirts inside the sanctums at Grishneshwar and Trimbakeshwar garbhagriha). Shravan Mondays and Maha Shivaratri bring multi-hour queues.",
  },
  {
    id: "route-maharashtra-sade-teen-shakti-peetha-yatra",
    slug: "maharashtra-sade-teen-shakti-peetha-yatra",
    title: {
      en: "Sade Teen Shakti Peethas of Maharashtra",
      te: "",
    },
    description:
      "The revered three-and-a-half Shakti Peetha pilgrimage spanning Maharashtra, uniting the three full Peethas of Kolhapur (Mahalaxmi), Tuljapur (Tulja Bhavani), and Mahur (Renuka Mata) with the half Peetha of Vani (Saptashrungi Devi) in the Sahyadri hills.",
    theme: "Shakti Peetha",
    geographicSpan:
      "Western Maharashtra, Marathwada, and North Maharashtra (Kolhapur to Nashik)",
    waypoints: [
      {
        templeId: "temple-mahalaxmi-temple-kolhapur",
        templeSlug: "mahalaxmi-temple-kolhapur",
        templeName: {
          en: "Shri Mahalaxmi (Ambabai) Temple, Kolhapur",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 16.6948,
          lng: 74.2229,
        },
        notes:
          "Kolhapur has abundant hotels near Rankala Lake and Bhavani Mandap; stay overnight to attend the early-morning Kakad Aarti and visit nearby Jyotiba Temple.",
      },
      {
        templeId: "temple-tulja-bhavani-temple-tuljapur",
        templeSlug: "tulja-bhavani-temple-tuljapur",
        templeName: {
          en: "Shri Tulja Bhavani Temple, Tuljapur",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 18.0125,
          lng: 76.0686,
        },
        notes:
          "Tulja Bhavani Mandir Sansthan Bhakt Niwas and local lodges cater to pilgrims in Tuljapur, while Solapur (45 km) offers a wider choice of hotels and rail connections.",
      },
      {
        templeId: "temple-maharashtra-renuka-devi-temple-mahur-nanded",
        templeSlug: "maharashtra-renuka-devi-temple-mahur-nanded",
        templeName: {
          en: "Shri Renuka Mata Temple, Mahur",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 19.8325,
          lng: 77.9167,
        },
        notes:
          "Basic Bhakt Niwas and guest houses are available at Mahur foothills; many pilgrims stay overnight in Nanded (125 km) for fuller amenities.",
      },
      {
        templeId: "temple-saptashrungi-devi-temple-vani-nashik",
        templeSlug: "saptashrungi-devi-temple-vani-nashik",
        templeName: {
          en: "Shri Saptashrungi Nivasini Devi Temple, Vani",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 20.3886,
          lng: 73.9042,
        },
        notes:
          "Sansthan Bhakt Niwas is situated at Saptashrungi Gad near the funicular ropeway, while Nashik (65 km) provides full-service hotels and rail/air departure links.",
      },
    ],
    status: "published",
    isFeatured: true,
    stateSlug: "maharashtra",
    totalDistanceKm: 1180,
    estimatedDays: 6,
    suggestedDuration: "6 days",
    transportAdvice:
      "Best completed by private car or hired SUV starting from Kolhapur or Pune, using NH-166, NH-52, and the Samruddhi Mahamarg / NH-60 corridors. Major railheads along the route include Kolhapur, Solapur (for Tuljapur), Nanded (for Mahur), and Nashik Road (for Vani), with MSRTC Shivshahi buses linking district hubs. At Saptashrungi Gad, a funicular trolley operates from Nanduri plateau to the shrine.",
  },
  {
    id: "route-pandharpur-wari-varkari-bhakti-circuit",
    slug: "pandharpur-wari-varkari-bhakti-circuit",
    title: {
      en: "Pandharpur Wari & Varkari Bhakti Circuit",
      te: "",
    },
    description:
      "A deeply devotional Bhakti circuit tracing the sacred Ashadhi Wari Palkhi corridor from the saint-poet seats of Sant Tukaram at Dehu and Sant Dnyaneshwar at Alandi, past the hilltop shrine of Jejuri Khandoba, to Lord Vitthal-Rukmini on the banks of the Chandrabhaga at Pandharpur and onward to Shri Swami Samarth at Akkalkot.",
    theme: "Varkari Bhakti & Saint Heritage",
    geographicSpan:
      "Pune & Solapur Districts (Indrayani to Chandrabhaga Valley)",
    waypoints: [
      {
        templeId: "temple-sant-tukaram-maharaj-temple-dehu",
        templeSlug: "sant-tukaram-maharaj-temple-dehu",
        templeName: {
          en: "Sant Tukaram Maharaj Temple, Dehu",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 18.720819,
          lng: 73.766044,
        },
        recommendedStay: "2 Hours (Visit Shila Mandir & Gatha Mandir)",
        notes:
          "Birthplace of 17th-century saint-poet Sant Tukaram on the Indrayani River and starting point of the Tukaram Maharaj Palkhi.",
      },
      {
        templeId: "temple-sant-dnyaneshwar-samadhi-mandir-alandi",
        templeSlug: "sant-dnyaneshwar-samadhi-mandir-alandi",
        templeName: {
          en: "Shree Sant Dnyaneshwar Maharaj Samadhi Mandir",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 18.677,
          lng: 73.897,
        },
        recommendedStay: "2 Hours (Indrayani Ghat & Samadhi Darshan)",
        notes:
          "Sanjeevan Samadhi shrine of 13th-century philosopher-saint Sant Dnyaneshwar (1296 CE) and origin of the Dnyaneshwar Maharaj Palkhi.",
      },
      {
        templeId: "temple-khandoba-temple-jejuri",
        templeSlug: "khandoba-temple-jejuri",
        templeName: {
          en: "Khandoba Temple, Jejuri",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 18.27222,
          lng: 74.16028,
        },
        recommendedStay: "2.5 Hours (385 Steps Climb & Bhandara Offering)",
        notes:
          "Iconic hilltop fortress temple of Martand Bhairav (Khandoba), celebrated as 'Sonyachi Jejuri' for its golden turmeric (bhandara) offerings along the Wari route.",
      },
      {
        templeId: "temple-vitthal-rukmini-temple-pandharpur",
        templeSlug: "vitthal-rukmini-temple-pandharpur",
        templeName: {
          en: "Shree Vitthal Rukmini Temple, Pandharpur",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 17.67,
          lng: 75.33,
        },
        recommendedStay:
          "Full Day (Chandrabhaga Snan, Pundalik & Padsparsha Darshan)",
        notes:
          "Spiritual heart of Maharashtra and culminating destination of the 800-year-old Ashadhi and Kartiki Wari pilgrimages.",
      },
      {
        templeId: "temple-swami-samarth-temple-akkalkot",
        templeSlug: "swami-samarth-temple-akkalkot",
        templeName: {
          en: "Shri Vatavruksha Swami Samarth Temple",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 17.5268,
          lng: 76.2064,
        },
        recommendedStay: "Half Day (Vatavruksha Darshan & Annachhatra)",
        notes:
          "Sacred banyan-tree seat of 19th-century Datta Sampradaya saint Shri Swami Samarth Maharaj, a traditional pilgrimage extension from Pandharpur.",
      },
    ],
    status: "published",
    isFeatured: true,
    stateSlug: "maharashtra",
    totalDistanceKm: 365,
    estimatedDays: 4,
    suggestedDuration: "4 Days",
    transportAdvice:
      "Smoothly connected by the upgraded Sant Dnyaneshwar Maharaj Palkhi Marg (NH-965) from Pune via Saswad, Jejuri, and Phaltan to Pandharpur, and onward via Solapur to Akkalkot. Regular MSRTC buses and trains (Pandharpur and Solapur stations) serve the corridor. During Ashadhi Ekadashi (June–July) and Kartiki Ekadashi (October–November), highways see millions of walking Varkaris and traffic diversions apply.",
  },
  {
    id: "route-sade-teen-shakti-peethas-maharashtra",
    slug: "sade-teen-shakti-peethas-maharashtra",
    title: {
      en: "Sade Teen Shakti Peethas of Maharashtra",
      te: "",
    },
    description:
      "Maharashtra's quintessential Shakta pilgrimage uniting the three complete Shakti Peethas—Shri Mahalakshmi (Ambabai) of Kolhapur, Shri Tulja Bhavani of Tuljapur, and Shri Renuka Devi of Mahurgad—with the half-peetha (Ardha Peetha) of Shri Saptashrungi Devi atop the seven peaks of Vani in Nashik.",
    theme: "Shakta Pilgrimage & Kuladaivat Heritage",
    geographicSpan:
      "Western Maharashtra, Marathwada & North Maharashtra (Kolhapur, Dharashiv, Nanded, Nashik)",
    waypoints: [
      {
        templeId: "temple-mahalakshmi-ambabai-temple-kolhapur",
        templeSlug: "mahalakshmi-ambabai-temple-kolhapur",
        templeName: {
          en: "Shri Mahalakshmi (Ambabai) Temple, Kolhapur",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 16.7,
          lng: 74.23333,
        },
        recommendedStay: "Half Day (Morning Kakad Aarti or Evening Shejarati)",
        notes:
          "7th-century Chalukyan stone temple and Dakshin Kashi Peetha famous for the biannual Kirnotsav when the setting sun illuminates the deity.",
      },
      {
        templeId: "temple-tulja-bhavani-temple-tuljapur",
        templeSlug: "tulja-bhavani-temple-tuljapur",
        templeName: {
          en: "Shree Tulja Bhavani Temple",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 18.011386,
          lng: 76.125641,
        },
        recommendedStay: "Half Day",
        notes:
          "12th-century hilltop shrine of the kuladaivat of Maharashtra and Chhatrapati Shivaji Maharaj, perched on the Balaghat range.",
      },
      {
        templeId: "temple-renuka-devi-temple-mahur",
        templeSlug: "renuka-devi-temple-mahur",
        templeName: {
          en: "Shri Renuka Devi Temple, Mahurgad",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 19.85762,
          lng: 77.92117,
        },
        recommendedStay: "Half Day (Also visit Dattatreya & Anusaya Shrines)",
        notes:
          "13th-century Yadava-era hill fortress shrine consecrated to Goddess Renuka, mother of Parashurama, near the Penganga basin.",
      },
      {
        templeId: "temple-saptashrungi-devi-temple-vani-nashik",
        templeSlug: "saptashrungi-devi-temple-vani-nashik",
        templeName: {
          en: "Shree Saptashrungi Devi Temple",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 20.390278,
          lng: 73.908611,
        },
        recommendedStay: "Half Day (Funicular Ropeway or 472 Steps)",
        notes:
          "Ardha (Half) Shakti Peetha carved into a sheer cliff face of the seven-peaked Saptashrungigad hill, featuring an 8-foot 18-armed sindoor-clad murti.",
      },
    ],
    status: "published",
    isFeatured: true,
    stateSlug: "maharashtra",
    totalDistanceKm: 1080,
    estimatedDays: 6,
    suggestedDuration: "6 Days",
    transportAdvice:
      "Spans nearly the full diagonal breadth of Maharashtra; best executed as a 5–6 day road journey via NH-52, Samruddhi Mahamarg, and Nashik highways, or split into two regional legs (Kolhapur–Tuljapur and Mahur–Vani). Funicular ropeway operates at Saptashrungigad from Nanduri base village, and shuttle buses serve Mahurgad hill. Sharadiya Navratri and Chaitra Navratri are peak pilgrimage periods.",
  },
  {
    id: "route-sindhudurg-coastal-konkan-shrines-circuit",
    slug: "sindhudurg-coastal-konkan-shrines-circuit",
    title: {
      en: "Sindhudurg Coastal Konkan Shrines Circuit",
      te: "",
    },
    description:
      "Follow the scenic Konkan coast immediately north of Goa across Sindhudurg district, visiting sacred seaside Shaiva, Ganpati, and Shakti shrines. Beginning at the swayambhu Ganesha of Redi across the Terekhol River, the route winds through Vengurla, Anganewadi, and Achara to the iconic 11th-century Kunkeshwar Temple overlooking the Arabian Sea.",
    theme: "Coastal Konkan Shaiva, Ganpati & Shakti Pilgrimage",
    geographicSpan:
      "Redi – Aravali – Vengurla – Anganewadi – Achara – Kunkeshwar (Sindhudurg, Konkan)",
    waypoints: [
      {
        templeId: "temple-swayambhu-ganpati-temple-redi-vengurla-sindhudurg",
        templeSlug: "swayambhu-ganpati-temple-redi-vengurla-sindhudurg",
        templeName: {
          en: "Shri Swayambhu Ganpati Temple, Redi",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 15.7478,
          lng: 73.6669,
        },
        notes:
          "Start just across the Goa–Maharashtra border at this rare two-armed seated swayambhu Ganesha unearthed in 1976.",
      },
      {
        templeId: "temple-shree-dev-vetoba-temple-aravali-sindhudurg",
        templeSlug: "shree-dev-vetoba-temple-aravali-sindhudurg",
        templeName: {
          en: "Shri Vetoba Temple, Aravali",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 15.7924,
          lng: 73.6797,
        },
        notes:
          "Celebrated shrine of Lord Vetoba, the guardian folk deity of South Konkan, known for traditional banana and leather-sandal offerings.",
      },
      {
        templeId: "temple-shri-dev-rameshwar-temple-vengurla-sindhudurg",
        templeSlug: "shri-dev-rameshwar-temple-vengurla-sindhudurg",
        templeName: {
          en: "Shri Rameshwar Temple, Vengurla",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 15.8628,
          lng: 73.6317,
        },
        notes:
          "Historic coastal Shiva shrine in Vengurla town; good lunch stop and coastal homestays nearby.",
      },
      {
        templeId:
          "temple-maharashtra-bharadi-devi-temple-anganewadi-sindhudurg",
        templeSlug: "maharashtra-bharadi-devi-temple-anganewadi-sindhudurg",
        templeName: {
          en: "Shri Bharadi Devi Temple, Anganewadi",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 16.1211,
          lng: 73.5789,
        },
        notes:
          "One of Konkan's most revered Shakti shrines in Masura, Malvan taluka; stay overnight in Malvan.",
      },
      {
        templeId: "temple-shri-rameshwar-temple-achara-sindhudurg",
        templeSlug: "shri-rameshwar-temple-achara-sindhudurg",
        templeName: {
          en: "Shri Rameshwar Temple, Achara",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 16.2087,
          lng: 73.4437,
        },
        notes:
          "17th-century heritage Shiva temple in Achara near the confluence of the Achara River and the Arabian Sea.",
      },
      {
        templeId: "temple-shri-kunkeshwar-temple-devgad-sindhudurg",
        templeSlug: "shri-kunkeshwar-temple-devgad-sindhudurg",
        templeName: {
          en: "Shri Kunkeshwar Temple, Devgad",
          te: "",
        },
        order: 6,
        coordinates: {
          lat: 16.3338,
          lng: 73.3941,
        },
        notes:
          "Conclude at the famed 11th-century Yadava-era 'Kashi of South Konkan' perched beside Kunkeshwar beach; bhakta niwas and beach stays available.",
      },
    ],
    status: "published",
    isFeatured: false,
    stateSlug: "maharashtra",
    totalDistanceKm: 108,
    estimatedDays: 2,
    suggestedDuration: "2-3 days",
    transportAdvice:
      "Drive north from North Goa via Terekhol/Patradevi along State Highway 4 (Sagari Mahamarg); Sawantwadi Road and Kudal on the Konkan Railway are the nearest railheads.",
  },
  {
    id: "route-odisha-kalinga-golden-shakti-triangle",
    slug: "odisha-kalinga-golden-shakti-triangle",
    title: {
      en: "Odisha Kalinga Golden & Shakti Triangle",
      te: "",
    },
    description:
      "A grand Odisha pilgrimage combining the classic Kalinga Golden Triangle of Puri, Konark, and Bhubaneswar with the state's three foremost Shakti shrines—Tara Tarini, Samaleswari, and Maa Tarini of Ghatgaon.",
    theme: "Kalinga Temple Architecture, Jagannath Bhakti & Shakti Peethas",
    geographicSpan:
      "Puri, Khordha, Ganjam, Sambalpur & Kendujhar Districts, Odisha",
    waypoints: [
      {
        templeId: "temple-jagannath-temple-puri",
        templeSlug: "jagannath-temple-puri",
        templeName: {
          en: "Shree Jagannath Temple, Puri",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 19.8049,
          lng: 85.818,
        },
        notes:
          "One of the Char Dham shrines; abundant beachfront hotels and pilgrim maths near Grand Road (Bada Danda). Non-Hindus are not permitted inside the sanctum.",
      },
      {
        templeId: "temple-konark-sun-temple-konark",
        templeSlug: "konark-sun-temple-konark",
        templeName: {
          en: "Konark Sun Temple",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 19.8876,
          lng: 86.0945,
        },
        notes:
          "UNESCO World Heritage 13th-century stone chariot of Surya; visit early morning along the scenic Puri-Konark Marine Drive and stay in Puri or Bhubaneswar.",
      },
      {
        templeId: "temple-lingaraja-temple-bhubaneswar",
        templeSlug: "lingaraja-temple-bhubaneswar",
        templeName: {
          en: "Lingaraj Temple, Bhubaneswar",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 20.2382,
          lng: 85.8337,
        },
        notes:
          "Pinnacle of Kalinga Shaiva architecture in Old Town Bhubaneswar; wide selection of business and heritage hotels across Bhubaneswar.",
      },
      {
        templeId: "temple-mukteswara-temple-bhubaneswar",
        templeSlug: "mukteswara-temple-bhubaneswar",
        templeName: {
          en: "Mukteswara Temple, Bhubaneswar",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 20.2427,
          lng: 85.8404,
        },
        notes:
          "10th-century 'Gem of Odisha Architecture' renowned for its carved torana gateway; 10 minutes from Lingaraj Temple.",
      },
      {
        templeId: "temple-taratarini-temple-ganjam",
        templeSlug: "taratarini-temple-ganjam",
        templeName: {
          en: "Tara Tarini Temple",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 19.4892,
          lng: 84.8992,
        },
        notes:
          "Adi Shakti Peetha atop Kumari Hills beside the Rushikulya River; ropeway and hill road available. Stay overnight in Berhampur (30 km away).",
      },
      {
        templeId: "temple-samaleswari-temple-sambalpur",
        templeSlug: "samaleswari-temple-sambalpur",
        templeName: {
          en: "Samaleswari Temple, Sambalpur",
          te: "",
        },
        order: 6,
        coordinates: {
          lat: 21.4669,
          lng: 83.9592,
        },
        notes:
          "Presiding Shakti deity of western Odisha on the Mahanadi banks with newly developed heritage corridor; stay overnight in Sambalpur.",
      },
      {
        templeId: "temple-maa-tarini-temple-ghatgaon-ghatgaon",
        templeSlug: "maa-tarini-temple-ghatgaon-ghatgaon",
        templeName: {
          en: "Maa Tarini Temple, Ghatgaon",
          te: "",
        },
        order: 7,
        coordinates: {
          lat: 21.3917,
          lng: 85.8872,
        },
        notes:
          "Beloved forest-region Shakti shrine famed for coconut offerings; pilgrim guesthouses in Ghatgaon or return 150 km to Bhubaneswar for departure.",
      },
    ],
    status: "published",
    isFeatured: true,
    stateSlug: "odisha",
    totalDistanceKm: 858,
    estimatedDays: 6,
    suggestedDuration: "6 days",
    transportAdvice:
      "Fly into Biju Patnaik International Airport (BBI) in Bhubaneswar or arrive at Puri Railway Station. Cover Puri, Konark (Marine Drive), and Bhubaneswar over 2-3 days, then take a hired SUV via NH16 to Tara Tarini, continue northwest through scenic interior highways to Sambalpur, and cross northern Odisha via NH49/NH20 to Maa Tarini Ghatgaon before returning to Bhubaneswar (150 km south).",
  },
  {
    id: "route-odisha-shakti-peetha-circuit",
    slug: "odisha-shakti-peetha-circuit",
    title: {
      en: "Odisha Shakti Peetha Circuit",
      te: "",
    },
    description:
      "A comprehensive statewide Shakta pilgrimage across coastal, central, southern, and western Odisha linking five revered Devi peethas: the ancient Adi Shakti Peetha of Maa Biraja at Jajpur (Nabhi Kshetra), Maa Mangala of Kakatpur (spiritual guide of Puri's Nabakalebara), Maa Charchika of Banki on the Mahanadi, the hilltop Adi Shakti Peetha of Maa Tara Tarini in Ganjam, and Maa Samaleswari, presiding mother goddess of Western Odisha in Sambalpur.",
    theme: "Shakti Peethas & Regional Devi Traditions of Odisha",
    geographicSpan:
      "Odisha (Jajpur, Puri, Cuttack, Ganjam & Sambalpur districts)",
    waypoints: [
      {
        templeId: "temple-biraja-temple-jajpur",
        templeSlug: "biraja-temple-jajpur",
        templeName: {
          en: "Maa Biraja Temple, Jajpur",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 20.8338,
          lng: 86.3381,
        },
        recommendedStay: "Half Day",
        notes:
          "Ancient Nabhi Kshetra on the Baitarani River where Goddess Sati's navel is revered; perform Nabhi Gaya rituals and view the unique two-armed Mahishasuramardini murti.",
      },
      {
        templeId: "temple-kakatpur-mangala-temple-puri",
        templeSlug: "kakatpur-mangala-temple-puri",
        templeName: {
          en: "Maa Mangala Temple, Kakatpur",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 19.999917,
          lng: 86.194794,
        },
        recommendedStay: "2–3 Hours",
        notes:
          "Situated in the sacred Prachi River valley (~115 km south of Jajpur via Cuttack); traditionally consulted in dreams by Puri servitors to locate the sacred Daru neem trees during Nabakalebara.",
      },
      {
        templeId: "temple-charchika-temple-banki",
        templeSlug: "charchika-temple-banki",
        templeName: {
          en: "Maa Charchika Temple, Banki",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 20.377257,
          lng: 85.527682,
        },
        recommendedStay: "2–3 Hours",
        notes:
          "Perched on Ruchika Hill overlooking the Mahanadi River (~105 km west via Cuttack/Bhubaneswar); an ancient eight-armed Chamunda shrine noted for its wood-carved mandapa.",
      },
      {
        templeId: "temple-taratarini-temple-ganjam",
        templeSlug: "taratarini-temple-ganjam",
        templeName: {
          en: "Maa Tara Tarini Temple, Ganjam",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 19.4897,
          lng: 84.8998,
        },
        recommendedStay: "Half Day",
        notes:
          "Drive ~165 km south via NH-16 to the Kumari Hills above the Rushikulya River; revered as the Stana Peetha among the four Adi Shakti Peethas, accessible by 999 steps, hill road, or ropeway.",
      },
      {
        templeId: "temple-samaleswari-temple-sambalpur",
        templeSlug: "samaleswari-temple-sambalpur",
        templeName: {
          en: "Maa Samaleswari Temple, Sambalpur",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 21.474,
          lng: 83.9591,
        },
        recommendedStay: "Half Day",
        notes:
          "Conclude in Western Odisha (~290 km northwest via NH-59/NH-55) on the banks of the Mahanadi; the presiding deity of the Sambalpur region and center of the Nuakhai harvest festival.",
      },
    ],
    status: "published",
    isFeatured: true,
    stateSlug: "odisha",
    totalDistanceKm: 680,
    estimatedDays: 5,
    suggestedDuration: "5 Days / 4 Nights",
    transportAdvice:
      "Best undertaken by hired car starting from Bhubaneswar/Cuttack (Jajpur Keonjhar Road, Brahmapur, and Sambalpur also have major railheads). Follow NH-16 north to Jajpur, loop south through Kakatpur and Banki, continue on NH-16 to Purushottampur (Tara Tarini), and head northwest via Phulbani/Boudh or Angul to Sambalpur. Best season: October to March, especially during Sharadiya Navaratri and Chaitra Yatra.",
  },
  {
    id: "route-punjab-devi-ancient-shaiva-trail",
    slug: "punjab-devi-ancient-shaiva-trail",
    title: {
      en: "Punjab Devi & Ancient Shaiva Trail",
      te: "",
    },
    description:
      "A heritage pilgrimage spanning Punjab from the Ravi River cave shrines of Pathankot through Amritsar's silver-domed Durgiana Mandir, Jalandhar's Shakti Peetha tank at Devi Talab, Patiala's royal Kali Devi temple, and the Shivalik hilltop shrine of Jayanti Devi.",
    theme: "Shakti Peetha & Ancient Shaiva Heritage",
    geographicSpan:
      "Pathankot, Amritsar, Jalandhar, Patiala & Mohali Districts, Punjab",
    waypoints: [
      {
        templeId: "temple-mukteshwar-mahadev-pathankot",
        templeSlug: "mukteshwar-mahadev-pathankot",
        templeName: {
          en: "Mukteshwar Mahadev Temple, Shahpur Kandi",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 32.4267,
          lng: 75.7025,
        },
        notes:
          "Base in Pathankot; visit the ancient Pandava-era rock-cut cave shrines dedicated to Lord Shiva overlooking the Ravi River near Shahpur Kandi.",
      },
      {
        templeId: "temple-durgiana-temple-amritsar",
        templeSlug: "durgiana-temple-amritsar",
        templeName: {
          en: "Shri Durgiana Temple, Amritsar",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 31.6285,
          lng: 74.8698,
        },
        notes:
          "Overnight in Amritsar; attend evening aarti at the Lakshmi Narayan and Goddess Durga temple set in the center of a sacred sarovar.",
      },
      {
        templeId: "temple-devi-talab-mandir-jalandhar",
        templeSlug: "devi-talab-mandir-jalandhar",
        templeName: {
          en: "Shri Devi Talab Mandir, Jalandhar",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 31.3358,
          lng: 75.5763,
        },
        notes:
          "Visit the revered Tripura Malini Shakti Peetha beside the historic Devi Talab tank, along with the adjacent Kali Mata shrine.",
      },
      {
        templeId: "temple-kali-devi-temple-patiala",
        templeSlug: "kali-devi-temple-patiala",
        templeName: {
          en: "Shri Kali Devi Temple, Patiala",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 30.3364,
          lng: 76.3869,
        },
        notes:
          "Overnight in Patiala; visit the 1936 royal shrine built by Maharaja Bhupinder Singh housing the six-foot idol of Maa Kali brought from Bengal.",
      },
      {
        templeId: "temple-jayanti-devi-mandir-majri-mohali",
        templeSlug: "jayanti-devi-mandir-majri-mohali",
        templeName: {
          en: "Jayanti Devi Temple, Majri",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 30.8087,
          lng: 76.7654,
        },
        notes:
          "Conclude near Chandigarh/Mohali with a short climb up the Shivalik hillock to the 550-year-old shrine of Goddess Jayanti Devi.",
      },
    ],
    status: "published",
    isFeatured: false,
    stateSlug: "punjab",
    totalDistanceKm: 442,
    estimatedDays: 4,
    suggestedDuration: "4 days",
    transportAdvice:
      "Well connected by NH-54, NH-3, and NH-44 as well as Indian Railways stations at Pathankot, Amritsar, Jalandhar, Patiala, and Chandigarh. A private car or intercity taxi makes covering the full north-to-southeast route seamless.",
  },
  {
    id: "route-hadoti-ancient-shaiva-heritage-circuit",
    slug: "hadoti-ancient-shaiva-heritage-circuit",
    title: {
      en: "Hadoti Ancient Shaiva & Temple Architecture Trail",
      te: "",
    },
    description:
      "An extraordinary architectural and devotional journey across southeastern Rajasthan's Hadoti and Uparamala plateau, showcasing 8th- to 12th-century Gurjara-Pratihara, Chahamana, and Bhumija Shiva and Sun temples—from the carved complexes of Bijolia, Menal gorge, and Badoli to Kota's Kansua Shiv Temple, Ramgarh's Bhand Deora, and the Surya Temple of Jhalrapatan.",
    theme: "Shaiva & Gurjara-Pratihara / Bhumija Sacred Architecture (Hadoti)",
    geographicSpan:
      "Bijolia – Menal – Rawatbhata (Badoli) – Kota – Ramgarh (Baran) – Jhalrapatan (Bhilwara, Chittorgarh, Kota, Baran & Jhalawar Districts)",
    waypoints: [
      {
        templeId: "temple-undeshwar-mahadev-temple-bijolia-bhilwara",
        templeSlug: "undeshwar-mahadev-temple-bijolia-bhilwara",
        templeName: {
          en: "Bijolia Temples (Hazaresvara & Mandakini Mahadev)",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 25.1614,
          lng: 75.3247,
        },
        notes:
          "11th–12th century Shaiva complex on the Uparamala plateau featuring the Sahasralinga (Hazaresvara) and Mandakini step-tank; accessible from Bundi or Chittorgarh.",
      },
      {
        templeId: "temple-mahanal-temples-and-math-chittorgarh",
        templeSlug: "mahanal-temples-and-math-chittorgarh",
        templeName: {
          en: "Menal Mahanaleshwar Temple",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 25.0956,
          lng: 75.1764,
        },
        notes:
          "11th-century Bhumija-style Shiva temple perched beside the dramatic 150-foot Menal canyon and waterfall.",
      },
      {
        templeId: "temple-baroli-temple-complex-rawatbhata-tehsil",
        templeSlug: "baroli-temple-complex-rawatbhata-tehsil",
        templeName: {
          en: "Badoli (Baroli) Temple Complex",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 24.9617,
          lng: 75.5656,
        },
        notes:
          "Masterpiece 9th–10th century Gurjara-Pratihara sandstone temples led by Ghateshwara Mahadev near Rawatbhata.",
      },
      {
        templeId: "temple-kansua-shiv-temple-kota",
        templeSlug: "kansua-shiv-temple-kota",
        templeName: {
          en: "Kansua Shiv Temple (Karneshwar Mahadev), Kota",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 25.1469,
          lng: 75.8758,
        },
        notes:
          "8th-century Chaturmukha Shiva temple with a 738 CE Maurya inscription and perennial spring; stay overnight in Kota.",
      },
      {
        templeId: "temple-bhand-devra-temple-baran",
        templeSlug: "bhand-devra-temple-baran",
        templeName: {
          en: "Bhand Deora Temple, Ramgarh",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 25.3319,
          lng: 76.6258,
        },
        notes:
          "10th-century Khajuraho-style Shiva temple standing beside the Ramgarh meteor-crater hill; combine with a brief ascent to the hilltop Kisnai/Annapurna Devi shrine.",
      },
      {
        templeId: "temple-surya-temple-jhalrapatan-jhalawar",
        templeSlug: "surya-temple-jhalrapatan-jhalawar",
        templeName: {
          en: "Padmanabha (Surya) Temple, Jhalrapatan",
          te: "",
        },
        order: 6,
        coordinates: {
          lat: 24.5414,
          lng: 76.1714,
        },
        notes:
          "10th-century Sun/Vishnu temple with a soaring 97-foot shikhara in Jhalrapatan; overnight in Jhalawar or return to Kota (~90 km).",
      },
    ],
    status: "published",
    isFeatured: false,
    stateSlug: "rajasthan",
    totalDistanceKm: 348,
    estimatedDays: 3,
    suggestedDuration: "3-4 days",
    transportAdvice:
      "Kota Junction (major railhead on the Delhi–Mumbai line) is the ideal central hub. Hire a private SUV or sedan for the multi-district road loop, as Badoli, Menal, and Ramgarh Bhand Deora are best reached by private vehicle.",
  },
  {
    id: "route-jaipur-amer-dausa-dhundhar-sacred-trail",
    slug: "jaipur-amer-dausa-dhundhar-sacred-trail",
    title: {
      en: "Jaipur–Amer–Dausa Dhundhar Sacred Trail",
      te: "",
    },
    description:
      "A classic eastern Rajasthan pilgrimage across the historic Dhundhar region linking Jaipur's royal Kachwaha shrines—Shila Devi of Amer, Govind Dev Ji, Moti Dungri Ganesh, and the sacred mountain springs of Galta Ji—with the 9th-century Harshat Mata temple at Abhaneri and the renowned Sankatmochan shrine of Mehandipur Balaji in Dausa.",
    theme: "Vaishnava, Shakti, Ganapatya & Hanuman Bhakti (Dhundhar)",
    geographicSpan:
      "Amer – Jaipur – Galta – Abhaneri – Mehandipur (Jaipur & Dausa Districts, Eastern Rajasthan)",
    waypoints: [
      {
        templeId: "temple-shila-devi-temple-amer",
        templeSlug: "shila-devi-temple-amer",
        templeName: {
          en: "Shila Devi Temple, Amer Fort",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 26.9855,
          lng: 75.8513,
        },
        notes:
          "Begin early morning at Amer Fort to attend morning darshan at the revered Kachwaha Kuladevi shrine brought from Jessore by Raja Man Singh I.",
      },
      {
        templeId: "temple-govind-dev-ji-temple-jaipur",
        templeSlug: "govind-dev-ji-temple-jaipur",
        templeName: {
          en: "Govind Dev Ji Temple, Jaipur",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 26.9288,
          lng: 75.8244,
        },
        notes:
          "Located inside Jai Niwas Garden at the City Palace; time your visit for one of the seven daily jhanki darshans (Mangala, Dhoop, Shringar, Rajbhog, Gwal, Sandhya, or Shayan).",
      },
      {
        templeId: "temple-moti-dungri-ganesh-temple-jaipur",
        templeSlug: "moti-dungri-ganesh-temple-jaipur",
        templeName: {
          en: "Moti Dungri Ganesh Temple, Jaipur",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 26.8943,
          lng: 75.8165,
        },
        notes:
          "Perched at the base of Moti Dungri hill; Wednesdays are especially auspicious and busy. Good base for an overnight stay in central Jaipur.",
      },
      {
        templeId: "temple-galtaji-temple-jaipur",
        templeSlug: "galtaji-temple-jaipur",
        templeName: {
          en: "Galta Ji Temple (Galtaji), Jaipur",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 26.9178,
          lng: 75.8878,
        },
        notes:
          "Ancient Ramanandi Vaishnava peetha nestled in an Aravalli gorge with seven natural kunds (Galta Kund, Surya Kund) and the hilltop Surya Mandir.",
      },
      {
        templeId: "temple-harshat-mata-temple-abhaneri",
        templeSlug: "harshat-mata-temple-abhaneri",
        templeName: {
          en: "Harshat Mata Temple, Abhaneri",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 27.0072,
          lng: 76.6064,
        },
        notes:
          "9th-century Gurjara-Pratihara temple adjacent to Chand Baori stepwell; plan a 1–2 hour stop en route from Jaipur to Dausa.",
      },
      {
        templeId: "temple-mehandipur-balaji-temple-dausa",
        templeSlug: "mehandipur-balaji-temple-dausa",
        templeName: {
          en: "Mehandipur Balaji Temple",
          te: "",
        },
        order: 6,
        coordinates: {
          lat: 26.9628,
          lng: 76.8147,
        },
        notes:
          "Famous shrine of Balaji (Hanuman), Pretraj Sarkar, and Bhairav Baba; dharamshalas and budget lodges are available nearby, or return to Jaipur the same evening.",
      },
    ],
    status: "published",
    isFeatured: false,
    stateSlug: "rajasthan",
    totalDistanceKm: 148,
    estimatedDays: 2,
    suggestedDuration: "2-3 days",
    transportAdvice:
      "Jaipur Junction railway station and Jaipur International Airport are the primary gateways. Hire a private cab or use Jaipur local transport for Amer, City Palace, Moti Dungri, and Galta Ji, then continue east along NH21 (Jaipur–Agra highway) via Dausa to Abhaneri and Mehandipur Balaji.",
  },
  {
    id: "route-mewar-marwar-sacred-trail",
    slug: "mewar-marwar-sacred-trail",
    title: {
      en: "Mewar-Marwar Sacred Trail",
      te: "",
    },
    description:
      "A sweeping Rajasthan pilgrimage from the Aravalli shrines of Mewar to the Thar Desert borderlands of Marwar, uniting Eklingji, Nathdwara Shrinathji, Ranakpur Sun Temple, Pushkar Brahma Temple, Karni Mata Deshnoke, and Tanot Rai Mata.",
    theme: "Shaiva, Vaishnava, Shakti & Desert Heritage",
    geographicSpan:
      "Udaipur, Rajsamand, Pali, Ajmer, Bikaner & Jaisalmer districts, Rajasthan",
    waypoints: [
      {
        templeId: "temple-eklingji-temple-kailashpuri",
        templeSlug: "eklingji-temple-kailashpuri",
        templeName: {
          en: "Eklingji Temple",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 24.7453,
          lng: 73.7224,
        },
        notes:
          "Stay in Udaipur (22 km south) and visit during the morning or late-afternoon darshan windows; photography is restricted inside the temple complex.",
      },
      {
        templeId: "temple-shrinathji-temple-nathdwara",
        templeSlug: "shrinathji-temple-nathdwara",
        templeName: {
          en: "Shrinathji Temple, Nathdwara",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 24.9275,
          lng: 73.8167,
        },
        notes:
          "Stay overnight in Nathdwara's haveli-style guesthouses or temple cottages to attend multiple Pushtimarg jhanki darshans.",
      },
      {
        templeId: "temple-surya-narayan-temple-ranakpur-pali",
        templeSlug: "surya-narayan-temple-ranakpur-pali",
        templeName: {
          en: "Surya Narayan Temple, Ranakpur",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 25.1158,
          lng: 73.473,
        },
        notes:
          "Scenic drive across the Aravalli hills; stay in Ranakpur resorts or visit as a half-day stop alongside the nearby Ranakpur Jain Temple.",
      },
      {
        templeId: "temple-brahma-temple-pushkar",
        templeSlug: "brahma-temple-pushkar",
        templeName: {
          en: "Jagatpita Brahma Temple, Pushkar",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 26.4872,
          lng: 74.5476,
        },
        notes:
          "Overnight in Pushkar near the sacred Sarovar ghats; attend evening Maha Aarti at Varaha Ghat and morning darshan at Brahma Temple.",
      },
      {
        templeId: "temple-karni-mata-temple-deshnoke",
        templeSlug: "karni-mata-temple-deshnoke",
        templeName: {
          en: "Karni Mata Temple, Deshnoke",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 27.7912,
          lng: 73.3408,
        },
        notes:
          "Stay in Bikaner (30 km north); visit Deshnoke early in the morning for peaceful darshan and wear thick socks inside the marble courtyard.",
      },
      {
        templeId: "temple-tanot-mata-temple-jaisalmer",
        templeSlug: "tanot-mata-temple-jaisalmer",
        templeName: {
          en: "Tanot Rai Mata Temple",
          te: "",
        },
        order: 6,
        coordinates: {
          lat: 27.7972,
          lng: 70.3545,
        },
        notes:
          "Base yourself in Jaisalmer (120 km SE) and make a full-day desert excursion to Tanot Mata, maintained by the BSF; carry government ID.",
      },
    ],
    status: "published",
    isFeatured: true,
    stateSlug: "rajasthan",
    totalDistanceKm: 956,
    estimatedDays: 7,
    suggestedDuration: "7 days",
    transportAdvice:
      "Arrive via Udaipur Airport (UDR) or Udaipur City Railway Station and travel by private cab/SUV across Mewar and Marwar highways. Plan visits around strict jhanki darshan slots at Shrinathji and Eklingji. For Tanot Mata near the Indo-Pak border (~120 km NW of Jaisalmer), carry valid photo ID, start early from Jaisalmer, and depart via Jaisalmer Airport or Railway Station.",
  },
  {
    id: "route-mewar-marwar-shakti-shaiva-circuit",
    slug: "mewar-marwar-shakti-shaiva-circuit",
    title: {
      en: "Mewar & Marwar Shakti-Shaiva Circuit",
      te: "",
    },
    description:
      "A dramatic desert-to-hill pilgrimage traversing the Thar frontier of Jaisalmer and Bikaner through the ancient temple oasis of Osian into the Aravalli valleys of Ranakpur and the hilltop fortress of Chittorgarh.",
    theme: "Shakti, Saura & Rajputana Temple Heritage",
    geographicSpan:
      "Jaisalmer & Bikaner to Jodhpur, Pali & Chittorgarh, Rajasthan",
    waypoints: [
      {
        templeId: "temple-tanot-mata-temple-jaisalmer",
        templeSlug: "tanot-mata-temple-jaisalmer",
        templeName: {
          en: "Tanot Mata Temple",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 27.798388,
          lng: 70.354458,
        },
        recommendedStay: "2 hours (half-day excursion from Jaisalmer)",
        notes:
          "Revered desert Shakti shrine managed by the Border Security Force in the Thar Desert, famed for unexploded shells preserved from the 1965 and 1971 conflicts.",
      },
      {
        templeId: "temple-karni-mata-temple-deshnoke",
        templeSlug: "karni-mata-temple-deshnoke",
        templeName: {
          en: "Karni Mata Temple",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 27.79056,
          lng: 73.34083,
        },
        recommendedStay: "1.5–2 hours",
        notes:
          "Iconic 15th-century shrine of Karni Mata 30 km south of Bikaner, renowned for its silver-and-marble facade and sacred kabas revered by devotees across Marwar.",
      },
      {
        templeId: "temple-sachiya-mata-temple-osian",
        templeSlug: "sachiya-mata-temple-osian",
        templeName: {
          en: "Sachiya Mata Temple, Osian",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 26.7167,
          lng: 72.9167,
        },
        recommendedStay: "2 hours",
        notes:
          "Hilltop Maru-Gurjara Shakti complex 65 km north of Jodhpur, surrounded by 8th–12th century Pratihara-era Harihara and Surya shrines across the Osian desert oasis.",
      },
      {
        templeId: "temple-sun-temple-pali-pali",
        templeSlug: "sun-temple-pali-pali",
        templeName: {
          en: "Sun Temple, Pali",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 25.114444,
          lng: 73.470278,
        },
        recommendedStay: "1–1.5 hours",
        notes:
          "Medieval Surya Narayan temple nestled in the Aravalli foothills of Ranakpur (Pali district), noted for its polygonal limestone architecture and carved solar chariot friezes.",
      },
      {
        templeId: "temple-kalika-mata-temple-chittorgarh",
        templeSlug: "kalika-mata-temple-chittorgarh",
        templeName: {
          en: "Kalika Mata Temple",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 24.88124,
          lng: 74.64418,
        },
        recommendedStay: "2–3 hours (inside Chittorgarh Fort)",
        notes:
          "8th-century Pratihara-era monument atop UNESCO-listed Chittorgarh Fort; originally a Sun temple later reconsecrated to Goddess Kalika Mata as the presiding Shakti of Mewar.",
      },
    ],
    status: "published",
    isFeatured: false,
    stateSlug: "rajasthan",
    totalDistanceKm: 905,
    estimatedDays: 5,
    suggestedDuration: "5–6 days",
    transportAdvice:
      "Best undertaken between October and March by private vehicle, starting at Jaisalmer (airport/railhead) and concluding at Chittorgarh or Udaipur. Tanot Mata lies 120 km northwest of Jaisalmer near the international border—carry government photo ID and check Border Security Force (BSF) timings. Break the long Thar stretches with overnight stays in Jaisalmer, Bikaner, Jodhpur, and Udaipur/Chittorgarh.",
  },
  {
    id: "route-rajasthan-bhakti-heritage-circuit",
    slug: "rajasthan-bhakti-heritage-circuit",
    title: {
      en: "Rajasthan Bhakti & Heritage Circuit",
      te: "",
    },
    description:
      "Rajasthan's premier pan-sectarian pilgrimage corridor spanning Eastern Rajasthan, Shekhawati, Ajmer-Pushkar, and Mewar—uniting the Hanuman dhams of Mehandipur and Salasar, Khatu Shyamji, the canonical Brahma Temple at Pushkar, Shrinathji's Pushtimarg haveli at Nathdwara, and Mewar's ancient Shaiva guardian at Eklingji.",
    theme: "Bhakti, Vaishnava & Shaiva Heritage",
    geographicSpan: "Dausa & Shekhawati to Pushkar & Mewar, Rajasthan",
    waypoints: [
      {
        templeId: "temple-mehandipur-balaji-temple-dausa",
        templeSlug: "mehandipur-balaji-temple-dausa",
        templeName: {
          en: "Mehandipur Balaji Temple",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 26.94,
          lng: 76.79,
        },
        recommendedStay: "2 hours",
        notes:
          "Renowned Hanuman shrine in Dausa district near the Jaipur–Agra highway, revered for spiritual healing and devotion to Balaji, Bhairav Baba, and Pretraj Sarkar.",
      },
      {
        templeId: "temple-khatu-shyam-temple-khatoo",
        templeSlug: "khatu-shyam-temple-khatoo",
        templeName: {
          en: "Khatu Shyam Temple",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 27.3645,
          lng: 75.4033,
        },
        recommendedStay: "2–3 hours",
        notes:
          "One of North India's busiest pilgrimage shrines in Sikar district, dedicated to Barbarika (Khatu Shyamji); visit Shyam Kund nearby and plan early-morning darshan on Ekadashi or weekends.",
      },
      {
        templeId: "temple-salasar-balaji-temple-salasar",
        templeSlug: "salasar-balaji-temple-salasar",
        templeName: {
          en: "Salasar Balaji Temple",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 27.72,
          lng: 74.71,
        },
        recommendedStay: "2 hours",
        notes:
          "Celebrated bearded Hanuman shrine in Churu district, 105 km from Khatu Shyamji and traditionally visited together in a single Shekhawati yatra.",
      },
      {
        templeId: "temple-brahma-temple-pushkar",
        templeSlug: "brahma-temple-pushkar",
        templeName: {
          en: "Jagatpita Brahma Temple",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 26.48722,
          lng: 74.55417,
        },
        recommendedStay: "Half day (with Pushkar Lake ghats)",
        notes:
          "India's foremost temple dedicated to Lord Brahma beside sacred Pushkar Lake; pair darshan with a holy dip or evening aarti at the ghats.",
      },
      {
        templeId: "temple-shrinathji-temple-nathdwara",
        templeSlug: "shrinathji-temple-nathdwara",
        templeName: {
          en: "Shrinathji Temple",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 24.92899,
          lng: 73.8151,
        },
        recommendedStay: "Half day (timed jhanki darshans)",
        notes:
          "Principal Pushtimarg Haveli on the Banas River housing the 7-year-old form of Lord Krishna brought from Govardhan in the 17th century; time arrival for Mangala, Shringar, Rajbhog, or Sandhya jhanki.",
      },
      {
        templeId: "temple-eklingji-temple-kailashpuri",
        templeSlug: "eklingji-temple-kailashpuri",
        templeName: {
          en: "Eklingji Temple",
          te: "",
        },
        order: 6,
        coordinates: {
          lat: 24.74596,
          lng: 73.72224,
        },
        recommendedStay: "1.5–2 hours",
        notes:
          "Historic 108-shrine Shaiva complex in Kailashpuri, 22 km north of Udaipur, enshrining the four-faced black-marble Chaturmukha Eklingji, tutelary deity of the Maharanas of Mewar.",
      },
    ],
    status: "published",
    isFeatured: true,
    stateSlug: "rajasthan",
    totalDistanceKm: 700,
    estimatedDays: 5,
    suggestedDuration: "5–6 days",
    transportAdvice:
      "Start from Jaipur (airport and rail hub) for Mehandipur Balaji (105 km east on NH-21), then loop northwest to Khatu Shyamji and Salasar Balaji before heading south via Pushkar–Ajmer and NH-58 to Nathdwara and Eklingji, finishing at Udaipur airport/railhead. Check Shrinathji's eight timed jhanki darshan slots in advance; photography is strictly prohibited inside Shrinathji and Eklingji.",
  },
  {
    id: "route-shekhawati-khatu-shyam-salasar-jeen-mata-circuit",
    slug: "shekhawati-khatu-shyam-salasar-jeen-mata-circuit",
    title: {
      en: "Shekhawati Bhakti Triangle: Khatu Shyam, Jeen Mata & Salasar Balaji",
      te: "",
    },
    description:
      "One of northern India's most beloved devotional circuits across the Shekhawati region of Sikar, Churu, and Jhunjhunu, uniting the grand Vaishnava shrine of Khatu Shyam Ji (Barbarika), the Shakti peethas of Jeen Mata and Shakambhari Mata, the 10th-century hilltop Harshnath Shiva temple, Salasar Balaji, and the ancient Pandava tirtha of Lohargal Dham.",
    theme: "Krishna (Barbarika), Shakti & Hanuman Pilgrimage (Shekhawati)",
    geographicSpan:
      "Khatoo – Rewasa – Harsh – Salasar – Lohargal – Sakrai (Sikar, Churu & Jhunjhunu Districts, Rajasthan)",
    waypoints: [
      {
        templeId: "temple-khatu-shyam-temple-khatoo",
        templeSlug: "khatu-shyam-temple-khatoo",
        templeName: {
          en: "Khatu Shyam Ji Temple",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 27.3672,
          lng: 75.4028,
        },
        notes:
          "Major pilgrimage center with ample dharamshalas and hotels; visit Shyam Kund and attend morning Mangala aarti to avoid midday queues.",
      },
      {
        templeId: "temple-jeen-mata-temple-sikar",
        templeSlug: "jeen-mata-temple-sikar",
        templeName: {
          en: "Jeen Mata Temple",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 27.4342,
          lng: 75.1825,
        },
        notes:
          "Ancient eight-armed Ashtabhuja Devi temple in the Aravalli foothills near Rewasa; traditional pairing with Khatu Shyam Ji.",
      },
      {
        templeId: "temple-harshnath-temple-sikar",
        templeSlug: "harshnath-temple-sikar",
        templeName: {
          en: "Harshnath Bhairav & Shiva Temple",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 27.5153,
          lng: 75.1742,
        },
        notes:
          "10th-century Chahamana hilltop temple dedicated to Shiva and Bhairav (brother of Jeen Mata); scenic winding drive up Harsh Parvat.",
      },
      {
        templeId: "temple-salasar-balaji-temple-churu",
        templeSlug: "salasar-balaji-temple-churu",
        templeName: {
          en: "Salasar Balaji Temple",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 27.7236,
          lng: 74.7219,
        },
        notes:
          "Unique bearded-and-moustached swayambhu Hanuman shrine in Churu district; stay overnight in Salasar or Sikar.",
      },
      {
        templeId: "temple-lohargal-surya-temple-udaipurwati-jhunjhunu",
        templeSlug: "lohargal-surya-temple-udaipurwati-jhunjhunu",
        templeName: {
          en: "Lohargal Dham (Surya Kund)",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 27.6844,
          lng: 75.2367,
        },
        notes:
          "Sacred valley tirtha where the Pandavas' weapons are said to have dissolved in the Surya Kund; quiet spiritual stop in the Aravallis.",
      },
      {
        templeId: "temple-sakrai-mata-temple-sakrai-jhunjhunu",
        templeSlug: "sakrai-mata-temple-sakrai-jhunjhunu",
        templeName: {
          en: "Shakambhari Mata Temple, Sakrai",
          te: "",
        },
        order: 6,
        coordinates: {
          lat: 27.6486,
          lng: 75.4628,
        },
        notes:
          "Revered hill-valley Shakti shrine of Goddess Shakambhari (Brahmani and Rudrani) near Udaipurwati; return to Jaipur or Sikar afterward.",
      },
    ],
    status: "published",
    isFeatured: false,
    stateSlug: "rajasthan",
    totalDistanceKm: 208,
    estimatedDays: 3,
    suggestedDuration: "2-3 days",
    transportAdvice:
      "Ringas Junction (17 km from Khatoo) and Sikar Junction are the best railheads; Jaipur is ~80 km south of Khatu Shyam Ji. A hired car from Jaipur or Sikar is the smoothest way to connect all six shrines over smooth state highways and Aravalli foothill roads.",
  },
  {
    id: "route-vagad-mewar-shakti-vaishnava-circuit",
    slug: "vagad-mewar-shakti-vaishnava-circuit",
    title: {
      en: "Vagad & Southern Rajasthan Shakti–Vaishnava Circuit",
      te: "",
    },
    description:
      "A deeply revered southern Rajasthan pilgrimage moving from southern Mewar into the lush Vagad region, connecting the dark-hued Krishna shrine of Shri Sanwaliya Seth in Mandphia with the sacred Mahi–Som–Jakham river confluence at Beneshwar Dham, the powerful Shakti shrine of Tripura Sundari near Banswara, the 11th-century Paramara temples of Arthuna, and the Mahabharata-era grove of Ghotia Amba.",
    theme:
      "Krishna Bhakti, Shakti Peetha & Tribal-Vedic Confluence (Vagad & Southern Mewar)",
    geographicSpan:
      "Mandphia (Chittorgarh) – Beneshwar Dham (Dungarpur) – Tripura Sundari – Arthuna – Ghotia Amba (Banswara, Southern Rajasthan)",
    waypoints: [
      {
        templeId: "temple-sanwaliya-seth-temple-mandphia-chittorgarh",
        templeSlug: "sanwaliya-seth-temple-mandphia-chittorgarh",
        templeName: {
          en: "Shri Sanwaliya Seth Temple, Mandphia",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 24.6967,
          lng: 74.4264,
        },
        notes:
          "Major Krishna pilgrimage shrine on the Chittorgarh–Udaipur corridor; visit for morning aarti before driving south into Vagad.",
      },
      {
        templeId: "temple-beneshwar-mahadev-temple-navatapura-dungarpur",
        templeSlug: "beneshwar-mahadev-temple-navatapura-dungarpur",
        templeName: {
          en: "Beneshwar Dham",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 23.7975,
          lng: 74.2225,
        },
        notes:
          "Sacred river-island delta at the confluence of the Som, Mahi, and Jakham rivers featuring a swayambhu Shiva lingam and Sant Mavji Maharaj's Vishnu temple.",
      },
      {
        templeId: "temple-tripura-sundari-temple-banswara",
        templeSlug: "tripura-sundari-temple-banswara",
        templeName: {
          en: "Tripura Sundari Temple (Turtai Mata), Banswara",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 23.5419,
          lng: 74.3164,
        },
        notes:
          "Renowned Shakti shrine in Umrai village enshrining an 18-armed black-stone Bhagavati idol; stay overnight in Banswara town (~19 km away).",
      },
      {
        templeId: "temple-arthuna-mandaleshwar-shiva-temple-banswara",
        templeSlug: "arthuna-mandaleshwar-shiva-temple-banswara",
        templeName: {
          en: "Arthuna Temple Complex (Mandaleshwar Mahadev)",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 23.4956,
          lng: 74.0956,
        },
        notes:
          "Ancient Paramara capital of Vagad with 11th–12th century Shaiva, Shakti, and Hanuman temples rich in sandstone sculpture.",
      },
      {
        templeId: "temple-ghotia-amba-temple-banswara",
        templeSlug: "ghotia-amba-temple-banswara",
        templeName: {
          en: "Ghotia Amba Temple",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 23.2981,
          lng: 74.2747,
        },
        notes:
          "Scenic pilgrimage grove associated with the Pandavas' forest exile, featuring shrines to Shiva, Krishna, and the five Pandavas; conclude in Banswara or drive back to Udaipur.",
      },
    ],
    status: "published",
    isFeatured: false,
    stateSlug: "rajasthan",
    totalDistanceKm: 234,
    estimatedDays: 3,
    suggestedDuration: "2-3 days",
    transportAdvice:
      "Udaipur (Maharana Pratap Airport and Udaipur City railway station) or Chittorgarh Junction are the main gateways. Travel by private car across NH27 and southern state highways linking Mandphia, Sabla/Beneshwar, and Banswara.",
  },
  {
    id: "route-arupadaiveedu-murugan-circuit",
    slug: "arupadaiveedu-murugan-circuit",
    title: {
      en: "Arupadaiveedu — Six Sacred Abodes of Lord Murugan",
      te: "",
    },
    description:
      "The classic Kaumara pilgrimage across Tamil Nadu visiting the six battle camps (Arupadaiveedu) of Lord Murugan celebrated in Sangam poet Nakkeerar's Thirumurugatrupadai: Thiruparankundram, Thiruchendur, Palani, Swamimalai, Thiruthani, and Pazhamudircholai.",
    theme: "Kaumara Devotion & Six Abodes of Murugan",
    geographicSpan:
      "Madurai, Thoothukudi, Dindigul, Thanjavur & Tiruvallur Districts, Tamil Nadu",
    waypoints: [
      {
        templeId: "temple-subramaniya-swamy-temple-thiruparankundram",
        templeSlug: "subramaniya-swamy-temple-thiruparankundram",
        templeName: {
          en: "Arulmigu Subramaniya Swamy Temple, Thiruparankundram",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 9.8798,
          lng: 78.0711,
        },
        recommendedStay: "Half Day",
        notes:
          "First Padai Veedu, a Pandya-era rock-cut cave shrine 8 km southwest of Madurai where Lord Murugan wed Devasena (Deivayanai).",
      },
      {
        templeId: "temple-subramaniya-swamy-temple-tiruchendur",
        templeSlug: "subramaniya-swamy-temple-tiruchendur",
        templeName: {
          en: "Arulmigu Subramaniya Swamy Temple, Thiruchendur",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 8.49583,
          lng: 78.12917,
        },
        recommendedStay: "1 Day (Sea Bath, Nazhikkinaru & Darshan)",
        notes:
          "Second Padai Veedu and the only seashore abode among the six, commemorating Murugan's victory over the demon Surapadman on the Bay of Bengal coast.",
      },
      {
        templeId: "temple-arulmigu-dhandayuthapani-swamy-temple-palani",
        templeSlug: "arulmigu-dhandayuthapani-swamy-temple-palani",
        templeName: {
          en: "Arulmigu Dhandayuthapani Swamy Temple, Palani",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 10.438805,
          lng: 77.520261,
        },
        recommendedStay: "1 Day (Hill Ascent & Panchamirtham Prasadam)",
        notes:
          "Third Padai Veedu atop Sivagiri Hill, enshrining the ascetic Dhandayuthapani idol crafted from Navapashanam by Siddhar Bogar; reachable via 659 steps, winch, or rope car.",
      },
      {
        templeId: "temple-swamimalai-murugan-temple-thanjavur",
        templeSlug: "swamimalai-murugan-temple-thanjavur",
        templeName: {
          en: "Swamimalai Murugan Temple, Swamimalai",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 10.9568,
          lng: 79.3258,
        },
        recommendedStay: "Half Day",
        notes:
          "Fourth Padai Veedu near Kumbakonam, built on a man-made hillock with 60 steps representing the 60-year Tamil cycle where Murugan expounded the Pranava Mantra (Om) to Lord Shiva.",
      },
      {
        templeId: "temple-subramaniya-swamy-temple-tiruttani-tamil-nadu",
        templeSlug: "subramaniya-swamy-temple-tiruttani-tamil-nadu",
        templeName: {
          en: "Subramaniya Swamy Temple, Thiruthani",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 13.1718,
          lng: 79.6038,
        },
        recommendedStay: "Half Day",
        notes:
          "Fifth Padai Veedu located 85 km west of Chennai, featuring 365 steps symbolizing the days of the year; here Murugan attained serenity after battle and married Valli.",
      },
      {
        templeId: "temple-solaimalai-murugan-temple-pazhamudircholai",
        templeSlug: "solaimalai-murugan-temple-pazhamudircholai",
        templeName: {
          en: "Arulmigu Solaimalai Murugan Temple, Pazhamudircholai",
          te: "",
        },
        order: 6,
        coordinates: {
          lat: 10.094069,
          lng: 78.223445,
        },
        recommendedStay: "Half Day (Combine with Alagar Koil & Noopura Gangai)",
        notes:
          "Sixth Padai Veedu nestled in the forested Alagar Hills north of Madurai, enshrining Murugan with both Valli and Devasena near the sacred Noopura Gangai spring.",
      },
    ],
    status: "published",
    isFeatured: false,
    stateSlug: "tamil-nadu",
    totalDistanceKm: 1180,
    suggestedDuration: "5–6 Days",
    transportAdvice:
      "Waypoints follow the canonical Arupadaiveedu order. For practical road efficiency without backtracking, pilgrims based in Madurai commonly visit Thiruparankundram and Pazhamudircholai together on Day 1, then proceed to Thiruchendur, Palani, Swamimalai, and conclude at Thiruthani (near Chennai). Dedicated tourist cabs or TNSTC/rail links between Madurai, Palani, Kumbakonam, and Chennai work well; book Palani winch/rope car slots early on Thaipusam and Panguni Uthiram.",
  },
  {
    id: "route-ashta-veerattam-circuit",
    slug: "ashta-veerattam-circuit",
    title: {
      en: "Ashta Veerattam Circuit (Eight Heroic Deeds of Lord Shiva)",
      te: "",
    },
    description:
      "A historic Shaiva pilgrimage linking the eight Veerattana Sthalams of Tamil Nadu where Lord Shiva manifested his fierce, protective forms to vanquish eight cosmic adversaries—Andhakasura, Tripurasura, Kamadeva, Daksha, Yama, Gajasura, Jalandhara, and the ego of Brahma.",
    theme: "Shaiva — Eight Heroic Deeds (Ashta Veerattana) of Lord Shiva",
    geographicSpan:
      "Kallakurichi, Cuddalore, Mayiladuthurai, Tiruvarur & Thanjavur districts, Tamil Nadu",
    waypoints: [
      {
        templeId: "temple-veeratteswarar-temple-kilur-kallakurichi",
        templeSlug: "veeratteswarar-temple-kilur-kallakurichi",
        templeName: {
          en: "Sri Veerattaneswarar Temple, Kilur (Thirukoilur)",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 11.9698,
          lng: 79.2059,
        },
        notes:
          "Commemorates the slaying of Andhakasura; stay in Villupuram (38 km) or Tiruvannamalai (36 km) before starting the circuit.",
      },
      {
        templeId: "temple-veerattaneswarar-temple-thiruvathigai-cuddalore",
        templeSlug: "veerattaneswarar-temple-thiruvathigai-cuddalore",
        templeName: {
          en: "Sri Veerattaneswarar Temple, Thiruvathigai",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 11.7667,
          lng: 79.5667,
        },
        notes:
          "Site of Tripurasamhara and Saint Appar's redemption; located 2 km from Panruti with hotels in Panruti, Cuddalore, or Neyveli.",
      },
      {
        templeId: "temple-tamil-nadu-veerattaneswarar-temple-thirukkurukkai",
        templeSlug: "tamil-nadu-veerattaneswarar-temple-thirukkurukkai",
        templeName: {
          en: "Sri Veerattaneswarar Temple, Thirukkurukkai (Korukkai)",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 11.1578,
          lng: 79.5889,
        },
        notes:
          "Site of Kama Dahana (burning of Manmatha); rural shrine 10 km northwest of Mayiladuthurai—check midday closure hours (12:00 PM–4:00 PM).",
      },
      {
        templeId: "temple-veeratteswarar-temple-parasalur-mayiladuthurai",
        templeSlug: "veeratteswarar-temple-parasalur-mayiladuthurai",
        templeName: {
          en: "Sri Veerattaneswarar Temple, Thiruppariyalur (Parasalur)",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 11.0908,
          lng: 79.7136,
        },
        notes:
          "Commemorates the destruction of Daksha's yajna; easily visited from Mayiladuthurai (10 km) via Sembanarkoil.",
      },
      {
        templeId:
          "temple-thirukkadaiyur-amritaghateswarar-temple-tharangambadi",
        templeSlug: "thirukkadaiyur-amritaghateswarar-temple-tharangambadi",
        templeName: {
          en: "Sri Amritaghateswarar Abirami Temple, Thirukadaiyur",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 11.0739,
          lng: 79.8058,
        },
        notes:
          "Site of Kalasamhara (subduing of Yama for Markandeya) and famed for Sashtiabdapoorthi rituals; hotels available in Thirukadaiyur and Mayiladuthurai.",
      },
      {
        templeId: "temple-veerateeswarar-temple-vazhuvur-mayiladuthurai",
        templeSlug: "veerateeswarar-temple-vazhuvur-mayiladuthurai",
        templeName: {
          en: "Sri Veerattaneswarar Temple, Vazhuvur",
          te: "",
        },
        order: 6,
        coordinates: {
          lat: 11.0558,
          lng: 79.6406,
        },
        notes:
          "Commemorates Gajasamhara (slaying of the elephant demon); located 8 km south of Mayiladuthurai, which serves as the best overnight base.",
      },
      {
        templeId: "temple-veeratteswarar-temple-thiruvirkudi-nannilam-block",
        templeSlug: "veeratteswarar-temple-thiruvirkudi-nannilam-block",
        templeName: {
          en: "Sri Veerattaneswarar Temple, Thiruvirkudi",
          te: "",
        },
        order: 7,
        coordinates: {
          lat: 10.8225,
          lng: 79.7169,
        },
        notes:
          "Commemorates the slaying of Jalandhara; quiet village temple ~12 km east of Tiruvarur—plan for morning or late afternoon darshan.",
      },
      {
        templeId:
          "temple-brahmasirakandeeswarar-temple-thirukandiyur-thanjavur",
        templeSlug: "brahmasirakandeeswarar-temple-thirukandiyur-thanjavur",
        templeName: {
          en: "Sri Brahmasirakandeeswarar Temple, Thirukandiyur",
          te: "",
        },
        order: 8,
        coordinates: {
          lat: 10.8586,
          lng: 79.1094,
        },
        notes:
          "Site where Shiva humbled Brahma; located 10 km north of Thanjavur on the Thiruvaiyaru road—stay overnight in Thanjavur.",
      },
    ],
    status: "published",
    isFeatured: true,
    stateSlug: "tamil-nadu",
    totalDistanceKm: 291,
    estimatedDays: 3,
    suggestedDuration: "3 days",
    transportAdvice:
      "Covering ~291 km from the Pennaiyar valley down through the Kaveri Delta, this circuit is best done by private car over 3 days. Base Day 1 around Villupuram or Panruti (Thirukoilur and Thiruvathigai), Day 2 in Mayiladuthurai (Thirukkurukkai, Thiruppariyalur, Thirukadaiyur, and Vazhuvur), and Day 3 in Tiruvarur or Thanjavur (Thiruvirkudi and Thirukandiyur). Major railheads are Villupuram, Mayiladuthurai Junction, Tiruvarur Junction, and Thanjavur Junction; nearest airports are Puducherry and Tiruchirappalli.",
  },
  {
    id: "route-chennai-navagraha-sthalams-circuit",
    slug: "chennai-navagraha-sthalams-circuit",
    title: {
      en: "Chennai (Thondai Nadu) Navagraha Circuit",
      te: "",
    },
    description:
      "A compact one-day pilgrimage across nine ancient Chola-era Shiva temples in southwestern Chennai and neighboring Kancheepuram and Tiruvallur districts, offering a Thondai Nadu counterpart to the Kaveri Delta Navagraha shrines.",
    theme: "Navagraha & Thondai Nadu Shaivism",
    geographicSpan:
      "Porur, Poonamallee, Kundrathur, and Pallavaram belt (Greater Chennai)",
    waypoints: [
      {
        templeId: "temple-agasteeswarar-temple-kolapakkam-tamil-nadu",
        templeSlug: "agasteeswarar-temple-kolapakkam-tamil-nadu",
        templeName: {
          en: "Agastheeswarar Temple, Kolapakkam",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 13.0085,
          lng: 80.1516,
        },
        notes:
          "Surya (Sun) sthalam near Porur; ideal starting point with easy access from central Chennai hotels.",
      },
      {
        templeId: "temple-somangalam-somanatheeswarar-temple-kanchipuram",
        templeSlug: "somangalam-somanatheeswarar-temple-kanchipuram",
        templeName: {
          en: "Somanatheeswarar Temple, Somangalam",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 12.9488,
          lng: 80.0434,
        },
        notes:
          "Chandra (Moon) sthalam featuring a notable Chola-period stone mandapam; located southwest of Kundrathur.",
      },
      {
        templeId: "temple-poontamalli-vaitheeswaran-temple-poonamallee-taluk",
        templeSlug: "poontamalli-vaitheeswaran-temple-poonamallee-taluk",
        templeName: {
          en: "Vaitheeswaran Temple, Poonamallee",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 13.0473,
          lng: 80.1112,
        },
        notes:
          "Angaraka / Sevvai (Mars) sthalam in historic Poonamallee; bustling suburban town with eateries.",
      },
      {
        templeId: "temple-kovur-sundareswarar-temple-tamil-nadu",
        templeSlug: "kovur-sundareswarar-temple-tamil-nadu",
        templeName: {
          en: "Sundareswarar Temple, Kovur",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 13.0124,
          lng: 80.1235,
        },
        notes:
          "Budha (Mercury) sthalam celebrated in Saint Tyagaraja's Kovur Pancharatna kritis.",
      },
      {
        templeId: "temple-durga-lakshmi-saraswathi-temple-porur",
        templeSlug: "durga-lakshmi-saraswathi-temple-porur",
        templeName: {
          en: "Ramanatheeswarar Temple, Porur",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 13.0352,
          lng: 80.1566,
        },
        notes:
          "Guru (Jupiter) sthalam revered as Uthara Rameswaram; convenient midday lunch stop in Porur.",
      },
      {
        templeId: "temple-velleeswarar-temple-mangadu-poonamallee-taluk",
        templeSlug: "velleeswarar-temple-mangadu-poonamallee-taluk",
        templeName: {
          en: "Velleeswarar Temple, Mangadu",
          te: "",
        },
        order: 6,
        coordinates: {
          lat: 13.0345,
          lng: 80.114,
        },
        notes:
          "Shukra (Venus) sthalam located close to the famed Mangadu Kamakshi Amman temple.",
      },
      {
        templeId: "temple-agatheeswarar-temple-pozhichalur-sani-stalam-chennai",
        templeSlug: "agatheeswarar-temple-pozhichalur-sani-stalam-chennai",
        templeName: {
          en: "Agastheeswarar Temple, Pozhichalur",
          te: "",
        },
        order: 7,
        coordinates: {
          lat: 12.9896,
          lng: 80.1456,
        },
        notes:
          "Shani (Saturn) sthalam widely revered as Vada Thirunallaru, situated near Pallavaram and Chennai Airport.",
      },
      {
        templeId: "temple-kundrathur-murugan-temple-kanchipuram",
        templeSlug: "kundrathur-murugan-temple-kanchipuram",
        templeName: {
          en: "Nageswarar Temple, Kundrathur",
          te: "",
        },
        order: 8,
        coordinates: {
          lat: 12.9977,
          lng: 80.0972,
        },
        notes:
          "Rahu sthalam revered as Vada Thirunageswaram, built by Sekkizhar of Periya Puranam fame.",
      },
      {
        templeId:
          "temple-neelakandeswarar-temple-gerugambakkam-kethu-stalam-chennai",
        templeSlug:
          "neelakandeswarar-temple-gerugambakkam-kethu-stalam-chennai",
        templeName: {
          en: "Neelakanteswarar Temple, Gerugambakkam",
          te: "",
        },
        order: 9,
        coordinates: {
          lat: 13.011,
          lng: 80.1362,
        },
        notes: "Ketu sthalam completing the nine-planet loop near Porur.",
      },
    ],
    status: "published",
    isFeatured: false,
    stateSlug: "tamil-nadu",
    totalDistanceKm: 70,
    estimatedDays: 1,
    suggestedDuration: "1 day",
    transportAdvice:
      "Start at 6:00 AM by cab or car from Porur or Guindy to cover the morning session (6:00 AM–12:00 PM) and complete the remaining temples after 4:30 PM when shrines reopen.",
  },
  {
    id: "route-chola-nadu-kumbakonam-mayiladuthurai-divya-desams",
    slug: "chola-nadu-kumbakonam-mayiladuthurai-divya-desams",
    title: {
      en: "Chola Nadu Divya Desams: Kumbakonam & Mayiladuthurai Cluster",
      te: "",
    },
    description:
      "An iconic Kaveri delta Vaishnava pilgrimage connecting eight revered Chola Nadu Divya Desams across Kumbakonam, Thirukannapuram, and Mayiladuthurai, including two Pancharanga Kshetrams and shrines celebrated in the Nalayira Divya Prabandham.",
    theme: "Vaishnava Divya Desam Pilgrimage",
    geographicSpan:
      "Kumbakonam (Thanjavur) – Thirukannapuram (Nagapattinam) – Mayiladuthurai, Kaveri Delta, Tamil Nadu",
    waypoints: [
      {
        templeId: "temple-sarangapani-temple-kumbakonam",
        templeSlug: "sarangapani-temple-kumbakonam",
        templeName: {
          en: "Sarangapani Perumal Temple (Thirukudanthai)",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 10.9595,
          lng: 79.3755,
        },
        notes:
          "Base in Kumbakonam; one of the Pancharanga Kshetrams, famed for its 173-foot Rajagopuram and chariot-shaped sanctum.",
      },
      {
        templeId: "temple-oppiliappan-perumal-temple-thirunageswaram",
        templeSlug: "oppiliappan-perumal-temple-thirunageswaram",
        templeName: {
          en: "Oppiliappan Perumal Temple (Thiruvinnagar)",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 10.9616,
          lng: 79.4317,
        },
        notes:
          "Located at Thirunageswaram east of Kumbakonam; renowned for salt-free naivedyam offered to Lord Uppiliappan and Bhudevi.",
      },
      {
        templeId: "temple-thirunarayur-nambi-temple-tamil-nadu",
        templeSlug: "thirunarayur-nambi-temple-tamil-nadu",
        templeName: {
          en: "Srinivasa Perumal Temple, Nachiyar Koil (Thirunaraiyur)",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 10.9163,
          lng: 79.4426,
        },
        notes:
          "Celebrated for the stone Kal Garuda vahana and for Goddess Vanjulavalli Thayar receiving primacy in all rituals.",
      },
      {
        templeId: "temple-sri-saranatha-perumal-koil-thirucherai-thanjavur",
        templeSlug: "sri-saranatha-perumal-koil-thirucherai-thanjavur",
        templeName: {
          en: "Saranatha Perumal Temple (Thirucherai)",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 10.8781,
          lng: 79.4545,
        },
        notes:
          "Panchasara Kshetram where Lord Saranatha is worshipped alongside five consorts and Goddess Kaveri.",
      },
      {
        templeId:
          "temple-sowriraja-perumal-temple-thirukannapuram-nannilam-block",
        templeSlug: "sowriraja-perumal-temple-thirukannapuram-nannilam-block",
        templeName: {
          en: "Sowriraja Perumal Temple (Thirukannapuram)",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 10.8691,
          lng: 79.7042,
        },
        notes:
          "Major Panchakrishna Kshetram revered for the Ashtakshara mantra and its famous Muniyodhara Pongal offering.",
      },
      {
        templeId: "temple-therazhundur-vedapureeswarar-temple-nagapattinam",
        templeSlug: "therazhundur-vedapureeswarar-temple-nagapattinam",
        templeName: {
          en: "Aamaruviyappan Perumal Temple (Therazhundur)",
          te: "",
        },
        order: 6,
        coordinates: {
          lat: 11.0487,
          lng: 79.5798,
        },
        notes:
          "Birthplace of Tamil poet Kambar; Lord Devadirajan is worshipped surrounded by celestial cows and Prahlada.",
      },
      {
        templeId:
          "temple-parimala-ranganathar-temple-thiruindalur-mayiladuthurai",
        templeSlug: "parimala-ranganathar-temple-thiruindalur-mayiladuthurai",
        templeName: {
          en: "Parimala Ranganathar Temple (Thiruindalur)",
          te: "",
        },
        order: 7,
        coordinates: {
          lat: 11.1112,
          lng: 79.6435,
        },
        notes:
          "Pancharanga Kshetram in Mayiladuthurai town; features a rare green-stone reclining idol of Ranganatha. Good optional overnight stop.",
      },
      {
        templeId: "temple-kola-valvill-ramar-temple-tiruvelliyangudi-thanjavur",
        templeSlug: "kola-valvill-ramar-temple-tiruvelliyangudi-thanjavur",
        templeName: {
          en: "Kola Valvilliram Perumal Temple (Thiruvelliyankudi)",
          te: "",
        },
        order: 8,
        coordinates: {
          lat: 11.0457,
          lng: 79.4423,
        },
        notes:
          "Associated with Shukra (Venus) worship and Garuda carrying Shankha and Chakra; completes the return loop to Kumbakonam (~18 km).",
      },
    ],
    status: "published",
    isFeatured: true,
    stateSlug: "tamil-nadu",
    totalDistanceKm: 130,
    estimatedDays: 2,
    suggestedDuration: "2 days",
    transportAdvice:
      "Base yourself in Kumbakonam (well connected by train from Chennai, Tiruchirappalli, and Thanjavur; nearest airport Tiruchirappalli, 95 km). Hire a local cab or auto-rickshaw for two half-day loops; plan around standard temple closures between 12:30 PM and 4:00 PM.",
  },
  {
    id: "route-great-living-chola-kumbakonam-circuit",
    slug: "great-living-chola-kumbakonam-circuit",
    title: {
      en: "Great Living Chola Temples & Kumbakonam Heritage Circuit",
      te: "",
    },
    description:
      "An architectural and spiritual journey through the heartland of the Imperial Cholas, connecting all three UNESCO World Heritage Great Living Chola Temples—Thanjavur, Darasuram, and Gangaikonda Cholapuram—alongside Kumbakonam's flagship Adi Kumbeswarar and Sarangapani shrines.",
    theme: "UNESCO Chola Architecture & Kaveri Temple Towns",
    geographicSpan: "Thanjavur, Kumbakonam & Ariyalur Districts, Tamil Nadu",
    waypoints: [
      {
        templeId: "temple-brihadisvara-temple-thanjavur",
        templeSlug: "brihadisvara-temple-thanjavur",
        templeName: {
          en: "Brihadisvara Temple, Thanjavur",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 10.78278,
          lng: 79.13167,
        },
        recommendedStay: "Half Day (Early Morning or Sunset Light)",
        notes:
          "UNESCO World Heritage masterpiece commissioned by Rajaraja Chola I (1010 CE), famed for its 66-meter granite vimana, monolithic Nandi, and Tamil epigraphy.",
      },
      {
        templeId: "temple-airavatesvara-temple-darasuram",
        templeSlug: "airavatesvara-temple-darasuram",
        templeName: {
          en: "Airavatesvara Temple, Darasuram",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 10.94841,
          lng: 79.356708,
        },
        recommendedStay: "2 Hours",
        notes:
          "UNESCO World Heritage temple built by Rajaraja Chola II (12th century CE), celebrated for its horse-drawn stone chariot mandapa and delicate miniature narrative carvings.",
      },
      {
        templeId: "temple-adi-kumbeswarar-temple-kumbakonam",
        templeSlug: "adi-kumbeswarar-temple-kumbakonam",
        templeName: {
          en: "Adi Kumbeswarar Temple, Kumbakonam",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 10.95833,
          lng: 79.37111,
        },
        recommendedStay: "1.5 Hours",
        notes:
          "Principal Shaivite shrine of Kumbakonam associated with the 12-year Mahamaham festival, featuring a grand nine-tier gopuram and Nayak-era sculpted halls.",
      },
      {
        templeId: "temple-sarangapani-temple-kumbakonam",
        templeSlug: "sarangapani-temple-kumbakonam",
        templeName: {
          en: "Sarangapani Temple, Kumbakonam",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 10.95944,
          lng: 79.37472,
        },
        recommendedStay: "1.5 Hours",
        notes:
          "Divya Desam Vishnu temple 500 m east of Adi Kumbeswarar, crowned by an 11-tier rajagopuram and a stone-chariot sanctum drawn by sculpted horses and elephants.",
      },
      {
        templeId: "temple-brihadisvara-temple-gangaikonda-cholapuram",
        templeSlug: "brihadisvara-temple-gangaikonda-cholapuram",
        templeName: {
          en: "Brihadisvara Temple, Gangaikonda Cholapuram",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 11.206233,
          lng: 79.44889,
        },
        recommendedStay: "2 Hours",
        notes:
          "UNESCO World Heritage temple erected by Rajendra Chola I (c. 1035 CE) in his imperial capital, renowned for its graceful concave vimana and Chandesha Anugrahamurti frieze.",
      },
    ],
    status: "published",
    isFeatured: false,
    stateSlug: "tamil-nadu",
    totalDistanceKm: 85,
    suggestedDuration: "2 Days",
    transportAdvice:
      "Fly into Tiruchirappalli (60 km from Thanjavur) or arrive by train at Thanjavur or Kumbakonam. Hire a cab for a smooth 2-day linear drive along NH-36: cover Thanjavur and Darasuram on Day 1, stay overnight in Kumbakonam, visit Adi Kumbeswarar and Sarangapani in the morning, and drive 35 km north to Gangaikonda Cholapuram before returning.",
  },
  {
    id: "route-kanchipuram-14-divya-desams-heritage-walk",
    slug: "kanchipuram-14-divya-desams-heritage-walk",
    title: {
      en: "Tondai Nadu Divya Desams: Kanchipuram 14 Divya Desams Heritage Walk",
      te: "",
    },
    description:
      "A heritage pilgrimage walk through all fourteen canonical Divya Desams within Kanchipuram—spanning Vishnu Kanchi's grand Varadharaja Perumal and Azhwar birthplaces to Shiva Kanchi's Pallava Vaikunta Perumal, the four-in-one Ulagalanda Perumal complex, and shrines nestled inside Kamakshi Amman and Ekambareswarar temples.",
    theme: "Vaishnava Divya Desam Pilgrimage & Heritage Walk",
    geographicSpan:
      "Vishnu Kanchi & Shiva Kanchi, Kanchipuram District, Tamil Nadu",
    waypoints: [
      {
        templeId: "temple-varadharaja-perumal-temple-kanchipuram",
        templeSlug: "varadharaja-perumal-temple-kanchipuram",
        templeName: {
          en: "Varadharaja Perumal Temple (Thirukkachchi / Atthigiri)",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 12.8192,
          lng: 79.7247,
        },
        notes:
          "Premier shrine of Vishnu Kanchi; renowned for its 100-pillar hall, stone chains, and the golden lizard reliefs.",
      },
      {
        templeId:
          "temple-yathoktakari-perumal-sonnavannam-seytha-perumal-kanchipuram",
        templeSlug:
          "yathoktakari-perumal-sonnavannam-seytha-perumal-kanchipuram",
        templeName: {
          en: "Aadikesava Perumal Temple (Ashtabujakaram)",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 12.8226,
          lng: 79.7107,
        },
        notes:
          "Rare depiction of Lord Vishnu with eight arms bearing eight distinct weapons to protect Brahma's yagna.",
      },
      {
        templeId: "temple-vilakoli-perumal-kovil-kanchipuram",
        templeSlug: "vilakoli-perumal-kovil-kanchipuram",
        templeName: {
          en: "Deepaprakasa Perumal Temple (Thiruthanka / Thoopul)",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 12.8245,
          lng: 79.7056,
        },
        notes:
          "Birthplace of Sri Vedanta Desika; Lord Vilakkoli Perumal appeared as a radiant lamp to dispel darkness.",
      },
      {
        templeId: "temple-vilakoli-perumal-kovil-kanchipuram",
        templeSlug: "vilakoli-perumal-kovil-kanchipuram",
        templeName: {
          en: "Azhagiya Singar Perumal Temple (Thiruvelukkai)",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 12.8219,
          lng: 79.7064,
        },
        notes:
          "Dedicated to Yoga Narasimha (Mukunda Nayaka), praised by Peyazhwar and Thirumangai Azhwar.",
      },
      {
        templeId:
          "temple-yathoktakari-perumal-sonnavannam-seytha-perumal-kanchipuram",
        templeSlug:
          "yathoktakari-perumal-sonnavannam-seytha-perumal-kanchipuram",
        templeName: {
          en: "Yathothkari Perumal Temple (Thiruvekka)",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 12.8244,
          lng: 79.7124,
        },
        notes:
          "Birthplace of Poigai Azhwar; features a unique right-to-left reclining Vishnu who followed Thirumazhisai Azhwar.",
      },
      {
        templeId: "temple-ulagalantha-perumal-temple-kanchipuram",
        templeSlug: "ulagalantha-perumal-temple-kanchipuram",
        templeName: {
          en: "Pavalavanna Perumal Temple (Thirupavalavannam)",
          te: "",
        },
        order: 6,
        coordinates: {
          lat: 12.8439,
          lng: 79.7076,
        },
        notes:
          "Located in Shiva Kanchi; houses coral-hued Pavalavanna Perumal opposite the Pachai Vanna Perumal shrine.",
      },
      {
        templeId: "temple-vaikunta-perumal-temple-kanchipuram",
        templeSlug: "vaikunta-perumal-temple-kanchipuram",
        templeName: {
          en: "Vaikunta Perumal Temple (Thiruparameswara Vinnagaram)",
          te: "",
        },
        order: 7,
        coordinates: {
          lat: 12.8371,
          lng: 79.7094,
        },
        notes:
          "8th-century Pallava architectural masterpiece by Nandivarman II featuring three-tiered sanctums and historical corridor panels.",
      },
      {
        templeId: "temple-thiruvoorakam-ulagalanda-perumal-temple-kanchipuram",
        templeSlug: "thiruvoorakam-ulagalanda-perumal-temple-kanchipuram",
        templeName: {
          en: "Ulagalanda Perumal Temple (Thiruooragam)",
          te: "",
        },
        order: 8,
        coordinates: {
          lat: 12.8391,
          lng: 79.705,
        },
        notes:
          "Iconic 35-foot standing Trivikrama measuring the cosmos; this single complex houses four separate Divya Desams.",
      },
      {
        templeId: "temple-ulagalantha-perumal-temple-kanchipuram",
        templeSlug: "ulagalantha-perumal-temple-kanchipuram",
        templeName: {
          en: "Jagadeeswara Perumal Shrine (Thiruneeragam)",
          te: "",
        },
        order: 9,
        coordinates: {
          lat: 12.8391,
          lng: 79.705,
        },
        notes:
          "Enshrined within the Ulagalanda Perumal temple complex; dedicated to Lord Vishnu as the essence of sacred waters.",
      },
      {
        templeId: "temple-ulagalantha-perumal-temple-kanchipuram",
        templeSlug: "ulagalantha-perumal-temple-kanchipuram",
        templeName: {
          en: "Karunakara Perumal Shrine (Thirukaragam)",
          te: "",
        },
        order: 10,
        coordinates: {
          lat: 12.8391,
          lng: 79.705,
        },
        notes:
          "Enshrined inside the Ulagalanda Perumal temple complex; Lord Karunakara stands facing south.",
      },
      {
        templeId: "temple-ulagalantha-perumal-temple-kanchipuram",
        templeSlug: "ulagalantha-perumal-temple-kanchipuram",
        templeName: {
          en: "Kalvar Perumal Shrine (Thirukkarvanam)",
          te: "",
        },
        order: 11,
        coordinates: {
          lat: 12.8391,
          lng: 79.705,
        },
        notes:
          "Fourth Divya Desam within the Ulagalanda Perumal temple complex; dedicated to Lord Kalvar Perumal.",
      },
      {
        templeId: "temple-adi-kamakshi-kanchipuram",
        templeSlug: "adi-kamakshi-kanchipuram",
        templeName: {
          en: "Adi Varaha Perumal Shrine (Thirukalvanur)",
          te: "",
        },
        order: 12,
        coordinates: {
          lat: 12.8407,
          lng: 79.7032,
        },
        notes:
          "Located inside the inner prakaram of the Kamakshi Amman Temple; a unique Shaiva-Vaishnava sacred convergence.",
      },
      {
        templeId: "temple-pandava-thoothar-perumal-temple-kanchipuram",
        templeSlug: "pandava-thoothar-perumal-temple-kanchipuram",
        templeName: {
          en: "Pandava Thoothar Perumal Temple (Thirupadagam)",
          te: "",
        },
        order: 13,
        coordinates: {
          lat: 12.8431,
          lng: 79.6966,
        },
        notes:
          "Houses a towering 28-foot seated Lord Krishna manifesting his Vishwaroopa as the messenger of the Pandavas.",
      },
      {
        templeId: "temple-pandava-thoothar-perumal-temple-kanchipuram",
        templeSlug: "pandava-thoothar-perumal-temple-kanchipuram",
        templeName: {
          en: "Nilathingal Thundathan Perumal Shrine (Thirunilathingal Thundam)",
          te: "",
        },
        order: 14,
        coordinates: {
          lat: 12.8476,
          lng: 79.6997,
        },
        notes:
          "Situated inside the grand Ekambareswarar Temple complex near the sacred mango tree; completes the 14 Kanchipuram Divya Desams.",
      },
    ],
    status: "published",
    isFeatured: true,
    stateSlug: "tamil-nadu",
    totalDistanceKm: 14,
    estimatedDays: 1,
    suggestedDuration: "1-2 days",
    transportAdvice:
      "Kanchipuram is 75 km southwest of Chennai (2 hours via NH48 or suburban rail from Chennai Beach/Chengalpattu). Split the walk into a morning session in Vishnu Kanchi (waypoints 1–5) and an evening session in Shiva Kanchi (waypoints 6–14), using local auto-rickshaws for the 3 km jump between zones.",
  },
  {
    id: "route-kaveri-delta-navagraha-circuit",
    slug: "kaveri-delta-navagraha-circuit",
    title: {
      en: "Kaveri Delta Navagraha Temple Circuit",
      te: "",
    },
    description:
      "The renowned nine-planet pilgrimage centered around Kumbakonam in the fertile Kaveri Delta, linking ancient Chola-era shrines dedicated to each of the Navagrahas (celestial influencers): Surya, Chandra, Angaraka, Budha, Guru, Shukra, Shani, Rahu, and Ketu.",
    theme: "Navagraha Astrology & Chola Shaivite Heritage",
    geographicSpan:
      "Thanjavur, Tiruvarur, Mayiladuthurai (TN) & Karaikal (Puducherry)",
    waypoints: [
      {
        templeId: "temple-suryanar-kovil-thanjavur",
        templeSlug: "suryanar-kovil-thanjavur",
        templeName: {
          en: "Suryanar Kovil (Surya — Sun)",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 11.0297,
          lng: 79.4778,
        },
        recommendedStay: "1.5 Hours",
        notes:
          "Primary Sun shrine built by Kulottunga Chola I; the only Navagraha temple where Surya is the presiding deity surrounded by separate shrines for all other eight grahas.",
      },
      {
        templeId: "temple-kailasanthar-temple-thingalur-thanjavur",
        templeSlug: "kailasanthar-temple-thingalur-thanjavur",
        templeName: {
          en: "Kailasanathar Temple, Thingalur (Chandra — Moon)",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 10.886667,
          lng: 79.125556,
        },
        recommendedStay: "1 Hour",
        notes:
          "Chandra (Moon) Sthalam located 33 km west of Kumbakonam, revered for saint Appoodi Adigal's devotion and lunar grace.",
      },
      {
        templeId: "temple-vaitheeswaran-koil",
        templeSlug: "vaitheeswaran-koil",
        templeName: {
          en: "Vaitheeswaran Koil (Angaraka — Mars)",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 11.195,
          lng: 79.7142,
        },
        recommendedStay: "2 Hours",
        notes:
          "Angaraka (Mars) Sthalam where Lord Shiva is worshipped as Vaidyanathaswamy, the divine healer, alongside Siddhamirtham Tank and Muthukumaraswamy.",
      },
      {
        templeId: "temple-swetharanyeswarar-temple-nagapattinam",
        templeSlug: "swetharanyeswarar-temple-nagapattinam",
        templeName: {
          en: "Swetharanyeswarar Temple, Thiruvenkadu (Budha — Mercury)",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 11.1753,
          lng: 79.8094,
        },
        recommendedStay: "1.5 Hours",
        notes:
          "Budha (Mercury) Sthalam near Sirkazhi, an ancient Paadal Petra Sthalam featuring three sacred tanks and a fierce Aghoramurthy sanctum.",
      },
      {
        templeId: "temple-apatsahayesvarar-temple-alangudi-thiruvarur",
        templeSlug: "apatsahayesvarar-temple-alangudi-thiruvarur",
        templeName: {
          en: "Apatsahayesvarar Temple, Alangudi (Guru — Jupiter)",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 10.83,
          lng: 79.410278,
        },
        recommendedStay: "1.5 Hours",
        notes:
          "Guru (Jupiter) Sthalam 17 km south of Kumbakonam in Tiruvarur district, celebrated for its revered Dakshinamurthy shrine.",
      },
      {
        templeId: "temple-agniswarar-temple-kanjanur-thanjavur",
        templeSlug: "agniswarar-temple-kanjanur-thanjavur",
        templeName: {
          en: "Agniswarar Temple, Kanjanur (Shukra — Venus)",
          te: "",
        },
        order: 6,
        coordinates: {
          lat: 11.065833,
          lng: 79.495833,
        },
        recommendedStay: "1 Hour",
        notes:
          "Shukra (Venus) Sthalam just 5 km from Suryanar Kovil, where Lord Shiva himself is worshipped as Shukra without a separate planetary idol.",
      },
      {
        templeId: "temple-thirunallar-dharbaranyeswarar-karaikal",
        templeSlug: "thirunallar-dharbaranyeswarar-karaikal",
        templeName: {
          en: "Thirunallar Dharbaranyeswarar (Saniswaran) Temple (Shani — Saturn)",
          te: "",
        },
        order: 7,
        coordinates: {
          lat: 10.92556,
          lng: 79.79222,
        },
        recommendedStay: "2–3 Hours (Nala Theertham Bath & Darshan)",
        notes:
          "Premier Shani (Saturn) Sthalam in Karaikal (Puducherry), associated with King Nala's liberation from Sade Sati and the major Sani Peyarchi transit.",
      },
      {
        templeId: "temple-thirunaageswaram-rahu-temple-thanjavur",
        templeSlug: "thirunaageswaram-rahu-temple-thanjavur",
        templeName: {
          en: "Thirunageswaram Naganathaswamy Temple (Rahu)",
          te: "",
        },
        order: 8,
        coordinates: {
          lat: 10.963614,
          lng: 79.429263,
        },
        recommendedStay: "1.5 Hours (Best during Rahu Kalam)",
        notes:
          "Rahu Sthalam 7 km east of Kumbakonam, famous for milk poured over the Rahu idol turning visibly blue during Rahu Kalam abhishekam.",
      },
      {
        templeId: "temple-nagannathaswamy-temple-keezhaperumpallam-tamil-nadu",
        templeSlug: "nagannathaswamy-temple-keezhaperumpallam-tamil-nadu",
        templeName: {
          en: "Naganathaswamy Temple, Keezhaperumpallam (Ketu)",
          te: "",
        },
        order: 9,
        coordinates: {
          lat: 11.1351,
          lng: 79.8353,
        },
        recommendedStay: "1 Hour",
        notes:
          "Ketu Sthalam near Poompuhar, enshrining Ketu Bhagavan with a five-hooded serpent head and asura body worshipping Lord Shiva.",
      },
    ],
    status: "published",
    isFeatured: false,
    stateSlug: "tamil-nadu",
    totalDistanceKm: 260,
    suggestedDuration: "2–3 Days",
    transportAdvice:
      "Use Kumbakonam as your base (well connected by train from Chennai, Tiruchirappalli, and Thanjavur). Hire a local taxi or join a TNSTC/TTDC Navagraha package; note that most Delta temples close between 12:30 PM and 4:00 PM. For geographic efficiency, group Day 1 west/south (Thingalur, Alangudi, Thirunageswaram, Suryanar Kovil, Kanjanur) and Day 2 east/coast (Vaitheeswaran Koil, Thiruvenkadu, Keezhaperumpallam, Thirunallar).",
  },
  {
    id: "route-kongu-nadu-sapta-shiva-sthalams",
    slug: "kongu-nadu-sapta-shiva-sthalams",
    title: {
      en: "Kongu Nadu Sapta Shiva Sthalams",
      te: "",
    },
    description:
      "All seven Tevaram-sung Paadal Petra Shiva temples of historic Kongu Nadu in western Tamil Nadu, spanning riverside confluences, hilltop Ardhanareeswarar worship, and ancient Chera-Chola stone architecture.",
    theme: "Tevaram Paadal Petra Sthalams (Kongu Nadu)",
    geographicSpan:
      "Tiruppur, Erode, Namakkal, and Karur districts (Western Tamil Nadu)",
    waypoints: [
      {
        templeId: "temple-avinashi-lingeswarar-temple-avinashi",
        templeSlug: "avinashi-lingeswarar-temple-avinashi",
        templeName: {
          en: "Avinashiappar Temple, Avinashi",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 11.1924,
          lng: 77.2683,
        },
        notes:
          "Famed for Sundarar's miracle of reviving a boy from a crocodile; convenient base near Coimbatore and Tiruppur.",
      },
      {
        templeId:
          "temple-thirumuruganpoondi-thirumuruganathaswamy-temple-tiruppur",
        templeSlug: "thirumuruganpoondi-thirumuruganathaswamy-temple-tiruppur",
        templeName: {
          en: "Thirumuruganathaswamy Temple, Thirumuruganpoondi",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 11.1583,
          lng: 77.3133,
        },
        notes:
          "Where Lord Murugan worshipped Shiva after the Surapadman battle; also famed for its traditional stone-sculpting workshops.",
      },
      {
        templeId: "temple-sangameswarar-temple-bhavani-kooduthurai",
        templeSlug: "sangameswarar-temple-bhavani-kooduthurai",
        templeName: {
          en: "Sangameswarar Temple, Bhavani",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 11.4342,
          lng: 77.6844,
        },
        notes:
          "Revered as Dakshina Prayag at the confluence of the Kaveri and Bhavani rivers; stay overnight in Erode (15 km away).",
      },
      {
        templeId: "temple-ardhanareeswarar-temple-tiruchengode",
        templeSlug: "ardhanareeswarar-temple-tiruchengode",
        templeName: {
          en: "Ardhanareeswarar Temple, Tiruchengode",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 11.3792,
          lng: 77.8981,
        },
        notes:
          "Hilltop shrine of Shiva-Shakti in unified form reachable by 1,200 steps or ghat road; lodges available in Tiruchengode.",
      },
      {
        templeId: "temple-magudeswarar-temple-kodumudi-erode",
        templeSlug: "magudeswarar-temple-kodumudi-erode",
        templeName: {
          en: "Magudeswarar Temple, Kodumudi",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 11.0772,
          lng: 77.8878,
        },
        notes:
          "Riverside Trimurti shrine on the Kaveri featuring Shiva, Vishnu, and Brahma alongside an ancient Vanni tree.",
      },
      {
        templeId: "temple-karur-mariamman-temple-karur",
        templeSlug: "karur-mariamman-temple-karur",
        templeName: {
          en: "Pasupathiswarar Temple, Karur",
          te: "",
        },
        order: 6,
        coordinates: {
          lat: 10.9577,
          lng: 78.081,
        },
        notes:
          "Ancient Chera capital temple with a five-foot Swayambhu Lingam; Karur offers reliable hotels and rail links.",
      },
      {
        templeId: "temple-vikirdheeswarar-temple-venjamakoodal",
        templeSlug: "vikirdheeswarar-temple-venjamakoodal",
        templeName: {
          en: "Vikirdheeswarar Temple, Venjamakoodal",
          te: "",
        },
        order: 7,
        coordinates: {
          lat: 10.8806,
          lng: 78.0156,
        },
        notes:
          "Peaceful riverside shrine south of Karur where Sundarar sang hymns to Lord Shiva; return to Karur after darshan.",
      },
    ],
    status: "published",
    isFeatured: false,
    stateSlug: "tamil-nadu",
    totalDistanceKm: 184,
    estimatedDays: 3,
    suggestedDuration: "3 days",
    transportAdvice:
      "Start from Coimbatore Airport or Tiruppur railway station by private car; highways connect Avinashi, Bhavani, Tiruchengode, and Karur smoothly, with a short ghat drive or stair climb at Tiruchengode.",
  },
  {
    id: "route-nava-kailasam-circuit",
    slug: "nava-kailasam-circuit",
    title: {
      en: "Nava Kailasam Circuit (Nine Navagraha Shiva Temples of Thamirabarani)",
      te: "",
    },
    description:
      "A sacred Shaiva riverine pilgrimage established by Sage Romarishi (disciple of Sage Agastya), connecting nine Kailasanathar temples along the course of the Thamirabarani River from the Western Ghats foothills at Papanasam to the coastal delta at Serndhapoomangalam, each dedicated to one of the Navagrahas.",
    theme:
      "Shaiva — Nine Navagraha Shiva Temples along the Thamirabarani River",
    geographicSpan:
      "Tirunelveli & Thoothukudi districts (Thamirabarani River basin), Tamil Nadu",
    waypoints: [
      {
        templeId: "temple-tamil-nadu-papanasanathar-temple-papanasam",
        templeSlug: "tamil-nadu-papanasanathar-temple-papanasam",
        templeName: {
          en: "Sri Papanasanathar Temple, Papanasam",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 8.7078,
          lng: 77.3686,
        },
        notes:
          "First Nava Kailasam (Surya); scenic foothill temple on the Thamirabarani near Ambasamudram (45 km west of Tirunelveli).",
      },
      {
        templeId: "temple-ammannathar-temple-cheranmahadevi",
        templeSlug: "ammannathar-temple-cheranmahadevi",
        templeName: {
          en: "Sri Ammainathar Temple, Cheranmahadevi",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 8.6869,
          lng: 77.5614,
        },
        notes:
          "Second Nava Kailasam (Chandra); historic Chola-Pandya town along the river.",
      },
      {
        templeId: "temple-kailasanathar-temple-kodaganallur",
        templeSlug: "kailasanathar-temple-kodaganallur",
        templeName: {
          en: "Sri Kailasanathar Temple, Kodaganallur",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 8.7028,
          lng: 77.6147,
        },
        notes:
          "Third Nava Kailasam (Angaraka/Mars); peaceful village shrine—visit during morning hours (7:30 AM–11:00 AM).",
      },
      {
        templeId: "temple-kunnathur-gotha-parameswarar-temple-tirunelveli",
        templeSlug: "kunnathur-gotha-parameswarar-temple-tirunelveli",
        templeName: {
          en: "Sri Kotha Parameswarar Temple, Kunnathur",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 8.7164,
          lng: 77.6611,
        },
        notes:
          "Fourth Nava Kailasam (Rahu); located on the western outskirts of Tirunelveli—ideal overnight base in Tirunelveli.",
      },
      {
        templeId: "temple-kailasanathar-temple-murappanadu-thoothukudi",
        templeSlug: "kailasanathar-temple-murappanadu-thoothukudi",
        templeName: {
          en: "Sri Kailasanathar Temple, Murappanadu",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 8.7131,
          lng: 77.835,
        },
        notes:
          "Fifth Nava Kailasam (Guru/Jupiter); situated on the Tirunelveli–Thoothukudi highway where the Thamirabarani flows northward.",
      },
      {
        templeId: "temple-kailasanathar-temple-srivaikuntam-thoothukudi",
        templeSlug: "kailasanathar-temple-srivaikuntam-thoothukudi",
        templeName: {
          en: "Sri Kailasanathar Temple, Srivaikuntam",
          te: "",
        },
        order: 6,
        coordinates: {
          lat: 8.6331,
          lng: 77.9089,
        },
        notes:
          "Sixth Nava Kailasam (Shani/Saturn); close to the Srivaikuntam Nava Tirupathi shrine and easily combined.",
      },
      {
        templeId: "temple-thenthiruperai-kailasanathar-temple-thenthiruperai",
        templeSlug: "thenthiruperai-kailasanathar-temple-thenthiruperai",
        templeName: {
          en: "Sri Kailasanathar Temple, Thenthiruperai",
          te: "",
        },
        order: 7,
        coordinates: {
          lat: 8.6064,
          lng: 77.9964,
        },
        notes:
          "Seventh Nava Kailasam (Budha/Mercury); located on the southern bank near the Makara Nedunkuzhaikathar temple.",
      },
      {
        templeId: "temple-kailasanathar-temple-rajapathi",
        templeSlug: "kailasanathar-temple-rajapathi",
        templeName: {
          en: "Sri Kailasanathar Temple, Rajapathi",
          te: "",
        },
        order: 8,
        coordinates: {
          lat: 8.6039,
          lng: 78.0342,
        },
        notes:
          "Eighth Nava Kailasam (Ketu); quiet coastal-plain shrine near Kurumbur—confirm priest availability for midday visits.",
      },
      {
        templeId: "temple-kailasanathar-temple-serndhapoomangalam",
        templeSlug: "kailasanathar-temple-serndhapoomangalam",
        templeName: {
          en: "Sri Kailasanathar Temple, Serndhapoomangalam",
          te: "",
        },
        order: 9,
        coordinates: {
          lat: 8.6319,
          lng: 78.0819,
        },
        notes:
          "Ninth Nava Kailasam (Shukra/Venus); located near Punnaikayal where the Thamirabarani meets the Gulf of Mannar—return via Tiruchendur or Thoothukudi.",
      },
    ],
    status: "published",
    isFeatured: true,
    stateSlug: "tamil-nadu",
    totalDistanceKm: 113,
    estimatedDays: 2,
    suggestedDuration: "2 days",
    transportAdvice:
      "Following the ~113 km course of the Thamirabarani River from west to east, this circuit is best done by private car over 2 days with Tirunelveli as the central hub (Day 1: western four shrines Papanasam to Kunnathur; Day 2: eastern five shrines Murappanadu to Serndhapoomangalam). Smaller shrines such as Kodaganallur, Kunnathur, and Rajapathi have limited morning and evening darshan hours, so plan early starts. Nearest railhead: Tirunelveli Junction; nearest airport: Tuticorin (TCR).",
  },
  {
    id: "route-nava-tirupathi-circuit",
    slug: "nava-tirupathi-circuit",
    title: {
      en: "Nava Tirupathi Circuit (Nine Divya Desams of Thamirabarani)",
      te: "",
    },
    description:
      "A concentrated Vaishnava pilgrimage along the fertile banks of the Thamirabarani River in Thoothukudi district, uniting nine ancient Divya Desams glorified by Saint Nammalwar in the Divya Prabandham and also venerated as the nine Vaishnava Navagraha shrines.",
    theme: "Vaishnava — Nine Divya Desams along the Thamirabarani River",
    geographicSpan:
      "Thoothukudi district (Thamirabarani River valley), Tamil Nadu",
    waypoints: [
      {
        templeId: "temple-tamil-nadu-kallapiran-temple-srivaikuntam",
        templeSlug: "tamil-nadu-kallapiran-temple-srivaikuntam",
        templeName: {
          en: "Sri Kallapiran Swamy Temple, Srivaikuntam",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 8.6305,
          lng: 77.9114,
        },
        notes:
          "Associated with Surya; ideal starting point 30 km east of Tirunelveli. Base overnight in Tirunelveli or Thoothukudi.",
      },
      {
        templeId: "temple-vijayasana-perumal-temple-natham-thoothukudi",
        templeSlug: "vijayasana-perumal-temple-natham-thoothukudi",
        templeName: {
          en: "Sri Vijayasana Perumal Temple, Thiruvaragunamangai (Natham)",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 8.6302,
          lng: 77.9328,
        },
        notes:
          "Associated with Chandra; just 3 km east of Srivaikuntam amidst paddy fields.",
      },
      {
        templeId: "temple-thiruppuliyangudi-kaisina-vendhan-temple-thoothukudi",
        templeSlug: "thiruppuliyangudi-kaisina-vendhan-temple-thoothukudi",
        templeName: {
          en: "Sri Kaaichina Vendhan Perumal Temple, Thiruppuliangudi",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 8.6258,
          lng: 77.9436,
        },
        notes:
          "Associated with Budha; features a reclining Perumal whose feet are viewed through a side window.",
      },
      {
        templeId: "temple-devapiran-temple-tamil-nadu",
        templeSlug: "devapiran-temple-tamil-nadu",
        templeName: {
          en: "Sri Devapiran Temple, Thirutholaivillimangalam (Rettaithirupathi North)",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 8.6186,
          lng: 77.9736,
        },
        notes:
          "Associated with Rahu; the northern shrine of the twin Rettaithirupathi temples—visit before noon.",
      },
      {
        templeId: "temple-aravindalochanar-temple-thirutholaivillimangalam",
        templeSlug: "aravindalochanar-temple-thirutholaivillimangalam",
        templeName: {
          en: "Sri Aravindalochanar Temple, Thirutholaivillimangalam (Rettaithirupathi South)",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 8.6175,
          lng: 77.9742,
        },
        notes:
          "Associated with Ketu; located a short walk from Sri Devapiran Temple.",
      },
      {
        templeId: "temple-mayakoothar-temple-perungulam",
        templeSlug: "mayakoothar-temple-perungulam",
        templeName: {
          en: "Sri Mayakoothar Temple, Thirukkulandhai (Perungulam)",
          te: "",
        },
        order: 6,
        coordinates: {
          lat: 8.6356,
          lng: 77.9811,
        },
        notes:
          "Associated with Shani; final shrine on the northern bank before crossing the Thamirabarani.",
      },
      {
        templeId: "temple-vaithamanidhi-perumal-temple-thirukkolur-thoothukudi",
        templeSlug: "vaithamanidhi-perumal-temple-thirukkolur-thoothukudi",
        templeName: {
          en: "Sri Vaithamanidhi Perumal Temple, Thirukkolur",
          te: "",
        },
        order: 7,
        coordinates: {
          lat: 8.6058,
          lng: 77.9767,
        },
        notes:
          "Associated with Angaraka (Mars) and birthplace of Madhurakavi Alwar; located on the southern bank.",
      },
      {
        templeId: "temple-makara-nedunkuzhaikathar-temple-thenthiruperai",
        templeSlug: "makara-nedunkuzhaikathar-temple-thenthiruperai",
        templeName: {
          en: "Sri Makara Nedunkuzhaikathar Temple, Thenthiruperai",
          te: "",
        },
        order: 8,
        coordinates: {
          lat: 8.6061,
          lng: 77.9972,
        },
        notes:
          "Associated with Shukra; known for its fish-shaped ear ornaments (Makara Kundala) and tranquil riverfront town.",
      },
      {
        templeId: "temple-alwarthirunagari-adinatha-alwar-temple-thoothukudi",
        templeSlug: "alwarthirunagari-adinatha-alwar-temple-thoothukudi",
        templeName: {
          en: "Sri Adinatha Alwar Temple, Alwarthirunagari (Thirukkurugur)",
          te: "",
        },
        order: 9,
        coordinates: {
          lat: 8.6033,
          lng: 77.9378,
        },
        notes:
          "Associated with Guru (Jupiter) and birthplace of Saint Nammalwar with the sacred Thiruppulialwar tamarind tree; convenient return to Tirunelveli.",
      },
    ],
    status: "published",
    isFeatured: true,
    stateSlug: "tamil-nadu",
    totalDistanceKm: 39,
    estimatedDays: 1,
    suggestedDuration: "1-2 days",
    transportAdvice:
      "All nine shrines lie within a ~39 km cluster along both banks of the Thamirabarani River, ~30–40 km east of Tirunelveli. Easily completed in 1 full day (starting at 7:00 AM) by private car or hired auto-rickshaw from Tirunelveli or Thoothukudi, or over 2 leisurely days. Account for midday temple closures (typically 12:00 PM–4:30 PM) at smaller temples like Thiruppuliangudi and Rettaithirupathi. Nearest railheads: Tirunelveli Junction, Srivaikuntam, and Alwarthirunagari; nearest airport: Tuticorin (TCR, ~35 km).",
  },
  {
    id: "route-pancha-bhoota-sthalams",
    slug: "pancha-bhoota-sthalams",
    title: {
      en: "Pancha Bhoota Sthalams — Five Elemental Abodes of Lord Shiva",
      te: "పంచభూత స్థలాలు — పరమశివుని పంచభూత క్షేత్ర యాత్ర",
    },
    description:
      "A venerated Shaivite pilgrimage across Tamil Nadu and southern Andhra Pradesh uniting the five sacred temples where Lord Shiva manifests as the five primordial elements (Pancha Bhootas): Vayu (Air) at Srikalahasti, Prithvi (Earth) at Kanchipuram, Agni (Fire) at Tiruvannamalai, Akasha (Space) at Chidambaram, and Appu (Water) at Thiruvanaikaval.",
    theme: "Shaivite Elemental Philosophy (Pancha Bhoota)",
    geographicSpan:
      "Tirupati District (AP) to Kanchipuram, Tiruvannamalai, Cuddalore & Tiruchirappalli (TN)",
    waypoints: [
      {
        templeId: "temple-srikalahasti-temple-chittoor",
        templeSlug: "srikalahasti-temple-chittoor",
        templeName: {
          en: "Sri Kalahasteeswara Swamy Temple, Srikalahasti (Vayu — Air)",
          te: "శ్రీకాళహస్తీశ్వర స్వామి ఆలయం (వాయు లింగం)",
        },
        order: 1,
        coordinates: {
          lat: 13.7494,
          lng: 79.6983,
        },
        recommendedStay: "Half Day (Morning Rahu-Ketu Pooja & Darshan)",
        notes:
          "Vayu (Air) Sthalam on the banks of the Swarnamukhi River, where an inner sanctum lamp flickers continuously despite the absence of air drafts.",
      },
      {
        templeId: "temple-ekambareswarar-temple-kanchipuram",
        templeSlug: "ekambareswarar-temple-kanchipuram",
        templeName: {
          en: "Ekambareswarar Temple, Kanchipuram (Prithvi — Earth)",
          te: "ఏకాంబరేశ్వరాలయం, కాంచీపురం (పృథ్వి లింగం)",
        },
        order: 2,
        coordinates: {
          lat: 12.847296,
          lng: 79.699572,
        },
        recommendedStay: "Half Day",
        notes:
          "Prithvi (Earth) Sthalam enshrining the sand lingam fashioned by Goddess Parvati beneath the sacred ancient mango tree (Sthala Vriksham).",
      },
      {
        templeId: "temple-arunachaleswarar-temple-tiruvannamalai",
        templeSlug: "arunachaleswarar-temple-tiruvannamalai",
        templeName: {
          en: "Arunachaleswarar Temple, Tiruvannamalai (Agni — Fire)",
          te: "అరుణాచలేశ్వరాలయం, తిరువణ్ణామలై (అగ్ని లింగం)",
        },
        order: 3,
        coordinates: {
          lat: 12.2316,
          lng: 79.0672,
        },
        recommendedStay: "1 Day (Temple Darshan & Optional 14 km Girivalam)",
        notes:
          "Agni (Fire) Sthalam at the foot of sacred Arunachala Hill, renowned for Pournami Girivalam circumambulation and the Karthigai Deepam beacon.",
      },
      {
        templeId: "temple-thillai-nataraja-temple-chidambaram",
        templeSlug: "thillai-nataraja-temple-chidambaram",
        templeName: {
          en: "Thillai Nataraja Temple, Chidambaram (Akasha — Space)",
          te: "తిల్లై నటరాజ ఆలయం, చిదంబరం (ఆకాశ లింగం)",
        },
        order: 4,
        coordinates: {
          lat: 11.399283,
          lng: 79.693565,
        },
        recommendedStay: "Half Day (Attend Kalasandhi or Sayarakshai Pooja)",
        notes:
          "Akasha (Ether/Space) Sthalam where the cosmic dancer Nataraja stands beside the Chidambara Rahasyam—formless space veiled by golden bilva leaves.",
      },
      {
        templeId: "temple-jambukeswarar-temple-thiruvanaikaval",
        templeSlug: "jambukeswarar-temple-thiruvanaikaval",
        templeName: {
          en: "Jambukeswarar Temple, Thiruvanaikaval (Appu — Water)",
          te: "జంబుకేశ్వరాలయం, తిరువానైక్కావల్ (జల లింగం)",
        },
        order: 5,
        coordinates: {
          lat: 10.85333,
          lng: 78.70556,
        },
        recommendedStay: "Half Day (Morning Uchikala Pooja)",
        notes:
          "Appu (Water) Sthalam on Srirangam Island in Tiruchirappalli, where the sanctum lingam sits over a perennial subterranean water spring.",
      },
    ],
    status: "published",
    isFeatured: false,
    stateSlug: "tamil-nadu",
    totalDistanceKm: 540,
    suggestedDuration: "4–5 Days",
    transportAdvice:
      "Best undertaken north-to-south by hired car starting from Tirupati or Chennai and concluding at Tiruchirappalli (which has an international airport and major rail junction). All five towns are also linked by TNSTC/APSRTC express buses and regional rail lines, though road travel saves substantial transfer time between Tiruvannamalai and Chidambaram.",
  },
  {
    id: "route-pancha-sabhai-sthalams",
    slug: "pancha-sabhai-sthalams",
    title: {
      en: "Pancha Sabhai Sthalams (Five Cosmic Dance Halls of Nataraja)",
      te: "",
    },
    description:
      "A revered Shaiva pilgrimage across Tamil Nadu linking the five sacred halls (Sabhas) where Lord Shiva performed the cosmic Tandava dance as Nataraja: Ratna Sabhai (Gem Hall) at Tiruvalangadu, Kanaka Sabhai (Golden Hall) at Chidambaram, Velli Sabhai (Silver Hall) at Madurai, Tamira Sabhai (Copper Hall) at Tirunelveli, and Chitra Sabhai (Picture Hall) at Courtallam.",
    theme: "Shaiva — Five Cosmic Dance Halls of Lord Nataraja",
    geographicSpan:
      "Tiruvallur, Cuddalore, Madurai, Tirunelveli & Tenkasi districts, Tamil Nadu",
    waypoints: [
      {
        templeId: "temple-vadaranyeswarar-temple-thiruvalangadu-thiruvallur",
        templeSlug: "vadaranyeswarar-temple-thiruvalangadu-thiruvallur",
        templeName: {
          en: "Sri Vadaranyeswarar Temple (Ratna Sabhai)",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 13.1281,
          lng: 79.7717,
        },
        notes:
          "Accessible as a half-day trip from Chennai (60 km) or Tiruvallur (18 km); stay overnight in Chennai or Kanchipuram.",
      },
      {
        templeId: "temple-thillai-nataraja-temple-chidambaram",
        templeSlug: "thillai-nataraja-temple-chidambaram",
        templeName: {
          en: "Thillai Nataraja Temple (Kanaka Sabhai)",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 11.3993,
          lng: 79.6936,
        },
        notes:
          "Stay overnight in Chidambaram to attend the early morning Abhishekam and evening Sayarakshai darshan of the Golden Hall.",
      },
      {
        templeId: "temple-meenakshi-amman-temple-madurai",
        templeSlug: "meenakshi-amman-temple-madurai",
        templeName: {
          en: "Meenakshi Sundareswarar Temple (Velli Sabhai)",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 9.9195,
          lng: 78.1193,
        },
        notes:
          "Major pilgrimage hub with abundant lodging; visit early morning for Velli Ambalam (Silver Hall) darshan and evening Palliyarai procession.",
      },
      {
        templeId: "temple-nellaiappar-temple-tirunelveli",
        templeSlug: "nellaiappar-temple-tirunelveli",
        templeName: {
          en: "Sri Nellaiappar Temple (Tamira Sabhai)",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 8.7289,
          lng: 77.6881,
        },
        notes:
          "Stay in Tirunelveli Junction or Town; renowned for its musical pillars and the intricately carved copper-roofed Tamira Sabhai.",
      },
      {
        templeId: "temple-chitra-sabhai-temple-courtallam-tenkasi",
        templeSlug: "chitra-sabhai-temple-courtallam-tenkasi",
        templeName: {
          en: "Sri Kutralanathar Temple (Chitra Sabhai)",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 8.9324,
          lng: 77.2695,
        },
        notes:
          "Stay in Tenkasi or Courtallam; Chitra Sabhai stands in a separate shrine ~500 m from the main temple and features classical vegetable-dye murals.",
      },
    ],
    status: "published",
    isFeatured: true,
    stateSlug: "tamil-nadu",
    totalDistanceKm: 795,
    estimatedDays: 5,
    suggestedDuration: "5 days",
    transportAdvice:
      "Spanning north to south across Tamil Nadu (~795 km), this circuit is best covered by private car or a combination of express trains and local cabs. Start from Chennai for Tiruvalangadu, drive south via Puducherry to Chidambaram, continue via Tiruchirappalli to Madurai, and follow NH44 south to Tirunelveli and Courtallam. Key railheads are Tiruvallur/Arakkonam, Chidambaram, Madurai Junction, Tirunelveli Junction, and Tenkasi Junction; nearest airports are Chennai, Madurai, and Tuticorin.",
  },
  {
    id: "route-pandya-nadu-divya-desams-circuit",
    slug: "pandya-nadu-divya-desams-circuit",
    title: {
      en: "Pandya Nadu Divya Desams Circuit",
      te: "",
    },
    description:
      "A classic southern Tamil Nadu Vaishnava circuit traversing six premier Pandya Nadu Divya Desams—from the birthplace of Andal at Srivilliputhur through Madurai's Ashtanga Vimana and forested Alagar Hills to Thirukoshtiyur and the rock-cut cave temple of Thirumayam.",
    theme: "Vaishnava Divya Desam Pilgrimage",
    geographicSpan:
      "Srivilliputhur (Virudhunagar) – Madurai – Thirukoshtiyur (Sivaganga) – Thirumayam (Pudukkottai), Tamil Nadu",
    waypoints: [
      {
        templeId: "temple-srivilliputhur-andal-temple-virudhunagar",
        templeSlug: "srivilliputhur-andal-temple-virudhunagar",
        templeName: {
          en: "Andal & Vatapatrasayee Perumal Temple (Thiruvilliputhur)",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 9.5084,
          lng: 77.6305,
        },
        notes:
          "Birthplace of Periyazhwar and Andal; its 192-foot Rajagopuram is the official emblem of Tamil Nadu. Try local palkova.",
      },
      {
        templeId: "temple-koodal-azhagar-temple-madurai",
        templeSlug: "koodal-azhagar-temple-madurai",
        templeName: {
          en: "Koodal Azhagar Perumal Temple (Thirukkoodal)",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 9.9143,
          lng: 78.1145,
        },
        notes:
          "Best overnight base in Madurai; features a rare Ashtanga Vimana housing Vishnu in sitting, standing, and reclining postures across three tiers.",
      },
      {
        templeId: "temple-yoga-narasimha-perumal-temple-narasingam-madurai",
        templeSlug: "yoga-narasimha-perumal-temple-narasingam-madurai",
        templeName: {
          en: "Kalamegha Perumal Temple (Thirumogur)",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 9.9516,
          lng: 78.2044,
        },
        notes:
          "Famed for its powerful Chakrathazhwar shrine with sixteen weapons and Narasimha on the reverse side.",
      },
      {
        templeId: "temple-kallazhagar-temple-alagar-kovil",
        templeSlug: "kallazhagar-temple-alagar-kovil",
        templeName: {
          en: "Kallazhagar Perumal Temple (Thirumaliruncholai / Alagar Koyil)",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 10.0744,
          lng: 78.2131,
        },
        notes:
          "Set at the foothills of the Alagar Hills; celebrated during the Chithirai festival when Lord Kallazhagar descends into the Vaigai River.",
      },
      {
        templeId:
          "temple-sowmyanarayana-perumal-temple-thirukoshtiyur-sivaganga",
        templeSlug: "sowmyanarayana-perumal-temple-thirukoshtiyur-sivaganga",
        templeName: {
          en: "Sowmyanarayana Perumal Temple (Thirukoshtiyur)",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 10.0566,
          lng: 78.5621,
        },
        notes:
          "Sacred site where Sri Ramanujacharya proclaimed the Ashtakshara mantra from the Ashtanga Vimana to all seekers.",
      },
      {
        templeId: "temple-sathyamurthy-perumal-temple-thirumayam-pudukkottai",
        templeSlug: "sathyamurthy-perumal-temple-thirumayam-pudukkottai",
        templeName: {
          en: "Sathyagirinatha Perumal Temple (Thirumayam)",
          te: "",
        },
        order: 6,
        coordinates: {
          lat: 10.2449,
          lng: 78.7501,
        },
        notes:
          "Ancient Pallava-Pandya rock-cut cave temple beside Thirumayam Fort housing a colossal reclining Anantasayi Perumal.",
      },
    ],
    status: "published",
    isFeatured: true,
    stateSlug: "tamil-nadu",
    totalDistanceKm: 192,
    estimatedDays: 2,
    suggestedDuration: "2-3 days",
    transportAdvice:
      "Fly or take an overnight train into Madurai (central hub for the circuit). Day 1: drive southwest to Srivilliputhur and return for Koodal Azhagar in Madurai. Day 2: cover Thirumogur, Alagar Koyil, Thirukoshtiyur, and Thirumayam by hired car before returning to Madurai or continuing to Tiruchirappalli (65 km from Thirumayam).",
  },
  {
    id: "route-sapta-vidanga-sthalams-circuit",
    slug: "sapta-vidanga-sthalams-circuit",
    title: {
      en: "Sapta Vidanga Sthalams of Thyagaraja",
      te: "",
    },
    description:
      "The seven sacred Thyagaraja (Somaskanda) temples of the eastern Kaveri delta where seven uncarved (vidanga) emerald lingams brought from Indra's realm are worshipped, each linked to one of Lord Shiva's seven cosmic dances (Sapta Tandava).",
    theme: "Shaivism & Sapta Tandava",
    geographicSpan:
      "Thiruvarur, Karaikal, and Nagapattinam districts (Eastern Kaveri Delta)",
    waypoints: [
      {
        templeId: "temple-thiruvarur-yagneyaswarar-temple-tiruvarur",
        templeSlug: "thiruvarur-yagneyaswarar-temple-tiruvarur",
        templeName: {
          en: "Thyagarajaswamy Temple, Thiruvarur",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 10.7726,
          lng: 79.6345,
        },
        notes:
          "Primary hub with hotels and railway access; houses Veedhi Vidangar (Ajapa Natanam) beside the vast Kamalalayam tank.",
      },
      {
        templeId: "temple-darbharanyeswarar-temple-thirunallaru",
        templeSlug: "darbharanyeswarar-temple-thirunallaru",
        templeName: {
          en: "Darbharanyeswarar Temple, Thirunallaru",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 10.9254,
          lng: 79.7927,
        },
        notes:
          "Houses Nagara Vidangar (Unmatha Natanam) alongside the renowned Saneeswarar shrine; lodging available in Karaikal nearby.",
      },
      {
        templeId: "temple-kayarohanaswami-temple-nagapattinam",
        templeSlug: "kayarohanaswami-temple-nagapattinam",
        templeName: {
          en: "Kayarohanaswami Temple, Nagapattinam",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 10.7672,
          lng: 79.8449,
        },
        notes:
          "Coastal town with good accommodation options; enshrines Sundara Vidangar (Paravara Taranga Natanam).",
      },
      {
        templeId: "temple-kannayiranathar-temple-thirukkarayil-keelaiyur-block",
        templeSlug: "kannayiranathar-temple-thirukkarayil-keelaiyur-block",
        templeName: {
          en: "Kannayiranathar Temple, Thirukkarayil (Thirukkaravasal)",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 10.6744,
          lng: 79.6542,
        },
        notes:
          "Quiet delta village shrine housing Adhi Vidangar (Kukkuta Natanam); visit during morning or evening pooja hours.",
      },
      {
        templeId: "temple-brahmapureeswarar-temple-thirukkuvalai",
        templeSlug: "brahmapureeswarar-temple-thirukkuvalai",
        templeName: {
          en: "Brahmapureeswarar Temple, Thirukkuvalai",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 10.6258,
          lng: 79.7088,
        },
        notes:
          "Enshrines Avani Vidangar (Bringa Natanam); pair directly with nearby Thiruvaimoor before heading south.",
      },
      {
        templeId: "temple-vaimoornathar-temple-thiruvaimoor",
        templeSlug: "vaimoornathar-temple-thiruvaimoor",
        templeName: {
          en: "Vaimoornathar Temple, Thiruvaimoor",
          te: "",
        },
        order: 6,
        coordinates: {
          lat: 10.5947,
          lng: 79.7011,
        },
        notes:
          "Enshrines Neela Vidangar (Kamala Natanam); serene village temple just minutes from Thirukkuvalai.",
      },
      {
        templeId: "temple-vedaranyeswarar-temple-vedaranyam-nagapattinam",
        templeSlug: "vedaranyeswarar-temple-vedaranyam-nagapattinam",
        templeName: {
          en: "Vedaranyeswarar Temple, Vedaranyam",
          te: "",
        },
        order: 7,
        coordinates: {
          lat: 10.3712,
          lng: 79.8481,
        },
        notes:
          "Southern coastal finale enshrining Bhuvani Vidangar (Hamsapada Natanam); basic lodges available in Vedaranyam.",
      },
    ],
    status: "published",
    isFeatured: false,
    stateSlug: "tamil-nadu",
    totalDistanceKm: 143,
    estimatedDays: 2,
    suggestedDuration: "2 days",
    transportAdvice:
      "Base yourself in Thiruvarur or Nagapattinam and hire a private cab; rural roads connecting Thirukkaravasal, Thirukkuvalai, and Thiruvaimoor have limited bus frequency.",
  },
  {
    id: "route-sirkazhi-thirunangur-11-divya-desams-garuda-sevai",
    slug: "sirkazhi-thirunangur-11-divya-desams-garuda-sevai",
    title: {
      en: "Sirkazhi & Thirunangur 11 Divya Desams (Garuda Sevai Circuit)",
      te: "",
    },
    description:
      "A compact, deeply sacred Vaishnava circuit anchored in Sirkazhi and centered on the eleven Thirunangur Divya Desams sung by Thirumangai Azhwar, whose processional deities unite every Thai Amavasai for the celebrated 11 Garuda Sevai festival.",
    theme: "Vaishnava Divya Desam Pilgrimage & Garuda Sevai",
    geographicSpan:
      "Sirkazhi – Thirunangur – Annan Koil – Parthanpalli, Mayiladuthurai District, Tamil Nadu",
    waypoints: [
      {
        templeId: "temple-kazheesirama-vinnagaram-sirkazhi",
        templeSlug: "kazheesirama-vinnagaram-sirkazhi",
        templeName: {
          en: "Thadalan Perumal Temple (Thirukazhicheerama Vinnagaram)",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 11.2398,
          lng: 79.7347,
        },
        notes:
          "Base in Sirkazhi town; houses a majestic standing Trivikrama measuring the three worlds.",
      },
      {
        templeId: "temple-narayana-perumal-temple-thirumanimadam-mangaimadam",
        templeSlug: "narayana-perumal-temple-thirumanimadam-mangaimadam",
        templeName: {
          en: "Narayana Perumal Temple (Thirumanimadam)",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 11.1794,
          lng: 79.7768,
        },
        notes:
          "Central hub of the eleven Thirunangur Divya Desams and the ceremonial venue for the annual Thai Amavasai 11 Garuda Sevai.",
      },
      {
        templeId:
          "temple-narayanan-perumal-temple-thirumanimadam-mayiladuthurai",
        templeSlug: "narayanan-perumal-temple-thirumanimadam-mayiladuthurai",
        templeName: {
          en: "Gopalakrishna Perumal Temple (Thirukavalampadi)",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 11.1768,
          lng: 79.7785,
        },
        notes:
          "Dedicated to Lord Rajagopala with Rukmini and Satyabhama; within easy walking distance of Thirumanimadam.",
      },
      {
        templeId: "temple-thiruarimeya-vinnagaram-mayiladuthurai",
        templeSlug: "thiruarimeya-vinnagaram-mayiladuthurai",
        templeName: {
          en: "Kudamadukoothan Perumal Temple (Thiruarimeya Vinnagaram)",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 11.1782,
          lng: 79.7753,
        },
        notes:
          "Worshipped as Krishna dancing with pots (Kudamadukoothan); situated in the core Thirunangur cluster.",
      },
      {
        templeId: "temple-narayana-perumal-temple-thirunangur-mayiladuthurai",
        templeSlug: "narayana-perumal-temple-thirunangur-mayiladuthurai",
        templeName: {
          en: "Purushothaman Perumal Temple (Thiruvanpurushothaman)",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 11.1799,
          lng: 79.7751,
        },
        notes:
          "Adjacent to Thirumanimadam; known for its serene standing Purushothama Perumal.",
      },
      {
        templeId: "temple-narayana-perumal-temple-thirunangur-mayiladuthurai",
        templeSlug: "narayana-perumal-temple-thirunangur-mayiladuthurai",
        templeName: {
          en: "Perarulalan Perumal Temple (Thirusemponseikoil)",
          te: "",
        },
        order: 6,
        coordinates: {
          lat: 11.1815,
          lng: 79.7779,
        },
        notes:
          "Legend holds Lord Rama forged a golden cow here after defeating Ravana and donated it to a sage.",
      },
      {
        templeId:
          "temple-thirumanikkoodam-varadaraja-perumal-temple-thirunangur",
        templeSlug: "thirumanikkoodam-varadaraja-perumal-temple-thirunangur",
        templeName: {
          en: "Varadaraja Perumal Temple (Thirumanikoodam)",
          te: "",
        },
        order: 7,
        coordinates: {
          lat: 11.1778,
          lng: 79.7745,
        },
        notes:
          "Intimate village shrine where Lord Gajendra Varadaraja presides in a standing posture.",
      },
      {
        templeId: "temple-thiruarimeya-vinnagaram-mayiladuthurai",
        templeSlug: "thiruarimeya-vinnagaram-mayiladuthurai",
        templeName: {
          en: "Vaikundanatha Perumal Temple (Thiruvaikunda Vinnagaram)",
          te: "",
        },
        order: 8,
        coordinates: {
          lat: 11.1806,
          lng: 79.7758,
        },
        notes:
          "Features seated Vaikundanatha Perumal; one of the six shrines clustered within Thirunangur village proper.",
      },
      {
        templeId: "temple-senganmal-ranganathar-temple-thiruthetriyambalam",
        templeSlug: "senganmal-ranganathar-temple-thiruthetriyambalam",
        templeName: {
          en: "Senganmal Ranganathar Temple (Thiruthetriyambalam)",
          te: "",
        },
        order: 9,
        coordinates: {
          lat: 11.1852,
          lng: 79.7848,
        },
        notes:
          "Also known as Palli Konda Perumal Temple; features a four-armed reclining Vishnu just east of Thirunangur.",
      },
      {
        templeId:
          "temple-thiruvellakulam-annan-perumal-temple-mangaimadam-gram-panchayat",
        templeSlug:
          "thiruvellakulam-annan-perumal-temple-mangaimadam-gram-panchayat",
        templeName: {
          en: "Annan Perumal Temple (Thiruvellakkulam)",
          te: "",
        },
        order: 10,
        coordinates: {
          lat: 11.1965,
          lng: 79.7778,
        },
        notes:
          "Located at Annan Koil; revered as the elder brother of Tirupati Venkateswara and linked to Kumudavalli, wife of Thirumangai Azhwar.",
      },
      {
        templeId:
          "temple-thirupparthanpalli-thamaraiyal-kelvan-temple-sirkazhi-taluk",
        templeSlug:
          "thirupparthanpalli-thamaraiyal-kelvan-temple-sirkazhi-taluk",
        templeName: {
          en: "Thamaraiyal Kelvan Temple (Thiruparthampalli)",
          te: "",
        },
        order: 11,
        coordinates: {
          lat: 11.1731,
          lng: 79.7944,
        },
        notes:
          "Associated with Arjuna receiving spiritual counsel and water created by Lord Krishna's sword.",
      },
      {
        templeId:
          "temple-thiruthevanartthogai-madhava-perumal-temple-thirunangur",
        templeSlug: "thiruthevanartthogai-madhava-perumal-temple-thirunangur",
        templeName: {
          en: "Madhava Perumal Temple (Thirudevanarthogai)",
          te: "",
        },
        order: 12,
        coordinates: {
          lat: 11.1924,
          lng: 79.7662,
        },
        notes:
          "Situated at Keezhasalai; legend says devas gathered here to witness Lord Vishnu's grace. Return to Sirkazhi (~9 km).",
      },
    ],
    status: "published",
    isFeatured: true,
    stateSlug: "tamil-nadu",
    totalDistanceKm: 35,
    estimatedDays: 1,
    suggestedDuration: "1-2 days",
    transportAdvice:
      "Stay in Sirkazhi (railhead on the Chennai–Mayiladuthurai main line) or Chidambaram (20 km north). Hire a local auto-rickshaw or car from Sirkazhi. Start early at 7:00 AM; many village shrines around Thirunangur share priests and open strictly 7:30–11:30 AM and 4:30–7:30 PM.",
  },
  {
    id: "route-thiruvaiyaru-sapta-sthanam-circuit",
    slug: "thiruvaiyaru-sapta-sthanam-circuit",
    title: {
      en: "Thiruvaiyaru Sapta Sthanam Shiva Circuit",
      te: "",
    },
    description:
      "The seven sacred Paadal Petra Shiva temples clustered along the Kaveri and Kudamurutti rivers around Thiruvaiyaru, bound together by the centuries-old Chithirai Sapta Sthanam glass-palanquin festival.",
    theme: "Chola Shaivism & Sapta Sthanam",
    geographicSpan:
      "Thiruvaiyaru and Thanjavur riverine belt (Thanjavur district)",
    waypoints: [
      {
        templeId: "temple-aiyarappar-temple-thanjavur",
        templeSlug: "aiyarappar-temple-thanjavur",
        templeName: {
          en: "Aiyarappar Temple, Thiruvaiyaru",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 10.8808,
          lng: 79.1038,
        },
        notes:
          "Primary shrine of Panchanadheeswarar where Saint Appar had his vision of Mount Kailash; basic lodges in town or full hotels in Thanjavur.",
      },
      {
        templeId: "temple-apathsahayeswarar-temple-thirupazhanam-thanjavur",
        templeSlug: "apathsahayeswarar-temple-thirupazhanam-thanjavur",
        templeName: {
          en: "Apathsahayeswarar Temple, Thirupazhanam",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 10.8803,
          lng: 79.1381,
        },
        notes:
          "Second Sapta Sthanam shrine set amid banana groves east of Thiruvaiyaru.",
      },
      {
        templeId: "temple-odanavaneswarar-temple-thirusottruthurai",
        templeSlug: "odanavaneswarar-temple-thirusottruthurai",
        templeName: {
          en: "Odanavaneswarar Temple, Thirusottruthurai",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 10.8698,
          lng: 79.152,
        },
        notes:
          "Third Sapta Sthanam shrine celebrated for the legend of Shiva feeding devotees during famine.",
      },
      {
        templeId: "temple-vedapureeswarar-temple-thiruvedikudi-thanjavur",
        templeSlug: "vedapureeswarar-temple-thiruvedikudi-thanjavur",
        templeName: {
          en: "Vedapureeswarar Temple, Thiruvedikudi",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 10.8617,
          lng: 79.1338,
        },
        notes:
          "Fourth Sapta Sthanam shrine where the Vedas worshipped Shiva as Vazhai Madu Nathar.",
      },
      {
        templeId:
          "temple-brahmasirakandeeswarar-temple-thirukandiyur-thanjavur",
        templeSlug: "brahmasirakandeeswarar-temple-thirukandiyur-thanjavur",
        templeName: {
          en: "Brahmasirakandeeswarar Temple, Thirukandiyur",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 10.8599,
          lng: 79.1086,
        },
        notes:
          "Fifth Sapta Sthanam shrine and one of the Ashta Veerattam temples; sits on the Thanjavur–Thiruvaiyaru road.",
      },
      {
        templeId:
          "temple-pushpavananathar-temple-thirupoonthuruthi-sathamangalam",
        templeSlug: "pushpavananathar-temple-thirupoonthuruthi-sathamangalam",
        templeName: {
          en: "Pushpavananathar Temple, Thirupoonthuruthi",
          te: "",
        },
        order: 6,
        coordinates: {
          lat: 10.8588,
          lng: 79.0837,
        },
        notes:
          "Sixth Sapta Sthanam shrine where Saint Appar established his mutt and composed hymns.",
      },
      {
        templeId: "temple-neyyadiappar-temple-thillaisthanam-thanjavur",
        templeSlug: "neyyadiappar-temple-thillaisthanam-thanjavur",
        templeName: {
          en: "Neyyadiappar Temple, Thiruneithanam (Thillaisthanam)",
          te: "",
        },
        order: 7,
        coordinates: {
          lat: 10.8768,
          lng: 79.0894,
        },
        notes:
          "Seventh Sapta Sthanam shrine on the Kaveri bank, just 2 km west of Thiruvaiyaru.",
      },
    ],
    status: "published",
    isFeatured: false,
    stateSlug: "tamil-nadu",
    totalDistanceKm: 21,
    estimatedDays: 1,
    suggestedDuration: "1 day",
    transportAdvice:
      "Stay in Thanjavur (13 km south) and hire an auto-rickshaw or taxi for a half-day to full-day loop; all seven shrines lie within a tight riverine radius.",
  },
  {
    id: "route-telangana-kakatiya-bhakti-circuit",
    slug: "telangana-kakatiya-bhakti-circuit",
    title: {
      en: "Telangana Kakatiya & Bhakti Circuit",
      te: "తెలంగాణ కాకతీయ & భక్తి పుణ్యక్షేత్ర యాత్ర",
    },
    description:
      "A grand pilgrimage across Telangana weaving together its foremost Vaishnava, Shaiva, and Shakta kshetras with UNESCO-listed Kakatiya temple architecture: from Yadadri's sculpted hill shrine and Bhadrachalam on the Godavari to Ramappa, Hanamkonda's Thousand Pillar Temple, Vemulawada's Dakshina Kashi, and Basara's Gnana Saraswati Peetham.",
    theme: "Kakatiya Architecture, Bhakti Kshetras & Godavari Sacred Corridor",
    geographicSpan:
      "Telangana (Yadadri Bhuvanagiri, Bhadradri Kothagudem, Mulugu, Hanamkonda, Rajanna Sircilla, Nirmal)",
    waypoints: [
      {
        templeId: "temple-yadadri-lakshmi-narasimha-temple",
        templeSlug: "yadadri-lakshmi-narasimha-temple",
        templeName: {
          en: "Yadadri Sri Lakshmi Narasimha Swamy Temple",
          te: "యాదాద్రి శ్రీ లక్ష్మీనరసింహస్వామి దేవాలయం",
        },
        order: 1,
        coordinates: {
          lat: 17.5892,
          lng: 78.9446,
        },
        recommendedStay:
          "Half Day (Hilltop Cave Sanctum & Krishnashila Prakaram)",
        notes:
          "Self-manifested Pancha Narasimha cave kshetra 65 km northeast of Hyderabad along NH-163, rebuilt in black Krishnashila stone.",
      },
      {
        templeId: "temple-bhadrachalam-sita-ramachandraswamy-temple",
        templeSlug: "bhadrachalam-sita-ramachandraswamy-temple",
        templeName: {
          en: "Bhadrachalam Sri Sita Ramachandraswamy Temple",
          te: "భద్రాచలం శ్రీ సీతారామచంద్రస్వామి దేవస్థానం",
        },
        order: 2,
        coordinates: {
          lat: 17.666922,
          lng: 80.882761,
        },
        recommendedStay: "1 Day (Godavari Snan, Darshan & Parnasala Excursion)",
        notes:
          "Iconic Vaikuntha Rama shrine on the Godavari banks (~260 km east of Yadadri), forever associated with saint-composer Bhakta Ramadasu.",
      },
      {
        templeId: "temple-ramappa-rudreshwara-temple",
        templeSlug: "ramappa-rudreshwara-temple",
        templeName: {
          en: "Kakatiya Rudreshwara (Ramappa) Temple",
          te: "రామప్ప దేవాలయం (రుద్రేశ్వరాలయం)",
        },
        order: 3,
        coordinates: {
          lat: 18.25917,
          lng: 79.94333,
        },
        recommendedStay: "Half Day (UNESCO Monument & Ramappa Lake)",
        notes:
          "1213 CE UNESCO World Heritage Kakatiya Shiva temple (~155 km northwest of Bhadrachalam), celebrated for its floating-brick shikhara and sandbox foundation.",
      },
      {
        templeId: "temple-thousand-pillar-temple-hanamkonda",
        templeSlug: "thousand-pillar-temple-hanamkonda",
        templeName: {
          en: "Thousand Pillar Temple (Sri Rudreshwara Swamy)",
          te: "వెయ్యి స్తంభాల గుడి (శ్రీ రుద్రేశ్వర స్వామి దేవాలయం)",
        },
        order: 4,
        coordinates: {
          lat: 18.003722,
          lng: 79.57475,
        },
        recommendedStay: "Half Day (Trikutalayam & Monolithic Nandi)",
        notes:
          "Star-shaped 1163 CE Kakatiya Trikutalayam dedicated to Shiva, Vishnu, and Surya (~65 km southwest of Ramappa in Hanamkonda).",
      },
      {
        templeId: "temple-vemulawada-raja-rajeshwara-temple",
        templeSlug: "vemulawada-raja-rajeshwara-temple",
        templeName: {
          en: "Vemulawada Sri Raja Rajeshwara Swamy Temple",
          te: "వేములవాడ శ్రీ రాజరాజేశ్వరస్వామి దేవాలయం",
        },
        order: 5,
        coordinates: {
          lat: 18.46729,
          lng: 78.870914,
        },
        recommendedStay: "Half Day (Dharma Gundam Bath & Kode Mokku)",
        notes:
          "Renowned 'Dakshina Kashi' Shaiva kshetra (~115 km northwest of Hanamkonda via Karimnagar) built by the Vemulawada Chalukyas.",
      },
      {
        templeId: "temple-basara-gnana-saraswati-temple",
        templeSlug: "basara-gnana-saraswati-temple",
        templeName: {
          en: "Basara Sri Gnana Saraswati Temple",
          te: "బాసర శ్రీ జ్ఞాన సరస్వతి దేవస్థానము",
        },
        order: 6,
        coordinates: {
          lat: 18.87778,
          lng: 77.95639,
        },
        recommendedStay: "Half Day (Aksharabhyasam & Godavari Darshan)",
        notes:
          "One of India's rare major Saraswati temples on the Godavari banks (~135 km northwest of Vemulawada), famous for children's Aksharabhyasam rituals.",
      },
    ],
    status: "published",
    isFeatured: true,
    stateSlug: "telangana",
    descriptionTe:
      "తెలంగాణలోని ప్రముఖ వైష్ణవ, శైవ, శాక్త పుణ్యక్షేత్రాలు మరియు కాకతీయ శిల్పకళా వైభవాన్ని కలిపే దివ్య యాత్ర: యాదాద్రి లక్ష్మీనరసింహస్వామి, భద్రాచలం సీతారామచంద్రస్వామి, యునెస్కో రామప్ప ఆలయం, హనుమకొండ వెయ్యి స్తంభాల గుడి, వేములవాడ రాజరాజేశ్వరస్వామి మరియు బాసర జ్ఞాన సరస్వతి దేవస్థానం.",
    totalDistanceKm: 730,
    estimatedDays: 5,
    suggestedDuration: "5 Days / 4 Nights",
    transportAdvice:
      "Start from Hyderabad (RGIA / Secunderabad) along NH-163 to Yadadri, continue east via Khammam/Kothagudem to Bhadrachalam, then loop northwest through Mulugu (Ramappa), Warangal/Hanamkonda, and Karimnagar (Vemulawada) to Basara, returning to Hyderabad via NH-44 or direct South Central Railway trains from Basar. Best visited October–March, Sri Rama Navami (Bhadrachalam), Maha Shivaratri (Vemulawada), and Vasant Panchami (Basara).",
  },
  {
    id: "route-braj-84-kos-parikrama-circuit",
    slug: "braj-84-kos-parikrama-circuit",
    title: {
      en: "Braj 84 Kos — Mathura, Vrindavan, Govardhan & Barsana Circuit",
      te: "",
    },
    description:
      "A devotional circuit across the heart of Braj Mandal tracing Shri Krishna's birthplace in Mathura, the eternal lilas of Vrindavan, the sacred Govardhan hill parikrama, and Radha Rani's hilltop abode in Barsana.",
    theme: "Vaishnava & Krishna Bhakti Parikrama",
    geographicSpan:
      "Mathura, Vrindavan, Govardhan & Barsana (Mathura District), Uttar Pradesh",
    waypoints: [
      {
        templeId: "temple-krishna-janmasthan-mathura",
        templeSlug: "krishna-janmasthan-mathura",
        templeName: {
          en: "Shri Krishna Janmabhoomi Temple",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 27.5048,
          lng: 77.6701,
        },
        notes:
          "Stay in Mathura city for Day 1; electronic devices and bags must be deposited at cloakrooms before entering the complex.",
      },
      {
        templeId: "temple-dwarkadhish-temple-mathura",
        templeSlug: "dwarkadhish-temple-mathura",
        templeName: {
          en: "Shri Dwarkadhish Temple",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 27.5061,
          lng: 77.6844,
        },
        notes:
          "Near Vishram Ghat on the Yamuna; renowned for Pushtimarg jhanki darshan and vibrant seasonal festivals.",
      },
      {
        templeId: "temple-banke-bihari-temple-vrindavan",
        templeSlug: "banke-bihari-temple-vrindavan",
        templeName: {
          en: "Shri Banke Bihari Temple",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 27.5806,
          lng: 77.6904,
        },
        notes:
          "Shift base to Vrindavan for 2 nights; arrive early morning to experience the distinctive curtained jhanki darshan.",
      },
      {
        templeId: "temple-radha-raman-temple-vrindavan",
        templeSlug: "radha-raman-temple-vrindavan",
        templeName: {
          en: "Shri Radha Raman Temple",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 27.5818,
          lng: 77.7024,
        },
        notes:
          "One of the Sapta Devalayas of Vrindavan established by Gopala Bhatta Goswami, housing a self-manifested Shaligram deity.",
      },
      {
        templeId: "temple-prem-mandir-vrindavan",
        templeSlug: "prem-mandir-vrindavan",
        templeName: {
          en: "Prem Mandir",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 27.5724,
          lng: 77.6721,
        },
        notes:
          "Best visited at dusk for the illuminated Italian marble carvings, Radha-Krishna tableaux, and musical fountain.",
      },
      {
        templeId: "temple-daan-ghati-temple-govardhan-mathura",
        templeSlug: "daan-ghati-temple-govardhan-mathura",
        templeName: {
          en: "Govardhan Parvat & Daan Ghati Temple",
          te: "",
        },
        order: 6,
        coordinates: {
          lat: 27.4959,
          lng: 77.4653,
        },
        notes:
          "Traditional 21 km Govardhan Parikrama takes 5–7 hours on foot (e-rickshaws available for elders); stop at Kusum Sarovar and Radha Kund.",
      },
      {
        templeId: "temple-sri-radha-rani-temple-mathura",
        templeSlug: "sri-radha-rani-temple-mathura",
        templeName: {
          en: "Shri Radha Rani Temple (Ladli Ji), Barsana",
          te: "",
        },
        order: 7,
        coordinates: {
          lat: 27.6486,
          lng: 77.3769,
        },
        notes:
          "Perched atop Bhanugarh hill (~250 steps or ropeway access); return to Mathura/Vrindavan by evening or combine with Nandgaon.",
      },
    ],
    status: "published",
    isFeatured: true,
    stateSlug: "uttar-pradesh",
    totalDistanceKm: 115,
    estimatedDays: 3,
    suggestedDuration: "3–4 days",
    transportAdvice:
      "Well connected via Mathura Junction (major rail hub) and the Yamuna Expressway from Delhi (160 km) and Agra (60 km). Hire a local cab for the Govardhan–Barsana leg, while inside Mathura and Vrindavan rely on e-rickshaws due to narrow heritage lanes and restricted four-wheeler entry near Banke Bihari and Radha Raman. Plan around temple darshan timings (most close between 12:30 PM and 4:00 PM).",
  },
  {
    id: "route-kashi-antargrihi-ashtabhairava-circuit",
    slug: "kashi-antargrihi-ashtabhairava-circuit",
    title: {
      en: "Kashi Antargrihi & Ashtabhairava Circuit",
      te: "",
    },
    description:
      "An inner-city sacred parikrama through Varanasi's ancient Kashi Kshetra, uniting the Jyotirlinga sanctum of Shri Kashi Vishwanath, the protective guardian shrines of Kal Bhairav and Mrityunjay Mahadev, and the revered Shakti and Hanuman temples of southern Varanasi.",
    theme: "Shaiva, Shakti & Bhairava Urban Parikrama",
    geographicSpan:
      "Varanasi Old City (Vishwanath Gali, Daranagar, Durga Kund & Lanka), Uttar Pradesh",
    waypoints: [
      {
        templeId: "temple-kashi-vishwanath-temple-varanasi",
        templeSlug: "kashi-vishwanath-temple-varanasi",
        templeName: {
          en: "Shri Kashi Vishwanath Temple",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 25.3109,
          lng: 83.0107,
        },
        notes:
          "Base near Godowlia, Dashashwamedh, or Chowk for early-morning Mangala Aarti access via the Kashi Vishwanath Dham corridor.",
      },
      {
        templeId: "temple-annapurna-devi-mandir-varanasi",
        templeSlug: "annapurna-devi-mandir-varanasi",
        templeName: {
          en: "Shri Annapurna Devi Temple",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 25.3106,
          lng: 83.0103,
        },
        notes:
          "Steps away from Kashi Vishwanath in Vishwanath Gali; traditionally visited immediately after Vishwanath darshan for prasada.",
      },
      {
        templeId: "temple-kaal-bhairav-temple-varanasi",
        templeSlug: "kaal-bhairav-temple-varanasi",
        templeName: {
          en: "Shri Kal Bhairav Temple",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 25.3167,
          lng: 83.0125,
        },
        notes:
          "Venerated as the Kotwal (guardian) of Kashi; pilgrims traditionally seek Kal Bhairav's permission to complete any Kashi yatra.",
      },
      {
        templeId: "temple-mrityunjay-mahadev-mandir-varanasi",
        templeSlug: "mrityunjay-mahadev-mandir-varanasi",
        templeName: {
          en: "Shri Mrityunjay Mahadev Temple",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 25.3183,
          lng: 83.0114,
        },
        notes:
          "Located in Daranagar near Maidagin, famed for its healing Koop (sacred well) and Maha Mrityunjaya worship.",
      },
      {
        templeId: "temple-durga-kund-temple-varanasi",
        templeSlug: "durga-kund-temple-varanasi",
        templeName: {
          en: "Durga Kund Temple (Maa Kushmanda)",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 25.2886,
          lng: 83.0003,
        },
        notes:
          "18th-century Nagara-style red-ochre temple beside the historic Durga Kund; hotels around Assi and Bhelupur offer quieter stays.",
      },
      {
        templeId: "temple-tulsi-manas-mandir-varanasi",
        templeSlug: "tulsi-manas-mandir-varanasi",
        templeName: {
          en: "Tulsi Manas Mandir",
          te: "",
        },
        order: 6,
        coordinates: {
          lat: 25.2869,
          lng: 83.0002,
        },
        notes:
          "White marble shrine marking the spot where Goswami Tulsidas composed the Ramcharitmanas, with verses inscribed on its walls.",
      },
      {
        templeId: "temple-sankat-mochan-hanuman-temple-varanasi",
        templeSlug: "sankat-mochan-hanuman-temple-varanasi",
        templeName: {
          en: "Sankat Mochan Hanuman Temple",
          te: "",
        },
        order: 7,
        coordinates: {
          lat: 25.282,
          lng: 82.9994,
        },
        notes:
          "Founded by Tulsidas near the Assi river stream; visit during evening aarti (mobile phones and cameras are prohibited inside).",
      },
    ],
    status: "published",
    isFeatured: true,
    stateSlug: "uttar-pradesh",
    totalDistanceKm: 12,
    estimatedDays: 2,
    suggestedDuration: "2 days",
    transportAdvice:
      "Arrive via Lal Bahadur Shastri International Airport (VNS, 25 km) or Varanasi Junction / Banaras railway stations. Old-city lanes around Kashi Vishwanath, Annapurna, and Kal Bhairav are pedestrian-only; use e-rickshaws or auto-rickshaws between Godowlia/Maidagin and the Durga Kund–Sankat Mochan cluster. Begin darshan before dawn to avoid queues and attend Ganga Aarti at Dashashwamedh Ghat in the evening.",
  },
  {
    id: "route-chota-char-dham-circuit",
    slug: "chota-char-dham-circuit",
    title: {
      en: "Chota Char Dham Circuit",
      te: "",
    },
    description:
      "The premier Himalayan pilgrimage of Garhwal Uttarakhand connecting the four high-altitude abodes—Yamunotri, Gangotri, Kedarnath, and Badrinath—traditionally traversed clockwise from west to east between Akshaya Tritiya (April–May) and Bhai Dooj (October–November).",
    theme: "Himalayan Char Dham Pilgrimage",
    geographicSpan:
      "Uttarkashi, Rudraprayag & Chamoli Districts, Garhwal Himalayas",
    waypoints: [
      {
        templeId: "temple-yamunotri-temple-uttarkashi",
        templeSlug: "yamunotri-temple-uttarkashi",
        templeName: {
          en: "Yamunotri Temple",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 31.0167,
          lng: 78.45,
        },
        recommendedStay: "1–2 nights (Barkot / Janki Chatti)",
        notes:
          "First dham in traditional west-to-east order, dedicated to Goddess Yamuna at 3,293 m; reached via a 6 km trek from Janki Chatti with Surya Kund thermal springs.",
      },
      {
        templeId: "temple-gangotri-temple-uttarkashi",
        templeSlug: "gangotri-temple-uttarkashi",
        templeName: {
          en: "Gangotri Temple",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 30.994,
          lng: 78.941,
        },
        recommendedStay: "1–2 nights (Uttarkashi / Harsil)",
        notes:
          "Second dham at 3,100 m marking the origin seat of Goddess Ganga along the Bhagirathi River; directly accessible by motorable road via Uttarkashi and Harsil.",
      },
      {
        templeId: "temple-kedarnath-temple-rudraprayag",
        templeSlug: "kedarnath-temple-rudraprayag",
        templeName: {
          en: "Kedarnath Temple",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 30.735194,
          lng: 79.066917,
        },
        recommendedStay: "2 nights (Guptkashi / Sonprayag & Kedarnath)",
        notes:
          "Third dham and one of the twelve Jyotirlingas at 3,583 m beside the Mandakini River; reached via a 16 km uphill trek from Gaurikund or helicopter shuttle from Phata/Sirsi/Guptkashi.",
      },
      {
        templeId: "temple-badrinath-temple-chamoli",
        templeSlug: "badrinath-temple-chamoli",
        templeName: {
          en: "Badrinath Temple",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 30.744695,
          lng: 79.491175,
        },
        recommendedStay: "1–2 nights (Badrinath / Joshimath)",
        notes:
          "Final dham at 3,133 m between the Nar and Narayan peaks on the Alaknanda River; sacred to Lord Vishnu as Badri Vishal and directly accessible by road via Joshimath.",
      },
    ],
    status: "published",
    isFeatured: true,
    stateSlug: "uttarakhand",
    totalDistanceKm: 1600,
    estimatedDays: 10,
    suggestedDuration: "10–12 days",
    transportAdvice:
      "Start from Haridwar or Rishikesh (nearest railheads) or Dehradun Jolly Grant Airport. Travel by mountain taxi, GMOU/UTC bus, or private tempo traveller along NH-94, NH-34, NH-107, and NH-7. Yamunotri requires a 6 km trek from Janki Chatti and Kedarnath requires a 16 km trek from Gaurikund (pony, palki, and helicopter services available). Mandatory Uttarakhand Char Dham biometric registration is required.",
  },
  {
    id: "route-kumaon-jageshwar-purnagiri-circuit",
    slug: "kumaon-jageshwar-purnagiri-circuit",
    title: {
      en: "Kumaon Shakti & Shaiva Pilgrimage Circuit",
      te: "",
    },
    description:
      "Sacred Kumaon hill circuit uniting revered Shakti shrines, folk-deity sanctuaries, and medieval Katyuri stone Shaiva complexes—from Kasar Devi, Chitai Golu Devta, and Jageshwar Dham in Almora to Bagnath and Baijnath in Bageshwar and Maa Purnagiri Siddha Peetha in Champawat.",
    theme: "Shakti & Shaiva / Kumaon Himalayan Heritage",
    geographicSpan:
      "Kumaon Division (Almora, Bageshwar & Champawat districts, Uttarakhand)",
    waypoints: [
      {
        templeId: "temple-shiv-temple-kasar-devi-almora",
        templeSlug: "shiv-temple-kasar-devi-almora",
        templeName: {
          en: "Kasar Devi Temple",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 29.6442,
          lng: 79.6625,
        },
        notes:
          "Hilltop Devi shrine 8 km from Almora famous for its geomagnetic field and Swami Vivekananda's meditation stay. Boutique homestays on Kasar Ridge and KMVN rest house in Almora.",
      },
      {
        templeId: "temple-chitai-golu-devta-temple-chitai-almora",
        templeSlug: "chitai-golu-devta-temple-chitai-almora",
        templeName: {
          en: "Chitai Golu Devta Temple",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 29.6228,
          lng: 79.7131,
        },
        notes:
          "Revered Kumaoni shrine of the God of Justice adorned with thousands of brass bells and petitions, ~9 km east of Almora on the Jageshwar road. Visit en route from Almora.",
      },
      {
        templeId: "temple-jageshwar-dham-almora",
        templeSlug: "jageshwar-dham-almora",
        templeName: {
          en: "Jageshwar Dham Temple Complex",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 29.6383,
          lng: 79.8528,
        },
        notes:
          "ASI-protected cluster of over 124 ancient stone Shaiva temples in a dense deodar valley. KMVN Tourist Rest House at Jageshwar and quiet resorts at Artola.",
      },
      {
        templeId: "temple-bagnath-temple-bageshwar",
        templeSlug: "bagnath-temple-bageshwar",
        templeName: {
          en: "Bagnath Temple, Bageshwar",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 29.8375,
          lng: 79.7711,
        },
        notes:
          "Historic Shiva shrine at the confluence of the Saryu and Gomti rivers. Stay at KMVN Tourist Rest House or town hotels in Bageshwar.",
      },
      {
        templeId: "temple-baijnath-temple-complex-bageshwar",
        templeSlug: "baijnath-temple-complex-bageshwar",
        templeName: {
          en: "Baijnath Temple Complex",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 29.9072,
          lng: 79.6131,
        },
        notes:
          "12th-century Katyuri stone temple group beside the Gomti River. KMVN rest house at Baijnath or panoramic hill resorts in nearby Kausani (17 km).",
      },
      {
        templeId: "temple-uttarakhand-purnagiri-devi-temple-tanakpur-champawat",
        templeSlug: "uttarakhand-purnagiri-devi-temple-tanakpur-champawat",
        templeName: {
          en: "Maa Purnagiri Temple",
          te: "",
        },
        order: 6,
        coordinates: {
          lat: 29.1394,
          lng: 80.1753,
        },
        notes:
          "Hilltop Siddha Peetha overlooking the Sharda (Kali) River, reached via a ~3 km stepped climb from Bhairav Mandir roadhead. Base at Tanakpur (20 km, railhead) with KMVN rest house and hotels.",
      },
    ],
    status: "published",
    isFeatured: true,
    stateSlug: "uttarakhand",
    totalDistanceKm: 355,
    estimatedDays: 6,
    suggestedDuration: "5-6 days",
    transportAdvice:
      "Start from Kathgodam Railway Station (~90 km to Almora) or Pantnagar Airport (~125 km to Almora) and hire a taxi for the winding mountain loop through Almora, Jageshwar, Bageshwar, Baijnath, and south via Champawat to Tanakpur/Purnagiri. Return conveniently via Tanakpur Railway Station (~20 km from Purnagiri). Best visited March–June and September–November.",
  },
  {
    id: "route-kumaon-shakti-shaiva-circuit",
    slug: "kumaon-shakti-shaiva-circuit",
    title: {
      en: "Kumaon Shakti & Shaiva Circuit",
      te: "",
    },
    description:
      "A heritage pilgrimage loop through the sacred hills of Kumaon uniting revered Shakti shrines (Purnagiri and Kasar Devi), ancient Katyuri Shaiva temple complexes (Jageshwar Dham and Baijnath), and the beloved Kumaoni seat of justice at Chitai Golu Devta.",
    theme: "Kumaon Shakti & Shaiva Heritage",
    geographicSpan: "Champawat, Almora & Bageshwar Districts, Kumaon Himalayas",
    waypoints: [
      {
        templeId: "temple-purnagiri-temple-champawat",
        templeSlug: "purnagiri-temple-champawat",
        templeName: {
          en: "Maa Purnagiri Temple",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 29.4073,
          lng: 80.0759,
        },
        recommendedStay: "1 night (Tanakpur)",
        notes:
          "Prominent Shakti Peetha perched on Annapurna Peak overlooking the Sharda (Kali) River above Tanakpur; approached via a 3 km uphill walkway from Bhairav Mandir.",
      },
      {
        templeId: "temple-jageshwar-dham-almora",
        templeSlug: "jageshwar-dham-almora",
        templeName: {
          en: "Jageshwar Dham",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 29.633,
          lng: 79.85,
        },
        recommendedStay: "1 night (Jageshwar / Artola)",
        notes:
          "Cluster of over 124 Katyuri-era stone temples set in a dense deodar valley beside the Jataganga stream; revered as Nagesha Jyotirlinga and home to Maha Mrityunjaya.",
      },
      {
        templeId: "temple-golu-devta-temple-chitai-almora",
        templeSlug: "golu-devta-temple-chitai-almora",
        templeName: {
          en: "Chitai Golu Devta Temple",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 29.616951,
          lng: 79.701471,
        },
        recommendedStay: "Half-day stop en route to Almora",
        notes:
          "Most famous shrine of Golu Devta, Kumaon's folk incarnation of Shiva and God of Justice, famed for thousands of brass bells and written petitions offered by devotees.",
      },
      {
        templeId: "temple-kasar-devi-temple-almora",
        templeSlug: "kasar-devi-temple-almora",
        templeName: {
          en: "Kasar Devi Temple",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 29.6632,
          lng: 79.6665,
        },
        recommendedStay: "1 night (Almora / Kasar Devi)",
        notes:
          "2nd-century CE Shakti shrine atop Kashyap Hill along the geomagnetic Van Allen ridge, visited by Swami Vivekananda in the 1890s and overlooking the Nanda Devi range.",
      },
      {
        templeId: "temple-baijnath-temple-complex-bageshwar",
        templeSlug: "baijnath-temple-complex-bageshwar",
        templeName: {
          en: "Baijnath Temple Complex",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 29.907056,
          lng: 79.615278,
        },
        recommendedStay: "1 night (Kausani / Baijnath)",
        notes:
          "12th-century Katyuri stone temple group on the left bank of the Gomati River in Garur Valley, dedicated to Shiva as Vaidyanatha and housing fine Parvati sculptures.",
      },
    ],
    status: "published",
    isFeatured: true,
    stateSlug: "uttarakhand",
    totalDistanceKm: 430,
    estimatedDays: 5,
    suggestedDuration: "4–6 days",
    transportAdvice:
      "Start from Tanakpur railway station (for Purnagiri) or Kathgodam railway station / Pantnagar Airport (for an Almora-first loop). All five shrines are connected by scenic paved mountain highways (NH-9 and NH-309A); Purnagiri requires a 3 km paved hill walk from Bhairav Mandir parking. Ideal seasons are March–June (especially Chaitra Navratri at Purnagiri) and September–November.",
  },
  {
    id: "route-pancha-badri-circuit",
    slug: "pancha-badri-circuit",
    title: {
      en: "Pancha Badri Circuit",
      te: "",
    },
    description:
      "The five sacred Vaishnava shrines of the Garhwal Himalayas along the Alaknanda and Dhauliganga valleys—Adi Badri, Vridha Badri, Bhavishya Badri, Yogadhyan Badri, and Vishal Badri (Badrinath)—spanning ancient Katyuri stone sanctuaries to the grand high-altitude Dham.",
    theme: "Pancha Badri Vaishnava Circuit",
    geographicSpan:
      "Chamoli District (Karnaprayag to Badrinath), Garhwal Himalayas",
    waypoints: [
      {
        templeId: "temple-adi-badri-temples-chamoli",
        templeSlug: "adi-badri-temples-chamoli",
        templeName: {
          en: "Adi Badri Temples",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 30.156111,
          lng: 79.226444,
        },
        recommendedStay: "1 night (Karnaprayag)",
        notes:
          "First Badri, an archaeological complex of 16 stone temples 17 km from Karnaprayag housing a black-stone Narayan idol, revered as the ancient gateway shrine of the Pancha Badri.",
      },
      {
        templeId: "temple-vridha-badri-temple-chamoli",
        templeSlug: "vridha-badri-temple-chamoli",
        templeName: {
          en: "Vridha Badri Temple",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 30.5256,
          lng: 79.5278,
        },
        recommendedStay: "Half-day stop en route to Joshimath",
        notes:
          "Located at Animath (7 km before Joshimath), where Lord Vishnu appeared to Sage Narada as an elderly sage; open to devotees year-round.",
      },
      {
        templeId: "temple-bhavishya-badri-temple-chamoli",
        templeSlug: "bhavishya-badri-temple-chamoli",
        templeName: {
          en: "Bhavishya Badri Temple",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 30.5333,
          lng: 79.6667,
        },
        recommendedStay: "1 night (Joshimath / Tapovan)",
        notes:
          "Located in cedar forests at Subhain (17 km east of Joshimath), revered as the future abode of Badrinath when the route to the main shrine closes at the end of Kali Yuga.",
      },
      {
        templeId: "temple-yoga-dhyan-badri-and-vasudeva-temples-chamoli",
        templeSlug: "yoga-dhyan-badri-and-vasudeva-temples-chamoli",
        templeName: {
          en: "Yogadhyan Badri Temple",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 30.633306,
          lng: 79.549556,
        },
        recommendedStay: "Half-day stop at Pandukeshwar",
        notes:
          "Sacred temple at Pandukeshwar where King Pandu meditated and where the Utsava Murti of Badrinath resides during the winter months.",
      },
      {
        templeId: "temple-badrinath-temple-chamoli",
        templeSlug: "badrinath-temple-chamoli",
        templeName: {
          en: "Badrinath Temple",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 30.744695,
          lng: 79.491175,
        },
        recommendedStay: "1–2 nights (Badrinath)",
        notes:
          "Vishal Badri—the crowning shrine of the Pancha Badri at 3,133 m on the Alaknanda River, featuring the Tapt Kund thermal spring and Brahma Kapal.",
      },
    ],
    status: "published",
    isFeatured: true,
    stateSlug: "uttarakhand",
    totalDistanceKm: 620,
    estimatedDays: 7,
    suggestedDuration: "6–8 days",
    transportAdvice:
      "Travel from Rishikesh or Haridwar along NH-7 through Devprayag, Rudraprayag, and Karnaprayag to Joshimath and Badrinath. Adi Badri (17 km from Karnaprayag), Vridha Badri (Animath, 7 km before Joshimath), Yogadhyan Badri (Pandukeshwar), and Badrinath are directly accessible by road; Bhavishya Badri requires a drive from Joshimath to Saldhar/Subhain followed by a scenic forest walk of 2–3 km. May–June and September–October offer full access to all five shrines.",
  },
  {
    id: "route-pancha-kedar-circuit",
    slug: "pancha-kedar-circuit",
    title: {
      en: "Pancha Kedar Circuit",
      te: "",
    },
    description:
      "The sacred Shaiva pilgrimage across five high-altitude Garhwal Himalayan shrines where the anatomical parts of Lord Shiva manifested in bull form after eluding the Pandavas—Kedarnath (hump), Madhyamaheshwar (navel), Tungnath (arms), Rudranath (face), and Kalpeshwar (matted hair).",
    theme: "Pancha Kedar Shaiva Trekking Circuit",
    geographicSpan: "Rudraprayag & Chamoli Districts, Garhwal Himalayas",
    waypoints: [
      {
        templeId: "temple-kedarnath-temple-rudraprayag",
        templeSlug: "kedarnath-temple-rudraprayag",
        templeName: {
          en: "Kedarnath Temple",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 30.735194,
          lng: 79.066917,
        },
        recommendedStay: "2 nights (Sonprayag & Kedarnath)",
        notes:
          "First Kedar (3,583 m) where Shiva's hump (prishtha) appeared; winter worship shifts to Omkareshwar Temple in Ukhimath.",
      },
      {
        templeId: "temple-madhyamaheshwar-uttarakhand",
        templeSlug: "madhyamaheshwar-uttarakhand",
        templeName: {
          en: "Madhyamaheshwar Temple",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 30.636944,
          lng: 79.216111,
        },
        recommendedStay: "2 nights (Ransi & Madhyamaheshwar)",
        notes:
          "Second Kedar (3,497 m) where Shiva's navel/midriff (nabhi) manifested; approached via a 16 km trek from Ransi village past Gaundhar beneath the Chaukhamba peaks.",
      },
      {
        templeId: "temple-tungnath-temple-rudraprayag",
        templeSlug: "tungnath-temple-rudraprayag",
        templeName: {
          en: "Tungnath Temple",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 30.4894,
          lng: 79.2153,
        },
        recommendedStay: "1 night (Chopta)",
        notes:
          "Third Kedar and the highest Shiva temple in the world (3,680 m), where Shiva's arms (bahu) appeared; reached via a 3.5 km paved trek from Chopta.",
      },
      {
        templeId: "temple-rudranath-temple-chamoli",
        templeSlug: "rudranath-temple-chamoli",
        templeName: {
          en: "Rudranath Temple",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 30.519361,
          lng: 79.318361,
        },
        recommendedStay: "2–3 nights (Gopeshwar / Panar Bugyal & Rudranath)",
        notes:
          "Fourth Kedar (3,600 m), a natural rock-cave shrine where Shiva's face (mukh) is worshiped as Neelkanth Mahadev; requires the circuit's most demanding 20 km trek from Sagar village.",
      },
      {
        templeId: "temple-kalpeshwar-temple-uttarakhand-chamoli",
        templeSlug: "kalpeshwar-temple-uttarakhand-chamoli",
        templeName: {
          en: "Kalpeshwar Temple",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 30.549806,
          lng: 79.449111,
        },
        recommendedStay: "1 night (Urgam Valley / Joshimath)",
        notes:
          "Fifth Kedar (2,200 m) in Urgam Valley where Shiva's matted hair (jata) appeared; the only Pancha Kedar shrine open to pilgrims throughout the year.",
      },
    ],
    status: "published",
    isFeatured: true,
    stateSlug: "uttarakhand",
    totalDistanceKm: 580,
    estimatedDays: 14,
    suggestedDuration: "12–15 days",
    transportAdvice:
      "Base from Rishikesh or Haridwar and drive up the Mandakini and Alaknanda valleys via Rudraprayag, Ukhimath, Chopta, Gopeshwar, and Helang. Four shrines require alpine treks (Gaurikund–Kedarnath 16 km, Ransi–Madhyamaheshwar 16 km, Chopta–Tungnath 3.5 km, Sagar–Rudranath 20 km), while Kalpeshwar is accessible via a short drive/walk from Helang through Urgam Valley. Best undertaken May–June or September–October; Kalpeshwar remains open year-round.",
  },
  {
    id: "route-pancha-prayag-haridwar-rishikesh-circuit",
    slug: "pancha-prayag-haridwar-rishikesh-circuit",
    title: {
      en: "Pancha Prayag & Haridwar–Rishikesh Sacred Confluence Circuit",
      te: "",
    },
    description:
      "A sacred riverine journey ascending from the Ganga's entry into the plains at Haridwar and Rishikesh through all five Himalayan confluences (Pancha Prayag) of the Alaknanda River—Devprayag, Rudraprayag, Karnaprayag, Nandaprayag, and Vishnuprayag.",
    theme: "Sacred River Confluences (Pancha Prayag)",
    geographicSpan:
      "Haridwar, Dehradun, Tehri Garhwal, Rudraprayag & Chamoli Districts",
    waypoints: [
      {
        templeId: "temple-maya-devi-temple-haridwar",
        templeSlug: "maya-devi-temple-haridwar",
        templeName: {
          en: "Maya Devi Temple, Haridwar",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 29.95,
          lng: 78.1619,
        },
        recommendedStay: "1 night (Haridwar)",
        notes:
          "Ancient Shakti Peetha and presiding deity of Haridwar just south of Har Ki Pauri; pair darshan with the evening Ganga Aarti at Brahma Kund.",
      },
      {
        templeId: "temple-triveni-ghat-ganga-temple-rishikesh",
        templeSlug: "triveni-ghat-ganga-temple-rishikesh",
        templeName: {
          en: "Triveni Ghat Ganga Temple, Rishikesh",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 30.103388,
          lng: 78.301311,
        },
        recommendedStay: "1 night (Rishikesh)",
        notes:
          "Principal bathing ghat and riverside temple in Rishikesh symbolizing the mystic confluence of Ganga, Yamuna, and Saraswati; gateway to the Garhwal valleys.",
      },
      {
        templeId: "temple-raghunathji-temple-devprayag",
        templeSlug: "raghunathji-temple-devprayag",
        templeName: {
          en: "Raghunathji Temple, Devprayag",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 30.1456,
          lng: 78.5644,
        },
        recommendedStay: "Half-day stop (70 km from Rishikesh)",
        notes:
          "First Prayag (472 m): confluence of the Alaknanda and Bhagirathi rivers where the river officially becomes the Ganga; revered as Tirukkandamenum Kadinagar Divya Desam.",
      },
      {
        templeId: "temple-rudranath-sangam-temple-rudraprayag",
        templeSlug: "rudranath-sangam-temple-rudraprayag",
        templeName: {
          en: "Rudranath Sangam Temple, Rudraprayag",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 30.2896,
          lng: 78.9806,
        },
        recommendedStay: "1 night (Rudraprayag / Srinagar)",
        notes:
          "Second Prayag (610 m): confluence of the Alaknanda and Mandakini rivers, where Lord Shiva as Rudra blessed Sage Narada.",
      },
      {
        templeId: "temple-uma-devi-temple-karnaprayag-chamoli",
        templeSlug: "uma-devi-temple-karnaprayag-chamoli",
        templeName: {
          en: "Uma Devi Temple, Karnaprayag",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 30.259,
          lng: 79.218,
        },
        recommendedStay: "Half-day stop (32 km from Rudraprayag)",
        notes:
          "Third Prayag (788 m): confluence of the Alaknanda and Pindar rivers, associated with Karna's penance to Surya and the ancient Uma Devi shrine.",
      },
      {
        templeId: "temple-gopalji-temple-nandaprayag-chamoli",
        templeSlug: "gopalji-temple-nandaprayag-chamoli",
        templeName: {
          en: "Gopalji Temple, Nandaprayag",
          te: "",
        },
        order: 6,
        coordinates: {
          lat: 30.33,
          lng: 79.33,
        },
        recommendedStay: "Half-day stop (21 km from Karnaprayag)",
        notes:
          "Fourth Prayag (870 m): confluence of the Alaknanda and Nandakini rivers, linked to King Nanda's yajna and housing the historic Gopalji (Krishna) shrine.",
      },
      {
        templeId: "temple-vishnuprayag-vishnu-temple-chamoli",
        templeSlug: "vishnuprayag-vishnu-temple-chamoli",
        templeName: {
          en: "Vishnuprayag Temple",
          te: "",
        },
        order: 7,
        coordinates: {
          lat: 30.5625,
          lng: 79.575278,
        },
        recommendedStay: "1 night (Joshimath)",
        notes:
          "Fifth and highest Prayag (1,372 m): dramatic gorge confluence of the Alaknanda (Vishnuganga) and Dhauliganga rivers near Joshimath, with an 1889 stone Vishnu temple.",
      },
    ],
    status: "published",
    isFeatured: true,
    stateSlug: "uttarakhand",
    totalDistanceKm: 560,
    estimatedDays: 5,
    suggestedDuration: "4–6 days",
    transportAdvice:
      "Entirely motorable along National Highway 7 (Rishikesh–Badrinath highway), making it accessible year-round except during heavy monsoon landslide windows (July–August). Haridwar Junction and Yog Nagari Rishikesh are the best railheads, and Jolly Grant Airport (Dehradun) serves air travelers. Hire a private cab or use frequent GMOU/UTC buses running between Rishikesh, Srinagar, Rudraprayag, Karnaprayag, and Joshimath.",
  },
  {
    id: "route-bengal-shakti-peethas-circuit",
    slug: "bengal-shakti-peethas-circuit",
    title: {
      en: "Bengal Shakti Peethas Circuit",
      te: "",
    },
    description:
      "A comprehensive Shakti pilgrimage across southern and Rarh Bengal linking revered Shakti Peethas and iconic Kali shrines from Kolkata and coastal Tamluk through the sacred rivers of Birbhum and Murshidabad.",
    theme: "Shakti Peethas & Tantric Devi Worship",
    geographicSpan:
      "Kolkata, Purba Medinipur, Birbhum, Purba Bardhaman & Murshidabad, West Bengal",
    waypoints: [
      {
        templeId: "temple-kalighat-kali-temple-kolkata",
        templeSlug: "kalighat-kali-temple-kolkata",
        templeName: {
          en: "Kalighat Kali Temple",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 22.5204,
          lng: 88.3422,
        },
        notes:
          "Base in South or Central Kolkata; arrive by 6:00 AM to avoid peak darshan queues at this prominent Shakti Peetha.",
      },
      {
        templeId: "temple-dakshineswar-kali-temple-kolkata",
        templeSlug: "dakshineswar-kali-temple-kolkata",
        templeName: {
          en: "Dakshineswar Kali Temple",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 22.655,
          lng: 88.3575,
        },
        notes:
          "Accessible via Kolkata Metro Blue Line (Dakshineswar station) or Hooghly ferry from Belur Math; stay overnight in Kolkata.",
      },
      {
        templeId: "temple-bargabhima-temple-tamluk-purba-medinipur",
        templeSlug: "bargabhima-temple-tamluk-purba-medinipur",
        templeName: {
          en: "Bargabhima Temple, Tamluk",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 22.2974,
          lng: 87.9261,
        },
        notes:
          "Revered Vibhasha Shakti Peetha in ancient Tamralipta; basic pilgrim lodges in Tamluk or day excursion en route north.",
      },
      {
        templeId: "temple-kankalitala-temple-birbhum",
        templeSlug: "kankalitala-temple-birbhum",
        templeName: {
          en: "Kankalitala Temple",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 23.7069,
          lng: 87.7219,
        },
        notes:
          "Stay at Bolpur-Shantiniketan (9 km away), which offers comfortable hotels, resorts, and guesthouses near the Kopai River.",
      },
      {
        templeId: "temple-bahula-shakti-peetha-ketugram",
        templeSlug: "bahula-shakti-peetha-ketugram",
        templeName: {
          en: "Bahula Shakti Peetha, Ketugram",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 23.7044,
          lng: 88.0375,
        },
        notes:
          "Quiet rural Shakti Peetha along the Ajay River; best visited as a transit stop between Bolpur and Murshidabad with stays at Katwa or Berhampore.",
      },
      {
        templeId: "temple-kiriteswari-shakti-peetha-murshidabad",
        templeSlug: "kiriteswari-shakti-peetha-murshidabad",
        templeName: {
          en: "Kiriteswari Temple",
          te: "",
        },
        order: 6,
        coordinates: {
          lat: 24.1981,
          lng: 88.2156,
        },
        notes:
          "Located across the Bhagirathi from Lalbagh; stay overnight in Berhampore or Hazarduari area for good hotel options.",
      },
      {
        templeId: "temple-nalateswari-temple-nalhati-birbhum",
        templeSlug: "nalateswari-temple-nalhati-birbhum",
        templeName: {
          en: "Nalateswari Temple, Nalhati",
          te: "",
        },
        order: 7,
        coordinates: {
          lat: 24.2981,
          lng: 87.8261,
        },
        notes:
          "Hillock Shakti Peetha near Nalhati Junction; combine with Tarapith on the same day as overnight stays are better at Tarapith.",
      },
      {
        templeId: "temple-tarapith-temple-birbhum",
        templeSlug: "tarapith-temple-birbhum",
        templeName: {
          en: "Tarapith Temple",
          te: "",
        },
        order: 8,
        coordinates: {
          lat: 24.1118,
          lng: 87.7985,
        },
        notes:
          "Major Tantric Shakti shrine dedicated to Maa Tara; plentiful hotels, dharamshalas, and WBTDC lodges near the temple and Rampurhat.",
      },
    ],
    status: "published",
    isFeatured: true,
    stateSlug: "west-bengal",
    totalDistanceKm: 489,
    estimatedDays: 5,
    suggestedDuration: "5 days",
    transportAdvice:
      "Start from Netaji Subhas Chandra Bose International Airport (CCU) or Howrah/Sealdah railway stations in Kolkata. Use Kolkata Metro and local taxis for Kalighat and Dakshineswar, then hire an AC cab for the loop through Tamluk (NH16), Bolpur-Kankalitala, Ketugram, Murshidabad, Nalhati, and Tarapith. Return to Kolkata from Rampurhat Junction (9 km from Tarapith) via express trains.",
  },
  {
    id: "route-west-bengal-shakti-peetha-bhakti-circuit",
    slug: "west-bengal-shakti-peetha-bhakti-circuit",
    title: {
      en: "West Bengal Shakti Peetha & Bhakti Circuit",
      te: "",
    },
    description:
      "A rich spiritual circuit across southern and central Bengal weaving together Kolkata's iconic Kali shrines (Kalighat Shakti Peetha and Dakshineswar), the revered Shaiva tirtha of Tarakeswar, the terracotta temple-town of Bishnupur, the fierce Tantric Shakti Peetha of Tarapith, and the Gaudiya Vaishnava heartland of ISKCON Mayapur on the Hooghly–Jalangi confluence.",
    theme:
      "Shakti Peethas, Gaudiya Vaishnava Bhakti & Bengal Terracotta Heritage",
    geographicSpan:
      "West Bengal (Kolkata, Hooghly, Bankura, Birbhum & Nadia districts)",
    waypoints: [
      {
        templeId: "temple-kalighat-kali-temple-kolkata",
        templeSlug: "kalighat-kali-temple-kolkata",
        templeName: {
          en: "Kalighat Kali Temple, Kolkata",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 22.52,
          lng: 88.3419,
        },
        recommendedStay: "2–3 Hours (Early Morning)",
        notes:
          "One of the 51 Shakti Peethas where Sati's right toes fell along the Adi Ganga; arrive early morning to avoid heavy queues and also visit nearby Nakuleshwar Bhairav.",
      },
      {
        templeId: "temple-dakshineswar-kali-temple-kolkata",
        templeSlug: "dakshineswar-kali-temple-kolkata",
        templeName: {
          en: "Dakshineswar Kali Temple, Kolkata",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 22.655,
          lng: 88.35778,
        },
        recommendedStay: "Half Day",
        notes:
          "18 km north along the Hooghly River; 19th-century navaratna Bhavatarini Kali temple founded by Rani Rashmoni and sanctified by Sri Ramakrishna Paramahamsa. Combine with a ferry across to Belur Math.",
      },
      {
        templeId: "temple-tarakeswar-temple-hooghly",
        templeSlug: "tarakeswar-temple-hooghly",
        templeName: {
          en: "Tarakeswar Taraknath Temple, Hooghly",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 22.8854,
          lng: 88.0176,
        },
        recommendedStay: "2–3 Hours",
        notes:
          "~55 km northwest of Kolkata; Bengal's premier Shaiva pilgrimage dedicated to Baba Taraknath (18th-century atchala temple), famous for the Shravani Mela foot pilgrimage.",
      },
      {
        templeId: "temple-jor-bangla-temple-bishnupur-bankura",
        templeSlug: "jor-bangla-temple-bishnupur-bankura",
        templeName: {
          en: "Bishnupur Terracotta Temples (Jor Bangla & Rasmancha)",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 23.0717,
          lng: 87.3268,
        },
        recommendedStay: "Half Day",
        notes:
          "~95 km west in Bankura district; explore the 17th-century Malla-era terracotta masterpiece Jor Bangla (Keshto Ray) along with adjacent Rasmancha, Shyam Rai, and Madan Mohan temples.",
      },
      {
        templeId: "temple-tarapith-temple-birbhum",
        templeSlug: "tarapith-temple-birbhum",
        templeName: {
          en: "Tarapith Temple, Birbhum",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 24.1133,
          lng: 87.797,
        },
        recommendedStay: "Half Day (Evening Sandhya Arati)",
        notes:
          "~155 km north in Birbhum district near Rampurhat; major Tantric Shakti Peetha of Maa Tara beside the Dwarka River and Maha Smashan, closely associated with saint Bamakhepa.",
      },
      {
        templeId: "temple-iskcon-mayapur-chandrodaya-nadia",
        templeSlug: "iskcon-mayapur-chandrodaya-nadia",
        templeName: {
          en: "ISKCON Mayapur Chandrodaya Mandir",
          te: "",
        },
        order: 6,
        coordinates: {
          lat: 23.4248,
          lng: 88.3889,
        },
        recommendedStay: "1 Full Day (Mangala & Sandhya Arati)",
        notes:
          "~135 km southeast in Nadia district at the confluence of the Bhagirathi and Jalangi rivers; global headquarters of Gaudiya Vaishnavism and birthplace of Sri Chaitanya Mahaprabhu (Nabadwip).",
      },
    ],
    status: "published",
    isFeatured: true,
    stateSlug: "west-bengal",
    totalDistanceKm: 590,
    estimatedDays: 5,
    suggestedDuration: "5 Days / 4 Nights",
    transportAdvice:
      "Start from Kolkata (CCU airport / Howrah or Sealdah stations). Kalighat and Dakshineswar are linked directly by Kolkata Metro Blue Line. For the regional loop (Tarakeswar → Bishnupur → Tarapith → Mayapur → Kolkata), a hired cab provides seamless connections across SH-2, NH-14, and NH-12; rail alternatives exist via Howrah–Tarakeswar local, Howrah–Bishnupur, Rampurhat (for Tarapith), and Nabadwip Dham / Krishnanagar (for Mayapur). Best season: October to March.",
  },
  {
    id: "route-chitrakoot-bundelkhand-ramayana-circuit",
    slug: "chitrakoot-bundelkhand-ramayana-circuit",
    title: {
      en: "Chitrakoot & Bundelkhand Ramayana–Shaiva Circuit",
      te: "",
    },
    description:
      "A serene heritage circuit across the Vindhya-Bundelkhand hills linking Chitrakoot's sacred Ramayana Vanvas sites—Ram Ghat on the Mandakini, the 5 km Kamadgiri Parikrama, and Gupt Godavari caves—with the monumental Chandela-era Neelkanth Mahadev sanctuary inside Kalinjar Fort.",
    theme: "Ramayana Vanvas & Chandela Shaiva Heritage",
    geographicSpan:
      "Chitrakoot & Banda Districts, Uttar Pradesh (with border cave shrine in Satna, MP)",
    waypoints: [
      {
        templeId: "temple-ram-ghat-chitrakoot",
        templeSlug: "ram-ghat-chitrakoot",
        templeName: {
          en: "Ram Ghat & Matgajendranath Temple, Chitrakoot",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 25.1764,
          lng: 80.8659,
        },
        recommendedStay: "2 hours (morning snan or evening aarti)",
        notes:
          "Sacred riverfront ghat along the Mandakini where Lord Rama bathed during exile and Goswami Tulsidas had his vision of Rama; attend the twilight Mandakini Aarti.",
      },
      {
        templeId: "temple-kamadgiri-kamtanath-temple-chitrakoot",
        templeSlug: "kamadgiri-kamtanath-temple-chitrakoot",
        templeName: {
          en: "Kamadgiri (Kamtanath) Temple, Chitrakoot",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 25.1712,
          lng: 80.8534,
        },
        recommendedStay: "2.5–3 hours (5 km parikrama)",
        notes:
          "Forested hill venerated as the wish-fulfilling form of Lord Rama; pilgrims perform a 5 km barefoot parikrama encircling the hill past Bharat Milap and Mukharbindu.",
      },
      {
        templeId: "temple-gupt-godavari-caves-chitrakoot",
        templeSlug: "gupt-godavari-caves-chitrakoot",
        templeName: {
          en: "Gupt Godavari Cave Shrines, Chitrakoot",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 25.1072,
          lng: 80.785,
        },
        recommendedStay: "1.5–2 hours",
        notes:
          "Twin natural limestone caves 18 km southwest of Chitrakoot (across the MP border) with a perennial knee-deep subterranean stream and rock-carved thrones associated with Rama and Lakshmana.",
      },
      {
        templeId: "temple-neelkanth-temple-kalinjar",
        templeSlug: "neelkanth-temple-kalinjar",
        templeName: {
          en: "Neelkanth Mahadev Temple, Kalinjar Fort",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 24.9997,
          lng: 80.4852,
        },
        recommendedStay: "2–3 hours",
        notes:
          "Ancient rock-cut Shaiva sanctuary perched on the western rampart of Kalinjar Fort (~60 km from Chitrakoot), famous for its blue-stone Shivalinga, natural spring, and 18-armed Kalabhairava sculpture.",
      },
    ],
    status: "published",
    isFeatured: false,
    totalDistanceKm: 85,
    estimatedDays: 2,
    transportAdvice:
      "Chitrakoot Dham Karwi (CKTD) railway station is 8 km from Ram Ghat; Prayagraj is 130 km northeast (~3 hrs) via NH35. Cover Ram Ghat, Kamadgiri Parikrama, and Gupt Godavari (18 km southwest) on Day 1 using local autos or a hired car. On Day 2, drive ~60 km southwest via Naraini to Kalinjar Fort (~1.5–2 hrs); wear sturdy footwear for the fort's stone stairways leading down to the rock-cut Neelkanth shrine. Best season: October to March and Deepavali/Amavasya.",
  },
  {
    id: "route-kashi-prayagraj-ayodhya-golden-spiritual-triangle",
    slug: "kashi-prayagraj-ayodhya-golden-spiritual-triangle",
    title: {
      en: "Kashi–Prayagraj–Ayodhya Golden Spiritual Triangle",
      te: "",
    },
    description:
      "Uttar Pradesh's premier three-city pilgrimage triangle uniting Mokshapuri Kashi (Varanasi), Tirtharaj Prayagraj, and Shri Ram Janmabhoomi Ayodhya. Traditionally begun in Varanasi with Kaal Bhairav's permission and Kashi Vishwanath darshan, followed by Triveni Sangam snan and Bade Hanuman in Prayagraj, and culminating at Hanuman Garhi and Shri Ram Janmabhoomi Mandir in Ayodhya.",
    theme: "Sacred Tirtha Triangle (Shaiva, Rama & Hanuman)",
    geographicSpan: "Varanasi, Prayagraj & Ayodhya, Uttar Pradesh",
    waypoints: [
      {
        templeId: "temple-kaal-bhairav-temple-varanasi",
        templeSlug: "kaal-bhairav-temple-varanasi",
        templeName: {
          en: "Shri Kaal Bhairav Temple, Varanasi",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 25.3168,
          lng: 83.0161,
        },
        recommendedStay: "1–2 hours",
        notes:
          "Revered as Kashi ke Kotwal (Guardian of Varanasi); traditional pilgrimage protocol begins here to seek permission before visiting Kashi Vishwanath.",
      },
      {
        templeId: "temple-kashi-vishwanath-temple-varanasi",
        templeSlug: "kashi-vishwanath-temple-varanasi",
        templeName: {
          en: "Shri Kashi Vishwanath Temple",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 25.310775,
          lng: 83.010614,
        },
        recommendedStay: "Half day (with Ganga Aarti)",
        notes:
          "One of the twelve Jyotirlingas, accessed directly from Lalita Ghat via the Kashi Vishwanath Dham Corridor; pair with evening Ganga Aarti at Dashashwamedh Ghat.",
      },
      {
        templeId: "temple-sankat-mochan-hanuman-temple-varanasi",
        templeSlug: "sankat-mochan-hanuman-temple-varanasi",
        templeName: {
          en: "Sankat Mochan Hanuman Temple",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 25.2821,
          lng: 83,
        },
        recommendedStay: "1–2 hours",
        notes:
          "Founded by Goswami Tulsidas near the Assi River; besan laddoo prasad is offered here, especially on Tuesdays and Saturdays.",
      },
      {
        templeId: "temple-bade-hanuman-mandir-prayagraj",
        templeSlug: "bade-hanuman-mandir-prayagraj",
        templeName: {
          en: "Shri Bade Hanuman Mandir (Lete Hanuman), Prayagraj",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 25.4305,
          lng: 81.8805,
        },
        recommendedStay: "Half day (with Triveni Sangam)",
        notes:
          "Unique subterranean reclining Hanuman murti near Akbar's Fort; pilgrims traditionally visit right after a sacred snan at the Triveni Sangam (~125 km west of Varanasi).",
      },
      {
        templeId: "temple-hanuman-garhi-ayodhya",
        templeSlug: "hanuman-garhi-ayodhya",
        templeName: {
          en: "Hanuman Garhi, Ayodhya",
          te: "",
        },
        order: 5,
        coordinates: {
          lat: 26.795556,
          lng: 82.201667,
        },
        recommendedStay: "1–2 hours",
        notes:
          "Fortress-like hilltop shrine reached by 76 steps (~168 km north of Prayagraj); Ayodhya tradition mandates Hanuman Garhi darshan before visiting Ram Janmabhoomi.",
      },
      {
        templeId: "temple-ram-janmabhoomi-mandir-ayodhya",
        templeSlug: "ram-janmabhoomi-mandir-ayodhya",
        templeName: {
          en: "Shri Ram Janmabhoomi Mandir, Ayodhya",
          te: "",
        },
        order: 6,
        coordinates: {
          lat: 26.7956,
          lng: 82.1943,
        },
        recommendedStay: "Half day (with Saryu Aarti)",
        notes:
          "Grand Nagara-style temple enshrining Shri Ram Lalla; electronic devices and bags are deposited at free lockers along Ram Path before entry.",
      },
    ],
    status: "published",
    isFeatured: true,
    totalDistanceKm: 310,
    estimatedDays: 4,
    transportAdvice:
      "Fly into Lal Bahadur Shastri International Airport (Varanasi) or Maharishi Valmiki International Airport (Ayodhya). All three cities are linked by Vande Bharat and express trains as well as four-lane highways (NH19 Varanasi–Prayagraj 125 km, ~2.5–3 hrs; NH330 Prayagraj–Ayodhya 168 km, ~3.5–4 hrs). Use e-rickshaws or walk inside old-city temple corridors; book Kashi Vishwanath Sugam Darshan and Ram Janmabhoomi Aarti passes online in advance. Best season: October to March.",
  },
  {
    id: "route-naimisharanya-awadh-sacred-circuit",
    slug: "naimisharanya-awadh-sacred-circuit",
    title: {
      en: "Naimisharanya & Awadh–Purvanchal Sacred Circuit",
      te: "",
    },
    description:
      "A west-to-east pilgrimage across the Puranic heartland of Awadh and Purvanchal, beginning at the ancient forest tirtha of Naimisharanya (Chakra Tirtha and Maa Lalita Devi Shakti Peetha), continuing to the Devi Patan Shakti Peetha in Tulsipur, and concluding at the historic Gorakhnath Math in Gorakhpur.",
    theme: "Puranic Tirtha, Shakta & Nath Sampradaya",
    geographicSpan: "Sitapur, Balrampur & Gorakhpur Districts, Uttar Pradesh",
    waypoints: [
      {
        templeId: "temple-chakra-tirtha-naimisharanya-sitapur",
        templeSlug: "chakra-tirtha-naimisharanya-sitapur",
        templeName: {
          en: "Chakra Tirtha, Naimisharanya",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 27.3456,
          lng: 80.4836,
        },
        recommendedStay: "1.5–2 hours",
        notes:
          "Sacred circular water tank where Brahma's Manomaya Chakra is believed to have struck the earth; pilgrims begin their Naimisharanya yatra with a holy dip here.",
      },
      {
        templeId: "temple-naimisharanya-lalita-devi-chakratirth-sitapur",
        templeSlug: "naimisharanya-lalita-devi-chakratirth-sitapur",
        templeName: {
          en: "Maa Lalita Devi Shakti Peetha, Naimisharanya",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 27.348583,
          lng: 80.486447,
        },
        recommendedStay: "2 hours (with Vyas Gaddi & Hanuman Garhi)",
        notes:
          "One of the revered Shakti Peethas, situated ~450 m northeast of Chakra Tirtha in the forest where 88,000 rishis heard the Mahabharata and Puranas.",
      },
      {
        templeId: "temple-devi-patan-temple-tulsipur",
        templeSlug: "devi-patan-temple-tulsipur",
        templeName: {
          en: "Maa Pateshwari Devi Patan Shakti Peetha, Tulsipur",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 27.5416,
          lng: 82.4111,
        },
        recommendedStay: "2–3 hours",
        notes:
          "Ancient Shakti Peetha where Sati's left shoulder (pat) is venerated; closely linked to Guru Gorakhnath and the Nath monastic lineage.",
      },
      {
        templeId: "temple-gorakhnath-math-gorakhpur",
        templeSlug: "gorakhnath-math-gorakhpur",
        templeName: {
          en: "Shri Gorakhnath Math, Gorakhpur",
          te: "",
        },
        order: 4,
        coordinates: {
          lat: 26.7739,
          lng: 83.3578,
        },
        recommendedStay: "2–3 hours",
        notes:
          "Headquarters of the Nath Yogi tradition spanning a 52-acre complex; houses the Akhand Jyoti, Bhim Sarovar, and hosts the grand Makar Sankranti Khichdi Mela.",
      },
    ],
    status: "published",
    isFeatured: false,
    totalDistanceKm: 385,
    estimatedDays: 3,
    transportAdvice:
      "Start from Lucknow (95 km south of Naimisharanya via Sitapur Road/NH30, ~2 hrs). Drive from Naimisharanya to Tulsipur/Devi Patan via Sitapur–Bahraich–Balrampur (~225 km, 5–5.5 hrs), stay overnight near Balrampur or Tulsipur, then proceed to Gorakhpur (~160 km, 3.5–4 hrs) via Siddharthnagar. Gorakhpur has direct rail and air connections for return travel. Best season: October to March, Somvati Amavasya (Naimisharanya), Chaitra Navaratri (Devi Patan), and Makar Sankranti (Gorakhnath Math).",
  },
  {
    id: "route-vindhya-trikona-shakti-circuit",
    slug: "vindhya-trikona-shakti-circuit",
    title: {
      en: "Vindhya Trikona Shakti Parikrama Circuit",
      te: "",
    },
    description:
      "The sacred 14 km Trikona Parikrama in Vindhyachal (Mirzapur) forming an equilateral Shakti yantra uniting Maa Vindhyavasini (Mahalakshmi), Maa Kali Khoh (Mahakali), and Maa Ashtabhuja Devi (Mahasaraswati). Devotees believe a Vindhyachal pilgrimage is complete only after visiting all three vertices.",
    theme: "Shakta — Trikona Yantra Parikrama",
    geographicSpan: "Vindhyachal, Mirzapur District, Uttar Pradesh",
    waypoints: [
      {
        templeId: "temple-vindhyavasini-devi-temple-vindhyachal",
        templeSlug: "vindhyavasini-devi-temple-vindhyachal",
        templeName: {
          en: "Maa Vindhyavasini Devi Temple",
          te: "",
        },
        order: 1,
        coordinates: {
          lat: 25.167,
          lng: 82.5,
        },
        recommendedStay: "2 hours",
        notes:
          "Primary vertex of the Vindhya Trikona near the Ganga ghats and newly developed Vindhya Corridor; start the parikrama here after a Ganga snan.",
      },
      {
        templeId: "temple-kali-khoh-temple-vindhyachal",
        templeSlug: "kali-khoh-temple-vindhyachal",
        templeName: {
          en: "Maa Kali Khoh Temple",
          te: "",
        },
        order: 2,
        coordinates: {
          lat: 25.1517,
          lng: 82.4958,
        },
        recommendedStay: "1–1.5 hours",
        notes:
          "Ancient cave sanctuary of Mahakali ~3 km south of Vindhyavasini Temple along the Vindhya foothills, forming the second vertex of the sacred triangle.",
      },
      {
        templeId: "temple-ashtabhuja-devi-temple-vindhyachal",
        templeSlug: "ashtabhuja-devi-temple-vindhyachal",
        templeName: {
          en: "Maa Ashtabhuja Devi Temple",
          te: "",
        },
        order: 3,
        coordinates: {
          lat: 25.1469,
          lng: 82.4828,
        },
        recommendedStay: "1.5–2 hours",
        notes:
          "Hilltop shrine of eight-armed Mahasaraswati ~2.5 km west of Kali Khoh (accessible via stairs or ropeway), completing the Trikona Parikrama before returning to Vindhyavasini.",
      },
    ],
    status: "published",
    isFeatured: true,
    totalDistanceKm: 14,
    estimatedDays: 1,
    transportAdvice:
      "Vindhyachal Railway Station (on the Howrah–Delhi main line) is 1 km from Maa Vindhyavasini Temple; Varanasi is 70 km east (~2 hrs) and Prayagraj is 85 km west (~2 hrs) via NH35/NH19. The 14 km Trikona loop can be walked barefoot in 4–5 hours (early morning start recommended) or completed in 2–3 hours by e-rickshaw/auto, with ropeways available at both Kali Khoh and Ashtabhuja hills. Peak crowds occur during Chaitra and Sharadiya Navaratri.",
  },
];

export const PILGRIMAGE_ROUTES = ROUTES_DATA;
export default ROUTES_DATA;
