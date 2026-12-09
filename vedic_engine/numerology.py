"""Vedic, Chaldean & Pythagorean Numerology analysis and remedies."""
from __future__ import annotations

from datetime import datetime

CHALDEAN_MAP: dict[str, int] = {
    "A": 1, "I": 1, "J": 1, "Q": 1, "Y": 1,
    "B": 2, "K": 2, "R": 2,
    "C": 3, "G": 3, "L": 3, "S": 3,
    "D": 4, "M": 4, "T": 4,
    "E": 5, "H": 5, "N": 5, "X": 5,
    "U": 6, "V": 6, "W": 6,
    "O": 7, "Z": 7,
    "F": 8, "P": 8,
}

PYTHAGOREAN_MAP: dict[str, int] = {
    "A": 1, "J": 1, "S": 1,
    "B": 2, "K": 2, "T": 2,
    "C": 3, "L": 3, "U": 3,
    "D": 4, "M": 4, "V": 4,
    "E": 5, "N": 5, "W": 5,
    "F": 6, "O": 6, "X": 6,
    "G": 7, "P": 7, "Y": 7,
    "H": 8, "Q": 8, "Z": 8,
    "I": 9, "R": 9,
}

NUMBER_PROFILES: dict[int, dict] = {
    1: {
        "planet": "Sun",
        "friendly": [1, 2, 3, 5, 9],
        "neutral": [4, 7],
        "enemy": [6, 8],
        "lucky_dates": [1, 10, 19, 28],
        "en": {
            "days": "Sunday, Monday, Thursday",
            "colors": "Gold, Yellow, Copper, Warm Orange",
            "gem": "Ruby (Manik)",
            "metal": "Gold or Copper",
            "direction": "East",
            "deity": "Lord Surya (Sun)",
            "mantra": "Om Hram Hreem Hroum Sah Suryaya Namah (108 times)",
            "radical_summary": "Ruled by the Sun, Mulank 1 grants natural leadership, independence, original thinking, and strong willpower.",
            "radical_points": [
                "You prefer carving your own path rather than following crowd routines.",
                "Honesty, dignity, and quick decision-making define your core temperament.",
                "Watch out for impatience or stiffness when others move slower than you.",
            ],
            "destiny_summary": "Bhagyank 1 directs your life journey toward self-reliance, authority, innovation, and public recognition.",
            "destiny_points": [
                "Success comes brightest when you take initiative and shoulder primary responsibility.",
                "Opportunities grow through administrative command, entrepreneurship, or pioneering roles.",
            ],
            "places": "Sunny, airy East-facing homes; elevated areas, administrative capitals, government hubs, or bright open offices.",
            "times": "Sunday mornings (sunrise hour), peak months March–April & July–August, and dates 1, 10, 19, 28 of any month.",
            "health": "Look after heart health, blood pressure, eyesight, heat balance, and stress management; take morning sunlight.",
            "career": "Leadership, government service, management, politics, architecture, medicine, business ownership, independent consulting.",
            "fast": "Sunday fast (eat one simple salt-free meal with wheat or jaggery before sunset).",
            "remedies": [
                "Offer fresh water in a copper vessel to the rising Sun daily.",
                "Donate wheat, jaggery, or copper on Sundays to those in need.",
                "Maintain respect toward father figures and begin key tasks with a sip of water.",
            ],
        },
        "hi": {
            "days": "रविवार, सोमवार, गुरुवार",
            "colors": "सुनहरा, पीला, तांबई, हल्का नारंगी",
            "gem": "माणिक्य (रूबी)",
            "metal": "स्वर्ण या तांबा",
            "direction": "पूर्व दिशा",
            "deity": "भगवान सूर्यदेव",
            "mantra": "ॐ ह्रां ह्रीं ह्रौं सः सूर्याय नमः (108 जप)",
            "radical_summary": "सूर्य द्वारा शासित मूलांक 1 आपको स्वाभाविक नेतृत्व क्षमता, स्वतंत्रता, मौलिक विचार और दृढ़ इच्छाशक्ति प्रदान करता है।",
            "radical_points": [
                "आप भीड़ का अनुसरण करने के बजाय अपना मार्ग स्वयं बनाना पसंद करते हैं।",
                "ईमानदारी, आत्मसम्मान और त्वरित निर्णय क्षमता आपकी प्रमुख शक्तियाँ हैं।",
                "अधीरता या हठ से बचें तथा सहयोगियों के विचारों को भी स्थान दें।",
            ],
            "destiny_summary": "भाग्यांक 1 जीवन की दिशा को आत्मनिर्भरता, अधिकार, नवाचार और सामाजिक प्रतिष्ठा की ओर ले जाता है।",
            "destiny_points": [
                "जब आप स्वयं पहल और नेतृत्व की जिम्मेदारी उठाते हैं, तब सफलता शीघ्र मिलती है।",
                "प्रशासन, स्वतंत्र व्यवसाय या मार्गदर्शक भूमिकाओं में विशेष उन्नति होती है।",
            ],
            "places": "पूर्वमुखी, हवादार और धूपयुक्त स्थान; ऊँचे भूभाग, प्रशासनिक केंद्र या खुले व उज्ज्वल कार्यस्थल।",
            "times": "रविवार प्रातः (सूर्योदय के समय), मार्च–अप्रैल और जुलाई–अगस्त के महीने, तथा किसी भी माह की 1, 10, 19, 28 तिथियाँ।",
            "health": "हृदय, नेत्र, रक्तचाप, पित्त/गर्मी और मानसिक तनाव का ध्यान रखें; प्रातःकालीन धूप और नियमित योग लाभदायक हैं।",
            "career": "प्रशासनिक सेवा, प्रबंधन, व्यवसाय स्वामित्व, चिकित्सा, राजनीति, वास्तुकला और स्वतंत्र परामर्श।",
            "fast": "रविवार का व्रत (सूर्यास्त से पूर्व गेहूं या गुड़ से बना सात्विक बिना नमक का एक समय भोजन)।",
            "remedies": [
                "प्रतिदिन तांबे के लोटे से उगते सूर्य को जल अर्पित करें।",
                "रविवार को गेहूं, गुड़ या तांबे का दान करें।",
                "पिता एवं बड़ों का सम्मान करें और शुभ कार्य से पूर्व जल ग्रहण करें।",
            ],
        },
    },
    2: {
        "planet": "Moon",
        "friendly": [1, 2, 3, 5],
        "neutral": [4, 7, 8, 9],
        "enemy": [6],
        "lucky_dates": [2, 11, 20, 29],
        "en": {
            "days": "Monday, Friday, Sunday",
            "colors": "White, Cream, Pale Green, Silver",
            "gem": "Pearl (Moti)",
            "metal": "Silver",
            "direction": "North-West",
            "deity": "Lord Shiva",
            "mantra": "Om Shram Shreem Shroum Sah Chandramase Namah (108 times)",
            "radical_summary": "Ruled by the Moon, Mulank 2 brings emotional sensitivity, artistic grace, diplomacy, and deep intuition.",
            "radical_points": [
                "You excel at building harmony, understanding others, and nurturing creative ideas.",
                "Gentleness and imagination draw people toward your calm presence.",
                "Guard against overthinking, mood swings, or second-guessing your decisions.",
            ],
            "destiny_summary": "Bhagyank 2 shapes a life of cooperation, diplomacy, healing, public connection, and quiet adaptability.",
            "destiny_points": [
                "Partnerships and collaborative teams amplify your achievements.",
                "Emotional steadiness turns your refined taste and empathy into lasting prosperity.",
            ],
            "places": "Peaceful North-West facing residences; coastal towns, lakeside places, gardens, and serene indoor spaces.",
            "times": "Monday mornings/evenings, bright half of the lunar month (Shukla Paksha), April–May & October, dates 2, 11, 20, 29.",
            "health": "Mind sleep hygiene, digestion, fluid retention, cold sensitivity, and calm breathing routines.",
            "career": "Arts, hospitality, counseling, teaching, healthcare, dairy/liquids trade, diplomacy, writing, design.",
            "fast": "Monday fast (consume fruits, milk, or light sabudana/white sattvic food).",
            "remedies": [
                "Drink water from a silver tumbler and seek blessings from mother or elders daily.",
                "Offer white rice, milk, or sugar on Mondays at a temple.",
                "Offer water to Lord Shiva on Mondays with a calm mind.",
            ],
        },
        "hi": {
            "days": "सोमवार, शुक्रवार, रविवार",
            "colors": "सफेद, क्रीम, हल्का हरा, चांदी जैसा रंग",
            "gem": "मोती (पर्ल)",
            "metal": "चांदी",
            "direction": "वायव्य (उत्तर-पश्चिम) दिशा",
            "deity": "भगवान शिव",
            "mantra": "ॐ श्रां श्रीं श्रौं सः चन्द्रमसे नमः (108 जप)",
            "radical_summary": "चंद्रमा द्वारा शासित मूलांक 2 कोमल भावनाएँ, कलात्मक संवेदनशीलता, कूटनीति और गहरा अंतर्ज्ञान देता है।",
            "radical_points": [
                "आप लोगों के बीच सामंजस्य बिठाने, भावनाओं को समझने और सृजनात्मक कार्य करने में दक्ष हैं।",
                "विनम्रता और कल्पनाशक्ति आपकी पहचान है।",
                "अत्यधिक सोच-विचार, अनिर्णय और मूड के उतार-चढ़ाव से संतुलन बनाए रखें।",
            ],
            "destiny_summary": "भाग्यांक 2 जीवन को सहयोग, जन-संपर्क, कलात्मक समृद्धि और शांतिपूर्ण अनुकूलन की दिशा देता है।",
            "destiny_points": [
                "साझेदारी और टीम के साथ कार्य करने से श्रेष्ठ परिणाम प्राप्त होते हैं।",
                "धैर्य और भावनात्मक स्थिरता से कला व सेवा के क्षेत्र में स्थायी यश मिलता है।",
            ],
            "places": "वायव्यमुखी शांत घर; नदी, झील या हरियाली के निकट स्थान, कला केंद्र व शांत वातावरण।",
            "times": "सोमवार प्रातः या संध्या, शुक्ल पक्ष, अप्रैल–मई व अक्टूबर मास, तथा किसी भी माह की 2, 11, 20, 29 तिथियाँ।",
            "health": "नींद, पाचन, कफ-सर्दी, जल संतुलन और मानसिक शांति का विशेष ध्यान रखें; प्राणायाम लाभकारी है।",
            "career": "कला, आतिथ्य, शिक्षण, परामर्श, चिकित्सा, जल/तरल व्यवसाय, लेखन, डिज़ाइन और जनसंपर्क।",
            "fast": "सोमवार का व्रत (फलाहार या दूध-सात्विक आहार ग्रहण करें)।",
            "remedies": [
                "चांदी के गिलास में जल पिएँ और माता का आशीर्वाद लें।",
                "सोमवार को चावल, दूध या मिश्री का दान करें।",
                "सोमवार को भगवान शिव का जल से अभिषेक करें।",
            ],
        },
    },
    3: {
        "planet": "Jupiter",
        "friendly": [1, 2, 3, 9],
        "neutral": [4, 7, 8],
        "enemy": [5, 6],
        "lucky_dates": [3, 12, 21, 30],
        "en": {
            "days": "Thursday, Tuesday, Friday",
            "colors": "Yellow, Saffron, Light Violet, Cream",
            "gem": "Yellow Sapphire (Pukhraj)",
            "metal": "Gold",
            "direction": "North-East",
            "deity": "Lord Vishnu / Brihaspati",
            "mantra": "Om Gram Greem Groum Sah Gurave Namah (108 times)",
            "radical_summary": "Ruled by Jupiter, Mulank 3 confers wisdom, discipline, optimism, teaching ability, and ethical ambition.",
            "radical_points": [
                "You naturally plan for the big picture and inspire trust in students, teams, and family.",
                "Justice, learning, and organized hard work bring gradual, respected growth.",
                "Avoid scattering energy across too many commitments at once.",
            ],
            "destiny_summary": "Bhagyank 3 steers destiny toward knowledge, mentorship, advisory leadership, creative expression, and prosperity through dharma.",
            "destiny_points": [
                "Success flourishes where counsel, ethics, law, education, or expansion play a role.",
                "Support from mentors and elders consistently opens key doors over time.",
            ],
            "places": "North-East facing bright homes; educational campuses, libraries, quiet cultured neighborhoods, sacred towns.",
            "times": "Thursday mornings, February–March & November–December, and dates 3, 12, 21, 30 of any month.",
            "health": "Care for liver function, sugar/dietary balance, throat health, and regular physical walks.",
            "career": "Education, law, finance/banking, management consulting, publishing, research, spirituality, government advisory.",
            "fast": "Thursday fast (yellow fruits/chana-jaggery prasad; avoid bananas as food if worshipping banana tree traditionally).",
            "remedies": [
                "Apply a saffron or turmeric tilak on your forehead before study or work.",
                "Donate yellow gram dal (chana dal), turmeric, or books on Thursdays.",
                "Honor teachers, gurus, and elders sincerely.",
            ],
        },
        "hi": {
            "days": "गुरुवार, मंगलवार, शुक्रवार",
            "colors": "पीला, केसरिया, हल्का बैंगनी, क्रीम",
            "gem": "पुखराज (येलो सफायर)",
            "metal": "स्वर्ण (सोना)",
            "direction": "ईशान (उत्तर-पूर्व) दिशा",
            "deity": "भगवान विष्णु / बृहस्पति",
            "mantra": "ॐ ग्रां ग्रीं ग्रौं सः गुरवे नमः (108 जप)",
            "radical_summary": "देवगुरु बृहस्पति द्वारा शासित मूलांक 3 ज्ञान, अनुशासन, आशावाद, मार्गदर्शन क्षमता और नैतिक महत्वाकांक्षा प्रदान करता है।",
            "radical_points": [
                "आप दूरदर्शी योजना बनाते हैं और परिवार, छात्रों व सहकर्मियों का विश्वास सहज ही अर्जित करते हैं।",
                "न्याय, अध्ययन और सुव्यवस्थित परिश्रम से स्थायी प्रगति मिलती है।",
                "एक साथ कई काम हाथ में लेकर ऊर्जा बिखेरने से बचें।",
            ],
            "destiny_summary": "भाग्यांक 3 जीवन को विद्या, परामर्श, न्याय, रचनात्मक विस्तार और धर्मसम्मत समृद्धि की ओर अग्रसर करता है।",
            "destiny_points": [
                "शिक्षा, विधि, वित्त या मार्गदर्शन से जुड़े क्षेत्रों में उल्लेखनीय सफलता मिलती है।",
                "गुरुजनों और वरिष्ठों का आशीर्वाद समय-समय पर उन्नति के द्वार खोलता है।",
            ],
            "places": "ईशानमुखी स्वच्छ व शांत घर; शिक्षण संस्थान, पुस्तकालय, सांस्कृतिक क्षेत्र और तीर्थ नगर।",
            "times": "गुरुवार प्रातःकाल, फरवरी–मार्च व नवंबर–दिसंबर के महीने, तथा किसी भी माह की 3, 12, 21, 30 तिथियाँ।",
            "health": "यकृत (लिवर), पाचन, गले और मधुमेह/मीठे के संतुलन पर ध्यान दें; नियमित पैदल चलना श्रेष्ठ है।",
            "career": "शिक्षण, कानून/न्याय, बैंकिंग व वित्त, प्रबंधन परामर्श, प्रकाशन, शोध, आध्यात्म व प्रशासन।",
            "fast": "गुरुवार का व्रत (पीले फल या बेसन/चने से बना सात्विक आहार)।",
            "remedies": [
                "माथे पर केसर या हल्दी का तिलक लगाकर दिन की शुरुआत करें।",
                "गुरुवार को चने की दाल, हल्दी, पीले फल या पुस्तकों का दान करें।",
                "शिक्षकों, गुरुओं और बुजुर्गों का आदर व सेवा करें।",
            ],
        },
    },
    4: {
        "planet": "Rahu",
        "friendly": [1, 5, 6, 7],
        "neutral": [2, 3],
        "enemy": [4, 8, 9],
        "lucky_dates": [4, 13, 22, 31],
        "en": {
            "days": "Saturday, Sunday, Wednesday",
            "colors": "Electric Blue, Grey, Khaki, Light Brown",
            "gem": "Hessonite (Gomed) — only after chart review",
            "metal": "Silver or Ashtadhatu",
            "direction": "South-West",
            "deity": "Lord Ganesha / Maa Durga",
            "mantra": "Om Bhram Bhreem Bhroum Sah Rahave Namah (108 times)",
            "radical_summary": "Ruled by Rahu, Mulank 4 gives unconventional brilliance, practical engineering skill, tenacity, and sudden insights.",
            "radical_points": [
                "You spot flaws others miss and build reliable, non-traditional systems.",
                "Persistence carries you past sudden changes and initial resistance.",
                "Stay grounded in calm routine and communicate gently when debating.",
            ],
            "destiny_summary": "Bhagyank 4 channels life toward technology, research, reform, structural building, and breakthroughs after patient effort.",
            "destiny_points": [
                "Consistent step-by-step planning turns erratic luck into rock-solid achievement.",
                "Global contacts, digital tools, and technical expertise often accelerate growth.",
            ],
            "places": "Orderly, clutter-free modern spaces; tech hubs, industrial centers, engineering campuses, or foreign trade cities.",
            "times": "Wednesday/Saturday afternoons, January–February & August, and dates 4, 13, 22, 31.",
            "health": "Watch irregular sleep, nervous fatigue, digestion under stress, and sudden seasonal allergies.",
            "career": "Engineering, software/AI, architecture, research, analytics, logistics, law, auditing, media-tech.",
            "fast": "Saturday or Ganesh Chaturthi light fast for mental clarity.",
            "remedies": [
                "Offer durva grass to Lord Ganesha or feed stray dogs/birds cleanly.",
                "Keep your workspace and shoes neatly organized; avoid accumulating clutter.",
                "Chant Ganesh Atharvashirsha or Hanuman Chalisa for steady focus.",
            ],
        },
        "hi": {
            "days": "शनिवार, रविवार, बुधवार",
            "colors": "नीला, स्लेटी (ग्रे), खाकी, हल्का भूरा",
            "gem": "गोमेद (केवल कुंडली परामर्श के बाद)",
            "metal": "चांदी या अष्टधातु",
            "direction": "नैऋत्य (दक्षिण-पश्चिम) दिशा",
            "deity": "भगवान गणेश / माँ दुर्गा",
            "mantra": "ॐ भ्रां भ्रीं भ्रौं सः राहवे नमः (108 जप)",
            "radical_summary": "राहु द्वारा शासित मूलांक 4 लीक से हटकर सोच, व्यावहारिक तकनीकी दक्षता, दृढ़ता और सूक्ष्म विश्लेषण क्षमता देता है।",
            "radical_points": [
                "आप उन बारीकियों और कमियों को तुरंत पकड़ लेते हैं जो दूसरों से छूट जाती हैं।",
                "अचानक बदलावों के बीच भी धैर्य और परिश्रम आपको मजबूत बनाए रखते हैं।",
                "नियमित दिनचर्या अपनाएँ और बहस में वाणी को संयमित रखें।",
            ],
            "destiny_summary": "भाग्यांक 4 जीवन को तकनीक, शोध, संरचनात्मक निर्माण और धैर्यपूर्ण प्रयास के बाद बड़ी सफलता की ओर ले जाता है।",
            "destiny_points": [
                "क्रमबद्ध योजना बनाने से आकस्मिक उतार-चढ़ाव स्थायी प्रगति में बदल जाते हैं।",
                "तकनीकी कौशल, डिजिटल माध्यम और दूर-देश के संपर्क उन्नति में सहायक होते हैं।",
            ],
            "places": "स्वच्छ व सुव्यवस्थित आधुनिक कार्यस्थल; तकनीकी केंद्र, औद्योगिक/इंजीनियरिंग नगर या वाणिज्यिक केंद्र।",
            "times": "बुधवार व शनिवार दोपहर, जनवरी–फरवरी व अगस्त मास, तथा किसी भी माह की 4, 13, 22, 31 तिथियाँ।",
            "health": "अनिद्रा, तनावजनित थकान, पाचन अनियमितता और मौसमी एलर्जी से सावधान रहें; समय पर भोजन व विश्राम करें।",
            "career": "इंजीनियरिंग, सॉफ्टवेयर/तकनीक, वास्तुकला, शोध, विश्लेषण, लॉजिस्टिक्स, ऑडिट और मीडिया-तकनीक।",
            "fast": "शनिवार या संकष्टी चतुर्थी को सात्विक व्रत रखें।",
            "remedies": [
                "भगवान गणेश को दूर्वा अर्पित करें और पक्षियों या श्वान को भोजन दें।",
                "अपने कार्यस्थल व जूते-चप्पल व्यवस्थित रखें; अनावश्यक कबाड़ न जमा करें।",
                "एकाग्रता और शांति के लिए गणेश स्तोत्र या दुर्गा चालीसा का पाठ करें।",
            ],
        },
    },
    5: {
        "planet": "Mercury",
        "friendly": [1, 2, 5, 6],
        "neutral": [3, 4, 7, 8, 9],
        "enemy": [],
        "lucky_dates": [5, 14, 23],
        "en": {
            "days": "Wednesday, Friday, Saturday",
            "colors": "Green, Turquoise, White, Light Grey",
            "gem": "Emerald (Panna)",
            "metal": "Gold, Silver, or Brass",
            "direction": "North",
            "deity": "Lord Vishnu / Ganesha",
            "mantra": "Om Bram Breem Broum Sah Budhaya Namah (108 times)",
            "radical_summary": "Ruled by Mercury, Mulank 5 grants sharp intellect, quick wit, versatility, persuasive communication, and business acumen.",
            "radical_points": [
                "You adapt swiftly to new people, markets, technologies, and travel.",
                "Youthful curiosity keeps you learning and thriving through change.",
                "Focus on finishing one project deeply before jumping to the next idea.",
            ],
            "destiny_summary": "Bhagyank 5 leads to dynamic freedom, trade, travel, media, writing, and multi-skilled resourcefulness.",
            "destiny_points": [
                "Income and influence expand through networking, negotiation, and smart mobility.",
                "Clear contracts and disciplined follow-through multiply your gains.",
            ],
            "places": "North-facing ventilated spaces; bustling commercial hubs, markets, transport/media centers, scenic travel hubs.",
            "times": "Wednesday mornings, May–June & September, and dates 5, 14, 23 of any month.",
            "health": "Protect nervous calm, skin, respiratory clarity, and avoid skipping meals during busy schedules.",
            "career": "Business, trading, finance, marketing, journalism, software, teaching, travel, public speaking.",
            "fast": "Wednesday fast (moong-based sattvic meal or green fruits).",
            "remedies": [
                "Feed green fodder or spinach to cows and donate whole green moong on Wednesdays.",
                "Keep small green plants indoors on the North side and speak truthfully.",
                "Recite Vishnu Sahasranama or Ganesh mantra before key negotiations.",
            ],
        },
        "hi": {
            "days": "बुधवार, शुक्रवार, शनिवार",
            "colors": "हरा, फिरोज़ी, सफेद, हल्का स्लेटी",
            "gem": "पन्ना (एमराल्ड)",
            "metal": "स्वर्ण, चांदी या पीतल",
            "direction": "उत्तर दिशा",
            "deity": "भगवान विष्णु / श्री गणेश",
            "mantra": "ॐ ब्रां ब्रीं ब्रौं सः बुधाय नमः (108 जप)",
            "radical_summary": "बुध द्वारा शासित मूलांक 5 तीक्ष्ण बुद्धि, वाक्पटुता, बहुमुखी प्रतिभा, अनुकूलनशीलता और व्यापारिक सूझबूझ देता है।",
            "radical_points": [
                "आप नए लोगों, बाज़ार और परिस्थितियों के साथ अत्यंत शीघ्र सामंजस्य बना लेते हैं।",
                "जिज्ञासु स्वभाव आपको निरंतर कुछ नया सीखने और आगे बढ़ने की प्रेरणा देता है।",
                "अगले विचार पर जाने से पहले वर्तमान कार्य को पूर्ण करने की आदत डालें।",
            ],
            "destiny_summary": "भाग्यांक 5 जीवन को व्यापार, यात्रा, संवाद, लेखन और बहु-कौशल आधारित स्वतंत्रता की ओर ले जाता है।",
            "destiny_points": [
                "संपर्क-जाल, मोलभाव और बौद्धिक दक्षता से आय व प्रतिष्ठा निरंतर बढ़ती है।",
                "स्पष्ट योजना और निरंतरता से बड़े व्यावसायिक लाभ मिलते हैं।",
            ],
            "places": "उत्तरमुखी हवादार आवास; व्यापारिक केंद्र, संवाद/मीडिया नगर या हरे-भरे चहल-पहल वाले क्षेत्र।",
            "times": "बुधवार प्रातःकाल, मई–जून व सितंबर के महीने, तथा किसी भी माह की 5, 14, 23 तिथियाँ।",
            "health": "तंत्रिका तनाव, त्वचा, श्वसन स्वास्थ्य का ध्यान रखें; व्यस्तता में भोजन समय पर करें।",
            "career": "व्यापार, विपणन (मार्केटिंग), वित्त, पत्रकारिता, सॉफ्टवेयर, शिक्षण, पर्यटन व वक्तृत्व।",
            "fast": "बुधवार का व्रत (हरी मूंग से बना भोजन या फलाहार)।",
            "remedies": [
                "बुधवार को गाय को हरा चारा/पालक खिलाएँ और साबुत हरी मूंग का दान करें।",
                "घर की उत्तर दिशा में हरे पौधे रखें और वचनबद्ध रहें।",
                "विष्णु सहस्रनाम या गणेश मंत्र का पाठ करें।",
            ],
        },
    },
    6: {
        "planet": "Venus",
        "friendly": [4, 5, 6, 8],
        "neutral": [7, 9],
        "enemy": [1, 2, 3],
        "lucky_dates": [6, 15, 24],
        "en": {
            "days": "Friday, Wednesday, Saturday",
            "colors": "Pure White, Sky Blue, Rose Pink, Pastel Cream",
            "gem": "Diamond or White Zircon / Opal",
            "metal": "Silver or Platinum/White Gold",
            "direction": "South-East",
            "deity": "Goddess Lakshmi / Devi",
            "mantra": "Om Dram Dreem Droum Sah Shukraya Namah (108 times)",
            "radical_summary": "Ruled by Venus, Mulank 6 bestows charm, artistic refinement, hospitality, domestic warmth, and appreciation for beauty.",
            "radical_points": [
                "You naturally create comfort, grace, and harmony in family and social circles.",
                "Refined taste and persuasive kindness win loyal relationships.",
                "Balance generosity with healthy financial boundaries and self-care.",
            ],
            "destiny_summary": "Bhagyank 6 highlights family responsibility, creative abundance, luxury, design, and service that uplifts others.",
            "destiny_points": [
                "Success radiates when aesthetics, care, or harmonious partnerships lead the work.",
                "Respectful marriage and tidy home surroundings directly strengthen good fortune.",
            ],
            "places": "South-East or East aesthetically designed homes; cultural cities, studios, gardens, comfortable hospitality hubs.",
            "times": "Friday mornings/evenings, May & October–November, and dates 6, 15, 24.",
            "health": "Monitor sugar intake, kidney/throat care, hormonal balance, and steady exercise.",
            "career": "Design, fashion, media, interior architecture, hospitality, fine dining, luxury goods, healthcare, music/arts.",
            "fast": "Friday fast (white sattvic food like kheer/curd-fruits taken cheerfully before sunset).",
            "remedies": [
                "Wear clean, well-pressed clothes and maintain sincere respect in relationships.",
                "Donate curd, white sweets, sugar, or ghee on Fridays.",
                "Light a clean lamp or worship Maa Lakshmi on Friday mornings.",
            ],
        },
        "hi": {
            "days": "शुक्रवार, बुधवार, शनिवार",
            "colors": "उज्ज्वल सफेद, आसमानी, हल्का गुलाबी, क्रीम",
            "gem": "हीरा, सफेद पुखराज या ओपल",
            "metal": "चांदी या प्लैटिनम",
            "direction": "आग्नेय (दक्षिण-पूर्व) दिशा",
            "deity": "माँ लक्ष्मी / देवी",
            "mantra": "ॐ द्रां द्रीं द्रौं सः शुक्राय नमः (108 जप)",
            "radical_summary": "शुक्र द्वारा शासित मूलांक 6 आकर्षण, कलात्मक सुरुचि, आतिथ्य सत्कार, पारिवारिक स्नेह और सौंदर्यबोध प्रदान करता है।",
            "radical_points": [
                "आप परिवार और समाज में सहज ही सौहार्द, सुंदरता और आराम का वातावरण बनाते हैं।",
                "मधुर व्यवहार और सुरुचि से विश्वसनीय संबंध बनते हैं।",
                "उदारता के साथ आर्थिक अनुशासन और स्वास्थ्य का संतुलन भी रखें।",
            ],
            "destiny_summary": "भाग्यांक 6 जीवन को पारिवारिक समृद्धि, कला, सृजन, सुख-साधन और सौहार्दपूर्ण साझेदारी की ओर ले जाता है।",
            "destiny_points": [
                "जहाँ सौंदर्य, सेवा या कलात्मक दृष्टि शामिल हो, वहाँ विशेष सफलता मिलती है।",
                "दांपत्य सम्मान और स्वच्छ घर सीधे सौभाग्य को प्रबल बनाते हैं।",
            ],
            "places": "आग्नेय या पूर्वमुखी सुंदर व स्वच्छ घर; कला-सांस्कृतिक केंद्र, बगीचे व शांत आतिथ्य क्षेत्र।",
            "times": "शुक्रवार प्रातः या संध्या, मई व अक्टूबर–नवंबर मास, तथा किसी भी माह की 6, 15, 24 तिथियाँ।",
            "health": "मीठे का संतुलित सेवन करें; गला, गुर्दा (किडनी) व हार्मोनल संतुलन हेतु नियमित व्यायाम करें।",
            "career": "डिज़ाइन, फैशन, मीडिया, इंटीरियर आर्किटेक्चर, आतिथ्य, कला-संगीत, विलासिता व्यवसाय व चिकित्सा।",
            "fast": "शुक्रवार का व्रत (सफेद फलाहार, दूध या खीर का सात्विक सेवन)।",
            "remedies": [
                "स्वच्छ व सुगंधित वस्त्र धारण करें और जीवनसाथी व महिलाओं का सम्मान करें।",
                "शुक्रवार को दही, सफेद मिठाई, मिश्री या घी का दान करें।",
                "शुक्रवार को माँ लक्ष्मी की आराधना व दीप-प्रज्वलन करें।",
            ],
        },
    },
    7: {
        "planet": "Ketu",
        "friendly": [1, 2, 4, 5, 6],
        "neutral": [3, 8, 9],
        "enemy": [],
        "lucky_dates": [7, 16, 25],
        "en": {
            "days": "Sunday, Monday, Thursday",
            "colors": "Smoky White, Light Yellow, Pale Green, Cream",
            "gem": "Cat's Eye (Lehsunia) — only after chart review",
            "metal": "Gold or Silver",
            "direction": "North-East / Calm Heights",
            "deity": "Lord Ganesha / Nrisimha",
            "mantra": "Om Stram Streem Stroum Sah Ketave Namah (108 times)",
            "radical_summary": "Ruled by Ketu, Mulank 7 imparts deep intuition, philosophical depth, originality, and investigative insight.",
            "radical_points": [
                "You look beneath appearances to uncover deeper truth in science, art, or spirituality.",
                "Short quiet solitude recharges your mind far better than noisy crowds.",
                "Stay connected with practical loved ones so detachment does not look like distance.",
            ],
            "destiny_summary": "Bhagyank 7 aligns destiny with research, specialist mastery, healing, travel, and quiet inner wisdom.",
            "destiny_points": [
                "Focused niche expertise brings higher respect than chasing broad popularity.",
                "Meditative calm and honest speech unlock timely guidance throughout life.",
            ],
            "places": "Quiet hill towns, riverside retreats, libraries, research labs, serene North-East rooms.",
            "times": "Early morning Brahma Muhurta, January & July–August, and dates 7, 16, 25.",
            "health": "Care for digestion, skin sensitivity, sleep quality, and grounded hydration.",
            "career": "Research, data science, medicine, psychology, spirituality, writing, photography, specialist consulting.",
            "fast": "Thursday or Monday serene light fast with meditation.",
            "remedies": [
                "Feed dogs kindly and offer food to seekers or elderly people.",
                "Apply a light saffron or sandalwood tilak on the forehead.",
                "Practice daily quiet prayer or Ganesha worship.",
            ],
        },
        "hi": {
            "days": "रविवार, सोमवार, गुरुवार",
            "colors": "हल्का पीला, धुंधला सफेद, हल्का हरा, क्रीम",
            "gem": "लहसुनिया (केवल कुंडली परामर्श के बाद)",
            "metal": "स्वर्ण या चांदी",
            "direction": "ईशान दिशा / शांत ऊँचा स्थान",
            "deity": "भगवान गणेश / श्री नृसिंह",
            "mantra": "ॐ स्रां स्रीं स्रौं सः केतवे नमः (108 जप)",
            "radical_summary": "केतु द्वारा शासित मूलांक 7 गहन अंतर्ज्ञान, दार्शनिक गहराई, मौलिकता और शोधपूर्ण दृष्टि प्रदान करता है।",
            "radical_points": [
                "आप सतही बातों से आगे बढ़कर विज्ञान, कला या अध्यात्म के गूढ़ सत्य को खोजते हैं।",
                "भीड़ के बजाय शांत एकांत में आपकी मानसिक ऊर्जा शीघ्र पुनर्जीवित होती है।",
                "व्यावहारिक जीवन व प्रियजनों से जुड़ाव बनाए रखें ताकि संकोच दूरी न लगे।",
            ],
            "destiny_summary": "भाग्यांक 7 जीवन को शोध, विशिष्ट विशेषज्ञता, लेखन, उपचार और शांत प्रज्ञा की दिशा देता है।",
            "destiny_points": [
                "किसी विशेष विषय में गहरी पकड़ आपको व्यापक सम्मान दिलाती है।",
                "ध्यान, सत्यवादिता और सादगी कठिन समय में भी उचित मार्गदर्शन देती है।",
            ],
            "places": "शांत पर्वतीय या नदी किनारे का स्थान, पुस्तकालय, प्रयोगशाला और ईशान कोण का शांत कक्ष।",
            "times": "प्रातःकाल (ब्रह्म मुहूर्त), जनवरी व जुलाई–अगस्त मास, तथा किसी भी माह की 7, 16, 25 तिथियाँ।",
            "health": "पाचन, त्वचा, अनिद्रा और मानसिक थकान का ध्यान रखें; पर्याप्त जल व ध्यान आवश्यक है।",
            "career": "शोध, डेटा विज्ञान, चिकित्सा, मनोविज्ञान, अध्यात्म, लेखन, फोटोग्राफी व विशेषज्ञ परामर्श।",
            "fast": "गुरुवार या सोमवार को शांत सात्विक उपवास व ध्यान करें।",
            "remedies": [
                "श्वान को प्रेमपूर्वक भोजन दें और वृद्ध जनों व साधकों की सहायता करें।",
                "माथे पर हल्का केसर या चंदन का तिलक लगाएँ।",
                "प्रतिदिन भगवान गणेश की आराधना व मौन ध्यान करें।",
            ],
        },
    },
    8: {
        "planet": "Saturn",
        "friendly": [4, 5, 6, 8],
        "neutral": [2, 3, 7],
        "enemy": [1, 9],
        "lucky_dates": [8, 17, 26],
        "en": {
            "days": "Saturday, Wednesday, Friday",
            "colors": "Dark Blue, Indigo, Charcoal, Deep Purple",
            "gem": "Blue Sapphire (Neelam) — only after trial & chart review",
            "metal": "Iron or Silver",
            "direction": "West",
            "deity": "Lord Hanuman / Shani Dev",
            "mantra": "Om Pram Preem Proum Sah Shanaye Namah (108 times)",
            "radical_summary": "Ruled by Saturn, Mulank 8 represents endurance, karmic justice, executive depth, and lasting mastery built step by step.",
            "radical_points": [
                "You handle big responsibilities calmly where others give up early.",
                "Rewards may test patience at first, yet grow remarkably solid after age 32–36.",
                "Cultivate warmth and delegate patiently instead of carrying every burden alone.",
            ],
            "destiny_summary": "Bhagyank 8 steers life toward large-scale organization, finance, law, industry, and durable social impact.",
            "destiny_points": [
                "Integrity and steady discipline convert long effort into enduring wealth.",
                "Fairness toward workers and juniors protects your long-term rise.",
            ],
            "places": "West-facing solid structures; financial capitals, industrial hubs, real estate/infrastructure centers.",
            "times": "Saturday evenings/mornings, January & September–October, and dates 8, 17, 26.",
            "health": "Guard joints, knees, teeth, digestion, and keep regular stretches/hydration.",
            "career": "Finance, real estate, heavy industry, law, judicial/admin roles, mining/energy, operations leadership.",
            "fast": "Saturday fast (one simple meal in the evening; avoid salt before sunset if strict).",
            "remedies": [
                "Recite Hanuman Chalisa regularly and assist needy workers or elderly people.",
                "Donate black sesame, mustard oil, or footwear on Saturdays.",
                "Always uphold honest work ethics without shortcuts.",
            ],
        },
        "hi": {
            "days": "शनिवार, बुधवार, शुक्रवार",
            "colors": "गहरा नीला, जामुनी, काला/स्लेटी",
            "gem": "नीलम (केवल कुंडली परीक्षण के बाद)",
            "metal": "लोहा या चांदी",
            "direction": "पश्चिम दिशा",
            "deity": "श्री हनुमानजी / शनिदेव",
            "mantra": "ॐ प्रां प्रीं प्रौं सः शनैश्चराय नमः (108 जप)",
            "radical_summary": "शनि द्वारा शासित मूलांक 8 अटूट सहनशक्ति, कर्मनिष्ठा, न्यायप्रियता और क्रमशः बनने वाली स्थायी सफलता का प्रतीक है।",
            "radical_points": [
                "जहाँ अन्य लोग जल्दी थक जाते हैं, वहाँ आप बड़े उत्तरदायित्व शांति से निभाते हैं।",
                "प्रारंभ में धैर्य की परीक्षा के बाद 32–36 वर्ष के उपरांत अत्यंत सुदृढ़ उन्नति मिलती है।",
                "सारा बोझ अकेले उठाने के बजाय दूसरों पर भरोसा और व्यवहार में कोमलता रखें।",
            ],
            "destiny_summary": "भाग्यांक 8 जीवन को बड़े संगठन, वित्त, विधि, उद्योग और दीर्घकालिक सामाजिक प्रभाव की ओर ले जाता है।",
            "destiny_points": [
                "सत्यनिष्ठा और निरंतर अनुशासन लंबे परिश्रम को स्थायी समृद्धि में बदल देते हैं।",
                "सहकर्मियों और श्रमिकों के प्रति न्यायपूर्ण व्यवहार आपकी उन्नति की रक्षा करता है।",
            ],
            "places": "पश्चिममुखी सुदृढ़ भवन; वित्तीय राजधानी, औद्योगिक केंद्र या अवसंरचना क्षेत्र।",
            "times": "शनिवार प्रातः या संध्या, जनवरी व सितंबर–अक्टूबर मास, तथा किसी भी माह की 8, 17, 26 तिथियाँ।",
            "health": "जोड़ों, घुटनों, दांतों और वात-पाचन का ध्यान रखें; नियमित व्यायाम व तेल मालिश लाभदायक है।",
            "career": "वित्त, रियल एस्टेट, भारी उद्योग, कानून/न्याय, प्रशासन, ऊर्जा व संचालन प्रबंधन।",
            "fast": "शनिवार का व्रत (संध्या समय सात्विक एक समय भोजन)।",
            "remedies": [
                "नियमित हनुमान चालीसा का पाठ करें और श्रमिक व वृद्ध जनों की सहायता करें।",
                "शनिवार को काले तिल, सरसों का तेल या जूते-वस्त्र का दान करें।",
                "कार्य में ईमानदारी और धैर्य बनाए रखें।",
            ],
        },
    },
    9: {
        "planet": "Mars",
        "friendly": [1, 2, 3, 9],
        "neutral": [6, 7],
        "enemy": [4, 5, 8],
        "lucky_dates": [9, 18, 27],
        "en": {
            "days": "Tuesday, Thursday, Sunday",
            "colors": "Crimson, Coral Red, Pink, Maroon",
            "gem": "Red Coral (Moonga)",
            "metal": "Copper or Gold",
            "direction": "South",
            "deity": "Lord Hanuman",
            "mantra": "Om Kram Kreem Kroum Sah Bhaumaya Namah (108 times)",
            "radical_summary": "Ruled by Mars, Mulank 9 embodies courage, humanitarian passion, protective drive, and dynamic completion.",
            "radical_points": [
                "You champion causes fearlessly and stand firmly beside family and friends.",
                "Physical vitality and decisiveness help you push big goals across the finish line.",
                "Channel fiery anger into disciplined sport, service, and calm patience.",
            ],
            "destiny_summary": "Bhagyank 9 directs life toward broad humanitarian service, leadership under pressure, property, and bold achievements.",
            "destiny_points": [
                "Generosity without expectation often returns manifold in critical moments.",
                "Balanced temper unlocks lasting harmony with partners and siblings.",
            ],
            "places": "South-facing bright spaces, athletic facilities, defense/medical institutions, active metropolitan zones.",
            "times": "Tuesday mornings, March–April & October–November, and dates 9, 18, 27.",
            "health": "Watch body heat, blood pressure, minor cuts/inflammation, and channel energy via daily exercise.",
            "career": "Defense/police, surgery/medicine, real estate, sports, mechanical engineering, leadership, social work.",
            "fast": "Tuesday fast (sweet wheat/jaggery meal or fruit without salt).",
            "remedies": [
                "Recite Hanuman Chalisa on Tuesdays and offer red flowers or jaggery/gram prasad.",
                "Share sweets kindly with brothers, colleagues, or friends.",
                "Keep speech calm and practice cooling breathwork (Sheetali/Anulom-Vilom).",
            ],
        },
        "hi": {
            "days": "मंगलवार, गुरुवार, रविवार",
            "colors": "लाल, मूंगिया, गुलाबी, महरून",
            "gem": "मूंगा (रेड कोरल)",
            "metal": "तांबा या स्वर्ण",
            "direction": "दक्षिण दिशा",
            "deity": "श्री हनुमानजी",
            "mantra": "ॐ क्रां क्रीं क्रौं सः भौमाय नमः (108 जप)",
            "radical_summary": "मंगल द्वारा शासित मूलांक 9 अदम्य साहस, सेवा-भाव, रक्षात्मक ऊर्जा और लक्ष्य पूर्ण करने की तीव्र शक्ति देता है।",
            "radical_points": [
                "आप निर्भय होकर न्याय और अपनों के पक्ष में खड़े रहते हैं।",
                "उच्च शारीरिक ऊर्जा और निर्णयक्षमता बड़े लक्ष्यों को पूरा कराती है।",
                "क्रोध या जल्दबाज़ी को अनुशासित व्यायाम, सेवा और धैर्य में बदलें।",
            ],
            "destiny_summary": "भाग्यांक 9 जीवन को परोपकार, साहसिक नेतृत्व, भूमि-भवन और निर्णायक उपलब्धियों की ओर ले जाता है।",
            "destiny_points": [
                "निःस्वार्थ सेवा और उदारता जीवन के कठिन मोड़ों पर बड़ा सहारा बनती है।",
                "संयमित वाणी से भाई-बहनों और सहकर्मियों के साथ मधुर संबंध बनते हैं।",
            ],
            "places": "दक्षिणमुखी प्रकाशयुक्त स्थान, खेल मैदान, चिकित्सा/रक्षा केंद्र व सक्रिय महानगर।",
            "times": "मंगलवार प्रातःकाल, मार्च–अप्रैल व अक्टूबर–नवंबर मास, तथा किसी भी माह की 9, 18, 27 तिथियाँ।",
            "health": "रक्तचाप, शरीर की गर्मी, चोट/सूजन का ध्यान रखें; नियमित व्यायाम से ऊर्जा संतुलित रखें।",
            "career": "रक्षा/पुलिस सेवा, शल्य-चिकित्सा, रियल एस्टेट, खेल, मैकेनिकल इंजीनियरिंग, प्रबंधन व समाजसेवा।",
            "fast": "मंगलवार का व्रत (गुड़, गेहूं या मीठे फलों का बिना नमक का सात्विक आहार)।",
            "remedies": [
                "मंगलवार को हनुमान चालीसा का पाठ करें और गुड़-चने का प्रसाद चढ़ाएँ।",
                "भाइयों, मित्रों व सहकर्मियों को समय-समय पर मिठाई खिलाएँ।",
                "शीतली या अनुलोम-विलोम प्राणायाम से मन को शांत रखें।",
            ],
        },
    },
}


