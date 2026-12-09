"""Nakshatra & Pada based Vedic Baby Names Suggestion engine.

Uses the classical 108-Pada Namakshara system (27 Nakshatras × 4 Padas, plus Abhijit)
paired with Avakhada details (Rashi, Nakshatra Lord, Gana, Nadi, Yoni, Varna).
"""
from __future__ import annotations

from typing import Any

from . import matching as _match, sarvatobhadra as _sbc
from .constants import NAKSHATRAS, SIGN_LORDS, SIGNS

# Keyed by exact Devanagari pada syllable (all 108 Nakshatra Padas + 4 Abhijit).
# Value: (boys_list, girls_list) where each item is (name_en, name_hi, meaning_en, meaning_hi).
_NAMES: dict[str, tuple[list[tuple[str, str, str, str]], list[tuple[str, str, str, str]]]] = {
    # Ashwini: चू, चे, चो, ला
    "चू": (
        [("Chudamani", "चूडामणि", "crest jewel, supreme", "शिखर रत्न, सर्वश्रेष्ठ"),
         ("Chudik", "चूडिक", "crowned, auspicious", "मुकुटधारी, शुभ")],
        [("Chudika", "चूडिका", "radiant crown", "तेजस्वी मुकुट"),
         ("Chudala", "चूडाला", "enlightened queen in Yoga Vasistha", "योग वासिष्ठ की ज्ञानी रानी")],
    ),
    "चे": (
        [("Chetan", "चेतन", "consciousness, full of life", "चैतन्य, जीवंत"),
         ("Chetak", "चेतक", "swift and brave, Maharana Pratap's steed", "तेज और वीर, महाराणा प्रताप का अश्व")],
        [("Chetana", "चेतना", "awareness, vital spirit", "जागरूकता, प्राणशक्ति"),
         ("Cheshta", "चेष्टा", "endeavor, heartfelt wish", "प्रयास, शुभ इच्छा")],
    ),
    "चो": (
        [("Cholan", "चोलन", "valiant ruler", "पराक्रमी शासक"),
         ("Choksha", "चोक्ष", "pure and sharp-minded", "पवित्र और तीव्र बुद्धि")],
        [("Chokshi", "चोक्षी", "clear-sighted, refined", "स्पष्टदृष्टि, परिष्कृत"),
         ("Choti", "चोटी", "pinnacle, summit", "शिखर, सर्वोच्च")],
    ),
    "ला": (
        [("Lakshya", "लक्ष्य", "aim, clear purpose", "उद्देश्य, निश्चित ध्येय"),
         ("Lalit", "ललित", "graceful, charming", "सुंदर, मनोहर"),
         ("Lavanya", "लावण्य", "radiant grace", "तेजस्वी सौंदर्य")],
        [("Lavanya", "लावण्या", "grace, elegance", "सुंदरता, सौम्यता"),
         ("Lakshmi", "लक्ष्मी", "goddess of prosperity", "धन और सौभाग्य की देवी"),
         ("Lalita", "ललिता", "enchanting, Devi Lalita", "मनोहर, देवी ललिता")],
    ),
    # Bharani: ली, लू, ले, लो
    "ली": (
        [("Leeladhar", "लीलाधर", "Lord Krishna, master of divine play", "भगवान कृष्ण"),
         ("Lishant", "लीशांत", "peaceful flame", "शांत ज्योति")],
        [("Leela", "लीला", "divine play, grace", "ईश्वरीय लीला"),
         ("Leena", "लीना", "devoted, absorbed", "तल्लीन, समर्पित")],
    ),
    "लू": (
        [("Luv", "लव", "son of Shri Rama, loving", "श्री राम के पुत्र"),
         ("Luhit", "लुहित", "auspicious red dawn", "शुभ अरुणोदय")],
        [("Luvina", "लुविना", "compassionate light", "करुणामय प्रकाश"),
         ("Lulita", "लुलिता", "gentle and graceful", "कोमल और सुंदर")],
    ),
    "ले": (
        [("Lekh", "लेख", "scripture, sacred writing", "शास्त्र, पवित्र लेख"),
         ("Lekhaj", "लेखज", "born of wisdom", "ज्ञान से उत्पन्न")],
        [("Lekha", "लेखा", "writing, streak of lightning", "रेखा, दिव्य किरण"),
         ("Lekhika", "लेखिका", "writer, learned", "विदुषी लेखिका")],
    ),
    "लो": (
        [("Lokesh", "लोकेश", "lord of the worlds, Brahma", "जगत के स्वामी, ब्रह्मा"),
         ("Lohit", "लोहित", "radiant red, Mars", "तेजस्वी लाल, मंगल")],
        [("Lopa", "लोपा", "devoted and wise", "तपस्विनी, विदुषी"),
         ("Lochana", "लोचना", "bright-eyed, perceptive", "सुंदर नेत्रों वाली")],
    ),
    # Krittika: आ, ई, उ, ए
    "आ": (
        [("Aarav", "आरव", "peaceful, resonant", "शांत, मधुर ध्वनि"),
         ("Aryan", "आर्यन", "noble, illustrious", "श्रेष्ठ, कुलीन"),
         ("Aaditya", "आदित्य", "the Sun", "सूर्य देव")],
        [("Aadhya", "आध्या", "primal power, Durga", "आदिशक्ति, दुर्गा"),
         ("Aarohi", "आरोही", "musical ascent, progressive", "संगीत स्वर, उन्नतिशील"),
         ("Aanya", "आन्या", "inexhaustible grace", "असीम कृपा")],
    ),
    "ई": (
        [("Ishaan", "ईशान", "Lord Shiva, northeast light", "भगवान शिव, ईशान कोण"),
         ("Ishwar", "ईश्वर", "supreme lord", "परमेश्वर")],
        [("Isha", "ईशा", "goddess Parvati, ruler", "देवी पार्वती, स्वामिनी"),
         ("Ishita", "ईशिता", "greatness, desired", "महिमा, अभिलाषित")],
    ),
    "उ": (
        [("Utkarsh", "उत्कर्ष", "prosperity, elevation", "उन्नति, श्रेष्ठता"),
         ("Ujjwal", "उज्ज्वल", "bright, luminous", "चमकदार, प्रखर")],
        [("Ujjwala", "उज्ज्वला", "radiant, pure", "तेजस्वी, पवित्र"),
         ("Uma", "उमा", "goddess Parvati, tranquil light", "देवी पार्वती")],
    ),
    "ए": (
        [("Ekansh", "एकांश", "whole, unified spirit", "संपूर्ण अंश, अखंड"),
         ("Eklavya", "एकलव्य", "devoted pupil of archery", "निष्ठावान धनुर्धर")],
        [("Ekta", "एकता", "unity, harmony", "संगठन, सामंजस्य"),
         ("Ekanshi", "एकांशी", "part of the whole", "संपूर्ण का अंश")],
    ),
    # Rohini: ओ, वा, वी, वू
    "ओ": (
        [("Omkar", "ओंकार", "sacred syllable Om", "पवित्र प्रणव ध्वनि"),
         ("Ojas", "ओजस", "vitality, brilliance", "तेज, प्राणबल")],
        [("Ojasvi", "ओजस्वी", "radiant, energetic", "तेजस्विनी, ऊर्जावान"),
         ("Omisha", "ओमिशा", "goddess of life and birth", "जीवन की देवी")],
    ),
    "वा": (
        [("Vaanish", "वानीश", "lord of speech", "वाणी के स्वामी"),
         ("Vasudev", "वासुदेव", "Lord Krishna", "श्रीकृष्ण"),
         ("Varun", "वरुण", "lord of waters", "जल के देवता")],
        [("Vani", "वाणी", "Saraswati, eloquent speech", "सरस्वती, मधुर वाणी"),
         ("Vamika", "वामिका", "goddess Durga", "देवी दुर्गा"),
         ("Vaidehi", "वैदेही", "Goddess Sita", "माता सीता")],
    ),
    "वी": (
        [("Vihaan", "विहान", "dawn, new morning", "भोर, नया सवेरा"),
         ("Vikram", "विक्रम", "valor, heroic stride", "पराक्रम, वीरता"),
         ("Vivaan", "विवान", "morning sun rays", "प्रातःकाल की सूर्य किरण")],
        [("Vidya", "विद्या", "sacred knowledge", "ज्ञान, सरस्वती"),
         ("Vinita", "विनीता", "humble, refined", "विनम्र, सुसंस्कृत"),
         ("Vibha", "विभा", "radiance, moonlight", "आभा, चांदनी")],
    ),
    "वू": (
        [("Vrishab", "वृषभ", "steadfast, strong", "दृढ़, बलशाली"),
         ("Vritra", "वृत्र", "spirited strength", "ओजस्वी शक्ति")],
        [("Vrinda", "वृंदा", "sacred Tulsi, virtuous", "पवित्र तुलसी"),
         ("Vrishti", "वृष्टि", "auspicious rain", "शुभ वर्षा")],
    ),
    # Mrigashira: वे, वो, का, की
    "वे": (
        [("Vedant", "वेदांत", "culmination of Vedic wisdom", "वेदों का सार, ब्रह्मज्ञान"),
         ("Ved", "वेद", "sacred knowledge", "पवित्र वेद")],
        [("Vedika", "वेदिका", "sacred altar, full of knowledge", "यज्ञ वेदी, ज्ञानमयी"),
         ("Veda", "वेदा", "divine wisdom", "दैवीय ज्ञान")],
    ),
    "वो": (
        [("Vojas", "वोजस", "vigorous, radiant", "बलवान, तेजस्वी"),
         ("Voshit", "वोशित", "resplendent, devoted", "दीप्तिमान")],
        [("Voshika", "वोशिका", "gentle radiance", "कोमल प्रकाश"),
         ("Volini", "वोलिनी", "charming melody", "मधुर स्वर")],
    ),
    "का": (
        [("Kartik", "कार्तिक", "bestower of courage, Kartikeya", "भगवान कार्तिकेय"),
         ("Kabir", "कबीर", "great mystic poet", "महान संत"),
         ("Kanishk", "कनिष्क", "ancient noble emperor", "प्रतापी सम्राट")],
        [("Kavya", "काव्या", "poetry in motion", "सुंदर काव्य"),
         ("Kajal", "काजल", "graceful, adornment", "सौंदर्य"),
         ("Kamakshi", "कामाक्षी", "goddess of loving eyes", "देवी कामाक्षी")],
    ),
    "की": (
        [("Kirtan", "कीर्तन", "devotional song", "भक्ति संगीत"),
         ("Kishan", "किशन", "Lord Krishna", "श्रीकृष्ण")],
        [("Kirti", "कीर्ति", "fame, renown", "यश, प्रसिद्धि"),
         ("Kiara", "कियारा", "clear and bright", "उज्ज्वल, स्पष्ट")],
    ),
    # Ardra: कू, घ, ङ, छ
    "कू": (
        [("Kushal", "कुशल", "skilled, auspicious", "दक्ष, मंगलमय"),
         ("Kunal", "कुणाल", "lotus, noble prince", "कमल, सम्राट अशोक के पुत्र")],
        [("Kumkum", "कुमकुम", "sacred vermilion", "पवित्र रोली"),
         ("Kuhu", "कुहू", "cuckoo's sweet note", "कोयल की मधुर ध्वनि")],
    ),
    "घ": (
        [("Ghanashyam", "घनश्याम", "Lord Krishna, dark cloud", "श्रीकृष्ण"),
         ("Ghananand", "घनानंद", "blissful cloud of joy", "असीम आनंद")],
        [("Ghanavi", "घनवी", "deep grace", "गहन कृपा"),
         ("Ghazala", "घज़ाला", "graceful deer", "चपल हरिणी")],
    ),
    "ङ": (
        [("Ngang", "ङांग", "deep resonance", "गंभीर नाद"),
         ("Angad", "अंगद", "armlet, steadfast warrior", "वीर अंगद")],
        [("Angana", "अंगना", "auspicious woman", "सौभाग्यवती"),
         ("Angira", "अंगिरा", "radiant sage lineage", "तेजस्वी ऋषि कुल")],
    ),
    "छ": (
        [("Chhatrapati", "छत्रपति", "sovereign protector", "सम्राट, रक्षक"),
         ("Chhand", "छंद", "poetic meter, rhythm", "काव्य लय")],
        [("Chhavi", "छवि", "radiant reflection, beauty", "सुंदर प्रतिबिंब, आभा"),
         ("Chhaya", "छाया", "sheltering grace, Surya's consort", "शीतल छाया, सूर्य पत्नी")],
    ),
    # Punarvasu: के, को, हा, ही
    "के": (
        [("Keshav", "केशव", "Lord Krishna, radiant-haired", "श्रीकृष्ण"),
         ("Kedar", "केदार", "Lord Shiva, mountain lord", "भगवान शिव")],
        [("Ketaki", "केतकी", "fragrant monsoon flower", "सुगंधित पुष्प"),
         ("Keya", "केया", "flower of the rains", "वर्षा ऋतु का फूल")],
    ),
    "को": (
        [("Kovid", "कोविद", "learned scholar", "विद्वान, ज्ञानी"),
         ("Kosh", "कोश", "treasure", "खजाना")],
        [("Komal", "कोमल", "tender, delicate", "मृदु, सुकोमल"),
         ("Koyel", "कोयल", "songbird cuckoo", "मधुर कोकिला")],
    ),
    "हा": (
        [("Harsh", "हर्ष", "joy, delight", "प्रसन्नता, आनंद"),
         ("Harit", "हरित", "fresh green, Sun's steed", "ताजगी, हरा")],
        [("Harshita", "हर्षिता", "full of happiness", "आनंदमयी"),
         ("Hansika", "हंसिका", "graceful swan", "सुंदर हंसिनी")],
    ),
    "ही": (
        [("Hitesh", "हितेश", "well-wisher of all", "सबका हित चाहने वाला"),
         ("Himanshu", "हिमांशु", "the Moon, cool-rayed", "चंद्रमा")],
        [("Hina", "हिना", "fragrant henna", "सुगंधित मेहंदी"),
         ("Hima", "हिमा", "snow, cool purity", "शीतल हिम")],
    ),
    # Pushya: हू, हे, हो, डा
    "हू": (
        [("Hridaya", "हृदय", "heart, compassionate", "करुण हृदय"),
         ("Hunar", "हुनर", "virtue, skill", "कला, गुण")],
        [("Hridya", "हृद्या", "dear to the heart", "हृदयप्रिय"),
         ("Humita", "हुमिता", "inspired, serene", "प्रेरित, शांत")],
    ),
    "हे": (
        [("Hemant", "हेमंत", "golden winter season", "सुखद शरद ऋतु"),
         ("Hemang", "हेमांग", "golden-bodied, Meru", "स्वर्ण शरीर")],
        [("Hema", "हेमा", "golden, Goddess Lakshmi", "स्वर्णमयी, लक्ष्मी"),
         ("Hemani", "हेमानी", "Goddess Parvati", "देवी पार्वती")],
    ),
    "हो": (
        [("Hotra", "होत्र", "sacred offering, priest", "पवित्र हवन"),
         ("Hoshang", "होशांग", "bright intellect", "उज्ज्वल बुद्धि")],
        [("Hota", "होता", "sacred chant", "पवित्र मंत्र"),
         ("Hoor", "हूर", "celestial beauty", "दिव्य सौंदर्य")],
    ),
    "डा": (
        [("Daksh", "दक्ष", "capable, Lord Brahma's son", "सक्षम, कुशल"),
         ("Damodar", "दामोदर", "Lord Krishna", "श्रीकृष्ण")],
        [("Daksha", "दक्षा", "skillful, the Earth", "निपुण, पृथ्वी"),
         ("Damini", "दामिनी", "lightning flash", "विद्युत किरण")],
    ),
    # Ashlesha: डी, डू, डे, डो
    "डी": (
        [("Divyansh", "दिव्यांश", "divine spark", "दैवीय अंश"),
         ("Dipak", "दीपक", "lamp of wisdom", "ज्ञान का दीप")],
        [("Divya", "दिव्या", "heavenly radiance", "अलौकिक, दैवी"),
         ("Deepa", "दीपा", "shining lamp", "ज्योति")],
    ),
    "डू": (
        [("Durgesh", "दुर्गेश", "lord of forts, protector", "दुर्ग के स्वामी"),
         ("Dushyant", "दुष्यंत", "vanquisher of evil, famed king", "प्रतापी राजा")],
        [("Durga", "दुर्गा", "invincible Mother Goddess", "माता दुर्गा"),
         ("Durva", "दूर्वा", "sacred green grass offered to Ganesha", "गणेश प्रिय दूर्वा")],
    ),
    "डे": (
        [("Devansh", "देवांश", "portion of the divine", "ईश्वर का अंश"),
         ("Devesh", "देवेश", "lord of devas", "देवों के देव")],
        [("Devika", "देविका", "little goddess, sacred river", "देवी स्वरूप"),
         ("Devina", "देविना", "divine blessing", "दैवी आशीर्वाद")],
    ),
    "डो": (
        [("Dolan", "डोलन", "graceful swing", "मृदु गति"),
         ("Doresh", "डोरेश", "steadfast guardian", "दृढ़ रक्षक")],
        [("Dola", "डोला", "graceful palanquin", "सजी हुई पालकी"),
         ("Dorika", "डोरिका", "sacred thread of love", "प्रेम सूत्र")],
    ),
    # Magha: मा, मी, मू, मे
    "मा": (
        [("Madhav", "माधव", "Lord Krishna, honey-sweet", "श्रीकृष्ण"),
         ("Manav", "मानव", "humane, noble soul", "सद्गुणी मनुष्य")],
        [("Madhavi", "माधवी", "spring creeper, Lakshmi", "वसंत लता, लक्ष्मी"),
         ("Manya", "मान्या", "honorable, respected", "सम्माननीय")],
    ),
    "मी": (
        [("Mihir", "मिहिर", "the Sun", "सूर्य देव"),
         ("Milan", "मिलन", "harmonious union", "मधुर संगम")],
        [("Meera", "मीरा", "saintly devotee of Krishna", "कृष्ण भक्त मीरा"),
         ("Meenakshi", "मीनाक्षी", "fish-eyed goddess Parvati", "देवी मीनाक्षी")],
    ),
    "मू": (
        [("Mukund", "मुकुंद", "Lord Vishnu, giver of liberation", "भगवान विष्णु"),
         ("Mukul", "मुकुल", "blossoming bud", "खिलती कली")],
        [("Mukta", "मुक्ता", "pearl, liberated", "मोती, मुक्त"),
         ("Mudita", "मुदिता", "joyful, sympathetic delight", "प्रसन्नचित्त")],
    ),
    "मे": (
        [("Megh", "मेघ", "nourishing raincloud", "वर्षा मेघ"),
         ("Mehul", "मेहुल", "rain, gentle blessing", "मधुर वर्षा")],
        [("Megha", "मेघा", "cloud of grace", "श्याम मेघ"),
         ("Medha", "मेधा", "sharp intellect, Saraswati", "तीव्र बुद्धि, सरस्वती")],
    ),
    # Purva Phalguni: मो, टा, टी, टू
    "मो": (
        [("Mohan", "मोहन", "charming, Lord Krishna", "मन को मोहने वाले कृष्ण"),
         ("Moksh", "मोक्ष", "liberation, inner freedom", "परम मुक्ति")],
        [("Mohini", "मोहिनी", "enchantress, divine grace", "मनमोहिनी"),
         ("Mona", "मोना", "peaceful, noble", "शांत, श्रेष्ठ")],
    ),
    "टा": (
        [("Tarak", "टारक", "star, savior", "तारा, उद्धारक"),
         ("Tanish", "टनिष", "ambition, jewel", "महत्वाकांक्षा, रत्न")],
        [("Tara", "टारा", "shining star", "चमकता तारा"),
         ("Tanvi", "टन्वी", "delicate beauty", "सुकोमल")],
    ),
    "टी": (
        [("Tirth", "टीर्थ", "sacred place", "पवित्र तीर्थ"),
         ("Tikam", "टीकम", "beloved Krishna", "श्रीकृष्ण")],
        [("Tisha", "टीशा", "auspicious joy", "शुभ आनंद"),
         ("Teena", "टीना", "graceful and bright", "सुंदर और उज्ज्वल")],
    ),
    "टू": (
        [("Tushar", "टूषार", "morning dew, snow", "ओस, हिम"),
         ("Tulsidas", "तुलसीदास", "devoted poet-saint", "भक्त कवि")],
        [("Tulsi", "तुलसी", "sacred basil", "पवित्र तुलसी"),
         ("Tripti", "तृप्ति", "contentment", "संतोष")],
    ),
    # Uttara Phalguni: टे, टो, पा, पी
    "टे": (
        [("Tejas", "टेजस", "radiant brilliance", "तेज, प्रकाश"),
         ("Tek", "टेक", "steadfast resolve", "दृढ़ संकल्प")],
        [("Tejal", "टेजल", "luminous, lustrous", "तेजस्वी"),
         ("Tejaswini", "टेजस्विनी", "filled with radiance", "ओजस्विनी")],
    ),
    "टो": (
        [("Tosh", "टोश", "contentment, joy", "संतोष, हर्ष"),
         ("Toshan", "टोशन", "gratifying, serene", "संतुष्ट करने वाला")],
        [("Toshani", "टोशानी", "goddess Durga, peaceful", "देवी दुर्गा"),
         ("Toran", "टोरण", "auspicious festive arch", "मंगल द्वार")],
    ),
    "पा": (
        [("Parth", "पार्थ", "Arjuna, noble archer", "अर्जुन"),
         ("Pavan", "पवन", "sacred wind, Hanuman", "वायु, हनुमान")],
        [("Parvati", "पार्वती", "daughter of Himalayas", "माता पार्वती"),
         ("Pallavi", "पल्लवी", "new leaves, blossom", "नव पल्लव")],
    ),
    "पी": (
        [("Piyush", "पीयूष", "nectar of immortality", "अमृत"),
         ("Pinak", "पिनाक", "bow of Lord Shiva", "शिव का धनुष")],
        [("Pihu", "पीहू", "sweet bird song", "मधुर स्वर"),
         ("Priya", "प्रिया", "beloved", "प्रिय")],
    ),
    # Hasta: पू, ष, ण, ठ
    "पू": (
        [("Punit", "पुनीत", "pure, sacred", "पवित्र, पावन"),
         ("Purav", "पूरव", "east, classical raga", "पूर्व दिशा, राग")],
        [("Pooja", "पूजा", "reverent worship", "अर्चना, वंदना"),
         ("Purnima", "पूर्णिमा", "full moon night", "पूर्ण चंद्र")],
    ),
    "ष": (
        [("Shadab", "षदाब", "ever-fresh, flourishing", "सदाबहार"),
         ("Shanmukha", "षण्मुख", "six-faced Kartikeya", "भगवान कार्तिकेय")],
        [("Shashti", "षष्ठी", "goddess Shashti, protector of children", "माता षष्ठी"),
         ("Shodashi", "षोडशी", "Tripura Sundari", "माता त्रिपुरसुंदरी")],
    ),
    "ण": (
        [("Navin", "नवीन", "ever new", "नव, ताज़ा"),
         ("Pranav", "प्रणव", "sacred Om", "पवित्र ओंकार")],
        [("Nayana", "नयना", "beautiful eyes", "सुंदर नेत्र"),
         ("Pranavi", "प्रणवी", "Goddess Parvati", "माता पार्वती")],
    ),
    "ठ": (
        [("Thakur", "ठाकुर", "revered lord, master", "पूज्य स्वामी"),
         ("Tharun", "ठरुण", "ever-youthful", "सदा युवा")],
        [("Thakurani", "ठाकुरानी", "revered lady, goddess", "स्वामिनी, देवी"),
         ("Tharika", "ठारिका", "morning star", "प्रातः तारा")],
    ),
    # Chitra: पे, पो, रा, री
    "पे": (
        [("Prem", "प्रेम", "pure divine love", "निश्छल प्रेम"),
         ("Pesh", "पेश", "foremost, leader", "अग्रणी")],
        [("Prema", "प्रेमा", "loving grace", "प्रेममयी"),
         ("Perina", "पेरिना", "inspired, serene", "प्रेरित")],
    ),
    "पो": (
        [("Poshan", "पोषण", "nourishing, protective", "पालन करने वाला"),
         ("Poras", "पोरस", "valiant ancient king", "वीर राजा पोरस")],
        [("Poshika", "पोषिका", "nurturing goddess", "पोषण करने वाली"),
         ("Poonam", "पूनम", "full moon glow", "पूर्णिमा का प्रकाश")],
    ),
    "रा": (
        [("Raghav", "राघव", "Lord Rama", "श्रीराम"),
         ("Rajat", "रजत", "silver radiance, pure", "चांदी, उज्ज्वल"),
         ("Rahul", "राहुल", "conqueror of all sorrows", "दुखहर्ता")],
        [("Radha", "राधा", "eternal devotion, Krishna's consort", "श्रीराधा"),
         ("Ragini", "रागिनी", "musical melody", "संगीत रागिनी"),
         ("Rashmi", "रश्मि", "sunbeam", "सूर्य किरण")],
    ),
    "री": (
        [("Rishabh", "ऋषभ", "supreme musical note, noble", "श्रेष्ठ, संगीत स्वर"),
         ("Ritesh", "रीतेश", "lord of truth & seasons", "सत्य के स्वामी")],
        [("Riya", "रिया", "graceful singer", "सुरीली, शोभा"),
         ("Ritu", "रीतु", "auspicious season", "शुभ ऋतु")],
    ),
    # Swati: रू, रे, रो, ता
    "रू": (
        [("Rudra", "रुद्र", "Lord Shiva, fierce protector", "भगवान शिव"),
         ("Rupesh", "रूपेश", "lord of beauty", "सौंदर्य के स्वामी")],
        [("Ruhani", "रूहानी", "spiritual, soulful", "आध्यात्मिक"),
         ("Rupa", "रूपा", "silver-bright beauty", "सुंदरता")],
    ),
    "रे": (
        [("Revant", "रेवंत", "son of Surya, radiant", "सूर्यपुत्र, तेजस्वी"),
         ("Reyansh", "रेयांश", "ray of sunlight, Vishnu's part", "सूर्य की किरण, विष्णु अंश")],
        [("Revati", "रेवती", "27th nakshatra, prosperous", "समृद्ध, 27वाँ नक्षत्र"),
         ("Rekha", "रेखा", "auspicious line, grace", "शुभ रेखा")],
    ),
    "रो": (
        [("Rohan", "रोहन", "ascending, sandalwood", "उन्नतिशील, चंदन"),
         ("Rohit", "रोहित", "crimson sun, dawn", "अरुण सूर्य")],
        [("Rohini", "रोहिणी", "Moon's favorite nakshatra", "चन्द्र प्रिय नक्षत्र"),
         ("Roshni", "रोशनी", "radiant light", "प्रकाश")],
    ),
    "ता": (
        [("Tanmay", "तन्मय", "deeply absorbed", "तल्लीन, एकाग्र"),
         ("Tarun", "तरुण", "youthful, vibrant", "युवा, ऊर्जावान")],
        [("Tanisha", "तनिषा", "ambition, night queen", "शुभ आकांक्षा"),
         ("Taara", "तारा", "guiding star", "ध्रुव तारा")],
    ),
    # Vishakha: ती, तू, ते, तो
    "ती": (
        [("Tirthank", "तीर्थांक", "marked by sacredness", "पावन चिन्हित"),
         ("Tivra", "तीव्र", "sharp, energetic", "प्रखर, तेज")],
        [("Tithi", "तिथि", "lunar day, sacred time", "शुभ तिथि"),
         ("Titiksha", "तितिक्षा", "quiet endurance", "धैर्य, सहनशीलता")],
    ),
    "तू": (
        [("Tushit", "तुषित", "contented celestial", "संतुष्ट, दिव्य"),
         ("Turya", "तुर्य", "fourth spiritual state", "चतुर्थ ब्रह्म अवस्था")],
        [("Tuli", "तुली", "painter's brush, delicate", "कलात्मक तूलिका"),
         ("Tulika", "तुलिका", "fine artistry", "कोमल कला")],
    ),
    "ते": (
        [("Tejveer", "तेजवीर", "brilliant and brave", "तेजस्वी और वीर"),
         ("Tejomay", "तेजोमय", "full of splendor", "तेज से पूर्ण")],
        [("Tejasi", "तेजसी", "luminous spirit", "प्रकाशमयी"),
         ("Tejali", "तेजली", "radiant glow", "चमकती आभा")],
    ),
    "तो": (
        [("Toshit", "तोषित", "pleased, tranquil", "प्रसन्न, शांत"),
         ("Tomar", "तोमर", "ancient warrior clan", "वीर क्षत्रिय वंश")],
        [("Toshika", "तोषिका", "bringer of joy", "प्रसन्नता देने वाली"),
         ("Toral", "तोरल", "revered folk saint", "पूज्य संत")],
    ),
    # Anuradha: ना, नी, नू, ने
    "ना": (
        [("Nakul", "नकुल", "clever, handsome Pandava", "पांडव नकुल"),
         ("Narayan", "नारायण", "Lord Vishnu", "भगवान विष्णु")],
        [("Nandini", "नंदिनी", "joy-giver, Durga", "आनंददायिनी, दुर्गा"),
         ("Navya", "नव्या", "praiseworthy, fresh", "प्रशंसनीय, नवीन")],
    ),
    "नी": (
        [("Nikhil", "निखिल", "complete, universal", "संपूर्ण, विश्वव्यापी"),
         ("Nirav", "नीरव", "serene, quiet", "शांत, निश्चल")],
        [("Niharika", "नीहारिका", "dew drops, nebula", "ओस की बूंदें"),
         ("Nidhi", "निधि", "treasure of virtues", "गुणों का भंडार")],
    ),
    "नू": (
        [("Nutan", "नूतन", "fresh, auspicious start", "नवीन, शुभ"),
         ("Nrip", "नृप", "noble king", "प्रतापी राजा")],
        [("Nutan", "नूतना", "ever new and radiant", "सदैव नवीन"),
         ("Nupur", "नूपुर", "graceful anklet", "मधुर पायल")],
    ),
    "ने": (
        [("Neeraj", "नीरज", "lotus born of water", "कमल"),
         ("Netra", "नेत्र", "leader, perceptive eye", "मार्गदर्शक, दृष्टि")],
        [("Neha", "नेहा", "affection, rain", "स्नेह, प्रेम"),
         ("Netrika", "नेत्रिका", "graceful eyes", "सुंदर नयन")],
    ),
    # Jyeshtha: नो, या, यी, यू
    "नो": (
        [("Nohar", "नोहर", "charming, radiant", "मनोहर"),
         ("Noshir", "नोशिर", "eternal light", "अमर ज्योति")],
        [("Noyonika", "नोयोनिका", "enchanting eyes", "आकर्षक नयन"),
         ("Nomita", "नोमिता", "modest, gentle", "विनम्र")],
    ),
    "या": (
        [("Yash", "यश", "glory, success", "कीर्ति, सफलता"),
         ("Yatharth", "यथार्थ", "truth, reality", "सत्य, वास्तविकता")],
        [("Yamini", "यामिनी", "starlit night", "चांदनी रात"),
         ("Yashoda", "यशोदा", "bestower of glory, Krishna's mother", "माता यशोदा")],
    ),
    "यी": (
        [("Yogesh", "योगेश", "Lord Krishna, master of yoga", "योग के स्वामी"),
         ("Yashwant", "यशवंत", "glorious, victorious", "यशस्वी")],
        [("Yashita", "यशिता", "successful, renowned", "सफल, प्रसिद्ध"),
         ("Yashika", "यशिका", "one who attains fame", "यश प्राप्त करने वाली")],
    ),
    "यू": (
        [("Yuvraj", "युवराज", "crown prince", "राजकुमार"),
         ("Yug", "युग", "era, timeless epoch", "युग, काल")],
        [("Yutika", "युतिका", "flower, multitude", "पुष्प, समृद्ध"),
         ("Yuvika", "युविका", "young maiden", "तरुणी")],
    ),
    # Mula: ये, यो, भा, भी
    "ये": (
        [("Yeshwant", "येशवंत", "illustrious, triumphant", "प्रतापी, विजयी"),
         ("Yejur", "येजुर", "sacred Yajur chant", "पवित्र यजुर्वेद मंत्र")],
        [("Yashvi", "यशवी", "crowned with fame", "यशस्विनी"),
         ("Yesha", "येशा", "fame and grace", "कीर्ति और कृपा")],
    ),
    "यो": (
        [("Yogendra", "योगेंद्र", "king of yogis", "योगियों के राजा"),
         ("Yashpal", "यशपाल", "protector of honor", "गौरव के रक्षक")],
        [("Yogita", "योगिता", "focused, balanced", "संयमित, एकाग्र"),
         ("Yoshita", "योषिता", "noble woman", "श्रेष्ठ नारी")],
    ),
    "भा": (
        [("Bhavesh", "भावेश", "lord of emotions, Shiva", "भगवान शिव"),
         ("Bhaskar", "भास्कर", "the Sun, illuminator", "सूर्य देव")],
        [("Bhavya", "भव्या", "grand, virtuous", "दिव्य, महान"),
         ("Bhanu", "भानु", "radiant sun", "सूर्य किरण")],
    ),
    "भी": (
        [("Bhishma", "भीष्म", "resolute vow, Mahabharata patriarch", "दृढ़ प्रतिज्ञ"),
         ("Bhim", "भीम", "mighty, heroic", "महाबली")],
        [("Bhavna", "भावना", "good feelings, meditation", "शुभ भाव"),
         ("Bhimika", "भीमिका", "strong and pure", "सबल और पावन")],
    ),
    # Purva Ashadha: भू, धा, फा, ढा
    "भू": (
        [("Bhuvan", "भुवन", "the cosmos, palace", "तीनों लोक"),
         ("Bhupendra", "भूपेंद्र", "king of kings", "सम्राट")],
        [("Bhumi", "भूमि", "Mother Earth", "पृथ्वी"),
         ("Bhuvana", "भुवना", "goddess of the earth", "धरती माता")],
    ),
    "धा": (
        [("Dharmesh", "धर्मेश", "lord of dharma", "धर्म के स्वामी"),
         ("Dhaval", "धवल", "pure white, radiant", "निर्मल, उज्ज्वल")],
        [("Dhara", "धारा", "constant flow, the Earth", "अविरल धारा, पृथ्वी"),
         ("Dhanya", "धान्या", "blessed, grateful", "सौभाग्यशाली")],
    ),
    "फा": (
        [("Phalgun", "फाल्गुन", "month of spring, Arjuna", "वसंत माह, अर्जुन"),
         ("Phani", "फणी", "serpent-king Shesha, wise", "शेषनाग, ज्ञानी")],
        [("Phalguni", "फाल्गुनी", "born in auspicious spring", "मंगल वसंत की"),
         ("Phool", "फूल", "blossom", "पुष्प")],
    ),
    "ढा": (
        [("Dheeraj", "धीरज", "patience, fortitude", "धैर्य, सहनशीलता"),
         ("Dhruv", "ध्रुव", "immovable pole star", "अटल ध्रुव तारा")],
        [("Dhriti", "धृति", "steadfastness, courage", "धैर्य, दृढ़ता"),
         ("Dhwani", "ध्वनि", "sacred sound, melody", "मधुर स्वर")],
    ),
    # Uttara Ashadha: भे, भो, जा, जी
    "भे": (
        [("Bherav", "भैरव", "Lord Shiva, fearless protector", "निडर रक्षक शिव"),
         ("Bheshaj", "भेषज", "healer, Lord Vishnu", "आरोग्यदाता विष्णु")],
        [("Bheravi", "भैरवी", "Devi Bhairavi, classical raga", "देवी भैरवी, राग"),
         ("Bhela", "भेला", "gentle companion", "मृदु संगिनी")],
    ),
    "भो": (
        [("Bhola", "भोला", "innocent Lord Shiva", "भोलेनाथ शिव"),
         ("Bhupesh", "भूपेश", "protector of the realm", "राजा")],
        [("Bhoomi", "भूमि", "the Earth", "धरा"),
         ("Bhogini", "भोगिनी", "prosperous, fortunate", "समृद्धिशाली")],
    ),
    "जा": (
        [("Jai", "जय", "victory, triumph", "विजय"),
         ("Janak", "जनक", "creator, father of Sita", "राजा जनक")],
        [("Janaki", "जानकी", "Goddess Sita", "माता सीता"),
         ("Janhavi", "जाह्नवी", "sacred river Ganga", "पवित्र गंगा")],
    ),
    "जी": (
        [("Jitesh", "जितेश", "lord of victory", "विजय के स्वामी"),
         ("Jivansh", "जीवांश", "essence of life", "जीवन का अंश")],
        [("Jiya", "जिया", "heart, life", "हृदय, जीवन"),
         ("Jivika", "जीविका", "source of life", "जीवनदायिनी")],
    ),
    # Abhijit: जू, जे, जो, खा
    "जू": (
        [("Jugal", "जुगल", "eternal pair, Krishna", "युगल किशोर"),
         ("Juhit", "जुहित", "jasmine-fresh", "जूही सा ताज़ा")],
        [("Juhi", "जूही", "fragrant jasmine flower", "सुगंधित जूही"),
         ("Jui", "जुई", "jasmine blossom", "कोमल कली")],
    ),
    "जे": (
        [("Jayant", "जयंत", "victorious, Indra's son", "विजेता"),
         ("Jeyesh", "जेयेश", "triumphant lord", "विजयी स्वामी")],
        [("Jeya", "जेया", "victorious, Durga", "विजया, दुर्गा"),
         ("Jeshna", "जेश्ना", "radiant dawn", "उज्ज्वल प्रभात")],
    ),
    "जो": (
        [("Jotin", "जोतिन", "luminous light", "ज्योतिर्मय"),
         ("Jorawar", "जोरावर", "powerful, brave", "बलशाली, वीर")],
        [("Jyoti", "ज्योति", "sacred flame, light", "दिव्य ज्योति"),
         ("Joshna", "जोश्ना", "moonlight glow", "चांदनी")],
    ),
    "खा": (
        [("Kushagra", "कुशाग्र", "sharp-minded", "तीव्र बुद्धि"),
         ("Khagesh", "खगेश", "Garuda, lord of skies", "गरुड़, आकाश के स्वामी")],
        [("Khyati", "ख्याति", "renown, fame", "यश, कीर्ति"),
         ("Khanak", "खनक", "sweet chime", "मधुर झंकार")],
    ),
    # Shravana: खी, खू, खे, खो
    "खी": (
        [("Kshiraj", "क्षीरज", "moon born from ocean of milk", "समुद्र से उत्पन्न चंद्रमा"),
         ("Khilesh", "खिलेश", "blossoming lord", "प्रफुल्लित")],
        [("Kshiti", "क्षिति", "the Earth", "पृथ्वी"),
         ("Kshama", "क्षमा", "forgiving grace", "करुणा, क्षमा")],
    ),
    "खू": (
        [("Khushal", "खुशाल", "prosperous, joyful", "समृद्ध, प्रसन्न"),
         ("Khush", "खुश", "happy and serene", "आनंदित")],
        [("Khushi", "खुशी", "joy, delight", "प्रसन्नता"),
         ("Khushboo", "खुशबू", "pure fragrance", "सुगंध")],
    ),
    "खे": (
        [("Khem", "खेम", "well-being, auspicious", "मंगल, कुशलता"),
         ("Khemchand", "खेमचंद", "auspicious moon", "शुभ चंद्र")],
        [("Khema", "खेमा", "peaceful refuge", "शांत आश्रय"),
         ("Kheli", "खेली", "joyful melody", "प्रसन्न खेल")],
    ),
    "खो": (
        [("Khodal", "खोडल", "blessed devotee", "सौभाग्यशाली"),
         ("Khosla", "खोसला", "resolute heart", "दृढ़ संकल्प")],
        [("Khodiyar", "खोडियार", "protective Mother Goddess", "माता खोडियार"),
         ("Khoyali", "खोयाली", "dreamy grace", "स्वप्निल शोभा")],
    ),
    # Dhanishta: गा, गी, गू, गे
    "गा": (
        [("Gagan", "गगन", "vast sky", "विशाल आकाश"),
         ("Gaurav", "गौरव", "honor, dignity", "सम्मान, गरिमा")],
        [("Gargi", "गार्गी", "ancient Vedic scholar", "वैदिक विदुषी गार्गी"),
         ("Gayatri", "गायत्री", "sacred Vedic hymn", "गायत्री मंत्र")],
    ),
    "गी": (
        [("Girish", "गीरीश", "lord of mountains, Shiva", "भगवान शिव"),
         ("Gitan", "गीतान", "sacred song", "पवित्र गीत")],
        [("Geeta", "गीता", "sacred Bhagavad Gita", "श्रीमद्भगवद्गीता"),
         ("Geetanjali", "गीतांजलि", "offering of songs", "गीतों की अंजलि")],
    ),
    "गू": (
        [("Gunjan", "गुंजन", "sweet humming", "मधुर गुंजार"),
         ("Gurudev", "गुरुदेव", "revered teacher", "पूज्य गुरु")],
        [("Gunjita", "गुंजिता", "musical hum", "मधुर ध्वनि"),
         ("Gunita", "गुणिता", "virtuous, talented", "गुणवती")],
    ),
    "गे": (
        [("Gehan", "गेहन", "deep wisdom", "गहन ज्ञान"),
         ("Geyash", "गेयश", "worthy of praise", "स्तुति योग्य")],
        [("Geya", "गेया", "melodious song", "मधुर गान"),
         ("Gehna", "गेहना", "precious jewel", "अनमोल रत्न")],
    ),
    # Shatabhisha: गो, सा, सी, सू
    "गो": (
        [("Gopal", "गोपाल", "Lord Krishna, protector of cows", "श्रीकृष्ण"),
         ("Govind", "गोविंद", "Lord Krishna", "श्रीकृष्ण")],
        [("Gauri", "गौरी", "fair Goddess Parvati", "माता पार्वती"),
         ("Gomti", "गोमती", "sacred river", "पवित्र गोमती नदी")],
    ),
    "सा": (
        [("Samarth", "समर्थ", "capable, strong", "सक्षम, बलशाली"),
         ("Sagar", "सागर", "deep ocean", "विशाल सागर"),
         ("Sahil", "साहिल", "guide, shore", "मार्गदर्शक")],
        [("Saanvi", "सान्वी", "Goddess Lakshmi", "माता लक्ष्मी"),
         ("Sadhana", "साधना", "devoted practice", "तपस्या, आराधना"),
         ("Sarita", "सरिता", "pure flowing river", "पवित्र नदी")],
    ),
    "सी": (
        [("Siddharth", "सिद्धार्थ", "accomplished goal, Buddha", "गौतम बुद्ध"),
         ("Siddhesh", "सिद्धेश", "lord of perfection", "सिद्धि के स्वामी")],
        [("Sita", "सीता", "Goddess Sita", "माता सीता"),
         ("Simran", "सिमरन", "mindful remembrance of God", "ईश्वर स्मरण")],
    ),
    "सू": (
        [("Surya", "सूर्य", "the Sun god", "सूर्य देव"),
         ("Sushant", "सुशांत", "deeply peaceful", "अत्यंत शांत")],
        [("Sunita", "सुनीता", "well-conducted, wise", "सद्गुणी"),
         ("Suhani", "सुहानी", "pleasant, radiant", "मनोहारी")],
    ),
    # Purva Bhadrapada: से, सो, दा, दी
    "से": (
        [("Senajit", "सेनजित", "victor of armies", "विजेता"),
         ("Sevak", "सेवक", "devoted servant of truth", "सत्य सेवक")],
        [("Sejal", "सेजल", "pure flowing water", "निर्मल जल"),
         ("Setu", "सेतु", "sacred bridge", "पवित्र सेतु")],
    ),
    "सो": (
        [("Somesh", "सोमेश", "lord of Moon, Shiva", "भगवान शिव"),
         ("Sohan", "सोहन", "handsome, charming", "सुंदर, आकर्षक")],
        [("Sonal", "सोनल", "golden grace", "स्वर्णमयी"),
         ("Somya", "सौम्या", "gentle, moonlit", "कोमल, सौम्य")],
    ),
    "दा": (
        [("Darshan", "दर्शन", "sacred vision, insight", "दिव्य दर्शन"),
         ("Dayanand", "दयानंद", "joy of compassion", "करुणा और आनंद")],
        [("Damayanti", "दमयंती", "soothing, virtuous queen", "विदुषी रानी"),
         ("Daya", "दया", "compassion", "करुणा")],
    ),
    "दी": (
        [("Deepak", "दीपक", "illuminating lamp", "प्रकाश दीपक"),
         ("Dinesh", "दिनेश", "lord of the day, Sun", "सूर्य देव")],
        [("Deepika", "दीपिका", "gentle lamp", "छोटी ज्योति"),
         ("Divyani", "दिव्यानी", "divine melody", "दैवी वाणी")],
    ),
    # Uttara Bhadrapada: दू, थ, झ, ञ
    "दू": (
        [("Durjay", "दुर्जय", "unconquerable", "अजेय"),
         ("Dulal", "दुलाल", "cherished, beloved", "लाडला, प्रिय")],
        [("Durva", "दूर्वा", "sacred offering grass", "पवित्र दूर्वा"),
         ("Duhita", "दुहिता", "beloved daughter", "पुत्री")],
    ),
    "थ": (
        [("Tharun", "थरुण", "youthful vigor", "ऊर्जावान युवा"),
         ("Thanesh", "थनेश", "lord of auspiciousness", "मंगल स्वामी")],
        [("Thanvi", "थन्वी", "graceful, Lakshmi", "सौम्य लक्ष्मी"),
         ("Tharani", "थराणी", "Earth, sustaining", "धरणी")],
    ),
    "झ": (
        [("Jhankar", "झंकार", "musical resonance", "मधुर झंकार"),
         ("Jhalak", "झलक", "bright glimpse", "उज्ज्वल आभा")],
        [("Jhilmil", "झिलमिल", "sparkling starlight", "चमकती किरण"),
         ("Jharna", "झरना", "pure mountain spring", "निर्मल जलधारा")],
    ),
    "ञ": (
        [("Nyanesh", "ज्ञानेश", "lord of wisdom", "ज्ञान के स्वामी"),
         ("Nyansh", "ज्ञांश", "spark of wisdom", "ज्ञान का अंश")],
        [("Nyanvi", "ज्ञान्वी", "embodiment of wisdom", "ज्ञानमयी"),
         ("Nyanika", "ज्ञानिका", "enlightened", "प्रबुद्ध")],
    ),
    # Revati: दे, दो, चा, ची
    "दे": (
        [("Dev", "देव", "divine, luminous", "देव स्वरूप"),
         ("Devrat", "देवव्रत", "steadfast Bhishma", "दृढ़व्रती")],
        [("Devi", "देवी", "goddess, radiant", "माता देवी"),
         ("Devanshi", "देवांशी", "divine essence", "ईश्वर का अंश")],
    ),
    "दो": (
        [("Doresh", "दोरेश", "firm protector", "रक्षक"),
         ("Dosha", "दोषा", "tranquil evening", "शांत संध्या")],
        [("Dola", "दोला", "graceful", "सुंदर"),
         ("Dorika", "दोरिका", "sacred bond", "पवित्र बंधन")],
    ),
    "चा": (
        [("Chanakya", "चाणक्य", "wise strategist", "प्रखर नीतिज्ञ"),
         ("Charu", "चारु", "graceful, radiant", "मनोहर, सुंदर")],
        [("Charvi", "चार्वी", "lovely, virtuous", "सुंदरी, गुणवती"),
         ("Chandni", "चांदनी", "moonlight", "चंद्र प्रकाश")],
    ),
    "ची": (
        [("Chirag", "चिराग", "bright lamp", "उज्ज्वल दीप"),
         ("Chinmay", "चिन्मय", "pure consciousness, Ganesha", "चैतन्य, गणेश")],
        [("Chitra", "चित्रा", "bright jewel, art", "सुंदर कला, चित्रा नक्षत्र"),
         ("Chintan", "चिंतनी", "thoughtful grace", "मननशील")],
    ),
}

