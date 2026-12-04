# ⚔️ Nur vorisi

**Nur vorisi** — brauzerda ishlaydigan 2D action-RPG / platformer o‘yin (HTML5 Canvas + JavaScript).
Hech qanday server yoki o‘rnatish kerak emas: `index.html` faylini ochsangiz bo‘ldi.

## 📜 Syujet

O‘yin «Nur vorisi» kirish animatsiyasi bilan boshlanadi: Nur qo‘shini (Qudrat sohibi) va Zulmat qo‘shini (Zulmat lordi) urushadi, kuchlari teng chiqib sulh tuzishadi, so‘ng lord xiyonat qiladi va Qudrat sohibi o‘g‘lini portal orqali boshqa dunyoga yuboradi.

Siz o‘sha bola — **Nur vorisi** bo‘lib o‘ynaysiz. Uning qudrati boshida atigi **10**.
* **Zulmat sehrgari** uni butun o‘yin davomida qidiradi: zonalarda uning **ko‘zi** osmonda kezadi. Yashil nuriga tushsangiz, Sehrgar ovchilari keladi.
* **100-zona** — Sehrgarning soyasi bilan birinchi uchrashuv.
* **200-zona** — zindon asiri aytadi: **otang tirik!**
* **210-zona, Abadiy zindon** — g‘azabdan qudrat **10 → 10 000 000** ga ko‘tariladi va zindon yer bilan yakson bo‘ladi. Keyin kuch yana uxlaydi.
* **400-zona** — Zulmat lordi yengiladi va haqiqat ochiladi: uni yillar davomida **Zulmat sehrgari boshqargan**, xiyonatni ham sehrgar qildirgan.
* **420-zona, final** — Sehrgar otaning nuri va lordning zulmatini o‘g‘irlab, **uch qiyofada** jang qiladi.

## 🗺 Olam: 10 dunyo × 42 zona = 420 zona, 42 boss

| # | Dunyo | Zonalar | Bosslar |
|---|-------|---------|---------|
| 1 | Sirli o‘rmon | 1–42 | Tikanli qorovul, Qorabo‘ri, Ildizlar sehrgari, O‘rmon qo‘riqchisi |
| 2 | Muz g‘orlari | 43–84 | Qor bo‘risi, Sovuqqo‘l, Muz golemi, Qish malikasi Ayozoy |
| 3 | Qum sahrosi | 85–126 | Qum qaroqchisi Bo‘ron, **Sehrgarning soyasi**, Chayon qiroli, Mumiyolar sultoni |
| 4 | Olovli qoyalar | 127–168 | Lava sarkardasi, Olov ajdahosi, Kul jangchisi, Otashbek |
| 5 | Abadiy zindon yo‘li | 169–210 | Ilon-malika, Zaharli qassob, Ruhlar ovchisi, Zindon darvozaboni, **Abadiy zindon qo‘riqchisi** |
| 6 | Osmon orollari | 211–252 | Momaqaldiroq ajdari, Shamol raqqosasi, Momaqaldiroq xoni, Osmon qal’asi sarkardasi |
| 7 | Kristall vodiy | 253–294 | Kristall golemi, Oyna sehrgari, Ametist ritsari, Kristall ajdahosi |
| 8 | Vayrona shahar | 295–336 | Qonli gladiator, Suyak qiroli, Qora otliq, Vayronalar yirtqichi |
| 9 | Zulmat qal’asi | 337–378 | Zulmat darvozaboni, Qora ruhoniy, Qorasoya, Zulmat ajdahosi |
| 10 | Sehrgar minorasi | 379–420 | Shogird Zahro, Taxt qo‘riqchisi, **Zulmat lordi**, Sehrgarning soya qiyofasi, **Zulmat sehrgari** |

* Har 10-zona — boss. Har 5-zona — **qamal**: 3 to‘lqin dushman.
* Bosslarning 12 xil hujumi bor: hamla, sakrab urish, sharlar, osmondan yog‘ish, chaqirish, teleport, halqa, gorizontal nur, yerdan ustunlar, uchtalik hamla, soya nusxalar, chaqmoq. Joni 50% ga tushganda bosslar g‘azablanadi.
* Maxluq bosslar: bo‘ri, golem, chayon, ajdaho, ilon-malika.
* Har zonada 3 ta yulduz bor: ★ zonani tugatish, ★ 70% dushmanni yengish, ★ kam zarar olish. **Keyingi dunyo ochilishi uchun joriy dunyoda ★ 84 (126 tadan) kerak.**
* Dushmanlar zona sari kuchayadi. Xaritadan istalgan ochiq zonani qayta o‘ynab, kuch va oltin to‘plash mumkin.