def reduce_number(n: int) -> int:
    """Reduce any positive integer to its single-digit Vedic root (1..9)."""
    n = abs(int(n))
    if n == 0:
        return 0
    while n > 9:
        n = sum(int(d) for d in str(n))
    return n


def name_numbers(name: str) -> dict:
    """Compute Chaldean and Pythagorean compound + reduced values for a name."""
    letters = [ch.upper() for ch in (name or "") if "A" <= ch.upper() <= "Z"]
    ch_values = [{"char": c, "value": CHALDEAN_MAP[c]} for c in letters]
    py_values = [{"char": c, "value": PYTHAGOREAN_MAP[c]} for c in letters]
    ch_total = sum(x["value"] for x in ch_values)
    py_total = sum(x["value"] for x in py_values)
    return {
        "clean_name": " ".join((name or "").split()),
        "chaldean_compound": ch_total,
        "chaldean_number": reduce_number(ch_total) if ch_total else 0,
        "chaldean_letters": ch_values,
        "pythagorean_compound": py_total,
        "pythagorean_number": reduce_number(py_total) if py_total else 0,
        "pythagorean_letters": py_values,
    }


def _compatibility(target: int, base: int, lang: str) -> dict:
    if not target or not base:
        return {"code": "none", "label": "—"}
    prof = NUMBER_PROFILES[base]
    k = "hi" if lang == "hi" else "en"
    if target in prof["friendly"]:
        return {"code": "friendly", "label": {"en": "Friendly (Harmonious)", "hi": "मित्र (शुभ व अनुकूल)"}[k]}
    if target in prof["enemy"]:
        return {"code": "enemy", "label": {"en": "Challenging (Needs balance)", "hi": "विरोधी (संतुलन आवश्यक)"}[k]}
    return {"code": "neutral", "label": {"en": "Neutral (Balanced)", "hi": "सम (संतुलित)"}[k]}


