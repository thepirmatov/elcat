// Investigative network data. Every node and edge carries sources.
// Text fields are {ru, en, ky}. status: official_text | measured | media | inference | unverified
const t = (ru, en, ky) => ({ ru, en, ky: ky || ru });

const S = {
  decree: ["https://president.kg/ru/news/22/39396", "https://kaktus.media/doc/528527_elkat_polychil_ekskluzivnoe_pravo_na_postavky_mejdynarodnogo_internet_trafika.html"],
  aknet: ["https://economist.kg/biznes/2025/07/29/elkat-poluchit-ghosmonopoliiu-na-miezhdunarodnyi-intierniet-trafik-i-100-doli-v-akniet/"],
  res756: ["https://cbd.minjust.gov.kg/7-59236/edition/61842/ru"],
  res104: ["https://cbd.minjust.gov.kg/7-52972/edition/49332/ru", "https://cbd.minjust.gov.kg/50-673/edition/49337/ru"],
  code: ["https://cbd.minjust.gov.kg/3-48/edition/35412/ru"],
  pad: ["https://24.kg/en/article/387040"],
  state: ["https://ru.kabar.kg/news/prezident-podpisal-ukaz-o-vvedenii-gosmonopolii-na-mezhdunarodnyj-internet-trafik/"],
  ceo: ["https://economist.kg/technology/2026/12/01/elkat-snizhenie-skorosti-interneta/"],
  knews: ["https://knews.kg/2026/08/29/kompaniya-elkat-stanet-edinstvennym-postavshhikom-mezhdunarodnogo-internet-trafika-v-kyrgyzstan"],
  hist: ["data/routing/upstream-history.json", "https://stat.ripe.net/docs/data-api/api-endpoints/asn-neighbours"],
  snap: ["data/routing/neighbours-snapshots.json"],
  atlas: ["data/routing/atlas-outbound-2026-12-01.json"],
  ipnetreg: ["https://record.minjust.gov.kg/view/01907201110210", "https://ipnet.kg/"],
  starlink: ["https://ru.themoscowtimes.com/2026/05/25/v-kirgizstane-zapustili-sputnikovii-internet-starlink-a196150"],
  gknb: ["https://www.azattyqasia.org/a/33588238.html", "https://24.kg/vlast/380931_vlasti_krrazreshili_otklyuchat_mobilnuyu_svyaz_otdelnyih_ustroystv_vperiodchp/"],
  kgix: ["https://www.peeringdb.com/ix/2145"],
  uz: ["https://samenacouncil.org/samena_daily_news?news=69418"],
};
const ripe = asn => "https://stat.ripe.net/data/asn-neighbours/data.json?resource=AS" + asn;

export const FACTIONS = {
  state: { color: "#EF4444", label: t("Государство", "State", "Мамлекет") },
  stateco: { color: "#F59E0B", label: t("Госкомпании связи", "State-owned telecoms", "Мамлекеттик байланыш компаниялары") },
  private: { color: "#06B6D4", label: t("Частные сети КР", "Private Kyrgyz networks", "КРдин жеке тармактары") },
  foreign: { color: "#10B981", label: t("Зарубежные провайдеры", "Foreign carriers", "Чет элдик провайдерлер") },
};