_EXTRA_NAMES: dict[str, tuple[list[tuple[str, str, str, str]], list[tuple[str, str, str, str]]]] = {
    "चू": ([("Chudak", "चूडक", "crowned leader", "शीर्ष नायक"), ("Chudanand", "चूडानंद", "bliss of the crown", "सर्वोच्च आनंद"), ("Chudendra", "चूडेंद्र", "lord of gems", "रत्नेश")],
           [("Chudamayi", "चूडामयी", "ornamented with wisdom", "ज्ञान रत्नमयी"), ("Chudeshwari", "चूडेश्वरी", "crowned goddess", "देवी रूप"), ("Chudangi", "चूडांगी", "graceful crest", "शोभामयी")]),
    "चे": ([("Chetanya", "चेतन्य", "awakened soul", "जागृत आत्मा"), ("Chetanesh", "चेतनेश", "lord of consciousness", "चेतना के स्वामी"), ("Chetras", "चेतरस", "sharp intellect", "तीव्र बुद्धि")],
           [("Chetali", "चेताली", "radiant dawn", "उज्ज्वल किरण"), ("Chetna", "चेतनामयी", "inspired spirit", "प्रेरित चेतना"), ("Chethana", "चेथना", "vigorous mind", "सजग मन")]),
    "चो": ([("Cholesh", "चोलेश", "noble ruler", "महान शासक"), ("Chokshaj", "चोक्षज", "born pure", "शुद्ध स्वरूप"), ("Chodan", "चोदन", "inspiring guide", "प्रेरक")],
           [("Chola", "चोला", "ancient auspicious lineage", "गौरवशाली वंश"), ("Chokshita", "चोक्षिता", "refined and pure", "पवित्र व सुसंस्कृत"), ("Chodita", "चोदिता", "inspired heart", "प्रेरित")]),
    "ला": ([("Lakshman", "लक्ष्मण", "auspicious, Rama's brother", "श्रीराम के अनुज"), ("Laksh", "लक्ष", "focused aim", "निश्चित लक्ष्य"), ("Lakshmanan", "लक्ष्मणन", "virtuous hero", "सद्गुणी वीर")],
           [("Lavani", "लावनी", "sweet melody", "मधुर धुन"), ("Lakshita", "लक्षिता", "distinguished, aimed", "विशिष्ट, लक्ष्यित"), ("Latika", "लतिका", "graceful creeper", "सुकोमल लता")]),
    "ली": ([("Liladhar", "लीलाधर", "Lord Krishna", "भगवान कृष्ण"), ("Likhith", "लिखित", "scholar, writer", "विद्वान लेखक"), ("Lishan", "लीशन", "compassionate light", "दयालु प्रकाश")],
           [("Lisha", "लीशा", "noble and serene", "श्रेष्ठ, शांत"), ("Leelavati", "लीलावती", "graceful sage's daughter", "विदुषी लीलावती"), ("Liyana", "लियाना", "tender and luminous", "कोमल, दीप्त")]),
    "लू": ([("Luvkush", "लवकुश", "valiant twin princes", "वीर राजकुमार"), ("Luhas", "लुहास", "joyful dawn", "प्रसन्न प्रभात"), ("Lutesh", "लूटेश", "cherished prince", "प्रिय राजकुमार")],
           [("Luna", "लूना", "moonlit beauty", "चांदनी"), ("Luvanya", "लुवन्या", "gentle grace", "मृदु सौंदर्य"), ("Luvika", "लुविका", "loving spirit", "स्नेहमयी")]),
    "ले": ([("Lekhan", "लेखन", "expressive thinker", "सृजनशील विचारक"), ("Lekhesh", "लेखेश", "lord of destiny", "भाग्य के स्वामी"), ("Lelesh", "लेलेश", "playful joy", "प्रसन्नचित्त")],
           [("Lekhani", "लेखनी", "sacred pen, Saraswati", "सरस्वती की लेखनी"), ("Leya", "लेया", "devoted heart", "समर्पित"), ("Lesha", "लेशा", "refined brilliance", "उज्ज्वल किरण")]),
    "लो": ([("Loknath", "लोकनाथ", "lord of the universe", "जगत के नाथ"), ("Lokeshwar", "लोकेश्वर", "Lord Shiva", "भगवान शिव"), ("Lomash", "लोमश", "ancient Vedic sage", "वैदिक ऋषि लोमश")],
           [("Lopamudra", "लोपामुद्रा", "Vedic philosopher-poetess", "वैदिक विदुषी"), ("Lohita", "लोहिता", "crimson ruby glow", "अरुण आभा"), ("Lokita", "लोकिता", "enlightened", "प्रबुद्ध")]),
    "आ": ([("Aarush", "आरुष", "first ray of morning sun", "प्रातःकाल की पहली किरण"), ("Aaradhya", "आराध्य", "worthy of worship", "पूजनीय"), ("Akarsh", "आकर्ष", "magnetic charm", "आकर्षण")],
           [("Aaradhya", "आराध्या", "revered, blessed", "पूज्या, सौभाग्यवती"), ("Aakriti", "आकृति", "graceful form", "सुंदर रूप"), ("Aashna", "आश्ना", "devoted friend", "स्नेहिल संगिनी")]),
    "ई": ([("Ishir", "ईशिर", "vigorous, Agni", "अग्नि सा तेजस्वी"), ("Ishit", "ईशित", "supreme ruler", "सर्वोच्च स्वामी"), ("Ishant", "ईशांत", "calm divine light", "शांत प्रकाश")],
           [("Ishani", "ईशानी", "Goddess Durga", "देवी दुर्गा"), ("Ishwari", "ईश्वरी", "Supreme Goddess", "परमेश्वरी"), ("Ishika", "ईशिका", "sacred brush, arrow", "पवित्र तूलिका")]),
    "उ": ([("Uday", "उदय", "rising sun", "सूर्योदय"), ("Udit", "उदित", "risen, shining", "प्रकाशित"), ("Umang", "उमंग", "enthusiasm, joy", "उत्साह, हर्ष")],
           [("Unnati", "उन्नति", "progress, elevation", "प्रगति, उत्थान"), ("Urvashi", "उर्वशी", "celestial grace", "अप्सरा उर्वशी"), ("Urmila", "उर्मिला", "humble and devoted", "सदाचारिणी उर्मिला")]),
    "ए": ([("Ekant", "एकांत", "focused serenity", "शांत, एकाग्र"), ("Eeshwar", "एश्वर", "prosperous lord", "ऐश्वर्यशाली"), ("Ekadant", "एकदंत", "Lord Ganesha", "भगवान गणेश")],
           [("Ekisha", "एकीशा", "one supreme goddess", "एकमात्र स्वामिनी"), ("Elina", "एलिना", "pure, intelligent", "पवित्र, बुद्धिमती"), ("Ekavali", "एकावली", "single pearl garland", "मोतियों की माला")]),
    "ओ": ([("Omprakash", "ओमप्रकाश", "sacred light of Om", "ओंकार का प्रकाश"), ("Omesh", "ओमेश", "lord of the sacred Om", "प्रणव स्वामी"), ("Oshin", "ओशिन", "oceanic calm", "सागर सा शांत")],
           [("Ojal", "ओजल", "radiant vision", "तेजस्वी दृष्टि"), ("Omvati", "ओमवती", "sacred and auspicious", "पावन, शुभ"), ("Oshika", "ओशिका", "morning dewdrop", "प्रातःकाल की ओस")]),
    "वा": ([("Vasu", "वासु", "wealth, celestial light", "धन, दिव्य प्रकाश"), ("Vatsal", "वात्सल्य", "affectionate, loving", "स्नेहपूर्ण"), ("Vayu", "वायु", "vital life-breath", "प्राण वायु")],
           [("Vanshika", "वांशिका", "flute of Krishna", "श्रीकृष्ण की बांसुरी"), ("Vasundhara", "वासुंधरा", "the Earth, bearer of wealth", "पृथ्वी"), ("Varsha", "वर्षा", "sacred rain", "शुभ वर्षा")]),
    "वी": ([("Vinay", "विनय", "humility, good conduct", "विनम्रता, सुशीलता"), ("Vishal", "विशाल", "magnanimous, vast", "महान, विशाल"), ("Vivek", "विवेक", "wisdom, discernment", "सद्विवेक")],
           [("Vismaya", "विस्मया", "marvelous grace", "अद्भुत शोभा"), ("Vishakha", "विशाखा", "star-lit, auspicious", "शुभ नक्षत्र"), ("Vijaya", "विजया", "victorious", "विजयिनी")]),
    "वू": ([("Vrihan", "वृहन", "great, noble", "महान"), ("Vrishank", "वृषांक", "Lord Shiva", "भगवान शिव"), ("Vrijesh", "वृजेश", "Lord Krishna of Vraja", "ब्रज के स्वामी")],
           [("Vrijali", "वृजाली", "blossoming Vraja garden", "ब्रज की शोभा"), ("Vrishali", "वृषाली", "prosperous and gentle", "समृद्ध, सौम्या"), ("Vritika", "वृतिका", "thoughtful, steady", "विचारशील")]),
    "वे": ([("Venkat", "वेंकट", "Lord Vishnu", "भगवान विष्णु"), ("Vedish", "वेदिश", "lord of the Vedas", "वेदों के स्वामी"), ("Veyant", "वेयंत", "wise victor", "ज्ञानी विजेता")],
           [("Vedanshi", "वेदांशी", "essence of the Vedas", "वेदों का अंश"), ("Venika", "वेनिका", "sacred river stream", "पवित्र धारा"), ("Vennela", "वेनेला", "cool moonlight", "शरद चांदनी")]),
    "वो": ([("Votrik", "वोत्रिक", "steadfast guardian", "दृढ़ रक्षक"), ("Voshwan", "वोश्वन", "luminous star", "चमकता तारा"), ("Vomesh", "वोमेश", "lord of pure cosmos", "विश्व स्वामी")],
           [("Voshni", "वोश्नी", "bright ray of light", "उज्ज्वल किरण"), ("Votika", "वोतिका", "devoted and kind", "निष्ठावान"), ("Vomika", "वोमिका", "graceful star", "सुंदर नक्षत्र")]),
    "का": ([("Kailash", "काइलाश", "sacred abode of Shiva", "पवित्र कैलाश"), ("Kalpesh", "कल्पेश", "lord of perfection", "सिद्धि स्वामी"), ("Kamal", "कमल", "pure lotus", "पवित्र कमल")],
           [("Kamna", "कामना", "heart's pure wish", "शुभ इच्छा"), ("Kanak", "कनक", "pure gold", "शुद्ध स्वर्ण"), ("Kalpana", "कल्पना", "creative imagination", "रचनात्मकता")]),
    "की": ([("Kirtiwardhan", "कीर्तिवर्धन", "increaser of glory", "यश बढ़ाने वाला"), ("Kishore", "किशोर", "ever-youthful Krishna", "किशोर श्रीकृष्ण"), ("Kinshuk", "किंशुक", "flame of the forest flower", "पलाश पुष्प")],
           [("Kinnari", "किन्नरी", "celestial musician", "दिव्य गायिका"), ("Kirat", "कीरत", "divine praise", "ईश स्तुति"), ("Kimaya", "किमाया", "divine miracle", "ईश्वरीय चमत्कार")]),
    "कू": ([("Kuber", "कुबेर", "treasurer of wealth", "धन के देवता"), ("Kuldeep", "कुलदीप", "lamp of the lineage", "कुल का दीपक"), ("Kush", "कुश", "sacred grass, Rama's son", "श्रीराम के पुत्र")],
           [("Kumud", "कुमुद", "white water-lily", "श्वेत कमल"), ("Kusum", "कुसुम", "fragrant flower", "सुगंधित पुष्प"), ("Kunjal", "कुंजल", "cuckoo's song in grove", "मधुर कोकिला")]),
    "घ": ([("Ghanesh", "घनेश", "lord of rainclouds", "मेघों के स्वामी"), ("Ghatotkach", "घटोत्कच", "valiant Mahabharata hero", "महावीर"), ("Ghanendra", "घनेंद्र", "Indra of the clouds", "मेघराज")],
           [("Ghanishtha", "घनिष्ठा", "deeply affectionate", "अंतरंग स्नेह"), ("Ghanashree", "घनश्री", "graceful raga", "मधुर राग"), ("Ghazal", "ग़ज़ल", "poetic lyric", "मधुर गीत")]),
    "ङ": ([("Angiras", "अंगिरस", "Vedic sage", "वैदिक ऋषि अंगिरस"), ("Angesh", "अंगेश", "lord of virtues", "सद्गुण स्वामी"), ("Ngaj", "ङाज", "strong crest", "सबल शिखर")],
           [("Angadika", "अंगदिका", "golden armlet", "स्वर्ण आभूषण"), ("Angitha", "अंगिथा", "auspicious hymn", "शुभ स्तुति"), ("Nganvi", "ङान्वी", "graceful spirit", "सौम्या")]),
    "छ": ([("Chhabila", "छबीला", "charming and cheerful", "मनमोहक, हंसमुख"), ("Chhatresh", "छत्रेश", "protective canopy", "रक्षक"), ("Chhandak", "छंदक", "rhythmic and wise", "लयबद्ध")],
           [("Chhayaank", "छायांक", "moon-marked", "चंद्र चिन्हित"), ("Chhalika", "छलिका", "playful grace", "चंचल शोभा"), ("Chhandita", "छंदिता", "poetic harmony", "काव्यमयी")]),
    "के": ([("Keval", "केवल", "absolute unity", "परम एकत्व"), ("Kesar", "केसर", "fragrant saffron", "पावन केसर"), ("Ketak", "केतक", "radiant banner", "कीर्ति ध्वज")],
           [("Kesar", "केसरी", "golden saffron", "केसरिया आभा"), ("Keshavi", "केशवी", "beloved of Krishna", "श्रीकृष्ण प्रिया"), ("Kesarika", "केसरिका", "fragrant blossom", "सुगंधित कली")]),
    "को": ([("Kaushik", "कौशिक", "sage Vishwamitra, affectionate", "ऋषि विश्वामित्र"), ("Komalnath", "कोमलनाथ", "gentle lord", "सौम्य स्वामी"), ("Kotesh", "कोटेश", "sovereign protector", "सर्वोच्च रक्षक")],
           [("Komali", "कोमली", "delicate flower", "कोमल पुष्प"), ("Koshika", "कोशिका", "treasury of grace", "कृपा निधि"), ("Kaushalya", "कौशल्या", "skillful mother of Rama", "माता कौशल्या")]),
    "हा": ([("Harshvardhan", "हर्षवर्धन", "multiplier of joy", "आनंद बढ़ाने वाले"), ("Hardik", "हार्दिक", "heartfelt, sincere", "हृदय से शुद्ध"), ("Harish", "हरीश", "Lord Vishnu / Shiva", "श्रीहरि, शिव")],
           [("Harini", "हारिणी", "graceful deer, Lakshmi", "सौम्य मृगी, लक्ष्मी"), ("Harsha", "हर्षा", "delight, happiness", "प्रसन्नता"), ("Haarika", "हारिका", "Goddess Parvati", "देवी पार्वती")]),
    "ही": ([("Hiren", "हीरेंद्र", "lord of diamonds", "रत्नों के राजा"), ("Hiranyak", "हिरण्यक", "golden radiance", "स्वर्ण तेज"), ("Hitarth", "हितार्थ", "noble-hearted", "परोपकारी")],
           [("Heena", "हीना", "fragrant henna blossom", "मेहंदी की महक"), ("Heer", "हीर", "radiant diamond", "अनमोल हीरा"), ("Hitaishi", "हितैषी", "benevolent well-wisher", "शुभचिंतक")]),
    "हू": ([("Hunan", "हुनान", "gifted with talent", "गुणवान"), ("Hritvik", "हृत्विक", "sacred priest", "वैदिक ऋत्विक"), ("Hridyansh", "हृदयांश", "part of the heart", "हृदय का अंश")],
           [("Hridaya", "हृदया", "warm-hearted", "सहृदया"), ("Hunar", "हुनरी", "artistic excellence", "कला निपुण"), ("Hridayini", "हृदयिनी", "compassionate soul", "करुणामयी")]),
    "हे": ([("Hemendra", "हेमेंद्र", "lord of gold", "स्वर्ण स्वामी"), ("Het", "हेत", "pure affection", "निर्मल प्रेम"), ("Hemanth", "हेमंथ", "calm golden season", "सुखद ऋतु")],
           [("Hemlata", "हेमलता", "golden vine", "स्वर्ण लता"), ("Hetal", "हेतल", "loving and friendly", "स्नेही, मित्रवत"), ("Hemakshi", "हेमाक्षी", "golden-eyed goddess", "स्वर्ण नयना")]),
    "हो": ([("Hosh", "होश", "mindful awareness", "जागरूकता"), ("Hotresh", "होत्रेश", "lord of sacred fire", "यज्ञ स्वामी"), ("Hitesh", "होतेश", "kind protector", "दयालु रक्षक")],
           [("Holika", "होलिका", "festive auspicious flame", "मंगल ज्योति"), ("Hoshika", "होशिका", "bright intellect", "प्रखर बुद्धि"), ("Homavati", "होमवती", "sacred yajna flame", "यज्ञमयी")]),
    "डा": ([("Dakshay", "दाक्षाय", "expert, celestial", "निपुण"), ("Darsh", "दर्श", "vision of Lord Krishna", "श्रीकृष्ण दर्शन"), ("Daman", "दमन", "self-controlled hero", "जितेंद्रिय वीर")],
           [("Dakshayani", "दाक्षायणी", "Goddess Parvati", "देवी पार्वती"), ("Darpana", "दर्पणा", "clear mirror", "निर्मल दर्पण"), ("Dakshita", "दक्षिता", "capable and skilled", "कुशल, निपुण")]),
    "डी": ([("Dipesh", "दीपेश", "lord of light", "प्रकाश के स्वामी"), ("Divit", "दिवित", "immortal light", "अमर ज्योति"), ("Diptanshu", "दीप्तांशु", "radiant sun", "सूर्य")],
           [("Disha", "दिशा", "right direction", "शुभ दिशा"), ("Deepti", "दीप्ति", "glowing radiance", "ज्योतिर्मयी आभा"), ("Diksha", "दीक्षा", "sacred initiation", "पावन दीक्षा")]),
    "डू": ([("Durgadas", "दुर्गादास", "devoted hero of Durga", "माता दुर्गा के भक्त"), ("Durgeshwar", "दुर्गेश्वर", "guardian king", "दुर्ग स्वामी"), ("Dular", "दुलार", "cherished love", "स्नेह, दुलार")],
           [("Durgeshwari", "दुर्गेश्वरी", "Goddess Durga", "देवी दुर्गा"), ("Durgavati", "दुर्गावती", "valiant queen", "वीरांगना रानी"), ("Dulari", "दुलारी", "beloved daughter", "लाडली")]),
    "डे": ([("Devavrat", "देवव्रत", "steadfast vow", "दृढ़ संकल्प"), ("Devarsh", "देवर्ष", "divine gift", "ईश्वरीय वरदान"), ("Devendra", "देवेंद्र", "king of the devas", "देवराज इंद्र")],
           [("Devaki", "देवकी", "mother of Lord Krishna", "माता देवकी"), ("Devyani", "देवयानी", "chariot of the gods", "देवकन्या"), ("Devanshi", "देवांशी", "divine spark", "ईश्वर अंश")]),
    "डो": ([("Doreshwar", "दोरेश्वर", "lord of harmony", "सामंजस्य स्वामी"), ("Dolendra", "डोलेंद्र", "graceful leader", "शालीन नायक"), ("Doman", "डोमन", "steadfast heart", "स्थिर मन")],
           [("Doli", "डोली", "bridal joy", "मंगल डोली"), ("Domini", "डोमिनी", "dignified lady", "गौरवमयी"), ("Dorita", "डोरिता", "sacred thread", "पवित्र सूत्र")]),
    "मा": ([("Manan", "मनन", "deep reflection", "गहन चिंतन"), ("Mayank", "मायांक", "serene moon", "चंद्रमा"), ("Mahir", "माहिर", "skilled expert", "निपुण, दक्ष")],
           [("Madhuri", "माधुरी", "sweet grace", "मधुरता"), ("Mahima", "माहिमा", "divine greatness", "महिमा"), ("Malini", "मालिनी", "fragrant garland-bearer", "सुगंधित माला")]),
    "मी": ([("Mitul", "मितुल", "measured, true friend", "सच्चा मित्र"), ("Mitesh", "मीतेश", "lord of friendship", "मित्रता के स्वामी"), ("Minar", "मीनार", "guiding beacon", "मार्गदर्शक स्तंभ")],
           [("Meenal", "मीनल", "precious gem", "अनमोल रत्न"), ("Mitali", "मिताली", "warm friendship", "सच्ची मित्रता"), ("Megha", "मीघा", "graceful cloud", "श्याम मेघ")]),
    "मू": ([("Muralidhar", "मुरलीधर", "Lord Krishna with flute", "बांसुरी वाले कृष्ण"), ("Murari", "मुरारी", "Lord Krishna", "श्रीकृष्ण"), ("Munjal", "मुंजाल", "noble sage", "श्रेष्ठ ऋषि")],
           [("Murali", "मुरली", "divine flute", "पवित्र बांसुरी"), ("Mukti", "मुक्ति", "liberation, peace", "मोक्ष, शांति"), ("Mrunalini", "मृणालिनी", "lotus stem", "कमल नाल")]),
    "मे": ([("Meher", "मेहेर", "benevolence, the Sun", "कृपा, सूर्य"), ("Meghnad", "मेघनाद", "thunderous courage", "गंभीर नाद"), ("Medhansh", "मेधांश", "born with sharp wisdom", "बुद्धि का अंश")],
           [("Meenakshi", "मेनाक्षी", "auspicious-eyed", "सुंदर नेत्रा"), ("Meera", "मेरा", "pure devotion", "भक्तिमयी"), ("Menaka", "मेनका", "celestial grace", "दिव्य अप्सरा")]),
    "मो": ([("Mohit", "मोहित", "charmed, graceful", "मनमोहक"), ("Modak", "मोदक", "bringer of joy, Ganesha", "आनंददायक"), ("Mokshit", "मोक्षित", "liberated soul", "मुक्त आत्मा")],
           [("Mokshita", "मोक्षिता", "free and serene", "मुक्त, शांत"), ("Mouli", "मौली", "sacred crown thread", "पावन कलावा"), ("Monisha", "मोनिषा", "wise intellect", "बुद्धिमती")]),
    "टा": ([("Tanay", "टनय", "beloved son", "प्रिय पुत्र"), ("Taraknath", "टारकनाथ", "Lord Shiva, savior", "भगवान शिव"), ("Tanuj", "तनुज", "son", "पुत्र")],
           [("Tanushri", "टनुश्री", "graceful beauty", "सुंदर शोभा"), ("Tanya", "तान्या", "fairy queen, worthy", "योग्य, सुंदर"), ("Tamanna", "तमन्ना", "heart's aspiration", "शुभ इच्छा")]),
    "टी": ([("Tilak", "तिलक", "auspicious mark", "मंगल तिलक"), ("Tivram", "टीव्रम", "bright flame", "प्रखर ज्योति"), ("Tirthankar", "तीर्थंकर", "ford-maker sage", "महान संत")],
           [("Titli", "तितली", "joyful butterfly", "चंचल तितली"), ("Tripta", "तृप्ता", "satisfied, calm", "संतुष्ट"), ("Tishya", "तिष्या", "auspicious Pushya star", "शुभ पुष्य नक्षत्र")]),
    "टू": ([("Turya", "तुर्य", "pure consciousness", "चेतन अवस्था"), ("Tukaram", "तुकाराम", "revered saint-poet", "संत तुकाराम"), ("Trikal", "त्रिकाल", "knower of three times", "त्रिकालज्ञ")],
           [("Tuhina", "तुहिना", "snow-pure mist", "निर्मल हिम"), ("Tulika", "तुलिका", "fine brush", "सुंदर तूलिका"), ("Trisha", "तृषा", "aspiration", "शुभ अभिलाषा")]),
    "टे": ([("Tejaswi", "टेजस्वी", "luminous, radiant", "तेज से पूर्ण"), ("Tej", "टेज", "splendor", "तेज"), ("Tekchand", "टेकचंद", "steadfast moon", "अटल चंद्र")],
           [("Tejashri", "टेजश्री", "divine brilliance", "दिव्य तेज"), ("Tejasvi", "टेजस्विनी", "radiant soul", "प्रखर"), ("Tejita", "टेजिता", "bright spark", "चमकती ज्योति")]),
    "टो": ([("Toshak", "टोशक", "joyful heart", "प्रसन्न मन"), ("Todar", "टोडर", "brave and loyal", "वीर, निष्ठावान"), ("Toshav", "टोशव", "peaceful contentment", "संतुष्ट")],
           [("Toshita", "टोशिता", "blissful", "आनंदिता"), ("Toshali", "टोशाली", "tranquil", "शांतमयी"), ("Toya", "तोया", "pure water", "निर्मल जल")]),
    "पा": ([("Paras", "पारस", "touchstone of virtue", "पारस मणि"), ("Pankaj", "पंकज", "lotus flower", "कमल"), ("Pranay", "प्रणय", "affection, love", "स्नेह, प्रेम")],
           [("Payal", "पायल", "musical anklet", "मधुर पायल"), ("Parul", "पारुल", "graceful flower", "सुंदर पुष्प"), ("Pavitra", "पवित्रा", "pure and sacred", "पावन")]),
    "पी": ([("Prithvi", "पृथ्वी", "noble earth", "धरा"), ("Piyushraj", "पीयूषराज", "lord of nectar", "अमृत स्वामी"), ("Pinakin", "पिनाकिन", "Lord Shiva", "भगवान शिव")],
           [("Priyanka", "प्रियंका", "beloved emblem", "प्रिय प्रतीक"), ("Priti", "प्रीति", "affectionate love", "निश्छल प्रेम"), ("Piya", "पिया", "dear to the heart", "हृदयप्रिय")]),
    "पू": ([("Purnendu", "पूर्णेंदु", "full moon", "पूर्ण चंद्र"), ("Pushkar", "पुष्कर", "blue lotus, sacred lake", "नीलकमल, पवित्र तीर्थ"), ("Purushottam", "पुरुषोत्तम", "Lord Rama", "मर्यादा पुरुषोत्तम")],
           [("Poorvi", "पूर्वी", "classical evening melody", "राग पूर्वी"), ("Purva", "पूर्वा", "eastern dawn breeze", "प्रातःकाल की किरण"), ("Punita", "पुनीता", "pure soul", "पवित्र")]),
    "ष": ([("Shashi", "शशि", "the Moon", "चंद्रमा"), ("Shashank", "शशांक", "moonlight", "चंद्र"), ("Shailesh", "शैलेश", "lord of mountains", "पर्वतराज")],
           [("Shambhavi", "शाम्भवी", "Goddess Parvati", "माता पार्वती"), ("Sharada", "शारदा", "Goddess Saraswati", "माता सरस्वती"), ("Shailja", "शैलजा", "daughter of mountain", "माता पार्वती")]),
    "ण": ([("Nandish", "नंदिश", "Lord Shiva", "भगवान शिव"), ("Navneet", "नवनीत", "pure fresh butter, Krishna", "श्रीकृष्ण"), ("Narottam", "नरोत्तम", "best among men", "श्रेष्ठ पुरुष")],
           [("Nandita", "नंदिता", "ever cheerful", "प्रसन्नचित्त"), ("Nalini", "नलिनी", "sacred lotus", "कमलिनी"), ("Namrata", "नम्रता", "humble grace", "विनम्रता")]),
    "ठ": ([("Thakurdas", "ठाकुरदास", "devotee of the Lord", "ईश्वर भक्त"), ("Thakuresh", "ठाकुरेश", "noble protector", "रक्षक स्वामी"), ("Tharvesh", "ठर्वेश", "steady hero", "दृढ़ नायक")],
           [("Thakuri", "ठाकुरी", "graceful lady", "सौम्या"), ("Tharuni", "ठरुणी", "graceful youth", "यौवना"), ("Tharanya", "ठरण्या", "pure and serene", "पवित्र")]),
    "पे": ([("Premchand", "प्रेमचंद", "loving moon", "स्नेह चंद्र"), ("Premanand", "प्रेमानंद", "bliss of divine love", "प्रेम का आनंद"), ("Prerak", "प्रेरक", "inspiring guide", "प्रेरणादायक")],
           [("Prerna", "प्रेरणा", "inspiration", "शुभ प्रेरणा"), ("Preeti", "प्रीति", "pure love", "स्नेह"), ("Premlata", "प्रेमलता", "creeper of affection", "प्रेम बेल")]),
    "पो": ([("Poush", "पौष", "nourishing winter month", "शुभ पौष मास"), ("Poshak", "पोषक", "caretaker, provider", "पालनहार"), ("Paurush", "पौरुष", "valour and character", "पराक्रम")],
           [("Poushali", "पौषाली", "radiant winter flower", "शीतकालीन शोभा"), ("Poshita", "पोषिता", "cherished, nourished", "स्नेह से पली"), ("Poornima", "पूर्णिमा", "full moon", "पूर्ण चंद्र")]),
    "रा": ([("Raghvendra", "राघवेंद्र", "Lord Rama", "श्रीराम"), ("Rajesh", "राजेश", "king of kings", "सम्राट"), ("Rakesh", "राकेश", "lord of full moon night", "पूर्णिमा के चंद्र")],
           [("Rani", "रानी", "noble queen", "महारानी"), ("Rajeshwari", "राजेश्वरी", "sovereign goddess", "माता राजेश्वरी"), ("Rakhi", "राखी", "sacred bond of protection", "रक्षा सूत्र")]),
    "री": ([("Ritik", "रीतिक", "from truth & stream", "सत्य की धारा"), ("Rishi", "ऋषि", "sage, seer of truth", "तपस्वी ऋषि"), ("Rishit", "ऋषित", "supreme learned", "श्रेष्ठ ज्ञानी")],
           [("Ridhima", "रिधिमा", "full of love & spring", "प्रेम से भरी"), ("Riddhi", "ऋद्धि", "prosperity, auspicious", "समृद्धि"), ("Ritika", "रीतिका", "pure river stream", "पवित्र सरिता")]),
    "रू": ([("Rudransh", "रुद्रांश", "portion of Shiva", "शिव अंश"), ("Ruchir", "रुचिर", "radiant, charming", "सुंदर, दीप्तिमान"), ("Rudraksh", "रुद्राक्ष", "sacred bead of Shiva", "शिव का नेत्र")],
           [("Ruchika", "रुचिका", "graceful, pleasing", "मनोहर"), ("Ruhika", "रूहिका", "spiritual harmony", "आध्यात्मिक"), ("Rupali", "रूपाली", "beautiful and bright", "रूपवती")]),
    "रे": ([("Reva", "रेवा", "sacred river Narmada", "पावन नर्मदा"), ("Revansh", "रेवांश", "ray of divine grace", "दैवीय किरण"), ("Reshan", "रेशान", "golden radiance", "स्वर्ण आभा")],
           [("Reshma", "रेशमा", "silk-soft grace", "कोमल, मधुर"), ("Renuka", "रेणुका", "mother of Parashurama", "माता रेणुका"), ("Reena", "रीना", "jewel, radiant", "रत्न, उज्ज्वल")]),
    "रो": ([("Ronak", "रौनक", "celebration, splendor", "शोभा, प्रकाश"), ("Romil", "रोमिल", "graceful and strong", "सौम्य व सबल"), ("Rosh", "रोश", "bright sunbeam", "तेज किरण")],
           [("Roma", "रोमा", "Goddess Lakshmi", "माता लक्ष्मी"), ("Roshani", "रोशनी", "luminous light", "ज्योति"), ("Roopali", "रूपाली", "radiant beauty", "सौंदर्यमयी")]),
    "ता": ([("Tanishq", "तनिष्क", "jewel, precious", "अनमोल रत्न"), ("Taran", "तारण", "liberator, boat", "उद्धारक"), ("Taresh", "तारेश", "lord of the stars, Moon", "तारों के स्वामी")],
           [("Tanaya", "तनया", "beloved daughter", "पुत्री"), ("Tanuja", "तनुजा", "graceful daughter", "सुकोमल पुत्री"), ("Tarini", "तारिणी", "savior goddess Durga", "उद्धारिणी दुर्गा")]),
    "ती": ([("Tilakraj", "तिलकराज", "honored leader", "सम्मानित नायक"), ("Tirth", "तीर्थ", "sacred shrine", "पवित्र तीर्थ"), ("Tirath", "तीरथ", "holy waters", "पावन जल")],
           [("Tripti", "तृप्ति", "inner serenity", "संतोष, शांति"), ("Tishya", "तिष्या", "auspicious star", "शुभ नक्षत्र"), ("Tirupathi", "तिरुपति", "graceful prosperity", "समृद्धि")]),
    "तू": ([("Tulsidas", "तुलसीदास", "saint-poet", "भक्त कवि"), ("Tushar", "तुषार", "gentle frost, dew", "शीतल ओस"), ("Turag", "तुरग", "swift and noble", "तेजस्वी")],
           [("Tulsi", "तुलसी", "sacred basil plant", "पवित्र तुलसी"), ("Tuhina", "तुहिना", "pure snowdrop", "निर्मल हिम"), ("Tushita", "तुषिता", "contented soul", "संतुष्टा")]),
    "ते": ([("Tejpal", "तेजपाल", "guardian of light", "तेज के रक्षक"), ("Tejesh", "तेजेश", "lord of radiance", "तेज के स्वामी"), ("Tejas", "तेजस", "brilliance", "प्रखर तेज")],
           [("Tejaswini", "तेजस्विनी", "luminous, strong", "ओजस्विनी"), ("Tejashri", "तेजश्री", "divine luster", "दैवी शोभा"), ("Tejal", "तेजल", "bright and pure", "उज्ज्वल")]),
    "तो": ([("Toshan", "तोषण", "pacifying, joyful", "आनंददाता"), ("Torit", "तोरित", "swift and bright", "तीव्र"), ("Toshraj", "तोषराज", "king of joy", "हर्ष स्वामी")],
           [("Toshani", "तोषानी", "goddess of happiness", "हर्षदायिनी"), ("Toshita", "तोषिता", "satisfied, serene", "प्रसन्नचित्त"), ("Torali", "तोराली", "graceful arch", "शोभामयी")]),
    "ना": ([("Naman", "नमन", "respectful salutation", "विनम्र प्रणाम"), ("Narendra", "नरेंद्र", "king of men", "श्रेष्ठ नायक"), ("Nabh", "नभ", "vast sky", "अनंत आकाश")],
           [("Namita", "नमिता", "humble and poised", "विनम्र"), ("Naina", "नैना", "expressive eyes", "सुंदर नयन"), ("Nandika", "नंदिका", "joyful Lakshmi", "लक्ष्मी स्वरूप")]),
    "नी": ([("Nitin", "नितिन", "master of righteous path", "नीतिज्ञ"), ("Nilesh", "नीलेश", "Lord Krishna, blue-lord", "श्रीकृष्ण"), ("Nirmal", "निर्मल", "spotless, pure", "पवित्र, स्वच्छ")],
           [("Nisha", "निशा", "tranquil night", "शांत रात्रि"), ("Nita", "नीता", "guided by dharma", "सदाचारिणी"), ("Niyati", "नियति", "sacred destiny", "शुभ भाग्य")]),
    "नू": ([("Nutanesh", "नूतनेश", "lord of fresh beginnings", "नव आरंभ के स्वामी"), ("Nripendra", "नृपेंद्र", "emperor", "सम्राट"), ("Nripesh", "नृपेश", "king of kings", "राजाओं के राजा")],
           [("Nuri", "नूरी", "radiant light", "ज्योतिर्मयी"), ("Nutanika", "नूतनिका", "fresh blossom", "नव कली"), ("Nupura", "नूपुरा", "graceful anklet", "मधुर नूपुर")]),
    "ने": ([("Nemish", "नेमिश", "sacred Naimisharanya", "पावन नैमिषारण्य"), ("Nehal", "नेहाल", "rainy freshness, handsome", "प्रसन्न, नवीन"), ("Neel", "नील", "sapphire blue, Krishna", "नीलमणि")],
           [("Neelam", "नीलम", "precious blue sapphire", "नीलम रत्न"), ("Nehashri", "नेहश्री", "grace of affection", "स्नेह श्री"), ("Neeta", "नीता", "guided by dharma", "सदाचारिणी")]),
    "नो": ([("Noyon", "नोयन", "bright eyes", "उज्ज्वल नयन"), ("Nokesh", "नोकेश", "graceful protector", "सौम्य रक्षक"), ("Nohit", "नोहित", "well-guided", "सन्मार्गी")],
           [("Noyona", "नोयोना", "clear-eyed", "सुनेत्रा"), ("Nomika", "नोमिका", "humble grace", "विनम्र"), ("Noshika", "नोशिका", "gentle light", "मृदु ज्योति")]),
    "या": ([("Yashvardhan", "यशवर्धन", "increaser of glory", "कीर्ति बढ़ाने वाला"), ("Yagyesh", "यज्ञेश", "lord of sacred fire", "यज्ञ के स्वामी"), ("Yashas", "यशस", "radiant fame", "कीर्ति")],
           [("Yami", "यामी", "noble restraint", "संयममयी"), ("Yashasvi", "यशस्वी", "illustrious, famous", "यशस्विनी"), ("Yachna", "याचना", "heartfelt prayer", "प्रार्थना")]),
    "यी": ([("Yishaan", "यीशान", "divine grace", "ईश्वरीय कृपा"), ("Yitesh", "यीतेश", "steady lord", "स्थिर स्वामी"), ("Yashraj", "यशराज", "king of glory", "यश के राजा")],
           [("Yashaswini", "यशस्विनी", "crowned with honor", "सम्मानिता"), ("Yishika", "यीशिका", "sacred radiance", "पावन आभा"), ("Yashodhara", "यशोधरा", "bearer of renown", "यश की धारिणी")]),
    "यू": ([("Yuvan", "युवान", "youthful, Lord Shiva", "सदा युवा, शिव"), ("Yuktesh", "युक्तेश", "lord of union", "योग स्वामी"), ("Yugandhar", "युगंधर", "timeless sustainer", "युगधारक")],
           [("Yukta", "युक्ता", "attentive, balanced", "संयमित"), ("Yashodha", "युधिका", "victorious grace", "विजया"), ("Yuvati", "युवती", "graceful spirit", "तेजस्विनी")]),
    "ये": ([("Yeshes", "येशस", "noble honor", "गौरव"), ("Yedant", "येदांत", "sacred insight", "गूढ़ ज्ञान"), ("Yejesh", "येजेश", "sacred flame", "यज्ञ ज्योति")],
           [("Yeshika", "येशिका", "successful star", "सफल नक्षत्र"), ("Yedita", "येदिता", "praiseworthy", "प्रशंसनीय"), ("Yeshvi", "येश्वी", "famed and blessed", "यशस्विनी")]),
    "यो": ([("Yogeshwar", "योगेश्वर", "Lord Krishna", "योगेश्वर श्रीकृष्ण"), ("Yoganand", "योगानंद", "bliss of yoga", "योग का आनंद"), ("Yogiraj", "योगीराज", "supreme yogi Shiva", "भगवान शिव")],
           [("Yogini", "योगिनी", "serene adept", "साधिका"), ("Yojana", "योजना", "wise plan", "सुविचारित पथ"), ("Yogashri", "योगश्री", "auspicious grace", "योग और लक्ष्मी")]),
    "भा": ([("Bharat", "भरत", "sacred land, noble prince", "वीर भरत"), ("Bhanupratap", "भानुप्रताप", "splendor of the Sun", "सूर्य प्रताप"), ("Bhargav", "भार्गव", "radiant Shiva, sage Bhrigu", "शिव, भृगु ऋषि")],
           [("Bharati", "भारती", "Goddess Saraswati", "माता सरस्वती"), ("Bhargavi", "भार्गवी", "Goddess Parvati / Lakshmi", "देवी पार्वती"), ("Bhanupriya", "भानुप्रिया", "beloved of the Sun", "सूर्यप्रिया")]),
    "भी": ([("Bhimsen", "भीमसेन", "valiant commander", "महान योद्धा"), ("Bhishak", "भीषक", "healer of hearts", "आरोग्यदाता"), ("Bhima", "भीमा", "unshakable courage", "अजेय साहस")],
           [("Bhimavati", "भीमावती", "brave and pure", "साहसी व पावन"), ("Bhikshita", "भिक्षिता", "humble devotee", "विनम्र भक्ता"), ("Bhiti", "भीती", "serene refuge", "शांत आश्रय")]),
    "भू": ([("Bhushan", "भूषण", "noble ornament", "आभूषण, गौरव"), ("Bhumik", "भूमिक", "earthly anchor", "स्थिर आधार"), ("Bhupal", "भूपाल", "protector of the earth", "राजा")],
           [("Bhoomika", "भूमिका", "Earth, foundation", "आधारशिला"), ("Bhuvaneswari", "भुवनेश्वरी", "queen of the cosmos", "माता भुवनेश्वरी"), ("Bhuvika", "भुविका", "heavenly earth", "पावन धरा")]),
    "धा": ([("Dhananjay", "धनंजय", "Arjuna, winner of wealth", "अर्जुन"), ("Dharam", "धारम", "sacred duty", "धर्म, कर्तव्य"), ("Dharmik", "धार्मिक", "righteous, virtuous", "सदाचारी")],
           [("Dharini", "धारिणी", "the Earth", "धरणी माता"), ("Dhatri", "धात्री", "nurturing mother", "पालनहारिणी"), ("Dhanvi", "धनवी", "wealthy in grace", "सौभाग्यवती")]),
    "फा": ([("Phalguna", "फाल्गुन", "springtime Arjuna", "वसंत ऋतु, अर्जुन"), ("Phaninath", "फणीनाथ", "lord of wisdom", "ज्ञान स्वामी"), ("Phalendra", "फलेंद्र", "bestower of fruits", "सुफल दाता")],
           [("Phalgu", "फल्गु", "sacred river in Gaya", "पावन फल्गु नदी"), ("Phalak", "फलक", "vast sky", "विशाल गगन"), ("Phalita", "फलिता", "fruitful and blessed", "सफल")]),
    "ढा": ([("Dheer", "धीर", "calm and resolute", "शांत, गंभीर"), ("Dhaivat", "धैवत", "classical musical note", "संगीत स्वर"), ("Dhanush", "धनुष", "noble bow", "पवित्र धनुष")],
           [("Dhanshri", "धनश्री", "melodious raga", "राग धनश्री"), ("Dhwanipriya", "ध्वनिप्रिया", "lover of sacred music", "संगीतप्रिया"), ("Dharani", "धरणी", "sustaining earth", "पृथ्वी")]),
    "भे": ([("Bhesh", "भेश", "noble appearance", "गौरवशाली रूप"), ("Bheda", "भेदा", "discerning wisdom", "विवेकशील"), ("Bheresh", "भेरेश", "fearless guardian", "निडर रक्षक")],
           [("Bhairavpriya", "भैरवप्रिया", "beloved of Shiva", "शिवप्रिया"), ("Bhesaja", "भेषजा", "healing grace", "सुखदायी"), ("Bhelika", "भेलिका", "gentle melody", "कोमल स्वर")]),
    "भो": ([("Bholanath", "भोलानाथ", "Lord Shiva", "भोलेनाथ शिव"), ("Bhogeswar", "भोगेश्वर", "lord of prosperity", "समृद्धि स्वामी"), ("Bhooshan", "भूषण", "ornament of virtue", "सद्गुण रत्न")],
           [("Bhoomija", "भूमिज", "Goddess Sita", "माता सीता"), ("Bholi", "भोली", "innocent purity", "निश्छल"), ("Bhogavati", "भोगवती", "sacred river of wealth", "समृद्ध सरिता")]),
    "जा": ([("Jagdish", "जगदीश", "lord of the universe", "जगत के स्वामी"), ("Jatin", "जतिन", "disciplined, Lord Shiva", "तपस्वी शिव"), ("Jash", "जश", "victory, celebration", "विजय, उत्सव")],
           [("Jagruti", "जागृति", "awakening", "चेतना"), ("Jahnvi", "जाह्नवी", "holy Ganga", "पावन गंगा"), ("Jaya", "जया", "victorious Durga", "विजया दुर्गा")]),
    "जी": ([("Jitendra", "जितेंद्र", "conqueror of senses", "जितेंद्रिय"), ("Jeevan", "जीवन", "vital life", "प्राण जीवन"), ("Jigar", "जिगर", "courageous heart", "साहसी हृदय")],
           [("Jeevika", "जीविका", "life force", "जीवन स्रोत"), ("Jigyasa", "जिज्ञासा", "curiosity for truth", "ज्ञान पिपासा"), ("Jivantika", "जीवंतिका", "full of life", "जीवंत")]),
    "जू": ([("Jugal Kishore", "जुगलकिशोर", "Lord Krishna", "युगल किशोर"), ("Juhil", "जुहिल", "jasmine-hearted", "मृदु हृदय"), ("Jujhar", "जुझार", "resolute warrior", "वीर योद्धा")],
           [("Juhita", "जुहिता", "fragrant jasmine", "सुगंधित जूही"), ("Juhika", "जुहिका", "delicate flower", "कोमल कली"), ("Juliana", "जूलियाना", "youthful radiance", "तेजस्विनी")]),
    "जे": ([("Jethanand", "जेठानंद", "supreme bliss", "परम आनंद"), ("Jeyan", "जेयन", "victorious", "विजयी"), ("Jeshal", "जेशल", "honorable leader", "गौरवशाली")],
           [("Jeevitha", "जीविता", "lively and bright", "जीवंत"), ("Jehana", "जेहाना", "blossom of the world", "विश्व शोभा"), ("Jesha", "जेशा", "triumphant grace", "विजया")]),
    "जो": ([("Jotirmay", "ज्योतिर्मय", "filled with divine light", "प्रकाशमय"), ("Jorav", "जोरव", "mighty and brave", "बलशाली"), ("Jovin", "जोविन", "joyful spirit", "प्रसन्नचित्त")],
           [("Jyotsna", "ज्योत्सना", "radiant moonlight", "चांदनी"), ("Jovina", "जोविना", "joy-giver", "आनंदमयी"), ("Joshika", "जोषिका", "bright maiden", "तेजस्विनी")]),
    "खा": ([("Khandesh", "खंडेश", "sovereign lord", "प्रतापी स्वामी"), ("Kharag", "खड़ग", "sword of righteousness", "धर्म खड़ग"), ("Khushwant", "खुशवंत", "full of joy", "आनंदित")],
           [("Khashvi", "खश्वी", "honored and pure", "सम्मानिता"), ("Khanika", "खनिका", "musical chime", "मधुर ध्वनि"), ("Khayali", "ख्याली", "imaginative grace", "कल्पनाशील")]),
    "खी": ([("Khilan", "खिलन", "joyful bloom", "प्रफुल्ल"), ("Kshir", "क्षीर", "pure nectar", "निर्मल अमृत"), ("Khitesh", "खितेश", "lord of the earth", "धरा स्वामी")],
           [("Khilna", "खिलना", "radiant blossom", "मुस्कान"), ("Kshirja", "क्षीरजा", "Goddess Lakshmi", "माता लक्ष्मी"), ("Khitija", "खितिजा", "daughter of the earth", "धरा पुत्री")]),
    "खू": ([("Khushdeep", "खुशदीप", "lamp of happiness", "खुशी का दीप"), ("Khushmit", "खुशमित", "cheerful friend", "प्रसन्न मित्र"), ("Khushwant", "खुशवंत", "blissful", "आनंदमय")],
           [("Khushali", "खुशाली", "prosperity, joy", "समृद्धि"), ("Khushika", "खुशिका", "smile of happiness", "प्रसन्नता"), ("Khushpreet", "खुशप्रीत", "loving joy", "स्नेहमयी")]),
    "खे": ([("Khemesh", "खेमेश", "lord of well-being", "मंगल स्वामी"), ("Khel", "खेल", "joyful spirit", "हर्षित"), ("Khemraj", "खेमराज", "king of auspiciousness", "कल्याण राजा")],
           [("Khevna", "खेवना", "devoted wish", "शुभ इच्छा"), ("Khemita", "खेमिता", "peaceful shelter", "शांत आश्रय"), ("Kheliya", "खेलिया", "cheerful grace", "आनंदिता")]),
    "खो": ([("Khushal", "खोशाल", "contented soul", "संतुष्ट"), ("Khogen", "खोगेन", "bird of heaven, noble", "उच्च आत्मा"), ("Khoshal", "खोशल", "auspicious joy", "शुभ आनंद")],
           [("Khodal", "खोडल", "blessed grace", "सौभाग्यवती"), ("Khoyana", "खोयाना", "serene song", "शांत गीत"), ("Khosha", "खोशा", "radiant glow", "दीप्ति")]),
    "गा": ([("Gajendra", "गजेंद्र", "king of elephants, Ganesha", "भगवान गणेश"), ("Ganesh", "गणेश", "Lord Ganesha", "विघ्नहर्ता गणेश"), ("Garv", "गर्व", "noble pride", "गौरव")],
           [("Ganga", "गंगा", "sacred river Ganga", "माता गंगा"), ("Garima", "गरिमा", "dignity, warmth", "गौरव, सम्मान"), ("Gatha", "गाथा", "sacred tale, song", "पावन गाथा")]),
    "गी": ([("Gitesh", "गीतेश", "lord of sacred song", "गीतों के स्वामी"), ("Giriraj", "गिरिराज", "king of mountains", "पर्वतराज"), ("Girik", "गिरिक", "Lord Shiva", "भगवान शिव")],
           [("Gita", "गीता", "divine song", "पवित्र गीता"), ("Gitika", "गीतिका", "melodious verse", "मधुर गीत"), ("Girija", "गिरिजा", "Goddess Parvati", "माता पार्वती")]),
    "गू": ([("Guna", "गुण", "virtuous merit", "सद्गुण"), ("Gunakar", "गुणाकर", "mine of virtues", "गुणों की खान"), ("Gurkripal", "गुरकृपाल", "gracious teacher", "कृपालु गुरु")],
           [("Gunjan", "गुंजन", "gentle hum", "मधुर गुंजार"), ("Gunavati", "गुणवती", "rich in virtues", "सद्गुण संपन्ना"), ("Gulika", "गुलिका", "pearl-like grace", "मोती सी शोभा")]),
    "गे": ([("Geyan", "गेयान", "worthy of song", "गान योग्य"), ("Gehansh", "गेहांश", "deep core", "गहरा सार"), ("Geyesh", "गेयेश", "melodious lord", "संगीत स्वामी")],
           [("Geyata", "गेयता", "musicality", "सुरीलापन"), ("Gehana", "गेहना", "precious ornament", "आभूषण"), ("Geyali", "गेयाली", "sweet chant", "मधुर ध्वनि")]),
    "गो": ([("Gaurav", "गौरव", "honor and dignity", "सम्मान"), ("Gautam", "गौतम", "sage Gautama, Buddha", "गौतम बुद्ध"), ("Gopesh", "गोपेश", "Lord Krishna", "श्रीकृष्ण")],
           [("Gopika", "गोपिका", "devoted gopi of Vrindavan", "वृंदावन की गोपिका"), ("Godavari", "गोदावरी", "sacred river", "पावन गोदावरी"), ("Gomati", "गोमती", "auspicious river", "पवित्र नदी")]),
    "सा": ([("Sarthak", "सार्थक", "meaningful, fulfilled", "सफल, अर्थपूर्ण"), ("Samar", "समर", "valiant, noble", "वीर, तेजस्वी"), ("Satvik", "सात्विक", "pure, virtuous", "पवित्र, सात्विक")],
           [("Sakshi", "साक्षी", "pure witness", "सत्य साक्षी"), ("Sanjana", "सांजना", "gentle creator", "सौम्या"), ("Savitri", "सावित्री", "sacred solar hymn", "माता सावित्री")]),
    "सी": ([("Siddhant", "सिद्धांत", "timeless principle", "अटल सिद्धांत"), ("Simant", "सीमंत", "crest jewel", "शिरोमणि"), ("Sitaram", "सीताराम", "Sita and Rama", "श्रीसीताराम")],
           [("Sima", "सीमा", "graceful boundary", "मर्यादा"), ("Sindhu", "सिंधु", "sacred river & ocean", "पवित्र सिंधु"), ("Siya", "सिया", "Goddess Sita", "माता सीता")]),
    "सू": ([("Sukhdev", "सुखदेव", "giver of peace, sage Shuka", "शुकदेव ऋषि"), ("Sumit", "सुमित", "good friend", "सच्चा मित्र"), ("Sujal", "सुजल", "pure water", "निर्मल जल")],
           [("Sudha", "सुधा", "divine nectar", "अमृत"), ("Surbhi", "सुरभि", "celestial fragrance", "सुगंध"), ("Suman", "सुमन", "good-hearted, blossom", "शुभ पुष्प")]),
    "से": ([("Sesha", "शेष", "cosmic serpent Ananta", "शेषनाग"), ("Setu", "सेतु", "sacred bridge", "पवित्र सेतु"), ("Sevakram", "सेवकराम", "devotee of Rama", "रामभक्त")],
           [("Seema", "सेमा", "graceful limit", "मर्यादा"), ("Seher", "सेहर", "morning dawn", "प्रभात"), ("Serina", "सेरिना", "peaceful calm", "शांतमयी")]),
    "सो": ([("Saurabh", "सौरभ", "fragrance of virtue", "सुगंध"), ("Somnath", "सोमनाथ", "Lord Shiva", "भगवान सोमनाथ"), ("Soham", "सोहम", "I am He (Advaita)", "सोऽहम् मंत्र")],
           [("Sona", "सोना", "pure gold", "स्वर्ण"), ("Sonali", "सोनाली", "golden radiance", "सुनहरी"), ("Sohini", "सोहिनी", "charming raga", "राग सोहिनी")]),
    "दा": ([("Damodar", "दामोदर", "Lord Krishna", "श्रीकृष्ण"), ("Dakshin", "दक्षिण", "capable, southward", "दक्ष, दक्षिण"), ("Danish", "दानिश", "compassionate wisdom", "ज्ञानी")],
           [("Damini", "दामिनी", "bright lightning", "विद्युत आभा"), ("Darshana", "दर्शना", "insight, philosophy", "दृष्टि, दर्शन"), ("Daksha", "दाक्षा", "capable earth", "कुशल")]),
    "दी": ([("Divyesh", "दिव्येश", "lord of light, Sun", "सूर्य, दिव्य स्वामी"), ("Dilip", "दिलीप", "noble Suryavanshi king", "सूर्यवंशी राजा"), ("Dinakar", "दिनकर", "the Sun", "सूर्य देव")],
           [("Dipali", "दीपाली", "row of lamps", "दीपों की माला"), ("Divya", "दीव्या", "heavenly light", "अलौकिक"), ("Dipti", "दीप्ति", "bright glow", "प्रभा")]),
    "दू": ([("Durvesh", "दुर्वेश", "unstoppable valor", "अदम्य साहस"), ("Durgesh", "दुर्गेश", "lord of forts", "दुर्ग स्वामी"), ("Dushyant", "दुष्यंत", "ancient valiant king", "राजा दुष्यंत")],
           [("Durga", "दुर्गा", "invincible Mother", "माता दुर्गा"), ("Durgapriya", "दुर्गाप्रिया", "beloved of Durga", "दुर्गाप्रिया"), ("Durgeshwari", "दुर्गेश्वरी", "goddess of protection", "रक्षक देवी")]),
    "थ": ([("Thakur", "थकुर", "noble protector", "स्वामी"), ("Tharunesh", "थरुणेश", "ever-youthful lord", "सदा युवा"), ("Thamesh", "थामेश", "steady pillar", "दृढ़ स्तंभ")],
           [("Thanika", "थनिका", "graceful", "सौम्या"), ("Tharini", "थारिणी", "Mother Earth", "धरणी"), ("Thara", "थारा", "shining star", "उज्ज्वल तारा")]),
    "झ": ([("Jhankarit", "झंकारित", "musical joy", "मधुर नाद"), ("Jhashank", "झशांक", "calm ocean spirit", "शांत सागर"), ("Jhanak", "झनक", "joyful melody", "पायल की ध्वनि")],
           [("Jhanvi", "झान्वी", "sacred Ganga", "गंगा"), ("Jhilmilita", "झिलमिलिता", "twinkling light", "झिलमिलाती ज्योति"), ("Jharani", "झरणी", "pure stream", "निर्मल झरना")]),
    "ञ": ([("Gyan", "ज्ञान", "true wisdom", "सत्य ज्ञान"), ("Gyanesh", "ज्ञानेश", "lord of knowledge", "ज्ञान स्वामी"), ("Gyansh", "ज्ञांश", "spark of wisdom", "ज्ञान अंश")],
           [("Gyanvi", "ज्ञान्वी", "embodiment of wisdom", "ज्ञानमयी"), ("Gyanada", "ज्ञानदा", "Goddess Saraswati", "सरस्वती"), ("Gyanika", "ज्ञानिका", "enlightened mind", "विदुषी")]),
    "दे": ([("Devansh", "देवांश", "portion of God", "ईश्वर का अंश"), ("Devesh", "देवेश", "lord of gods", "देवों के देव"), ("Devraj", "देवराज", "Indra, king of devas", "देवराज इंद्र")],
           [("Devika", "देविका", "goddess, sacred river", "देवी स्वरूप"), ("Devyani", "देवयानी", "daughter of Shukra", "देवकन्या"), ("Devaki", "देवकी", "mother of Krishna", "माता देवकी")]),
    "दो": ([("Dolesh", "दोलैश", "peaceful ruler", "शांत नायक"), ("Dorak", "दोरक", "steadfast guide", "दृढ़ पथिक"), ("Doshesh", "दोषेश", "serene night moon", "निशाकर")],
           [("Dolika", "दोलिका", "auspicious celebration", "मंगल उत्सव"), ("Doshita", "दोषिता", "tranquil moonlight", "शांत चंद्रिका"), ("Doyel", "दोयल", "songbird", "मधुर पक्षी")]),
    "चा": ([("Chandan", "चंदन", "fragrant sandalwood", "पावन चंदन"), ("Chaitanya", "चैतन्य", "pure consciousness", "चेतन, ऊर्जा"), ("Chandra", "चंद्र", "serene moon", "चंद्रमा")],
           [("Chandrika", "चंद्रिका", "moonlight", "चांदनी"), ("Charulata", "चारुलता", "graceful creeper", "सुंदर लता"), ("Chanchal", "चंचल", "lively and bright", "चपल, जीवंत")]),
    "ची": ([("Chitrak", "चित्रक", "artist, bright", "सुंदर चित्रकार"), ("Chintan", "चिंतन", "deep reflection", "मनन, चिंतन"), ("Chitresh", "चित्रेश", "the Moon, artist", "चंद्रमा")],
           [("Chitralekha", "चित्रलेखा", "portrait of beauty", "सुंदर चित्रलेखा"), ("Chitrani", "चित्राणी", "river Ganga", "पावन गंगा"), ("Chinmayi", "चिन्मयी", "full of pure awareness", "चैतन्यमयी")]),
}

