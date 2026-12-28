---
name: slayt-yap
description: Adım adım açılan, canlı animasyonlu, 3B sahneli, kaydırıcılı sunum üretir (tek dosyalık çevrimdışı HTML + PDF). Kullanıcı "slayt yap", "sunum hazırla", "sunu", "slaytlaştır", "ders/toplantı/jüri sunumu" dediğinde KULLAN. Builds live, step-by-step animated slide decks with 3D scenes and sliders as one offline HTML file plus PDF. Use when the user asks for slides, a deck or a presentation. Not for .pptx output.
---

# slayt-yap: canlı slayt sistemi

Motor hazırdır, yeniden yazma. Yalnız içerik dosyası yaz. Slaytları kullanıcının dilinde yaz; İngilizce deste için ayara `"dil":"en"` ekle.
Aşağıdaki `<skill>`, bu dosyanın bulunduğu klasördür.

## Akış

1. **Kaynağı oku, iddiaları çıkar.** Her slayt bir soruya cevap verir. Sayı ve formülün kaynağı belli olmalı. Veri uydurma;
   emin olmadığın yere `DOĞRULANMALI` (`TO VERIFY`), varsayıma `VARSAYIM` (`ASSUMPTION`) yaz. Derleyici bunları sayar.
2. **İçeriği yaz:** projenin çıktı klasöründe `<ad>.html`. Grafik ve kaydırıcı için `<skill>/ornek/sablon.html`, 3B sahne için `<skill>/ornek/ucus3b.html` örnektir.
3. **Derle** (kontrol otomatik çalışır):
   ```
   python "<skill>/sistem/yap.py" "<icerik.html>" "<cikti.html>" --pdf --canli
   ```
4. `SORUN YOK` ve bütün satırlar `GEÇTİ` olana kadar düzelt. Çıkış kodu 0 olmalı.
5. **Bir kez gözle bak:** `--png 3:2 5:1` (slayt:adım). Görüntüleri tek bir küçük kontak sayfasında birleştir, sonra PNG'leri sil.
6. Kullanıcıya HTML ve PDF'in yolunu ver, `DOĞRULANMALI` kalanları söyle.

## İçerik ilkeleri

- Başlık sorudur. En fazla iki fikir kutusu olur ve kutular cevabı söyler. Kutunun `data-adim`'i, anlattığı şekil grubuyla aynı olur.
- Slaytta kısa cümle. Ayrıntı, sınıfa sorulacak soru ve beklenen itirazlar `<aside class="not">` içinde, adım adım.
- Anlatılan şey hareketliyse göster: kaydırıcı, canlı grafik, 3B sahne. Süs için animasyon koyma.
- Şematik, büyütülmüş veya temsilî olan her şeyi slaytta ya da notta söyle.
- Her içerik slaytında `<aside class="kaynaklar" data-kisa="...">`, sonda kaynakça.

## İçerik dosyası

Başta `<script type="application/json" id="deste">`: `baslik, ust, dil? ("tr" | "en"), tema ("ders" lacivert | "antrasit" antrasit-kırmızı), logo?, model?, bolumler:[{ad,kisa,aciklama,sahne?}]`.
`logo` ve `model` önce içeriğin yanında, sonra `<skill>/varlik/` içinde aranır. Yerel resimler gömülür, `\( \)` formülleri MathML olur (HTML içinde; SVG metninde düz yazı kullan).

`<section class="slayt" id data-bolum="1" data-tip data-baslik>`; tipler: `soru` (varsayılan), `tam` (kutusuz), `yan` (kutular solda), `kapak`, `icindekiler`, `kaynakca`.
Yerleşim: `.fikirler > .fikir.a/.b/.c` (üç kutu: `.fikirler.uc`), altında `.gorsel` 1440×540 (`tam`: 1440×682), içinde önce `canvas`, sonra `svg viewBox="0 0 1440 540"`, sonra `label.surgu`.

| Öznitelik | İş |
|---|---|
| `data-adim="n"` / `data-cik="n"` | n. adımda belirir / kaybolur |
| `data-solma="n"` | n. adımda soluklaşır |
| `data-ok="17"` | path ucuna ok başı |
| `data-say="0.55" data-hane data-ek` | sayarak artan rakam |
| `data-adima="n"`, `data-git="i"` | tıklayınca adıma / slayta (0'dan) git |

SVG yazı: `b` başlık, `k` küçük, `dev` büyük sayı, `o` orta, `s` sağa yaslı, `bz` beyaz, `vr` vurgu, `mv` mavi, `ik` ikinci; `golgeli` 3B üstünde okunur yazı.
Şekil: `kutu dolu dolu-v dolu-m hafif hafif-v cam koyu`, çizgi `hat` + `v m i g ince kesik`, `eksen`, `izgara`. Yazı en az 17 px.
Giriş animasyonu: `ciz belir sira buyu-x buyu-y`, gecikme `style="--g:.3s"`; sürekli: `ak` (akan çizgi), `nabiz`.

Betik: `Slayt.kur('slayt-id', s => ({sifirla(){}, adim(n, aninda){}, kare(t, dt){}}))`. `aninda` true ise son hâli hemen göster (PDF ve geri gitme bunu kullanır).
Slayt betiklerinde başka `<script>` türü veya dış kütüphane kullanma.

## 3B sahne

`<canvas data-sahne="ad" data-adim="1" style="left;top;width;height">` ve
`Uc.sahneler.ad = (t, adim, tuval) => ({...})`. Eksen: X ileri, Y sol, Z yukarı, metre. Açılar derece: `yon:[sapma sağ +, yunuslama burun yukarı +, yatış sağ +]`.

- `kamera: Y3.k([goz],[hedef],fov)`, `gok:1`, `arazi:{z,kay:[t*8,0],sirt:[y0,y1,yükseklik],olcek,sis}`, `izgara:{z,r}`, `taban:{z,alan,renk,alfa,aralik}`, `golge:z`
- `ucak:[{konum,yon,olcek,kanatcik,elevator,dumen,vurgu:1,tel:true,isik,alfa}]`: `"model":"ornek_ucak.bin"` gerekir. `tel` = tel kafes.
  Yüzey işaretleri: `kanatcik` + sağa yatırır, `elevator` − burnu kaldırır, `dumen` + burnu sağa çevirir.
- `serit:[{n:[[x,y,z],...],renk,en,kesik,dolu,kay,uc,alfa,on:true}]`: iz, yörünge, akış çizgisi
- `sonra: c => Uc.yer(c,[x,y,z])`: 3B noktayı tuval pikseline çevirir, SVG etiketi oraya taşınır
- Uçak olmayan sahnede (`arazi`, `gok`, `serit`, `izgara`) model gömmeye gerek yok.
- `ornek_ucak.bin` genel bir uçaktır. Gerçek bir uçağı onunla gösterirsen modelin temsilî olduğunu yaz. Kendi modelin için biçim `varlik/ornek_ucak.py` başındadır.

Tuzaklar: JS'te `-(x)**2` sözdizimi hatasıdır, `-((x)**2)` yaz. Etiketleri açık arazinin üstüne çıplak koyma, `koyu` veya `cam` kutu kullan.

## Sunum tuşları

→/boşluk ileri, ← geri, R baştan, O slaytlar, N notlar, P sunucu ekranı, F tam ekran, L lazer, M animasyonu durdur.
Motor, işletim sisteminin "animasyonları azalt" ayarına bilerek uymaz; M tuşu durdurur.

## PowerPoint istenirse

Bu sistem .pptx üretmez. Teslim şartı .pptx ise bunu kullanıcıya söyle ve dosyayı ayrı hazırla.
