import { District } from "@/types";

export const DISTRICTS_DATA: District[] = [
  {
    id: "dist-srikakulam",
    code: "SRK",
    slug: "srikakulam",
    name: {
      en: "Srikakulam",
      te: "శ్రీకాకుళం",
    },
    stateSlug: "andhra-pradesh",
    headquarters: "Srikakulam",
    geographicalRegion: "Uttarandhra",
    rivers: ["Nagavali", "Vamsadhara", "Suvarnamukhi", "Bahuda"],
    culturalSummary:
      "The northern coastal gateway of Andhra Pradesh, known for ancient Kalinga architecture, rare Sun and Kurma avatar worship, and historic riverbank pilgrim settlements.",
    culturalSummaryTe:
      "ఉత్తరాంధ్ర ముఖద్వారం, ప్రాచీన కళింగ శిల్పకళా వైభవం, అరుదైన సూర్యనారాయణ స్వామి మరియు కూర్మనాథ క్షేత్రాలకు నిలయం.",
    historicalSignificance:
      "Ruled by the Early and Later Eastern Ganga dynasties, Kalinga monarchs, and Gajapatis; preserves the classical Rekha Deul temple style and important copper plate inscriptions.",
    templeCount: 3,
    coordinates: {
      lat: 18.2969,
      lng: 83.8967,
      zoom: 10,
    },
    featuredTemples: ["arasavalli-sun-temple", "srikurmam-kurmanatha-temple", "srimukhalingam-temple"],
  },
  {
    id: "dist-vizianagaram",
    code: "VZM",
    slug: "vizianagaram",
    name: {
      en: "Vizianagaram",
      te: "విజయనగరం",
    },
    stateSlug: "andhra-pradesh",
    headquarters: "Vizianagaram",
    geographicalRegion: "Uttarandhra",
    rivers: ["Gosthani", "Vegavathi", "Gomukhi", "Champavathi"],
    culturalSummary:
      "Celebrated as the City of Music and Literature (Vidyala Nagaram), famous for the monumental Sirimanotsavam festival of Goddess Pydithalli and Buddhist-Vaishnava sacred hills.",
    culturalSummaryTe:
      "విద్యా నగరంగా ప్రసిద్ధిగాంచిన చారిత్రక నగరం, ప్రసిద్ధ పైడితల్లి అమ్మవారి సిరిమానోత్సవం మరియు రామతీర్థం కొండల పుణ్యక్షేత్రం.",
    historicalSignificance:
      "Seat of the Gajapati rulers and Vizianagaram rajas; site of the historic 1757 Battle of Bobbili and classical Carnatic music patronage.",
    templeCount: 2,
    coordinates: {
      lat: 18.1067,
      lng: 83.3956,
      zoom: 10,
    },
    featuredTemples: ["pydithalli-ammavari-temple", "ramatheertham-temple"],
  },
  {
    id: "dist-parvathipuram-manyam",
    code: "PSP",
    slug: "parvathipuram-manyam",
    name: {
      en: "Parvathipuram Manyam",
      te: "పార్వతీపురం మన్యం",
    },
    stateSlug: "andhra-pradesh",
    headquarters: "Parvathipuram",
    geographicalRegion: "Uttarandhra",
    rivers: ["Nagavali", "Suvarnamukhi", "Vegavathi", "Gomukhi"],
    culturalSummary:
      "A scenic forested tribal upland preserving primordial deity shrines, hill temples, and the sacred confluence of the Nagavali and Suvarnamukhi rivers.",
    culturalSummaryTe:
      "ఎత్తైన కొండలు, దట్టమైన అడవులతో కూడిన మన్యం ప్రాంతం; ప్రాచీన గిరిజన సంస్కృతి మరియు తోటపల్లి వెంకటేశ్వర స్వామి క్షేత్రం.",
    historicalSignificance:
      "Historical agency tract governed by Jeypore and Kurupam chieftains with ancient Shaivite hermitage traditions.",
    templeCount: 1,
    coordinates: {
      lat: 18.7842,
      lng: 83.4257,
      zoom: 10,
    },
    featuredTemples: ["thotapalli-venkateswara-temple"],
  },
  {
    id: "dist-alluri-sitharama-raju",
    code: "ASR",
    slug: "alluri-sitarama-raju",
    name: {
      en: "Alluri Sitharama Raju",
      te: "అల్లూరి సీతారామరాజు",
    },
    stateSlug: "andhra-pradesh",
    headquarters: "Paderu",
    geographicalRegion: "Uttarandhra",
    rivers: ["Godavari", "Sabari", "Sileru", "Machkund"],
    culturalSummary:
      "Eastern Ghats highland district home to Goddess Modakondamma, historic sacred groves, and dense riparian river valleys along the upper Godavari.",
    culturalSummaryTe:
      "తూర్పు కనుమలలోని పవిత్ర గిరిజన ప్రాంతం; మోదకొండమ్మ అమ్మవారి క్షేత్రం మరియు లంబసింగి ప్రకృతి రమణీయత.",
    historicalSignificance:
      "Named after revolutionary freedom fighter Alluri Sitarama Raju; epicenter of the 1922-24 Rampa Rebellion with sacred tribal guardian shrines.",
    templeCount: 1,
    coordinates: {
      lat: 17.7377,
      lng: 82.034,
      zoom: 9,
    },
    featuredTemples: ["paderu-modakondamma-temple"],
  },
  {
    id: "dist-visakhapatnam",
    code: "VSK",
    slug: "visakhapatnam",
    name: {
      en: "Visakhapatnam",
      te: "విశాఖపట్నం",
    },
    stateSlug: "andhra-pradesh",
    headquarters: "Visakhapatnam",
    geographicalRegion: "Uttarandhra",
    rivers: ["Meghadrigedda", "Gambhiramgedda", "Gosthani"],
    culturalSummary:
      "Major coastal metropolis anchored by Sri Varaha Lakshmi Narasimha Swamy atop the forested Simhachalam hill, representing Kalinga and Chola architectural fusion.",
    culturalSummaryTe:
      "సింహాచల వరాహ లక్ష్మీనరసింహస్వామి కొలువుదీరిన పవిత్ర సాగర తీర నగరం; ప్రాచీన చందనోత్సవ వైభవం.",
    historicalSignificance:
      "Epigraphs record extensive endowments from Eastern Gangas, Kulottunga Chola I, and Vijayanagara emperor Sri Krishnadevaraya in 1516 CE.",
    templeCount: 2,
    coordinates: {
      lat: 17.6868,
      lng: 83.2185,
      zoom: 11,
    },
    featuredTemples: ["simhachalam-varaha-narasimha-temple", "kanaka-mahalakshmi-temple"],
  },
  {
    id: "dist-anakapalli",
    code: "AKP",
    slug: "anakapalli",
    name: {
      en: "Anakapalli",
      te: "అనకాపల్లి",
    },
    stateSlug: "andhra-pradesh",
    headquarters: "Anakapalli",
    geographicalRegion: "Uttarandhra",
    rivers: ["Sarada", "Varaha"],
    culturalSummary:
      "Agricultural and jaggery trading hub known for Goddess Nookambika Ammavari temple and ancient rock-cut Buddhist and Hindu cave shrines.",
    culturalSummaryTe:
      "శ్రీ నూకాంబిక అమ్మవారి దివ్య క్షేత్రం, శారదా నదీ తీర సంస్కృతి మరియు బెల్లం వాణిజ్య కేంద్రం.",
    historicalSignificance:
      "Center of Kotauratla and Golgonda zamindari rule, home to Bojjannakonda rock-cut architectural marvels.",
    templeCount: 1,
    coordinates: {
      lat: 17.6913,
      lng: 83.0039,
      zoom: 10,
    },
    featuredTemples: ["anakapalli-nookambika-temple"],
  },
  {
    id: "dist-kakinada",
    code: "KKD",
    slug: "kakinada",
    name: {
      en: "Kakinada",
      te: "కాకినాడ",
    },
    stateSlug: "andhra-pradesh",
    headquarters: "Kakinada",
    geographicalRegion: "Coastal Andhra",
    rivers: ["Godavari", "Gouthami", "Yeleru"],
    culturalSummary:
      "Coastal district boasting the sacred Pancharama Kshetra of Draksharamam (Bhimeswara Swamy) and Sri Satyanarayana Swamy atop Ratnagiri in Annavaram.",
    culturalSummaryTe:
      "పంచారామ క్షేత్రమైన ద్రాక్షారామం మరియు అన్నవరం సత్యనారాయణ స్వామి దివ్య ధామం కొలువుదీరిన పవిత్ర భూమి.",
    historicalSignificance:
      "Draksharamam houses over 400 inscriptions from Eastern Chalukya, Kakatiya, and Chola dynasties; celebrated as Dakshina Kasi.",
    templeCount: 2,
    coordinates: {
      lat: 16.9891,
      lng: 82.2475,
      zoom: 10,
    },
    featuredTemples: ["draksharamam-bhimeswara-temple", "annavaram-satyanarayana-temple"],
  },
  {
    id: "dist-east-godavari",
    code: "EG",
    slug: "east-godavari",
    name: {
      en: "East Godavari",
      te: "తూర్పు గోదావరి",
    },
    stateSlug: "andhra-pradesh",
    headquarters: "Rajahmundry",
    geographicalRegion: "Coastal Andhra",
    rivers: ["Godavari", "Akhanda Godavari"],
    culturalSummary:
      "The cultural heartland of Telugu language and literature, situated along the majestic Godavari river with historic Kotilingeswara and Korukonda shrines.",
    culturalSummaryTe:
      "తెలుగు సంస్కృతి, సాహిత్య రాజధాని రాజమహేంద్రవరం; అఖండ గోదావరి పుష్కర ఘాట్లు మరియు కోటిలింగేశ్వర క్షేత్రం.",
    historicalSignificance:
      "Capital of Eastern Chalukya King Rajaraja Narendra, birthplace of Adikavi Nannayya's Andhra Mahabharatam in the 11th century CE.",
    templeCount: 2,
    coordinates: {
      lat: 16.8073,
      lng: 81.8537,
      zoom: 10,
    },
    featuredTemples: ["rajahmundry-kotilingeswara-temple", "korukonda-lakshmi-narasimha-temple"],
  },
  {
    id: "dist-konaseema",
    code: "KON",
    slug: "konaseema",
    name: {
      en: "Dr. B.R. Ambedkar Konaseema",
      te: "డా. బి.ఆర్. అంబేడ్కర్ కోనసీమ",
    },
    stateSlug: "andhra-pradesh",
    headquarters: "Amalapuram",
    geographicalRegion: "Coastal Andhra",
    rivers: ["Godavari", "Gowthami", "Vasishta", "Vainateya"],
    culturalSummary:
      "The verdant delta of Godavari tributaries, famous for the Swayambhu Vighneswara temple at Ainavilli, Muramalla Veereswara Swamy, and Vedic agraharams.",
    culturalSummaryTe:
      "గోదావరి సప్త పాయల మధ్య వెలసిన పచ్చని కోనసీమ; ఐనవిల్లి సిద్ధి వినాయక క్షేత్రం మరియు వైదిక సంప్రదాయాలు.",
    historicalSignificance:
      "Flourishing center of Vedic recitation, coconut riverine trade, and medieval temple patronage by Reddi and Chola feudatories.",
    templeCount: 1,
    coordinates: {
      lat: 16.5784,
      lng: 82.0075,
      zoom: 10,
    },
    featuredTemples: ["ainavilli-siddhi-vinayaka-temple"],
  },
  {
    id: "dist-eluru",
    code: "ELR",
    slug: "eluru",
    name: {
      en: "Eluru",
      te: "ఏలూరు",
    },
    stateSlug: "andhra-pradesh",
    headquarters: "Eluru",
    geographicalRegion: "Coastal Andhra",
    rivers: ["Tammileru", "Yerrakalva", "Budameru"],
    culturalSummary:
      "Historic transitional territory between coastal and upland Andhra, housing the sacred hill shrine of Sri Venkateswara Swamy at Dwaraka Tirumala (Chinna Tirupati).",
    culturalSummaryTe:
      "చిన్న తిరుపతిగా ప్రసిద్ధిగాంచిన ద్వారకా తిరుమల వేంకటేశ్వర స్వామి దివ్య క్షేత్రం.",
    historicalSignificance:
      "Capital of the ancient Vengi Kingdom (Salankayanas and Vishnukundinas) from 300 to 1000 CE; rich in epigraphical and architectural heritage.",
    templeCount: 1,
    coordinates: {
      lat: 16.7107,
      lng: 81.0952,
      zoom: 10,
    },
    featuredTemples: ["dwaraka-tirumala-temple"],
  },
  {
    id: "dist-west-godavari",
    code: "WG",
    slug: "west-godavari",
    name: {
      en: "West Godavari",
      te: "పశ్చిమ గోదావరి",
    },
    stateSlug: "andhra-pradesh",
    headquarters: "Bhimavaram",
    geographicalRegion: "Coastal Andhra",
    rivers: ["Vasishta Godavari", "Gosthani"],
    culturalSummary:
      "Bustling delta district home to two celebrated Pancharama Kshetras: Somarama (Bhimavaram) and Ksheerarama (Palakollu) with soaring gopurams.",
    culturalSummaryTe:
      "సోమారామం (భీమవరం) మరియు క్షీరారామం (పాలకొల్లు) పంచారామ క్షేత్రాలకు నిలయమైన పవిత్ర గోదావరి తీరం.",
    historicalSignificance:
      "Built by Eastern Chalukya King Chalukya Bhima I in the late 9th century CE; prominent center of coastal Shaivism and classical temple architecture.",
    templeCount: 2,
    coordinates: {
      lat: 16.5784,
      lng: 81.3687,
      zoom: 10,
    },
    featuredTemples: ["bhimavaram-somarama-temple", "palakollu-ksheerarama-temple"],
  },
  {
    id: "dist-ntr",
    code: "NTR",
    slug: "ntr",
    name: {
      en: "NTR",
      te: "ఎన్టీఆర్",
    },
    stateSlug: "andhra-pradesh",
    headquarters: "Vijayawada",
    geographicalRegion: "Coastal Andhra",
    rivers: ["Krishna", "Budameru"],
    culturalSummary:
      "Major transportation crossroads and spiritual center crowned by Sri Durga Malleswara Swamy Varla Devasthanam on the Indrakeeladri hill over Krishna river.",
    culturalSummaryTe:
      "ఇంద్రకీలాద్రిపై కొలువుదీరిన శ్రీ కనకదుర్గ అమ్మవారి దివ్య ధామం; కృష్ణా తీర చారిత్రక విజయవాడ.",
    historicalSignificance:
      "Associated with Arjuna receiving the Pashupatastra; Kakatiya, Chalukya, and Vijayanagara inscriptions line the sanctum and nearby Mogalarajapuram caves.",
    templeCount: 1,
    coordinates: {
      lat: 16.5667,
      lng: 80.6167,
      zoom: 11,
    },
    featuredTemples: ["vijayawada-kanaka-durga-temple"],
  },
  {
    id: "dist-krishna",
    code: "KRS",
    slug: "krishna",
    name: {
      en: "Krishna",
      te: "కృష్ణా",
    },
    stateSlug: "andhra-pradesh",
    headquarters: "Machilipatnam",
    geographicalRegion: "Coastal Andhra",
    rivers: ["Krishna", "Paleru"],
    culturalSummary:
      "Maritime and cultural coastal belt home to Sri Subramanyeswara Swamy at Mopidevi and the ancient Andhra Mahavishnu temple at Srikakulam village.",
    culturalSummaryTe:
      "మోపిదేవి సుబ్రహ్మణ్యేశ్వర స్వామి ఆలయం మరియు శ్రీకాకుళం ఆంధ్ర మహావిష్ణువు పుణ్యక్షేత్రం వెలసిన చారిత్రక తీరం.",
    historicalSignificance:
      "Andhra Mahavishnu temple inspired Sri Krishnadevaraya to compose the Telugu epic Amuktamalyada in 1509 CE.",
    templeCount: 2,
    coordinates: {
      lat: 16.1167,
      lng: 81.0333,
      zoom: 10,
    },
    featuredTemples: ["mopidevi-subramanyeswara-temple", "srikakulam-andhra-mahavishnu-temple"],
  },
  {
    id: "dist-palnadu",
    code: "PLR",
    slug: "palnadu",
    name: {
      en: "Palnadu",
      te: "పల్నాడు",
    },
    stateSlug: "andhra-pradesh",
    headquarters: "Narasaraopet",
    geographicalRegion: "Coastal Andhra",
    rivers: ["Krishna", "Naguleru", "Chandra Vanka"],
    culturalSummary:
      "The historic 'Land of Heroes', home to the sacred hill shrine of Sri Trikoteswara Swamy at Kotappakonda celebrated with massive illuminated Prabhalu during Maha Shivaratri.",
    culturalSummaryTe:
      "కోటప్పకొండ త్రికోటేశ్వర స్వామి దేవస్థానం మరియు చారిత్రక పల్నాటి వీర సంస్కృతి.",
    historicalSignificance:
      "Setting of the 12th-century Battle of Palnadu recorded in Srinatha's ballads; prominent Buddhist-Hindu heritage along the Krishna basin.",
    templeCount: 1,
    coordinates: {
      lat: 16.35,
      lng: 79.9333,
      zoom: 10,
    },
    featuredTemples: ["kotappakonda-trikoteswara-temple"],
  },
  {
    id: "dist-guntur",
    code: "GNT",
    slug: "guntur",
    name: {
      en: "Guntur",
      te: "గుంటూరు",
    },
    stateSlug: "andhra-pradesh",
    headquarters: "Guntur",
    geographicalRegion: "Coastal Andhra",
    rivers: ["Krishna"],
    culturalSummary:
      "Historic heart of Coastal Andhra, featuring the sacred Panakala Lakshmi Narasimha Swamy atop Mangalagiri hill and rare four-faced Brahma shrine at Chebrolu.",
    culturalSummaryTe:
      "మంగళగిరి పానకాల లక్ష్మీనరసింహస్వామి దివ్య క్షేత్రం మరియు చేబ్రోలు చారిత్రక ఆలయాల నిలయం.",
    historicalSignificance:
      "Mangalagiri preserves inscriptions from 1515 CE by Krishnadevaraya; ancient regional capital under Ikshvakus, Vishnukundinas, and Kakatiyas.",
    templeCount: 2,
    coordinates: {
      lat: 16.3007,
      lng: 80.4639,
      zoom: 10,
    },
    featuredTemples: ["mangalagiri-panakala-narasimha-temple", "chebrolu-chaturmukha-brahma-temple"],
  },
  {
    id: "dist-bapatla",
    code: "BPT",
    slug: "bapatla",
    name: {
      en: "Bapatla",
      te: "బాపట్ల",
    },
    stateSlug: "andhra-pradesh",
    headquarters: "Bapatla",
    geographicalRegion: "Coastal Andhra",
    rivers: ["Krishna", "Romperu"],
    culturalSummary:
      "Coastal district famous for Sri Bhavanarayana Swamy temple at Bapatla (Bhavapuri) and the coastal Pancharama Kshetra of Amararama (Amaravati).",
    culturalSummaryTe:
      "భావపురి శ్రీ భావనారాయణ స్వామి ఆలయం మరియు అమరావతి అమరలింగేశ్వర స్వామి పంచారామ దివ్య క్షేత్రం.",
    historicalSignificance:
      "Amaravati was the grand capital of the Satavahanas (Dhanyakataka) and home to Amareswara Swamy, founded in the 2nd century BCE to 11th century CE.",
    templeCount: 2,
    coordinates: {
      lat: 15.9044,
      lng: 80.4676,
      zoom: 10,
    },
    featuredTemples: ["amaravati-amareswara-temple", "bapatla-bhavanarayana-temple"],
  },
  {
    id: "dist-prakasam",
    code: "PKM",
    slug: "prakasam",
    name: {
      en: "Prakasam",
      te: "ప్రకాశం",
    },
    stateSlug: "andhra-pradesh",
    headquarters: "Ongole",
    geographicalRegion: "Coastal Andhra",
    rivers: ["Gundlakamma", "Musi", "Paleru", "Manneru"],
    culturalSummary:
      "Sprawling district stretching from the Bay of Bengal to the Nallamala forests, renowned for Sri Prasanna Chennakesava Swamy at Markapur and Singarakonda.",
    culturalSummaryTe:
      "మార్కాపురం ప్రసన్న చెన్నకేశవ స్వామి ఆలయం మరియు గుండ్లకమ్మ నదీ తీర పుణ్యక్షేత్రాలు.",
    historicalSignificance:
      "Key corridor connecting Rayalaseema to Coastal Andhra under Kakatiya and Vijayanagara patronage with extensive pillar inscriptions.",
    templeCount: 1,
    coordinates: {
      lat: 15.5,
      lng: 79.5,
      zoom: 9,
    },
    featuredTemples: ["markapur-chennakesava-temple"],
  },
  {
    id: "dist-nellore",
    code: "NLR",
    slug: "nellore",
    name: {
      en: "Sri Potti Sriramulu Nellore",
      te: "శ్రీ పొట్టి శ్రీరాములు నెల్లూరు",
    },
    stateSlug: "andhra-pradesh",
    headquarters: "Nellore",
    geographicalRegion: "Coastal Andhra",
    rivers: ["Penna", "Swarnamukhi", "Kandaleru"],
    culturalSummary:
      "Southern coastal district home to the monumental Sri Ranganatha Swamy temple on the banks of Penna river, Vedagiri Lakshmi Narasimha, and Jonnawada Kamakshi shrine.",
    culturalSummaryTe:
      "పెన్నా నదీ తీరాన వెలసిన శ్రీ తల్పగిరి రంగనాథస్వామి క్షేత్రం మరియు జొన్నవాడ కామాక్షితాయి పుణ్యధామం.",
    historicalSignificance:
      "Capital of the Telugu Chodas of Nellore; site where poet Tikkana Somayaji composed the major portion of the Telugu Mahabharatam in the 13th century.",
    templeCount: 2,
    coordinates: {
      lat: 14.4426,
      lng: 79.9865,
      zoom: 10,
    },
    featuredTemples: ["nellore-talpagiri-ranganatha-temple", "jonnawada-mallikarjuna-kamakshi-temple"],
  },
  {
    id: "dist-kurnool",
    code: "KNL",
    slug: "kurnool",
    name: {
      en: "Kurnool",
      te: "కర్నూలు",
    },
    stateSlug: "andhra-pradesh",
    headquarters: "Kurnool",
    geographicalRegion: "Rayalaseema",
    rivers: ["Tungabhadra", "Hundri", "Krishna"],
    culturalSummary:
      "Gateway to Rayalaseema and historic Brindavan of Sri Guru Raghavendra Swamy at Mantralayam along the holy Tungabhadra River.",
    culturalSummaryTe:
      "తుంగభద్ర నదీ తీరాన వెలసిన శ్రీ రాఘవేంద్ర స్వామి బృందావనం (మంత్రాలయం) మరియు అలంపూర్ సమీప సంగమ క్షేత్రాలు.",
    historicalSignificance:
      "First capital of Andhra State (1953-1956); seat of the Konda Reddy Buruju fort and rich in Vijayanagara and Western Chalukya inscriptions.",
    templeCount: 2,
    coordinates: {
      lat: 15.8222,
      lng: 78.035,
      zoom: 10,
    },
    featuredTemples: ["mantralayam-raghavendra-swamy-mutt", "kurnool-ranganayaka-temple"],
  },
  {
    id: "dist-nandyal",
    code: "NDL",
    slug: "nandyal",
    name: {
      en: "Nandyal",
      te: "నంద్యాల",
    },
    stateSlug: "andhra-pradesh",
    headquarters: "Nandyal",
    geographicalRegion: "Rayalaseema",
    rivers: ["Kundu", "Krishna", "Bhavanasi"],
    culturalSummary:
      "Sacred epicentre of Andhra Shaivism and Vaishnavism, housing Srisailam (Jyotirlinga & Shakti Peetha), Ahobilam (9 Narasimha shrines), and the 9 Nandi temples (Mahanandi).",
    culturalSummaryTe:
      "ద్వాదశ జ్యోతిర్లింగ, అష్టాదశ శక్తిపీఠమైన శ్రీశైల మల్లికార్జున క్షేత్రం, నవ నారసింహ ధామం అహోబిలం మరియు మహానంది నిలయం.",
    historicalSignificance:
      "Srisailam praised in Puranas, Mahabharata, and Tevaram hymns; patronage from Satavahanas, Ikshvakus, Kakatiyas, and Sri Krishnadevaraya.",
    templeCount: 3,
    coordinates: {
      lat: 15.4875,
      lng: 78.48,
      zoom: 10,
    },
    featuredTemples: ["srisailam-mallikarjuna-temple", "ahobilam-nava-narasimha-temple", "mahanandi-temple"],
  },
  {
    id: "dist-anantapur",
    code: "ATP",
    slug: "anantapur",
    name: {
      en: "Anantapuramu",
      te: "అనంతపురం",
    },
    stateSlug: "andhra-pradesh",
    headquarters: "Anantapur",
    geographicalRegion: "Rayalaseema",
    rivers: ["Penna", "Chitravathi", "Hagari"],
    culturalSummary:
      "Plateau district showcasing exceptional Vijayanagara stone architecture at Lepakshi Veerabhadra temple and ancient fortresses at Gooty and Tadipatri.",
    culturalSummaryTe:
      "శిల్పకళా అద్భుతం లేపాక్షి వీరభద్రస్వామి ఆలయం, వేలాడే స్తంభం మరియు తాడిపత్రి బుగ్గ రామలింగేశ్వర క్షేత్రం.",
    historicalSignificance:
      "16th-century architectural masterpieces built by Virupanna and Viranna under Vijayanagara Emperor Achyuta Deva Raya (1530-1540 CE).",
    templeCount: 2,
    coordinates: {
      lat: 14.6819,
      lng: 77.6,
      zoom: 10,
    },
    featuredTemples: ["lepakshi-veerabhadra-temple", "tadipatri-bugga-ramalingeswara-temple"],
  },
  {
    id: "dist-sri-sathya-sai",
    code: "SSN",
    slug: "sri-sathya-sai",
    name: {
      en: "Sri Sathya Sai",
      te: "శ్రీ సత్యసాయి",
    },
    stateSlug: "andhra-pradesh",
    headquarters: "Puttaparthi",
    geographicalRegion: "Rayalaseema",
    rivers: ["Chitravathi", "Penna", "Kushavathi"],
    culturalSummary:
      "World-famous spiritual destination anchored by Prasanthi Nilayam in Puttaparthi and sacred Kadiri Lakshmi Narasimha Swamy temple with a Swayambhu sweaty idol.",
    culturalSummaryTe:
      "ప్రపంచ ఆధ్యాత్మిక కేంద్రం పుట్టపర్తి ప్రశాంతి నిలయం మరియు కదిరి లక్ష్మీనరసింహస్వామి పుణ్యక్షేత్రం.",
    historicalSignificance:
      "Kadiri temple dates to the Western Ganga and Vijayanagara eras with 14th-century inscriptions celebrating devotion of king Bukka I.",
    templeCount: 1,
    coordinates: {
      lat: 14.05,
      lng: 77.75,
      zoom: 10,
    },
    featuredTemples: ["kadiri-lakshmi-narasimha-temple"],
  },
  {
    id: "dist-ysr-kadapa",
    code: "YSR",
    slug: "ysr-kadapa",
    name: {
      en: "YSR Kadapa",
      te: "వైఎస్ఆర్ కడప",
    },
    stateSlug: "andhra-pradesh",
    headquarters: "Kadapa",
    geographicalRegion: "Rayalaseema",
    rivers: ["Penna", "Papagni", "Kundu", "Cheyyeru"],
    culturalSummary:
      "Historic 'Threshold' (Gadapa) to Tirumala, celebrated for Vontimitta Kodandarama Swamy temple and Gandikota gorge fortress temples.",
    culturalSummaryTe:
      "ఏకశిలా నగరం ఒంటిమిట్ట కోదండరామస్వామి ఆలయం మరియు చారిత్రక గండికోట మాధవరాయ క్షేత్రం.",
    historicalSignificance:
      "Vontimitta is famed for saint-poet Tallapaka Annamacharya and Bammera Pothana composing the Andhra Maha Bhagavatam here; built by Cholas and Vijayanagara kings.",
    templeCount: 2,
    coordinates: {
      lat: 14.4674,
      lng: 78.8242,
      zoom: 10,
    },
    featuredTemples: ["vontimitta-kodandarama-temple", "gandikota-madhavaraya-temple"],
  },
  {
    id: "dist-annamayya",
    code: "ANN",
    slug: "annamayya",
    name: {
      en: "Annamayya",
      te: "అన్నమయ్య",
    },
    stateSlug: "andhra-pradesh",
    headquarters: "Rayachoti",
    geographicalRegion: "Rayalaseema",
    rivers: ["Bahuda", "Mandavya", "Cheyyeru"],
    culturalSummary:
      "Named after the sublime 15th-century Pada-kavita Pitamaha saint-composer Tallapaka Annamacharya, home to Sri Veerabhadra Swamy at Rayachoti and Tallapaka shrines.",
    culturalSummaryTe:
      "పదకవితా పితామహుడు తాళ్లపాక అన్నమాచార్యుల జన్మస్థలం మరియు రాయచోటి వీరభద్రస్వామి క్షేత్రం.",
    historicalSignificance:
      "Rich in medieval epigraphs of the Cholas, Reddis, and Vijayanagara emperors who patronized Telugu sankirtana poetry.",
    templeCount: 1,
    coordinates: {
      lat: 13.975,
      lng: 78.75,
      zoom: 10,
    },
    featuredTemples: ["rayachoti-veerabhadra-temple"],
  },
  {
    id: "dist-chittoor",
    code: "CTR",
    slug: "chittoor",
    name: {
      en: "Chittoor",
      te: "చిత్తూరు",
    },
    stateSlug: "andhra-pradesh",
    headquarters: "Chittoor",
    geographicalRegion: "Rayalaseema",
    rivers: ["Neeva", "Kaundinya", "Palar"],
    culturalSummary:
      "Southern border district renowned for Sri Varasiddhi Vinayaka temple at Kanipakam with a growing Swayambhu idol situated in a perennial well.",
    culturalSummaryTe:
      "స్వయంభూ కాణిపాకం వరసిద్ధి వినాయక దివ్య క్షేత్రం మరియు కౌండిన్య నదీ పరీవాహక ప్రాంతం.",
    historicalSignificance:
      "Constructed during the reign of Kulottunga Chola I in the early 11th century CE and expanded under the Vijayanagara Empire.",
    templeCount: 1,
    coordinates: {
      lat: 13.2171,
      lng: 79.0373,
      zoom: 10,
    },
    featuredTemples: ["kanipakam-varasiddhi-vinayaka-temple"],
  },
  {
    id: "dist-tirupati",
    code: "TPT",
    slug: "tirupati",
    name: {
      en: "Tirupati",
      te: "తిరుపతి",
    },
    stateSlug: "andhra-pradesh",
    headquarters: "Tirupati",
    geographicalRegion: "Rayalaseema",
    rivers: ["Swarnamukhi", "Kalyani", "Rallakalva"],
    culturalSummary:
      "The preeminent sacred pilgrimage hub of Bharat, crowned by Lord Venkateswara atop the Seshachalam hills (Tirumala), Sri Kalahasteeswara (Vayu Linga), and Goddess Padmavathi at Tiruchanur.",
    culturalSummaryTe:
      "కలియుగ వైకుంఠం తిరుమల శ్రీ వేంకటేశ్వర స్వామి, శ్రీకాళహస్తి వాయు లింగేశ్వర మరియు తిరుచానూరు పద్మావతి అమ్మవారి దివ్య ధామం.",
    historicalSignificance:
      "Unrivaled continuity of recorded epigraphy spanning Pallava Queen Samavai (966 CE), Cholas, Pandyas, Yadavarayas, and Krishnadevaraya.",
    templeCount: 3,
    coordinates: {
      lat: 13.6288,
      lng: 79.42,
      zoom: 11,
    },
    featuredTemples: ["tirumala-venkateswara-temple", "srikalahasti-kalahasteeswara-temple", "tiruchanur-padmavathi-temple"],
  },
];

export const DISTRICTS = DISTRICTS_DATA;
export default DISTRICTS_DATA;