for _k, (_xb, _xg) in _EXTRA_NAMES.items():
    _b0, _g0 = _NAMES.get(_k, ([], []))
    _seen_b = {x[0] for x in _b0}
    _seen_g = {x[0] for x in _g0}
    _NAMES[_k] = (
        _b0 + [x for x in _xb if x[0] not in _seen_b],
        _g0 + [x for x in _xg if x[0] not in _seen_g],
    )


def _rows_for_syllable(syl_hi: str, syl_en: str, nak: str, pada: int, is_birth_pada: bool) -> list[dict[str, Any]]:
    boys, girls = _NAMES.get(syl_hi, ([], []))
    out: list[dict[str, Any]] = []
    for g_code, pool in (("boy", boys), ("girl", girls)):
        for n_en, n_hi, m_en, m_hi in pool:
            out.append({
                "name_en": n_en,
                "name_hi": n_hi,
                "gender": g_code,
                "syllable_en": syl_en,
                "syllable_hi": syl_hi,
                "nakshatra": nak,
                "pada": pada,
                "is_birth_pada": is_birth_pada,
                "meaning_en": m_en,
                "meaning_hi": m_hi,
            })
    return out


def suggest_baby_names(chart: dict) -> dict[str, Any]:
    """Build Nakshatra/Pada Baby Name suggestions and Avakhada summary for a natal chart."""
    moon = chart["planets"]["Moon"]
    nak = moon["nakshatra"]
    nak_name = nak["name"]
    nak_idx0 = nak["index"] - 1        # 0..26
    pada = int(nak["pada"])            # 1..4
    sign_name = moon["sign"]
    sign_idx0 = moon["sign_index"] - 1

    base = nak_idx0 * 4
    padas_info = []
    suggestions: list[dict[str, Any]] = []
    for p_num in range(1, 5):
        syl_hi, syl_en, cell_key = _sbc._PADA_SYLLABLES[base + p_num - 1]
        is_birth = p_num == pada
        padas_info.append({
            "pada": p_num,
            "syllable_en": syl_en,
            "syllable_hi": syl_hi,
            "letter_key": cell_key,
            "is_birth_pada": is_birth,
        })
        suggestions.extend(_rows_for_syllable(syl_hi, syl_en, nak_name, p_num, is_birth))

    # Optional Abhijit check if Moon longitude sits inside Abhijit span (276°40'–280°53'20")
    moon_lon = moon["longitude"] % 360.0
    is_abhijit = _sbc._ABHIJIT_START <= moon_lon < _sbc._ABHIJIT_END
    abhijit_syllables = []
    if is_abhijit:
        ab_idx = min(3, int(((moon_lon - _sbc._ABHIJIT_START) / (_sbc._ABHIJIT_END - _sbc._ABHIJIT_START)) * 4))
        for p_num, (syl_hi, syl_en, cell_key) in enumerate(_sbc._ABHIJIT_PADA, start=1):
            abhijit_syllables.append({
                "pada": p_num,
                "syllable_en": syl_en,
                "syllable_hi": syl_hi,
                "letter_key": cell_key,
                "is_birth_pada": (p_num - 1) == ab_idx,
            })
            suggestions.extend(_rows_for_syllable(syl_hi, syl_en, "Abhijit", p_num, False))

    birth_pada_info = padas_info[pada - 1]
    return {
        "nakshatra": nak_name,
        "nakshatra_lord": nak["lord"],
        "pada": pada,
        "rashi": sign_name,
        "rashi_lord": SIGN_LORDS[sign_idx0],
        "is_abhijit": is_abhijit,
        "birth_syllable": birth_pada_info,
        "padas": padas_info,
        "abhijit_padas": abhijit_syllables,
        "avakhada": {
            "gana": _match.GANA_NAMES[_match.GANA[nak_idx0]],
            "nadi": _match.NADI_NAMES[_match.nadi(nak_idx0)],
            "yoni": _match.YONI[nak_idx0],
            "varna": _match.VARNA_NAMES[_match.VARNA_BY_SIGN[sign_idx0]],
        },
        "names": suggestions,
    }