export const NODES = [
  // ---------- State ----------
  { id: "president", f: "state", icon: "Landmark", name: t("Президент КР", "President of KR", "КР Президенти"),
    role: t("Подписал указ о временной монополии", "Signed the temporary-monopoly decree", "Убактылуу монополия жөнүндө жарлыкка кол койгон"),
    notes: [t("Указ «О неотложных мерах…» подписан 28.07.2025; режим 15.08.2025–14.08.2026. Номер указа не найден.", "Decree 'On urgent measures…' signed 28 Jul 2025; regime 15 Aug 2025 – 14 Aug 2026. Decree number not found.", "«Шашылыш чаралар жөнүндө…» жарлыгы 28.07.2025-ж. кол коюлган; режим 15.08.2025–14.08.2026. Жарлыктын номери табылган жок.")],
    dates: ["2025-07-28"], status: "official_press", src: S.decree },
  { id: "cabinet", f: "state", icon: "Building2", name: t("Кабинет министров", "Cabinet of Ministers", "Министрлер Кабинети"),
    role: t("Постановления № 104 и № 756", "Resolutions No. 104 and No. 756", "№ 104 жана № 756 токтомдор"),
    notes: [t("№ 104 (13.02.2026) назначил пять национальных операторов. № 756 (19.11.2026) сделал ЭлКат единственным оператором международного трафика бессрочно.", "No. 104 (13 Feb 2026) named five national operators. No. 756 (19 Nov 2026) made ElCat the sole international-traffic operator with no end date.", "№ 104 (13.02.2026) беш улуттук операторду дайындаган. № 756 (19.11.2026) ЭлКатты эл аралык трафиктин мөөнөтсүз жалгыз оператору кылган.")],
    dates: ["2026-02-13", "2026-11-19"], status: "official_text", src: [...S.res104, ...S.res756] },
  { id: "pad", f: "state", icon: "Briefcase", name: t("Управделами Президента", "Presidential Affairs Dept.", "Президенттин Иштер башкармалыгы"),
    role: t("Курирует ЭлКат; внёс проект о бессрочном статусе", "Oversees ElCat; drafted the permanent-status resolution", "ЭлКатты көзөмөлдөйт; мөөнөтсүз статус долбоорун киргизген"),
    notes: [t("Проект вынесен на обсуждение 29.08.2026; тариф $0,75/Мбит/с, трафик 1,7 Тбит/с.", "Draft published 29 Aug 2026; $0.75/Mbps tariff, 1.7 Tbit/s traffic.", "Долбоор 29.08.2026-ж. талкууга чыгарылган; тариф $0,75/Мбит/с, трафик 1,7 Тбит/с.")],
    dates: ["2026-08-29"], status: "media", src: [...S.pad, ...S.knews] },
  { id: "gknb", f: "state", icon: "ShieldAlert", name: t("ГКНБ", "GKNB (security service)", "УКМК"),
    role: t("Может приказать приостановить сети (ЦК, ст. 14)", "Can order networks suspended (Digital Code Art. 14)", "Тармактарды токтотууну буйрук кыла алат (СК, 14-берене)"),
    notes: [t("Мотивированное письменное решение должностного лица органа нацбезопасности; суд не нужен, срок не установлен. С июля 2026 — также точечное отключение отдельных устройств при ЧП и беспорядках (по данным СМИ).", "A reasoned written decision by a national-security official; no court, no time limit. Since July 2026 also per-device suspension in emergencies and riots (media reports).", "Улуттук коопсуздук органынын кызмат адамынын жүйөлөнгөн жазуу жүзүндөгү чечими; сот керек эмес, мөөнөт жок. 2026-ж. июлдан — ӨК жана башаламандыктарда айрым түзмөктөрдү өчүрүү (ЖМК боюнча).")],
    dates: ["2026-02-05", "2026-07-07"], status: "official_text", src: [...S.code, ...S.gknb] },
  { id: "regulator", f: "state", icon: "Scale", name: t("Регулятор связи", "Telecom regulator", "Байланыш жөнгө салуучусу"),
    role: t("Контроль исполнения № 756, тарифы, разрешения на прерывание", "Enforces No. 756, sets tariffs, approves interruptions", "№ 756 аткарылышын көзөмөлдөйт, тарифтер, үзүүгө уруксат"),
    notes: [t("Национальные операторы не вправе прерывать работу сетей без предварительного разрешения регулятора (ст. 134 ЦК, Пост. № 104).", "National operators may not interrupt networks without the regulator's prior permission (Code Art. 134, Res. 104).", "Улуттук операторлор жөнгө салуучунун алдын ала уруксатысыз тармактарды үзө албайт (СК 134-берене, № 104 токтом).")],
    dates: ["2026-02-13"], status: "official_text", src: [...S.res104, ...S.res756] },
  { id: "prosecutor", f: "state", icon: "Gavel", name: t("Генпрокуратура", "Prosecutor General", "Башкы прокуратура"),
    role: t("Сообщила о переходе ЭлКат в собственность государства", "Announced ElCat's transfer to state ownership", "ЭлКаттын мамлекеттик менчикке өткөнүн билдирген"),
    notes: [t("Март 2025 — объявление АП; июль 2025 — Генпрокуратура сообщает о завершении.", "March 2025 announcement by the Presidential Administration; July 2025 Prosecutor General reports completion.", "2025-ж. март — Президенттин администрациясынын билдирүүсү; 2025-ж. июль — Башкы прокуратура бүткөнүн билдирет.")],
    dates: ["2025-03", "2025-07"], status: "media", src: S.state },

  // ---------- State-owned telecoms ----------
  { id: "elcat", f: "stateco", icon: "Router", asn: 8449, name: t("ЭлКат", "ElCat", "ЭлКат"),
    role: t("Единственный оператор международного трафика", "Sole international-traffic operator", "Эл аралык трафиктин жалгыз оператору"),
    notes: [t("86% адресного пространства КР выходит за рубеж только через ЭлКат (ноябрь 2026; июнь 2025 — 18%).", "86% of Kyrgyz address space reaches the world only via ElCat (Nov 2026; June 2025: 18%).", "КРдин дарек мейкиндигинин 86% чет өлкөгө ЭлКат аркылуу гана чыгат (2026-ж. ноябрь; 2025-ж. июнь — 18%)."),
      t("Тариф $0,75/Мбит/с; трафик 1,7 Тбит/с; выручка 2025 ≈ 1,7 млрд сомов.", "Tariff $0.75/Mbps; 1.7 Tbit/s; 2025 revenue ≈ 1.7bn som.", "Тариф $0,75/Мбит/с; 1,7 Тбит/с; 2025-ж. киреше ≈ 1,7 млрд сом.")],
    dates: ["2025-08-15", "2026-11-19"], status: "measured", src: ["data/asn-map.json", ...S.knews, ripe(8449)] },
  { id: "aknet", f: "stateco", icon: "Wifi", asn: 12764, name: t("Aknet", "Aknet", "Aknet"),
    role: t("Провайдер; 100% у ЭлКат", "ISP; 100% owned by ElCat", "Провайдер; 100% ЭлКатка таандык"),
    notes: [t("Ростелеком → TNS-Plus (июль 2025) → только ЭлКат (с октября 2025).", "Rostelecom → TNS-Plus (Jul 2025) → ElCat only (from Oct 2025).", "Ростелеком → TNS-Plus (2025-ж. июль) → ЭлКат гана (2025-ж. октябрдан).")],
    dates: ["2025-10"], status: "measured", src: [...S.hist, ripe(12764)] },
  { id: "mega", f: "stateco", icon: "Smartphone", asn: 50223, name: t("MEGA (Альфа Телеком)", "MEGA (Alfa Telecom)", "MEGA (Альфа Телеком)"),
    role: t("Мобильный оператор; весь трафик через ЭлКат", "Mobile operator; all traffic via ElCat", "Мобилдик оператор; бардык трафик ЭлКат аркылуу"),
    notes: [t("Единственный мобильный оператор, покупающий весь международный трафик у ЭлКат (глава ЭлКат, 1.12.2026). Код 880 объявлен 29.04.2026 как акция к 20-летию.", "The only mobile operator buying all international traffic from ElCat (ElCat CEO, 1 Dec 2026). Code 880 announced 29 Apr 2026 as a 20th-anniversary offer.", "Эл аралык трафиктин баарын ЭлКаттан алган жалгыз мобилдик оператор (ЭлКаттын жетекчиси, 1.12.2026). 880 коду 29.04.2026-ж. 20 жылдыкка карата акция катары жарыяланган.")],
    dates: ["2025-10"], status: "measured", src: [...S.ceo, ripe(50223)] },
  { id: "kt", f: "stateco", icon: "Cable", asn: 12997, name: t("Кыргызтелеком", "Kyrgyztelecom", "Кыргызтелеком"),
    role: t("Гос. оператор фиксированной связи", "State fixed-line incumbent", "Мамлекеттик зымдуу байланыш оператору"),
    notes: [t("Прямой канал TNS-Plus отключён между июнем и августом 2026; теперь только ЭлКат.", "Direct TNS-Plus link dropped between June and August 2026; now ElCat only.", "Түз TNS-Plus каналы 2026-ж. июнь–август аралыгында өчүрүлгөн; азыр ЭлКат гана.")],
    dates: ["2026-08"], status: "measured", src: [...S.hist, ripe(12997)] },
  { id: "beeline", f: "stateco", icon: "Smartphone", asn: 41329, name: t("Beeline (Скай Мобайл)", "Beeline (Sky Mobile)", "Beeline (Скай Мобайл)"),
    role: t("Национальный оператор; сохраняет прямой канал в Казахстан", "National operator; keeps a direct link to Kazakhstan", "Улуттук оператор; Казакстанга түз каналын сактайт"),
    notes: [t("17 из 18 блоков /24 видны только через TNS-Plus. ЭлКат добавлен вторым провайдером в феврале 2026. Статус национального оператора означает долю государства ≥ 80%.", "17 of 18 /24 blocks seen only via TNS-Plus. ElCat added as second upstream in Feb 2026. National-operator status implies ≥ 80% state share.", "18 /24 блоктун 17си TNS-Plus аркылуу гана көрүнөт. ЭлКат 2026-ж. февралда экинчи провайдер болуп кошулган. Улуттук оператор статусу мамлекеттин ≥ 80% үлүшүн билдирет.")],
    dates: ["2026-02"], status: "measured", src: [...S.snap, ...S.res104, ripe(41329)] },

  // ---------- Private Kyrgyz networks ----------
  { id: "ipnet", f: "private", icon: "Network", asn: 61010, name: t("IPNET", "IPNET", "IPNET"),
    role: t("Частный международный шлюз — главный обход", "Private international gateway — the main bypass", "Жеке эл аралык шлюз — негизги айланма жол"),
    notes: [t("7 собственных зарубежных провайдеров, не изменились после указа. ~84 префикса КР выходят через него. 3 участника (имена в реестре не показаны); перерегистрация 1.07.2025.", "Seven foreign upstreams of its own, unchanged since the decree. ~84 Kyrgyz prefixes exit through it. 3 participants (names not shown in register); re-registered 1 Jul 2025.", "Өзүнүн 7 чет элдик провайдери, жарлыктан кийин өзгөргөн эмес. КРдин ~84 префикси ал аркылуу чыгат. 3 катышуучу (реестрде аттары көрсөтүлгөн эмес); 1.07.2025-ж. кайра катталган.")],
    dates: ["2025-07-01"], status: "measured", src: [...S.ipnetreg, ripe(61010), ...S.atlas] },
  { id: "nur", f: "private", icon: "Smartphone", asn: 47237, name: t("О! (НУР Телеком)", "O! (NurTelecom)", "О! (НУР Телеком)"),
    role: t("Мобильный оператор; частично через ЭлКат", "Mobile operator; partly via ElCat", "Мобилдик оператор; жарым-жартылай ЭлКат аркылуу"),
    notes: [t("Главный провайдер — IPNET, второй — ЭлКат; набор не менялся с 2025 года. Не в списке национальных операторов.", "Main upstream IPNET, second ElCat; unchanged since 2025. Not a national operator.", "Негизги провайдер — IPNET, экинчиси — ЭлКат; 2025-жылдан бери өзгөргөн эмес. Улуттук операторлордун тизмесинде жок.")],
    dates: [], status: "measured", src: [...S.snap, ...S.ceo, ripe(47237)] },
  { id: "saima", f: "private", icon: "Wifi", asn: 29061, name: t("Сайма Телеком", "Saima Telecom", "Сайма Телеком"),
    role: t("Провайдер; выходит через О!", "ISP; exits via O!", "Провайдер; О! аркылуу чыгат"),
    notes: [t("33 из 58 блоков /24 — без ЭлКат.", "33 of 58 /24 blocks bypass ElCat.", "58 /24 блоктун 33ү ЭлКатсыз.")], dates: [], status: "measured", src: [ripe(29061), ...S.atlas] },
  { id: "asiainfo", f: "private", icon: "Globe", asn: 8511, name: t("AsiaInfo (.kg)", "AsiaInfo (.kg)", "AsiaInfo (.kg)"),
    role: t("Обслуживает DNS-серверы зоны .kg", "Runs the .kg name servers", ".kg зонасынын DNS серверлерин тейлейт"),
    notes: [t("Выходит за рубеж через IPNET.", "Reaches the world via IPNET.", "Дүйнөгө IPNET аркылуу чыгат.")], dates: [], status: "measured", src: [ripe(8511)] },
  { id: "megaline", f: "private", icon: "Cable", asn: 41750, name: t("Mega-Line", "Mega-Line", "Mega-Line"),
    role: t("Провайдер; только через ЭлКат", "ISP; ElCat only", "Провайдер; ЭлКат гана"),
    notes: [t("RETN и TNS-Plus исчезли к декабрю 2025.", "RETN and TNS-Plus dropped by December 2025.", "RETN жана TNS-Plus 2025-ж. декабрына чейин жоголгон.")], dates: ["2025-12"], status: "measured", src: [...S.hist, ripe(41750)] },
  { id: "kgix", f: "private", icon: "Share2", asn: 61399, name: t("KG-IX", "KG-IX", "KG-IX"),
    role: t("Точка обмена трафиком в Бишкеке", "Bishkek internet exchange", "Бишкектеги трафик алмашуу чекити"),
    notes: [t("Участники: ЭлКат, Mega-Line, Кыргызтелеком, IPNET, О!, Сайма и др., а также Cloudflare, Akamai, корневые DNS. MEGA, Beeline, Aknet не указаны.", "Members include ElCat, Mega-Line, Kyrgyztelecom, IPNET, O!, Saima, plus Cloudflare, Akamai, root DNS. MEGA, Beeline, Aknet not listed.", "Катышуучулар: ЭлКат, Mega-Line, Кыргызтелеком, IPNET, О!, Сайма ж.б., ошондой эле Cloudflare, Akamai, тамыр DNS. MEGA, Beeline, Aknet көрсөтүлгөн эмес.")],
    dates: [], status: "verified", src: [...S.kgix, ripe(61399)] },
  { id: "transfer", f: "private", icon: "Wifi", asn: 25035, name: t("Transfer", "Transfer", "Transfer"),
    role: t("Провайдер; через IPNET", "ISP; via IPNET", "Провайдер; IPNET аркылуу"), notes: [], dates: [], status: "measured", src: [ripe(25035)] },

  // ---------- Foreign carriers ----------
  { id: "tns", f: "foreign", icon: "Globe2", asn: 35168, name: t("TNS-Plus (KZ)", "TNS-Plus (KZ)", "TNS-Plus (KZ)"),
    role: t("Крупнейший зарубежный провайдер КР", "Kyrgyzstan's largest foreign carrier", "КРдин эң ири чет элдик провайдери"),
    notes: [t("67% путей в ноябре 2026 (61% в июне 2025). Казахстан.", "67% of paths in Nov 2026 (61% in June 2025). Kazakhstan.", "2026-ж. ноябрда жолдордун 67% (2025-ж. июнда 61%). Казакстан.")], dates: [], status: "measured", src: ["data/asn-map.json", ripe(35168)] },
  { id: "uz", f: "foreign", icon: "Globe2", asn: 28910, name: t("Узбектелеком", "Uzbektelecom", "Өзбектелеком"),
    role: t("Провайдер ЭлКат с октября 2025", "ElCat upstream since Oct 2025", "2025-ж. октябрдан ЭлКаттын провайдери"),
    notes: [t("12,8% путей; стык Кувасай – Кызыл-Кия существует с 2018.", "12.8% of paths; Kuvasay–Kyzyl-Kiya link exists since 2018.", "Жолдордун 12,8%; Кувасай – Кызыл-Кыя туташуусу 2018-жылдан бар.")], dates: ["2025-10"], status: "measured", src: [...S.uz, ripe(28910)] },
  { id: "ttc", f: "foreign", icon: "Globe2", asn: 41798, name: t("Transtelecom (KZ)", "Transtelecom (KZ)", "Transtelecom (KZ)"),
    role: t("Главный провайдер IPNET", "IPNET's main upstream", "IPNET'тин негизги провайдери"), notes: [], dates: [], status: "measured", src: [ripe(41798)] },
  { id: "kaztel", f: "foreign", icon: "Globe2", asn: 9198, name: t("Kazakhtelecom", "Kazakhtelecom", "Kazakhtelecom"), role: t("Провайдер IPNET", "IPNET upstream", "IPNET'тин провайдери"), notes: [], dates: [], status: "measured", src: [ripe(9198)] },
  { id: "vimpel", f: "foreign", icon: "Globe2", asn: 3216, name: t("Vimpelcom (RU)", "Vimpelcom (RU)", "Vimpelcom (RU)"), role: t("Провайдер IPNET", "IPNET upstream", "IPNET'тин провайдери"), notes: [], dates: [], status: "measured", src: [ripe(3216)] },
  { id: "cmi", f: "foreign", icon: "Globe2", asn: 209141, name: t("China Mobile Intl (RU)", "China Mobile Intl (RU)", "China Mobile Intl (RU)"), role: t("Провайдер IPNET", "IPNET upstream", "IPNET'тин провайдери"), notes: [], dates: [], status: "measured", src: [ripe(209141)] },
  { id: "retn", f: "foreign", icon: "Globe2", asn: 9002, name: t("RETN", "RETN", "RETN"), role: t("Провайдер ЭлКат и IPNET", "Upstream of ElCat and IPNET", "ЭлКат жана IPNET'тин провайдери"), notes: [], dates: [], status: "measured", src: [ripe(9002)] },
  { id: "rostel", f: "foreign", icon: "History", asn: 12389, name: t("Ростелеком (RU)", "Rostelecom (RU)", "Ростелеком (RU)"),
    role: t("Бывший провайдер Aknet и MEGA", "Former upstream of Aknet and MEGA", "Aknet жана MEGA'нын мурунку провайдери"),
    notes: [t("Исчез в середине 2025 года.", "Disappeared in mid-2025.", "2025-жылдын ортосунда жоголгон.")], dates: ["2025-07"], status: "measured", src: [...S.hist, ripe(12389)] },
  { id: "starlink", f: "foreign", icon: "Satellite", asn: 14593, name: t("Starlink", "Starlink", "Starlink"),
    role: t("Запущен 23.05.2026, ЭлКат — партнёр", "Launched 23 May 2026 with ElCat as partner", "23.05.2026-ж. ишке кирген, ЭлКат — өнөктөш"),
    notes: [t("В BGP виден как клиент ЭлКат — вероятно, не обход. Вывод, не подтверждено.", "Seen in BGP as an ElCat customer — probably not a bypass. Inference, not confirmed.", "BGPде ЭлКаттын кардары катары көрүнөт — балким, айланма жол эмес. Корутунду, тастыкталган эмес.")],
    dates: ["2026-05-23"], status: "inference", src: [...S.starlink, ripe(8449)] },
];

