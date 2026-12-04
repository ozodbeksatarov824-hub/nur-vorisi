# ⚔️ Qudrat merosi

**Qudrat merosi** — brauzerda ishlaydigan 2D action-RPG / platformer o‘yin (HTML5 Canvas + JavaScript).
Hech qanday server yoki o‘rnatish kerak emas: `index.html` faylini ochsangiz bo‘ldi.

## 📜 Syujet

Nur qo‘shini (Qudrat sohibi boshchiligida) va Zulmat qo‘shini (Zulmat lordi boshchiligida) o‘rtasida ayovsiz jang bo‘ladi.
Ikki hukmdor yakkama-yakka urushadi, ammo kuchlari teng chiqadi va ular sulh tuzadi.
Shunda Zulmat lordi xiyonat qiladi. Qudrat sohibi kichik o‘g‘lini qutqarish uchun portal ochib, uni boshqa dunyoga yuboradi.

Siz o‘sha bola bo‘lib o‘ynaysiz: dushmanlarni yengasiz, kuchayasiz, otangizning qudratini uyg‘otasiz va **Zulmat lordidan qasos olasiz**.

## 🎮 Qanday o‘ynash kerak

1. `index.html` ni brauzerda oching (Chrome, Firefox, Edge, Safari).
2. **Yangi o‘yin** tugmasini bosing — 40 soniyalik **«Nur vorisi»** kirish animatsiyasi (haqiqiy rasmlar, musiqa va effektlar) boshlanadi. Uni **O‘tkazib yuborish** tugmasi yoki `Esc` bilan o‘tkazsa bo‘ladi, oxirida **O‘yinni boshlash** ni bosing.
3. Dushmanlarni yengib **XP** va **oltin** to‘plang, darajangizni oshiring.
4. Har bosqich oxirida **boss** bor. Bossni yenggach, portalga kiring.
5. Bosqichlar orasidagi **do‘konda** oltinga kuch sotib oling.

### Bosqichlar
| # | Bosqich | Boss |
|---|---------|------|
| 1 | Sirli o‘rmon | O‘rmon qo‘riqchisi |
| 2 | Muz g‘orlari | Muz golemi |
| 3 | Olovli qoyalar | Olov sarkardasi |
| 4 | Zulmat qal’asi | **Zulmat lordi** |

Joni 50% ga tushganda bosslar g‘azablanadi: tezroq hujum qiladi va yangi usullar ishlatadi.

### 🌑 Zulmat qo‘shini (dushmanlar)
| Dushman | Xususiyati | Bosqich |
|---------|-----------|---------|
| Zulmat qilichbozi | Yaqin jangchi, tez hujum | 1–3 |
| Elita zulmat qilichbozi | Qizil zirh, ketma-ket 2 ta zarba, zarbadan to‘xtamaydi | 3–4 |
| Zulmat nayzachisi | Nayzani uzoqdan oldinga sanchadi | 1–3 |
| Elita zulmat nayzachisi | Oldinga otilib sanchadi (uzoq masofa) | 3–4 |
| Zulmat kamonchisi | Masofa saqlab o‘q otadi | 2–4 |
| Elita zulmat kamonchisi | Bir yo‘la 3 ta o‘q otadi | 4 |
| Zulmat sehrgari | O‘yinchiga burilib boradigan sehr shari otadi, yaqinlashsangiz teleport bo‘ladi | 2–4 |
| Zulmat katapultasi | Joyidan qimirlamaydi, tosh otadi (tushadigan joy qizil bilan belgilanadi) | 3–4 |
| Zulmat lordi | Oxirgi boss; endi yordamga Zulmat qilichbozlarini chaqiradi | 4 |

Elita askarlar atrofida qizil nur bor. Toshlarni va o‘qlarni qilich bilan urib qaytarish mumkin.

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

💡 Maslahat: dushman o‘qlarini qilich bilan urib qaytarish mumkin!

## 💾 Saqlash

O‘yin har bosqich boshida avtomatik saqlanadi (`localStorage`). Pauza menyusidagi **Saqlash** tugmasi ham bor.
**Davom ettirish** o‘yinni oxirgi saqlangan bosqich boshidan, to‘plangan daraja va oltin bilan boshlaydi.

## 📁 Tuzilma

```
index.html        — asosiy sahifa va menyular
css/style.css     — dizayn
js/audio.js       — ovoz effektlari va musiqa (Web Audio, fayllarsiz)
js/art.js         — umumiy grafika: real nisbatli odamlar, super kuch effektlari, zarrachalar, portal
intro/            — «Nur vorisi» kirish animatsiyasi (rasmlar, shriftlar, ovoz kod bilan)
js/levels.js      — bosqichlar, fizika, fon chizish
js/enemies.js     — dushmanlar va bosslar
js/player.js      — o‘yinchi va qobiliyatlar
js/ui.js          — boshqaruv, HUD, saqlash, menyular
js/game.js        — asosiy o‘yin sikli
assets/battle.jpg — menyu fonidagi jang surati
```

O‘yin ichidagi grafika kod bilan chiziladi: odamlar mushakli silliq shakllarda, zirh naqshli, kuchli jangchilar atrofida aura alangasi va chaqmoq chaqnaydi.