## ⌨️ Boshqaruv

| Tugma | Harakat |
|-------|---------|
| `A` / `D` yoki `←` / `→` | Yurish |
| `W` / `↑` / `Probel` | Sakrash |
| `S` + sakrash | Platformadan pastga tushish |
| `J` yoki `X` | Qilich zarbasi (3 zarbali kombo) |
| `K` yoki `C` | Nur o‘qi (maxsus kuch) |
| `L` yoki `Shift` | Chaqmoq siljish |
| `I` yoki `V` | Qudrat portlashi |
| `H` yoki `E` | Jon ichimligi |
| `Esc` yoki `P` | Pauza |

📱 **Telefonda** ekranda tugmalar chiqadi: chapda ◀ ▶, o‘ngda ▲ (sakrash), ⚔ (zarba), ✦ (nur o‘qi), » (siljish), ✸ (portlash), ♥ (ichimlik). Telefonni gorizontal holatda tuting.

## ✨ Qobiliyatlar (otaning qudrati asta-sekin uyg‘onadi)

| Daraja | Qobiliyat |
|--------|-----------|
| 1 | Qilich zarbasi, Nur o‘qi |
| 2 | Chaqmoq siljish (siljiyotganda zarar olmaysiz) |
| 3 | Ikki karra sakrash |
| 5 | Qudrat portlashi — atrofdagi barcha dushmanlarga zarba |
| 7 | Otaning g‘azabi — uchtalik nur o‘qi, ko‘proq kritik zarba |
| 15 | Nur to‘lqini — 3-zarbada qilichdan to‘lqin uchadi |
| 30 | Otaning qalqoni — zarar 20% kam |
| 50 | Nur ruhi — har zonada bir marta qayta turish |
| 75 | Nur bo‘roni — portlash dushmanlarga chaqmoq yog‘diradi |
| 100 | Quyosh qilichi — qilich uzunroq va 30% kuchliroq |

💡 Maslahat: dushman o‘qlarini qilich bilan urib qaytarish mumkin!

## 💾 Saqlash

Har zona tugaganda o‘yin avtomatik saqlanadi (`localStorage`): daraja, qudrat, oltin, yulduzlar, ochiq zonalar.
**Davom ettirish** xaritani ochadi.

## 🧪 Test
`node test/smoke.js` — 420 zonaning hammasini quradi, 42 boss jangini, qamalni, uyg‘onishni va syujet sahnalarini soxta kanvasda ishlatib, xatolarni tekshiradi.

## 📁 Tuzilma

```
index.html        — asosiy sahifa va menyular
css/style.css     — dizayn
js/audio.js       — ovoz effektlari va musiqa (Web Audio, fayllarsiz)
js/art.js         — umumiy grafika: real nisbatli odamlar, super kuch effektlari, zarrachalar, portal
intro/            — «Nur vorisi» kirish animatsiyasi (rasmlar, shriftlar, ovoz kod bilan)
js/world.js       — 10 dunyo, 420 zona, 42 boss ma’lumotlari, qiyinlik
js/beasts.js      — maxluq bosslar (bo‘ri, golem, chayon, ajdaho, ilon)
js/levels.js      — zona generatsiyasi, fizika, 11 xil muhit foni
js/enemies.js     — dushmanlar va bosslar (hujumlar)
js/story.js       — syujet sahnalari
js/player.js      — o‘yinchi va qobiliyatlar
js/ui.js          — boshqaruv, HUD, saqlash, menyular
js/game.js        — asosiy o‘yin sikli
assets/battle.jpg — menyu fonidagi jang surati
```

O‘yin ichidagi grafika kod bilan chiziladi: odamlar mushakli silliq shakllarda, zirh naqshli, kuchli jangchilar atrofida aura alangasi va chaqmoq chaqnaydi.
