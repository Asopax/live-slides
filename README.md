**Türkçe** · [English](README.en.md)

# slayt-yap

Claude Code için slayt skill'i. "Bu konuyu slayt yap" dersin, sana adım adım açılan, hareketli ve kaydırıcılı bir sunum hazırlar. Çıktı tek bir HTML dosyasıdır: internet, PowerPoint ya da kurulum istemez, tarayıcıda açılır. Yanında PDF de verir.

![3B kapak slaytı](gorsel/kapak.gif)

## Neler yapıyor

**3B sahne ve kaydırıcı.** Kaydırıcıyı oynatınca uçak da oynar.

![Kumanda yüzeyleri](gorsel/yuzey.gif)

**Adım adım anlatım.** Her tuşta bir fikir açılır, şekil de onunla birlikte ilerler.

![Yere çarpma uyarısı](gorsel/gcas.gif)

![Dönüşte irtifa kaybı](gorsel/donus.gif)

**Canlı grafik.** Eğriler sunum sırasında yeniden hesaplanır.

![PID](gorsel/pid.gif)

![Yatış açısı ve stall](gorsel/stall.gif)

**Kendi çizimin.** Bir slayta kendi canvas kodunu da koyabilirsin. Kulesi dönen bu tank ve aşağıdaki dünya öyle yapıldı.

![Kulesi dönen tank](gorsel/tank.gif)

![Yörünge](gorsel/dunya.gif)

GIF'ler bu skill ile hazırlanmış sunumlardan alındı. İlk ikisinin ve stall grafiğinin kaynağı [ornek/](ornek/) klasöründe. Diğer sunumlar yalnız gösterim için burada, dosyaları repoda yok.

## Kurulum

Gerekenler: [Claude Code](https://claude.com/claude-code), Python 3.10 veya üstü, Chrome ya da Edge.

Windows (PowerShell):

```powershell
git clone https://github.com/Asopax/slayt-yap "$HOME\.claude\skills\slayt-yap"
pip install latex2mathml
```

macOS / Linux:

```bash
git clone https://github.com/Asopax/slayt-yap ~/.claude/skills/slayt-yap
pip install latex2mathml
```

Claude Code'u yeniden aç. `latex2mathml` yalnız formül içeren slaytlarda gerekir.

Windows 11 üzerinde denendi. macOS ve Linux için tarayıcı yolları ekli ama denenmedi. Yazı tipleri Windows'a göre seçildiği için orada görünüm biraz değişebilir.

## Kullanım

Claude Code'da:

```
/slayt-yap Bernoulli denklemini 6 slaytta anlat, kaynak: ders_notu.pdf
```

Örnekleri kendin derlemek istersen:

```
python sistem/yap.py ornek/ucus3b.html deneme.html --pdf --canli
```

Derleyici her seferinde sunumu kontrol eder: kutuya sığmayan yazı, çakışan etiket, boş adım, JavaScript hatası. `--canli` bütün adımları ve kaydırıcıları gerçek tarayıcıda dener, kare hızını ölçer.

## Sunum tuşları

| Tuş | İş |
|---|---|
| → veya boşluk | ileri |
| ← | geri |
| R | slaytı baştan oynat |
| O | bütün slaytlar |
| N | konuşma notları |
| P | ayrı pencerede sunucu ekranı |
| F | tam ekran |
| L | lazer |
| M | animasyonu durdur |

## Klasörler

| Yer | İçerik |
|---|---|
| `SKILL.md` | Claude'un okuduğu yönerge |
| `sistem/` | slayt motoru, 3B çizici, derleyici, canlı test |
| `ornek/` | bir Türkçe grafik örneği, bir İngilizce 3B örnek |
| `varlik/` | genel uçak modeli ve onu üreten betik |

## Sınırlar

- `.pptx` üretmez.
- Uçak modeli geneldir, gerçek bir uçağı temsil etmez. Kendi modelini eklemek için biçim [varlik/ornek_ucak.py](varlik/ornek_ucak.py) dosyasının başında yazıyor.
- Sayıları ve kaynakları sunumdan önce sen kontrol et.

## Lisans

[MIT](LICENSE)