def _synergy_note(mulank: int, bhagyank: int, lang: str) -> str:
    comp = _compatibility(bhagyank, mulank, lang)
    if lang == "hi":
        if comp["code"] == "friendly":
            return f"आपका मूलांक {mulank} और भाग्यांक {bhagyank} आपस में मित्र हैं — जन्मजात स्वभाव और जीवन-मार्ग एक-दूसरे का समर्थन करते हैं।"
        if comp["code"] == "enemy":
            return f"मूलांक {mulank} और भाग्यांक {bhagyank} में भिन्न ऊर्जा होने से प्रयासों में अधिक धैर्य और संतुलन की आवश्यकता रहती है।"
        return f"मूलांक {mulank} और भाग्यांक {bhagyank} सम संबंध में हैं — निरंतर प्रयास से संतुलित और शुभ परिणाम मिलते हैं।"
    if comp["code"] == "friendly":
        return f"Your Radical ({mulank}) and Destiny ({bhagyank}) numbers are friendly — your core nature and life path naturally reinforce each other."
    if comp["code"] == "enemy":
        return f"Your Radical ({mulank}) and Destiny ({bhagyank}) numbers carry contrasting rhythms, asking for conscious patience and balanced planning."
    return f"Your Radical ({mulank}) and Destiny ({bhagyank}) numbers share a neutral bond, producing steady outcomes through consistent effort."