// relation types: power | ownership | transit | bypass | historical | partner
export const REL = {
  power: { color: "#EF4444", label: t("Власть", "Authority", "Бийлик") },
  ownership: { color: "#F59E0B", label: t("Собственность", "Ownership", "Менчик") },
  transit: { color: "#94A3B8", label: t("Транзит", "Transit", "Транзит") },
  bypass: { color: "#06B6D4", label: t("Обход ЭлКат", "Bypasses ElCat", "ЭлКатты айланып") },
  historical: { color: "#64748B", label: t("В прошлом", "Former", "Мурун") },
  partner: { color: "#10B981", label: t("Партнёрство", "Partnership", "Өнөктөштүк") },
};

const E = (from, to, rel, label, note, date, status, src) => ({ id: from + ">" + to, from, to, rel, label, note, date, status, src });
const up = (from, to, rel, date, extra) => E(from, to, rel || "transit",
  rel === "bypass" ? t("Обход", "Bypass", "Айланма") : rel === "historical" ? t("Бывший апстрим", "Former upstream", "Мурунку провайдер") : t("Апстрим", "Upstream", "Провайдер"),
  extra || t("BGP-связь «провайдер → клиент», видимая коллекторам RIPE RIS.", "BGP provider → customer adjacency seen by RIPE RIS collectors.", "RIPE RIS коллекторлоруна көрүнгөн BGP «провайдер → кардар» байланышы."),
  date, "measured", [...S.hist, ...S.snap]);

