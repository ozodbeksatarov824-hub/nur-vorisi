'use strict';
/* =========================================================
   Nur vorisi — Olam xaritasi: 10 dunyo × 42 zona = 420 zona,
   har 10-zonada boss (jami 42 boss), qiyinlik o'sishi.
   ========================================================= */
(function (QM) {
  const ZPW = 42; // har dunyodagi zonalar soni
  QM.ZPW = ZPW; QM.TOTAL_ZONES = ZPW * 10;

  /* ---------- 10 dunyo ---------- */
  QM.WORLDS = [
    { id: 1, name: 'Sirli o‘rmon', theme: 'forest',
      types: { soya: 3, korshapalak: 2, zqilich: 3, znayza: 2 },
      places: ['Qorong‘i so‘qmoq', 'Eski eman', 'Ruhlar bulog‘i', 'Tikanli chakalak', 'Bo‘rilar izi', 'Oy yorig‘i', 'Unutilgan qabr', 'Qayin soyasi', 'Tuman vodiysi', 'Ildizlar qa’ri', 'Yashil zindon', 'Sukunat o‘tloq', 'Qari tol', 'Ovchilar yo‘li'] },
    { id: 2, name: 'Muz g‘orlari', theme: 'ice',
      types: { soya: 1, korshapalak: 2, zqilich: 2, znayza: 2, zkamon: 3, zsehr: 2, ovchi: 1 },
      places: ['Sovuq kirish', 'Muz ko‘zgu', 'Qor bo‘roni', 'Kristall tomchi', 'Abadiy qish', 'Muzlagan daryo', 'Oq sukunat', 'Ayoz tishi', 'Ko‘k chuqurlik', 'Qor qal’asi', 'Muz ko‘prik', 'Sovuq yurak', 'Qahraton', 'Shimol nuri'] },
    { id: 3, name: 'Qum sahrosi', theme: 'desert',
      types: { zqilich: 2, znayza: 2, zkamon: 2, zsehr: 1, ovchi: 2, zqalqon: 2, korshapalak: 1 },
      places: ['Issiq shamol', 'Ko‘milgan shahar', 'Qum dengizi', 'Sarob', 'Quyosh darvozasi', 'Karvon yo‘li', 'Suyaklar vodiysi', 'Qizil barxan', 'Qadimiy ehrom', 'Quduq sirri', 'Chayon ini', 'Oltin qum', 'Sultonlar qabri', 'Bo‘ron ko‘zi'] },
    { id: 4, name: 'Olovli qoyalar', theme: 'fire',
      types: { korshapalak: 1, zqilich: 2, znayza: 2, zkamon: 2, zsehr: 2, zirhli: 2, zqilichE: 1, znayzaE: 1, zkatapulta: 1, zqalqon: 1 },
      places: ['Kul yo‘li', 'Lava daryosi', 'Yongan qishloq', 'Olov darvozasi', 'Qaynoq buloq', 'Vulqon og‘zi', 'Cho‘g‘ maydoni', 'Qora tutun', 'Temirchilar g‘ori', 'Olov ko‘prigi', 'Yonar tog‘', 'Ajdar uyasi', 'Qizil osmon', 'Otash taxti'] },
    { id: 5, name: 'Abadiy zindon yo‘li', theme: 'swamp',
      types: { arvoh: 2, zqilich: 2, zsehr: 2, ovchi: 2, zqalqon: 2, zqilichE: 1, znayzaE: 1, zkamonE: 1, zkatapulta: 1 },
      places: ['Zaharli botqoq', 'Cho‘kkan ibodatxona', 'Zanjirlar yo‘li', 'Yig‘i ko‘li', 'Qora qamish', 'Asirlar izi', 'Chirigan ko‘prik', 'Arvohlar qishlog‘i', 'Zindon devori', 'Tuman qal’asi', 'Ilonlar ini', 'So‘nggi qorovul', 'Qafaslar', 'Zindon ostonasi'] },
    { id: 6, name: 'Osmon orollari', theme: 'sky',
      types: { korshapalak: 2, arvoh: 2, zkamon: 2, zkamonE: 1, zsehr: 2, ovchi: 2, zqilichE: 2, znayzaE: 1 },
      places: ['Bulutlar ostonasi', 'Uchar orol', 'Shamol ko‘prigi', 'Momaqaldiroq cho‘qqisi', 'Burgut uyasi', 'Kamalak yo‘li', 'Oltin bulut', 'Osmon bog‘i', 'Chaqmoq minorasi', 'Yulduz bandargohi', 'Havo qal’asi', 'Tong nuri', 'Bo‘ron girdobi', 'Samoviy darvoza'] },
    { id: 7, name: 'Kristall vodiy', theme: 'crystal',
      types: { zqalqon: 2, zqilichE: 2, znayzaE: 2, zkamonE: 2, zsehr: 2, arvoh: 1, ovchi: 2, zirhli: 1 },
      places: ['Shishasimon yo‘l', 'Ametist g‘ori', 'Nur sinishi', 'Oyna ko‘li', 'Yoqut qoya', 'Kristall o‘rmon', 'Sehrli shu’la', 'Olmos tog‘i', 'Zumrad vodiy', 'Aks-sado zali', 'Kamalak qa’ri', 'Billur minora', 'Moviy yurak', 'Kristall taxt'] },
    { id: 8, name: 'Vayrona shahar', theme: 'ruins',
      types: { zqilichE: 3, znayzaE: 2, zkamonE: 2, zkatapulta: 2, zqalqon: 2, zirhli: 2, ovchi: 2, zsehr: 1 },
      places: ['Yiqilgan darvoza', 'Kul bozori', 'Qonli maydon', 'Buzilgan masjid', 'Bo‘sh saroy', 'Qilichlar ko‘chasi', 'Suyak minora', 'Kuygan kutubxona', 'Gladiatorlar arenasi', 'Sukunat ko‘chasi', 'Qora otliqlar yo‘li', 'Vayron minora', 'Oxirgi qo‘rg‘on', 'Qasos ko‘prigi'] },
    { id: 9, name: 'Zulmat qal’asi', theme: 'dark',
      types: { soya: 2, zqilichE: 3, znayzaE: 2, zkamonE: 2, zsehr: 2, zkatapulta: 1, zqalqon: 2, ovchi: 2, arvoh: 1 },
      places: ['Qora darvoza', 'Soyalar zali', 'Qon minorasi', 'Zanjir ko‘prigi', 'Lord bayrog‘i', 'Ichki qo‘rg‘on', 'Qurbonlik zali', 'Qora ibodatxona', 'Kuzatuv minorasi', 'Yerosti yo‘li', 'Qasr bog‘i', 'Sarkardalar zali', 'Qora oyna', 'Taxt yo‘lagi'] },
    { id: 10, name: 'Sehrgar minorasi', theme: 'void',
      types: { soya: 2, zqilichE: 2, znayzaE: 2, zkamonE: 2, zsehr: 3, ovchi: 3, arvoh: 2, zqalqon: 2 },
      places: ['Zulmat taxti', 'Bo‘shliq ko‘prigi', 'Sehr halqasi', 'Ruhlar qafasi', 'Teskari dunyo', 'Abadiy tun', 'Yulduzsiz osmon', 'Unutish daryosi', 'Sehrgar ko‘zi', 'Qudratlar o‘g‘risi', 'Minora qa’ri', 'Qora quyosh', 'So‘nggi zina', 'Minora cho‘qqisi'] },
  ];

  /* ---------- 42 boss: [nom, unvon, tur, ko'rinish, hujumlar, nur rangi, o'lcham, so'zi] ----------
     tur: 'human' — inson; 'wolf', 'golem', 'scorpion', 'dragon', 'serpent' — maxluqlar */
  const L = (o) => o; // o'qishga qulaylik uchun
  QM.BOSS_LIST = [
    // 1-dunyo: Sirli o'rmon
    { name: 'Tikanli qorovul', kind: 'human', proj: '#9be36b', s: 1.6, pats: ['charge', 'slam'],
      look: L({ body: '#3b2a1a', armor: '#5a6a3a', cape: '#2a3a1a', legs: '#2a1c10', helm: 'helm', helmC: '#3a3020', plume: '#6a8a3a', skin: '#c8a080', weapon: 'sword', blade: '#c8d0b8', trail: '#9be36b' }),
      say: 'Bu o‘rmondan hech kim tirik o‘tmagan!' },
    { name: 'Yovvoyi ovchi Qorabo‘ri', kind: 'human', proj: '#d8a050', s: 1.65, pats: ['volley', 'charge', 'summon'],
      look: L({ body: '#4a3020', armor: '#6a4a2a', cape: '#5a4a3a', legs: '#2a1a10', helm: 'hood', hoodC: '#3a2a1a', skin: '#b88a68', weapon: 'spear', blade: '#d8d0c0', trail: '#d8a050' }),
      say: 'Sening boshing uchun Sehrgar oltin va’da qildi!' },
    { name: 'Ildizlar sehrgari', kind: 'human', proj: '#7aff9a', s: 1.6, pats: ['rain', 'volley', 'pillars'],
      look: L({ body: '#1e3a24', robe: '#1a3020', trim: '#7aff9a', legs: '#10200e', skin: '#9ab08a', helm: 'hood', hoodC: '#163018', cape: '#20402a', weapon: 'staff', orb: '#7aff9a', eyes: '#7aff9a' }),
      say: 'Ildizlar seni yer ostiga sudrab ketadi...' },
    { name: 'O‘rmon qo‘riqchisi', kind: 'human', proj: '#9be36b', s: 1.8, pats: ['charge', 'slam', 'volley', 'pillars'],
      look: L({ body: '#3b2a1a', armor: '#4f7f36', cape: '#2a4a1a', legs: '#2a1c10', helm: 'horns', helmC: '#2a1c10', hornC: '#8a6a3a', eyes: '#9dff7a', skin: '#5a4630', weapon: 'spear', blade: '#9be36b', trail: '#9be36b' }),
      say: 'O‘rmon zulmatga qasamyod qilgan. Sen o‘tolmaysan!' },
    // 2-dunyo: Muz g'orlari
    { name: 'Qor bo‘risi', kind: 'wolf', proj: '#bfeaff', s: 1.3, pats: ['charge', 'slam', 'ring'], color: '#d8e8f0', dark: '#7a8a9a', eye: '#6ff3ff', say: 'Uuuuuu!' },
    { name: 'Sovuqqo‘l kamonchi', kind: 'human', proj: '#aeeaff', s: 1.65, pats: ['volley', 'rain', 'beam'],
      look: L({ body: '#2a4a6a', armor: '#9ac8e8', cape: '#1a3a5a', legs: '#1a2a3a', helm: 'hood', hoodC: '#d8eef8', skin: '#c8d8e0', weapon: 'bow', bowC: '#bfeaff', eyes: '#6ff3ff' }),
      say: 'Mening o‘qlarim yurakni muzlatadi.' },
    { name: 'Muz golemi', kind: 'golem', proj: '#aeeaff', s: 1.25, pats: ['slam', 'charge', 'rain'], color: '#9cc8e0', dark: '#4a6f8f', eye: '#7ff3ff', say: 'G‘IRRR...' },
    { name: 'Qish malikasi Ayozoy', kind: 'human', proj: '#d0f4ff', s: 1.7, pats: ['ring', 'beam', 'rain', 'teleport'],
      look: L({ body: '#c8e8f8', robe: '#a8d0e8', trim: '#ffffff', legs: '#6a8aa0', skin: '#e8f0f8', hair: '#f0f8ff', helm: 'crown', cape: '#d8f0ff', weapon: 'staff', orb: '#ffffff', eyes: '#6ff3ff' }),
      say: 'Abadiy qish — Sehrgarning in’omi. Sen ham muzlaysan.' },
    // 3-dunyo: Qum sahrosi
    { name: 'Qum qaroqchisi Bo‘ron', kind: 'human', proj: '#ffd27a', s: 1.65, pats: ['dash3', 'charge', 'volley'],
      look: L({ body: '#8a5a2a', armor: '#c8a060', cape: '#a83a2a', legs: '#4a3020', helm: 'hood', hoodC: '#e8d0a0', skin: '#a87850', weapon: 'sword', blade: '#f0e0c0', trail: '#ffd27a' }),
      say: 'Sahro meniki! Qumga ko‘milasan!' },
    { name: 'Zulmat sehrgarining soyasi', kind: 'human', proj: '#7aff5a', s: 1.85, pats: ['teleport', 'ring', 'volley', 'summon'], escape: true, sorc: true,
      look: 'sorc', say: 'Nihoyat seni topdim, Qudrat sohibining bolasi...' },
    { name: 'Chayon qiroli', kind: 'scorpion', proj: '#c8ff5a', s: 1.25, pats: ['charge', 'volley', 'pillars'], color: '#6a3a1a', dark: '#2a1408', eye: '#ffda3a', say: 'Chiq-chiq-chiq...' },
    { name: 'Mumiyolar sultoni', kind: 'human', proj: '#ffcf4a', s: 1.8, pats: ['rain', 'summon', 'beam', 'ring'],
      look: L({ body: '#c8b890', robe: '#b8a878', trim: '#ffcf4a', legs: '#a89868', skin: '#a89878', helm: 'crown', hair: '#4a3a2a', cape: '#2a5aa0', weapon: 'staff', orb: '#ffcf4a', eyes: '#ffcf4a' }),
      say: 'Ming yillik uyqumni buzding!' },
    // 4-dunyo: Olovli qoyalar
    { name: 'Lava sarkardasi', kind: 'human', proj: '#ff7a2a', s: 1.85, pats: ['slam', 'pillars', 'charge'],
      look: L({ body: '#3a1208', armor: '#8a2a10', cape: '#5a1008', legs: '#200a04', helm: 'horns', helmC: '#200a04', hornC: '#ff9a4a', skin: '#5a3020', weapon: 'spear', blade: '#ffaa4a', trail: '#ff7a2a', eyes: '#ffcf4a' }),
      say: 'Lava menga bo‘ysunadi!' },
    { name: 'Olov ajdahosi', kind: 'dragon', proj: '#ff8a2a', s: 1.2, pats: ['beam', 'rain', 'charge'], color: '#8a1a0a', dark: '#3a0804', eye: '#ffda3a', say: 'GRRAAAAH!' },
    { name: 'Kul jangchisi', kind: 'human', proj: '#ffb070', s: 1.7, pats: ['dash3', 'ring', 'charge'],
      look: L({ body: '#2a2422', armor: '#4a4240', cape: '#1a1412', legs: '#141010', helm: 'helm', helmC: '#3a3230', plume: '#ff6a2a', skin: '#8a7a70', weapon: 'sword', blade: '#ffb070', bladeGlow: '#ff6a2a', trail: '#ff8a3a', eyes: '#ff8a3a' }),
      say: 'Men kuldan qayta tug‘ilaman.' },
    { name: 'Olov sarkardasi Otashbek', kind: 'human', proj: '#ff8a3a', s: 1.9, pats: ['volley', 'rain', 'charge', 'slam', 'summon'],
      look: L({ body: '#4a1a10', armor: '#ff7a2a', cape: '#8a1a10', legs: '#2a0a06', helm: 'horns', helmC: '#2a0a06', hornC: '#ffb36b', eyes: '#ffd24a', skin: '#3a2a20', weapon: 'spear', blade: '#ffcf6a', trail: '#ff8a3a' }),
      say: 'Zulmat lordining olov qilichi menman!' },
    // 5-dunyo: Abadiy zindon yo'li
    { name: 'Botqoq ilon-malikasi', kind: 'serpent', proj: '#9aff3a', s: 1.25, pats: ['volley', 'ring', 'charge'], color: '#2a5a2a', dark: '#0a2a10', eye: '#ffef3a', say: 'Sssss... zahrim seni kutmoqda.' },
    { name: 'Zaharli qassob', kind: 'human', proj: '#8aff4a', s: 1.95, pats: ['charge', 'slam', 'summon'],
      look: L({ body: '#3a4a2a', armor: '#5a6a3a', legs: '#1a2010', helm: 'helm', helmC: '#2a3020', skin: '#8a9a6a', weapon: 'spear', blade: '#aaff6a', trail: '#8aff4a', eyes: '#aaff3a' }),
      say: 'Zindonga yangi go‘sht keldi!' },
    { name: 'Ruhlar ovchisi', kind: 'human', proj: '#5affc8', s: 1.7, pats: ['teleport', 'dash3', 'clones', 'volley'],
      look: L({ body: '#101a1a', armor: '#2a3a3a', cape: '#0a2a2a', legs: '#081010', helm: 'hood', hoodC: '#0a1a1a', skin: '#8aa0a0', weapon: 'dagger', blade: '#5affc8', eyes: '#5affc8' }),
      say: 'Sehrgar meni sening ortingdan yubordi. Qochib qutulolmaysan.' },
    { name: 'Zindon darvozaboni', kind: 'human', proj: '#c8a0ff', s: 2.0, pats: ['slam', 'beam', 'summon', 'charge'],
      look: L({ body: '#2a2430', armor: '#5a5068', cape: '#3a1a3a', legs: '#141018', helm: 'horns', helmC: '#1a1420', hornC: '#a89ab8', skin: '#9a8a9a', weapon: 'spear', blade: '#c8a0ff', trail: '#c8a0ff', eyes: '#ff4a6a' }),
      say: 'Abadiy zindon eshigi hech qachon ochilmaydi!' },
    { name: 'Abadiy zindon qo‘riqchisi', kind: 'human', proj: '#b45cff', s: 2.15, pats: ['slam', 'volley', 'rain', 'charge', 'ring'], awaken: true,
      look: L({ body: '#1a0f24', armor: '#4a2a5a', cape: '#2a0a2a', legs: '#0c0810', helm: 'horns', helmC: '#0c0810', hornC: '#e8d8f0', skin: '#7a6a8a', weapon: 'sword', blade: '#b45cff', bladeGlow: '#b45cff', trail: '#b45cff', eyes: '#ff2a5a' }),
      say: 'Otangni ko‘rmoqchimisan? Avval meni yeng!' },
    // 6-dunyo: Osmon orollari
    { name: 'Momaqaldiroq ajdari', kind: 'dragon', proj: '#9fd8ff', s: 1.15, pats: ['bolt', 'rain', 'charge', 'beam'], color: '#2a4a8a', dark: '#0a1a3a', eye: '#ffffff', say: 'KRRRAAAA!' },
    { name: 'Shamol raqqosasi', kind: 'human', proj: '#c8f0ff', s: 1.65, pats: ['dash3', 'clones', 'ring'],
      look: L({ body: '#5a8ab8', armor: '#c8e0f0', cape: '#8ac8f0', legs: '#2a4a6a', hair: '#f0f0ff', helm: 'hair', skin: '#e8d0c0', weapon: 'dagger', blade: '#c8f0ff', eyes: '#9fd8ff' }),
      say: 'Shamolni tutib bo‘lmaydi!' },
    { name: 'Momaqaldiroq xoni', kind: 'human', proj: '#e8f4ff', s: 1.95, pats: ['bolt', 'beam', 'rain', 'charge'],
      look: L({ body: '#1a2a4a', armor: '#c8d8f0', cape: '#2a3a7a', legs: '#101a30', helm: 'crown', hair: '#e8e8f0', skin: '#c8a890', weapon: 'spear', blade: '#ffffff', trail: '#9fd8ff', eyes: '#ffffff' }),
      say: 'Osmon gumburlaydi — men buyuraman!' },
    { name: 'Osmon qal’asi sarkardasi', kind: 'human', proj: '#ffd8a0', s: 2.0, pats: ['charge', 'slam', 'volley', 'summon', 'bolt'],
      look: L({ body: '#3a2a4a', armor: '#9a8ab0', cape: '#5a1a3a', legs: '#1a1424', helm: 'helm', helmC: '#7a6a90', plume: '#ff3a5a', skin: '#b8a090', weapon: 'sword', blade: '#e0d8f0', bladeGlow: '#ff6a8a', trail: '#ff6a8a', eyes: '#ff3a5a' }),
      say: 'Bulutlardan pastga qulaysan!' },
    // 7-dunyo: Kristall vodiy
    { name: 'Kristall golemi', kind: 'golem', proj: '#d08aff', s: 1.35, pats: ['slam', 'ring', 'pillars'], color: '#a070d0', dark: '#4a2a7a', eye: '#ff8aff', say: 'KRRSSH...' },
    { name: 'Oyna sehrgari', kind: 'human', proj: '#ff9aff', s: 1.75, pats: ['clones', 'teleport', 'beam', 'ring'],
      look: L({ body: '#3a2a5a', robe: '#4a3a7a', trim: '#ff9aff', legs: '#1a1430', skin: '#d8c8e8', helm: 'hood', hoodC: '#5a4a8a', cape: '#2a1a4a', weapon: 'staff', orb: '#ff9aff', eyes: '#ff9aff' }),
      say: 'Qaysi biri haqiqiy men? Topib ko‘r...' },
    { name: 'Ametist ritsari', kind: 'human', proj: '#c87aff', s: 1.95, pats: ['dash3', 'charge', 'slam', 'ring'],
      look: L({ body: '#2a1a3a', armor: '#9a5ad0', cape: '#4a1a6a', legs: '#140a20', helm: 'helm', helmC: '#7a4aa8', plume: '#e8b8ff', skin: '#c0a8c8', weapon: 'sword', blade: '#e8c8ff', bladeGlow: '#c87aff', trail: '#c87aff', eyes: '#e8b8ff' }),
      say: 'Kristall zirhimni hech qanday qilich kesolmaydi!' },
    { name: 'Kristall ajdahosi', kind: 'dragon', proj: '#ff8aff', s: 1.3, pats: ['beam', 'rain', 'ring', 'charge'], color: '#7a3aa8', dark: '#2a0a4a', eye: '#ffffff', say: 'SSHRRAAAA!' },
    // 8-dunyo: Vayrona shahar
    { name: 'Qonli gladiator', kind: 'human', proj: '#ff4a4a', s: 2.0, pats: ['charge', 'dash3', 'slam'],
      look: L({ body: '#5a2a1a', armor: '#8a6a4a', legs: '#2a1408', helm: 'helm', helmC: '#8a7a5a', plume: '#c81a1a', skin: '#b87a5a', weapon: 'sword', blade: '#e8d8c8', trail: '#ff4a4a', eyes: '#2a1408' }),
      say: 'Arena qon talab qiladi!' },
    { name: 'Suyak qiroli', kind: 'human', proj: '#e8ffb0', s: 1.9, pats: ['summon', 'rain', 'ring', 'volley'],
      look: L({ body: '#d8d0b8', armor: '#a89a7a', cape: '#3a2a1a', legs: '#c8c0a8', skin: '#e8e0c8', helm: 'crown', hair: '#e8e0c8', weapon: 'staff', orb: '#e8ffb0', eyes: '#c8ff5a' }),
      say: 'Bu shaharning har bir o‘ligi menga xizmat qiladi.' },
    { name: 'Qora otliq', kind: 'human', proj: '#ff3a3a', s: 2.0, pats: ['charge', 'volley', 'beam', 'dash3'],
      look: L({ body: '#101010', armor: '#2a2a2a', cape: '#3a0a0a', legs: '#080808', helm: 'horns', helmC: '#0a0a0a', hornC: '#5a5a5a', skin: '#5a4a4a', weapon: 'spear', blade: '#ff6a6a', trail: '#ff3a3a', eyes: '#ff2a2a' }),
      say: 'Mening otim o‘lim olib keladi.' },
    { name: 'Vayronalar yirtqichi', kind: 'wolf', proj: '#ff6a3a', s: 1.6, pats: ['charge', 'slam', 'ring', 'pillars'], color: '#3a2a2a', dark: '#140a0a', eye: '#ff3a1a', say: 'GRRRRRR!' },
    // 9-dunyo: Zulmat qal'asi
    { name: 'Zulmat darvozaboni', kind: 'human', proj: '#c25cff', s: 2.05, pats: ['slam', 'summon', 'pillars', 'charge'],
      look: L({ body: '#24132e', armor: '#4a2a5a', cape: '#3a0f2a', legs: '#120a16', helm: 'helm', helmC: '#1a1020', plume: '#c25cff', skin: '#a89ab0', weapon: 'spear', blade: '#c25cff', trail: '#c25cff', eyes: '#ff2a3a' }),
      say: 'Lord qal’asiga kirish taqiqlangan!' },
    { name: 'Qora ruhoniy', kind: 'human', proj: '#ff3a8a', s: 1.85, pats: ['rain', 'volley', 'teleport', 'ring', 'summon'],
      look: L({ body: '#1a0a14', robe: '#2a0a1a', trim: '#ff3a8a', legs: '#0a0408', skin: '#a8909a', helm: 'hood', hoodC: '#1a0610', cape: '#3a0a20', weapon: 'staff', orb: '#ff3a8a', eyes: '#ff3a8a' }),
      say: 'Sehrgarga sajda qil, bola!' },
    { name: 'Lordning o‘ng qo‘li Qorasoya', kind: 'human', proj: '#d05cff', s: 1.95, pats: ['dash3', 'clones', 'teleport', 'charge', 'ring'],
      look: L({ body: '#0e0614', armor: '#3a1a4a', cape: '#1a0620', legs: '#08040a', helm: 'hood', hoodC: '#0a0410', skin: '#8a7a90', weapon: 'sword', blade: '#d05cff', bladeGlow: '#d05cff', trail: '#d05cff', eyes: '#ff3aff' }),
      say: 'Lord seni ko‘rmaydi. Men senga yetarliman.' },
    { name: 'Zulmat ajdahosi', kind: 'dragon', proj: '#b45cff', s: 1.4, pats: ['beam', 'rain', 'charge', 'ring', 'bolt'], color: '#2a0a3a', dark: '#0a0412', eye: '#ff2a4a', say: 'HRRRAAAAAAA!' },
    // 10-dunyo: Sehrgar minorasi
    { name: 'Sehrgar shogirdi Zahro', kind: 'human', proj: '#5aff9a', s: 1.8, pats: ['clones', 'ring', 'beam', 'teleport'],
      look: L({ body: '#0a2a1a', robe: '#0a1a12', trim: '#5aff9a', legs: '#04100a', skin: '#c8d8c8', hair: '#0a0a0a', helm: 'hair', cape: '#0a3a20', weapon: 'staff', orb: '#5aff9a', eyes: '#5aff9a' }),
      say: 'Ustozim seni o‘ldirishni menga ishonib topshirdi.' },
    { name: 'Taxt qo‘riqchisi', kind: 'human', proj: '#ff5a5a', s: 2.15, pats: ['slam', 'charge', 'summon', 'pillars', 'volley'],
      look: L({ body: '#2a0a0a', armor: '#6a1a1a', cape: '#3a0606', legs: '#140404', helm: 'horns', helmC: '#140404', hornC: '#e8c8a8', skin: '#a08070', weapon: 'sword', blade: '#ffaaaa', bladeGlow: '#ff3a3a', trail: '#ff5a5a', eyes: '#ff2a2a' }),
      say: 'Zulmat taxtiga yetib kelding... lekin bu yerda o‘lasan.' },
    { name: 'Zulmat lordi', kind: 'human', proj: '#c25cff', s: 2.1, pats: ['teleport', 'volley', 'rain', 'charge', 'summon', 'slam', 'dash3'], controlled: true,
      look: L({ body: '#24132e', armor: '#5b2a6e', cape: '#4a0f22', legs: '#120a16', skin: '#a89ab0', helm: 'horns', helmC: '#120a18', hornC: '#e8e0d0', eyes: '#5aff5a', weapon: 'sword', blade: '#9a8aaa', bladeGlow: '#b45cff', trail: '#b45cff' }),
      say: '«...Qudrat sohibining... o‘g‘li... O‘LDIR... (uning ko‘zlari yashil yonmoqda)»' },
    { name: 'Sehrgarning soya qiyofasi', kind: 'human', proj: '#7aff5a', s: 2.0, pats: ['clones', 'teleport', 'ring', 'rain', 'beam', 'volley'], sorc: true,
      look: 'sorc', say: 'Bu faqat mening soyam. Haqiqiy men seni minora cho‘qqisida kutaman.' },
    { name: 'Zulmat sehrgari — Uch qudrat sohibi', kind: 'human', proj: '#7aff5a', s: 2.3, pats: ['teleport', 'ring', 'volley', 'rain'], final: true, sorc: true,
      look: 'sorc', say: 'Otangning nuri, lordning zulmati va mening sehrim — endi hammasi meniki!' },
  ];

  /** Zulmat sehrgarining tashqi ko'rinishi (qora-yashil to'n, qalpoq, ko'zlari yashil yonadi) */
  QM.SORC_LOOK = { body: '#0c1a12', robe: '#08140c', trim: '#7aff5a', legs: '#040a06', skin: '#b8c8b0', helm: 'hood', hoodC: '#06100a', cape: '#0e2a18', weapon: 'staff', orb: '#7aff5a', eyes: '#7aff5a', eyeGlow: 1.4, emblem: '#7aff5a' };
  /** Final bossning uch qiyofasi: o'z sehri → lord qudrati → otaning nuri */
  QM.FINAL_FORMS = [
    { at: 1, name: 'Zulmat sehrgari', proj: '#7aff5a', pats: ['teleport', 'ring', 'volley', 'rain', 'clones'], look: QM.SORC_LOOK, power: '#7aff5a' },
    { at: 0.66, name: 'Sehrgar — lordning zulmati bilan', proj: '#c25cff', pats: ['dash3', 'charge', 'slam', 'summon', 'teleport', 'volley'],
      look: Object.assign({}, QM.SORC_LOOK, { armor: '#5b2a6e', helm: 'horns', helmC: '#120a18', hornC: '#e8e0d0', weapon: 'sword', blade: '#9a8aaa', bladeGlow: '#b45cff', trail: '#b45cff', cape: '#4a0f22' }), power: '#c25cff',
      say: 'Lordning zulmat qudrati!' },
    { at: 0.33, name: 'Sehrgar — o‘g‘irlangan Nur qudrati', proj: '#ffd36b', pats: ['beam', 'bolt', 'ring', 'rain', 'dash3', 'pillars', 'clones'],
      look: Object.assign({}, QM.SORC_LOOK, { armor: '#e4c46c', helm: 'horns', helmC: '#2a1a06', hornC: '#ffd36b', weapon: 'sword', blade: '#fff6d0', bladeGlow: '#ffd36b', trail: '#ffd36b', cape: '#8a5a14', eyes: '#ffd36b' }), power: '#ffd36b',
      say: 'Otangning nuri endi meniki! Uning kuchi bilan seni yo‘q qilaman!' },
  ];

  /* ---------- Qiyinlik: zona raqamiga qarab o'sadi ---------- */
  QM.hpMul = z => 1 + 0.06 * (z - 1) + 0.00006 * (z - 1) * (z - 1);
  QM.dmgMul = z => 1 + 0.026 * (z - 1) + 0.000022 * (z - 1) * (z - 1);
  QM.xpMul = z => 1 + 0.045 * (z - 1);
  QM.goldMul = z => 1 + 0.04 * (z - 1);
  /** Keyingi dunyo ochilishi uchun joriy dunyoda kerakli yulduzlar (126 tadan) */
  QM.GATE_STARS = 84;
  QM.worldStars = (prog, wIdx) => { let n = 0; for (let z = wIdx * ZPW + 1; z <= (wIdx + 1) * ZPW; z++) n += prog.stars[z] || 0; return n; };
  /** Ochiq zonalarni yulduzlar bo'yicha qayta hisoblash */
  QM.calcUnlocked = function (prog) {
    let u = 1;
    while (u < QM.TOTAL_ZONES && prog.stars[u]) {
      if (u % ZPW === 0 && QM.worldStars(prog, u / ZPW - 1) < QM.GATE_STARS) { prog.gate = u / ZPW; return (prog.unlocked = u); }
      u++;
    }
    prog.gate = 0;
    return (prog.unlocked = u);
  };
  /** Tavsiya etilgan daraja */
  QM.recLevel = z => Math.max(1, Math.round(z / 4.2));

  /* ---------- Zona ma'lumoti ---------- */
  QM.zoneInfo = function (z) {
    z = QM.clamp(Math.round(z), 1, QM.TOTAL_ZONES);
    const wIdx = Math.floor((z - 1) / ZPW), w = QM.WORLDS[wIdx], wi = (z - 1) % ZPW + 1;
    const bossIdx = z % 10 === 0 ? z / 10 - 1 : -1;
    const kind = z === 210 ? 'awaken' : bossIdx >= 0 ? 'boss' : z % 5 === 0 ? 'siege' : 'run';
    const place = w.places[(wi - 1) % w.places.length], part = Math.floor((wi - 1) / w.places.length);
    const r = QM.seeded(z * 7919 + 13), R = (a, b) => a + r() * (b - a);
    const k = wi / ZPW; // dunyo ichidagi o'sish
    const base = kind === 'boss' || kind === 'awaken' ? 2700 : 2900;
    const width = Math.round(base + k * 1400 + R(-200, 300) + wIdx * 60);
    // Dushmanlar zichligi zona o'sgan sari oshadi
    const g0 = Math.max(170, 300 - wIdx * 9 - k * 40);
    return {
      z, id: z, world: w, wIdx, wi, kind, bossIdx, seed: z * 31 + 7,
      name: place + (part ? ' ' + ['', 'II', 'III', 'IV'][part] : ''),
      theme: z === 210 ? 'prison' : w.theme, types: w.types, width,
      gap: [g0, g0 + 110], pit: [90 + wIdx * 4, 120 + wIdx * 5],
      eye: wIdx >= 1 && kind !== 'boss' && kind !== 'awaken' && r() < 0.35 + wIdx * 0.03, // Sehrgar ko'zi qidiradi
      eliteCh: z < 30 ? 0 : Math.min(0.3, 0.03 + z / 1600),
      rec: QM.recLevel(z),
    };
  };
})(window.QM);