def _name_verdict(namank: int, mulank: int, bhagyank: int, compound: int, lang: str) -> str:
    if not namank:
        return (
            "नाम के अक्षर दर्ज नहीं हैं (अंग्रेज़ी अक्षरों A–Z में नाम लिखें)।"
            if lang == "hi"
            else "No Latin letters found for Name Number calculation (enter a name using A–Z)."
        )
    c_m = _compatibility(namank, mulank, lang)["code"]
    c_b = _compatibility(namank, bhagyank, lang)["code"]
    if lang == "hi":
        if c_m == "friendly" and c_b == "friendly":
            return f"नामांक {namank} (संयुक्त {compound}) मूलांक {mulank} और भाग्यांक {bhagyank} दोनों का मित्र है — यह नाम आपके लिए अत्यंत शुभ है।"
        if c_m == "enemy" or c_b == "enemy":
            return f"नामांक {namank} (संयुक्त {compound}) जन्म-अंकों के साथ आंशिक विरोधाभास दिखाता है; नीचे विभिन्न नाम वर्तनी का अभ्यास करके अनुकूल अंक देख सकते हैं।"
        return f"नामांक {namank} (संयुक्त {compound}) जन्म-अंकों के साथ संतुलित और व्यावहारिक तालमेल बनाता है।"
    if c_m == "friendly" and c_b == "friendly":
        return f"Name Number {namank} (compound {compound}) is friendly with both Radical ({mulank}) and Destiny ({bhagyank}) — a strongly supportive name vibration."
    if c_m == "enemy" or c_b == "enemy":
        return f"Name Number {namank} (compound {compound}) carries mixed tension with your birth numbers; you can test spelling adjustments below to check smoother harmonies."
    return f"Name Number {namank} (compound {compound}) maintains a steady, workable balance with your birth numbers."