export const EDGES = [
  E("president", "elcat", "power", t("Указ: монополия", "Decree: monopoly", "Жарлык: монополия"), t("Временная 100% монополия на международный трафик, 15.08.2025–14.08.2026; операторы обязаны передать договоры за 2 месяца.", "Temporary 100% monopoly on international traffic, 15 Aug 2025 – 14 Aug 2026; operators must transfer contracts within 2 months.", "Эл аралык трафикке убактылуу 100% монополия, 15.08.2025–14.08.2026; операторлор 2 айда келишимдерди өткөрүүгө милдеттүү."), "2025-07-28", "official_press", S.decree),
  E("cabinet", "elcat", "power", t("№ 756: единственный", "No. 756: sole operator", "№ 756: жалгыз"), t("Исключительное бессрочное право на трансграничный стык и транзит. Операторам передача «рекомендована»; 60 дней на график — до ≈27.01.2027.", "Exclusive indefinite right to cross-border interconnection and transit. Transfers 'recommended'; 60 days for a schedule — to ≈27 Jan 2027.", "Чек ара туташуусуна жана транзитке өзгөчө мөөнөтсүз укук. Өткөрүү «сунушталат»; график үчүн 60 күн — ≈27.01.2027-ж. чейин."), "2026-11-19", "official_text", S.res756),
  ...["elcat", "aknet", "mega", "kt", "beeline"].map(x => E("cabinet", x, "power", t("№ 104: нац. оператор", "No. 104: national op.", "№ 104: улуттук оператор"), t("Назначен национальным оператором; доля государства ≥ 80%; прерывание сетей только с разрешения регулятора.", "Named a national operator; state share ≥ 80%; interruptions only with the regulator's permission.", "Улуттук оператор болуп дайындалган; мамлекеттин үлүшү ≥ 80%; үзүү жөнгө салуучунун уруксаты менен гана."), "2026-02-13", "official_text", S.res104)),
  E("pad", "elcat", "ownership", t("Курирует", "Oversees", "Көзөмөлдөйт"), t("ЭлКат подчинён Управлению делами Президента.", "ElCat sits under the Presidential Affairs Department.", "ЭлКат Президенттин Иштер башкармалыгына баш ийет."), "2025", "media", S.pad),
  E("prosecutor", "elcat", "ownership", t("→ госсобственность", "→ state property", "→ мамлекеттик менчик"), t("ЭлКат полностью перешёл в собственность государства (июль 2025).", "ElCat fully transferred to state ownership (July 2025).", "ЭлКат толугу менен мамлекеттик менчикке өткөн (2025-ж. июль)."), "2025-07", "media", S.state),
  E("elcat", "aknet", "ownership", t("Владеет 100%", "Owns 100%", "100% ээлик кылат"), t("Указ поручил кабмину передать ЭлКат 100% доли Aknet.", "The decree ordered the Cabinet to transfer 100% of Aknet to ElCat.", "Жарлык Aknet'тин 100% үлүшүн ЭлКатка өткөрүүнү тапшырган."), "2025-07-28", "official_press", S.aknet),
  E("gknb", "elcat", "power", t("Ст. 14: приостановка", "Art. 14: suspension", "14-берене: токтотуу"), t("Полномочие распространяется на всех операторов; через ЭлКат проходит 86% адресов.", "The power covers all operators; 86% of addresses pass through ElCat.", "Ыйгарым укук бардык операторлорго тиешелүү; даректердин 86% ЭлКат аркылуу өтөт."), "2026-02-05", "official_text", S.code),
  E("regulator", "elcat", "power", t("Тарифы и контроль", "Tariffs & control", "Тарифтер жана көзөмөл"), t("Регулятор с ЭлКат утверждает единую тарифную политику и контролирует исполнение № 756.", "The regulator approves the tariff policy with ElCat and enforces No. 756.", "Жөнгө салуучу ЭлКат менен тариф саясатын бекитет жана № 756 аткарылышын көзөмөлдөйт."), "2026-11-19", "official_text", S.res756),
  // foreign → ElCat
  up("tns", "elcat", "transit", "2025", t("Главный внешний канал ЭлКат: 67% путей всей страны.", "ElCat's main external link: 67% of the country's paths.", "ЭлКаттын негизги тышкы каналы: өлкөнүн жолдорунун 67%.")),
  up("uz", "elcat", "transit", "2025-10", t("Новый провайдер ЭлКат с октября 2025; 12,8% путей.", "New ElCat upstream since Oct 2025; 12.8% of paths.", "2025-ж. октябрдан ЭлКаттын жаңы провайдери; жолдордун 12,8%.")),
  up("retn", "elcat", "transit", "2025-10"),
  // ElCat → customers
  up("elcat", "aknet", "transit", "2025-10"), up("elcat", "mega", "transit", "2025-10"), up("elcat", "kt", "transit", "2026-08"), up("elcat", "megaline", "transit", "2025-12"),
  up("elcat", "beeline", "transit", "2026-02", t("Второй провайдер Beeline с февраля 2026; основной трафик идёт мимо ЭлКат.", "Beeline's second upstream since Feb 2026; most traffic bypasses ElCat.", "2026-ж. февралдан Beeline'дын экинчи провайдери; негизги трафик ЭлКатты айланып өтөт.")),
  up("elcat", "nur", "transit", "2025"), up("elcat", "kgix", "transit", "2026"),
  E("elcat", "starlink", "partner", t("Партнёр (вероятно, транзит)", "Partner (likely transit)", "Өнөктөш (балким, транзит)"), t("Starlink запущен с ЭлКат как партнёром; AS14593 виден клиентом ЭлКат в BGP.", "Starlink launched with ElCat as partner; AS14593 appears as an ElCat customer in BGP.", "Starlink ЭлКат өнөктөш болуп ишке кирген; BGPде AS14593 ЭлКаттын кардары катары көрүнөт."), "2026-05-23", "inference", [...S.starlink, ripe(8449)]),
  // bypasses
  up("tns", "beeline", "bypass", "2025", t("Прямая BGP-сессия Beeline с TNS-Plus: 17 из 18 блоков /24 видны только так. Подтверждено главой ЭлКат.", "Beeline's direct BGP session with TNS-Plus: 17 of 18 /24 blocks seen only this way. Confirmed by ElCat's CEO.", "Beeline'дын TNS-Plus менен түз BGP сессиясы: 18 /24 блоктун 17си ушундай гана көрүнөт. ЭлКаттын жетекчиси ырастаган.")),
  ...["ttc", "kaztel", "vimpel", "cmi", "retn"].map(x => up(x, "ipnet", "bypass", "2025", t("Собственный внешний канал IPNET, не проходит через ЭлКат.", "IPNET's own external link, not through ElCat.", "IPNET'тин өз тышкы каналы, ЭлКат аркылуу өтпөйт."))),
  ...["nur", "asiainfo", "transfer", "kgix"].map(x => up("ipnet", x, "bypass", "2025", t("Выход за рубеж мимо ЭлКат; подтверждено трассировками RIPE Atlas 1.12.2026 (для О!, KG-IX).", "Exit abroad bypassing ElCat; confirmed by RIPE Atlas traceroutes on 1 Dec 2026 (O!, KG-IX).", "ЭлКатты айланып чет өлкөгө чыгуу; 1.12.2026-ж. RIPE Atlas трассировкалары ырастайт (О!, KG-IX)."))),
  up("nur", "saima", "bypass", "2025", t("Сайма получает внешний трафик через О!, а значит, в основном через IPNET.", "Saima gets external traffic via O!, so mostly via IPNET.", "Сайма тышкы трафикти О! аркылуу, демек, негизинен IPNET аркылуу алат.")),
  // historical
  up("rostel", "aknet", "historical", "2025-04", t("До середины 2025 года.", "Until mid-2025.", "2025-жылдын ортосуна чейин.")),
  up("rostel", "mega", "historical", "2025-04", t("До середины 2025 года.", "Until mid-2025.", "2025-жылдын ортосуна чейин.")),
];
EDGES.forEach((e, i) => { e.id = 'e' + i; });