def report(name: str, birth_dt: datetime, lang: str = "en") -> dict:
    """Build complete bilingual Numerology report covering all 7 core sections."""
    k = "hi" if lang == "hi" else "en"
    mulank = reduce_number(birth_dt.day)
    bhagyank = reduce_number(
        sum(int(d) for d in f"{birth_dt.day:02d}{birth_dt.month:02d}{birth_dt.year:04d}")
    )
    nm = name_numbers(name)
    namank = nm["chaldean_number"]

    m_prof = NUMBER_PROFILES[mulank]
    b_prof = NUMBER_PROFILES[bhagyank]
    n_prof = NUMBER_PROFILES.get(namank) if namank else None

    mk = m_prof[k]
    bk = b_prof[k]
    nk = n_prof[k] if n_prof else None

    return {
        "dob": birth_dt.strftime("%Y-%m-%d"),
        "name": nm["clean_name"],
        "key_details": {
            "dob": birth_dt.strftime("%d-%m-%Y"),
            "name": nm["clean_name"] or "—",
            "radical_number": mulank,
            "destiny_number": bhagyank,
            "name_number": namank or None,
            "name_compound": nm["chaldean_compound"] or None,
            "ruling_planet": m_prof["planet"],
            "destiny_planet": b_prof["planet"],
            "name_planet": n_prof["planet"] if n_prof else None,
            "friendly_numbers": m_prof["friendly"],
            "neutral_numbers": m_prof["neutral"],
            "enemy_numbers": m_prof["enemy"],
            "lucky_dates": m_prof["lucky_dates"],
            "lucky_days": mk["days"],
            "lucky_colors": mk["colors"],
            "lucky_gem": mk["gem"],
            "lucky_metal": mk["metal"],
            "direction": mk["direction"],
            "deity": mk["deity"],
            "mantra": mk["mantra"],
        },
        "radical": {
            "number": mulank,
            "planet": m_prof["planet"],
            "summary": mk["radical_summary"],
            "points": mk["radical_points"],
        },
        "destiny": {
            "number": bhagyank,
            "planet": b_prof["planet"],
            "summary": bk["destiny_summary"],
            "points": bk["destiny_points"],
            "synergy_with_radical": _synergy_note(mulank, bhagyank, k),
            "compatibility": _compatibility(bhagyank, mulank, k),
        },
        "name_analysis": {
            **nm,
            "planet": n_prof["planet"] if n_prof else None,
            "summary": nk["radical_summary"] if nk else "",
            "vs_radical": _compatibility(namank, mulank, k),
            "vs_destiny": _compatibility(namank, bhagyank, k),
            "verdict": _name_verdict(namank, mulank, bhagyank, nm["chaldean_compound"], k),
        },
        "auspicious_place_time": {
            "direction": mk["direction"],
            "places": mk["places"],
            "times": mk["times"],
            "lucky_dates": m_prof["lucky_dates"],
            "lucky_days": mk["days"],
            "destiny_direction": bk["direction"],
        },
        "health_career": {
            "health": mk["health"],
            "career": mk["career"],
            "destiny_career": bk["career"],
        },
        "fasts_remedies": {
            "fast": mk["fast"],
            "deity": mk["deity"],
            "mantra": mk["mantra"],
            "gem": mk["gem"],
            "metal": mk["metal"],
            "remedies": mk["remedies"],
        },
        "source": (
            "भारतीय अंक ज्योतिष (चाल्डियन एवं वैदिक अंक परंपरा)"
            if k == "hi"
            else "Vedic & Chaldean Numerology (Mulank, Bhagyank & Namank system)"
        ),
    }
