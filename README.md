# NFC dijital kart

NFC etiketindeki HTTPS bağlantısını açan, ad soyadı ve Türk IBAN’ını gösteren statik iletişim kartı. Ad soyada veya IBAN alanına dokununca ilgili bilgi kopyalanır. Veritabanı, uygulama backend’i ve API yoktur.

## Bağlantı biçimi

```text
https://pay.ornek.com/ahmet-y%C4%B1lmaz/TR330006100519786457841326
```

İsteğe bağlı banka kısa adı sona eklenebilir.

```text
https://pay.ornek.com/ahmet-y%C4%B1lmaz/TR330006100519786457841326/ziraat
```

Bu örnekte kartta Ziraat Bankası görünür. Banka adı IBAN’daki kodla eşleşmediğinde kart ayrıca uyarı gösterir. Gerçek kullanımda banka kodu ve IBAN’ı kontrol edin. Son bölüm verilmezse banka adı IBAN kodundan bulunur. Bağlantı oluşturucuda da isteğe bağlı banka kısa adı alanı bulunur.

NFC etiketine URL’yi NDEF URI kaydı olarak yazın. Sayfa adı baş harfleri büyük olacak şekilde gösterir.

### Türkçe karakterleri URL’ye kodlama

**Ahmet Yılmaz** için ad bölümü `ahmet-yılmaz` olur. URL’de `ı` karakteri `%C4%B1` olarak kodlanır ve sonuç `ahmet-y%C4%B1lmaz` olur. Sayfa bu bölümü çözer ve **Ahmet Yılmaz** olarak gösterir ve kopyalar. `ahmet-yilmaz` yazmak doğru Türkçe harfi korumaz.

| Harf | URL kodu |
| --- | --- |
| ç | `%C3%A7` |
| ğ | `%C4%9F` |
| ı | `%C4%B1` |
| ö | `%C3%B6` |
| ş | `%C5%9F` |
| ü | `%C3%BC` |

Elle kodlamak yerine `node dev-server.cjs` komutunu çalıştırıp `http://localhost:3000/link-olustur` adresini açın. Ad soyadı Türkçe harflerle, IBAN’ı ve HTTPS alan adınızı girin. **Bağlantı oluştur** ile üretilen URL’yi kopyalayıp NFC etiketine yazın. Oluşturucu IBAN’ı kontrol eder ve URL kodlamasını otomatik yapar. Yalnızca yerel test sunucusunda sunulur.

JavaScript ile aynı ad kodlaması aşağıdaki şekilde yapılabilir.

```js
encodeURIComponent("Ahmet Yılmaz".normalize("NFC").toLocaleLowerCase("tr-TR").replace(/\s+/g, "-"));
// ahmet-y%C4%B1lmaz
```

Örnekteki alan adını ve IBAN’ı gerçek değerlerle değiştirin. Etiketi yazdıktan sonra sayfadaki ad ve IBAN’ı kontrol edin.

JavaScript yalnızca `window.location.pathname` değerini okur. Türk IBAN biçimini ve MOD-97 kontrolünü doğrular. Geçersiz bağlantıda kopyalama sunulmaz. Kopyalanan değer boşluksuzdur. Tarayıcı izin vermezse metin seçilerek elle kopyalanabilir.

## Güvenlik ve gizlilik

- URL’deki isim ve IBAN değiştirilebilir. Kontrol basamakları kişinin kimliğini veya IBAN sahipliğini doğrulamaz. Bilgileri kullanmadan önce doğrulayın. Etiketleri fiziksel müdahaleye karşı koruyun ve yazdıktan sonra kontrol edin.
- URL, tarayıcı geçmişinde ve Cloudflare altyapısında görülebilir. Nginx erişim ve hata günlükleri kapalıdır. Cloudflare tarafındaki günlük, analiz ve önbellek ayarlarını ayrıca inceleyin. URL’ye gizli bilgi eklemeyin.
- Sayfa dış kaynak yüklemez. URL verileri HTML olarak çalıştırılmaz. Nginx güvenlik başlıkları ve önbelleksiz yanıt gönderir. Cloudflare’da bu alan adı için önbelleği zorlayan kurallar tanımlamayın.
- URL’den gelen verinin kaynağını doğrulayan bir imza veya kayıt sistemi yoktur. Bu, istenen iki parçalı URL biçiminin sınırıdır.

## Yerel geliştirme

Docker olmadan test etmek için Node.js ile çalıştırın.

```sh
node dev-server.cjs
```

Tarayıcıda `http://localhost:3000/ahmet-yilmaz/TR330006100519786457841326` adresini açın. Sunucuyu durdurmak için Ctrl+C kullanın. Yerel sunucu yalnızca test içindir.

Türkçe adlar için `http://localhost:3000/link-olustur` adresinde bağlantı oluşturucuyu açın. Adı gerçek Türkçe harflerle yazın. Oluşturucu harfleri koruyarak URL kodlamasını yapar ve IBAN’ı kontrol eder. Üretim bağlantısı için alan adı alanına kendi HTTPS alan adınızı girin. Oluşturucu yalnızca yerel test sunucusunda sunulur.

Node.js ile testleri çalıştırın.

```sh
node --test
docker compose up -d --build
```

Compose yapılandırması hiçbir host portu yayımlamaz. Yerelde tarayıcıyla test etmek için aşağıdaki komut yalnızca localhost üzerinde geçici bir container açar.

```sh
docker build -t cashapp-local .
docker run --rm -p 127.0.0.1:8080:8080 cashapp-local
```

Ardından `http://localhost:8080/ahmet-yilmaz/TR330006100519786457841326` adresini açın. Üretimde HTTPS kullanılır.

## VDS ve Cloudflare Tunnel

Linux VDS üzerinde Git, Docker Engine ve Docker Compose v2 kurulu olmalıdır. Dağıtım kullanıcısının proje dizinine ve Docker’a erişimi gerekir. Docker erişimi yüksek yetki sağlar, bu hesabı sınırlı ve güvenli tutun.

1. Depoyu dağıtım kullanıcısının `~/cashapp` dizinine klonlayın ve `main` dalında olduğunuzu doğrulayın. Özel depoda VDS’ye yalnızca okuma yetkili bir Git deploy key tanımlayın. Dağıtım kullanıcısı bu anahtarla `git pull` yapabilmelidir.
2. Cloudflare Zero Trust’ta bir remotely-managed Tunnel oluşturun. Public hostname olarak kart alan adını seçin ve servisi `http://web:8080` olarak tanımlayın.
3. Tunnel token’ını VDS’deki `~/cashapp/.env` dosyasına yazın. `.env.example` dosyasını örnek alın. Dosyada `COMPOSE_PROFILES=tunnel` ve `TUNNEL_TOKEN=...` bulunmalıdır. Dosya Git’e eklenmez. Dosya izinlerini `chmod 600 .env` ile sınırlandırın.
4. `docker compose up -d --build --wait` komutunu çalıştırın. Tunnel dışarıya bağlantı kurar. Web servisi için internete gelen port açılmaz.
5. HTTPS alan adında örnek URL’yi açıp gerçek bir telefonla kopyalamayı kontrol edin.

## GitHub Actions

`main` dalına her push testleri çalıştırır ve ardından SSH ile VDS’ye bağlanır. İş akışı temiz bir `main` çalışma ağacında `git pull --ff-only origin main` ve `docker compose up -d --build --wait` çalıştırır. Yerel değişiklik varsa dağıtım durur.

GitHub deposunun **Settings → Secrets and variables → Actions** bölümüne şu repository secret değerlerini ekleyin.

| Secret | Değer |
| --- | --- |
| `VDS_HOST` | SSH sunucusunun erişilebilir alan adı veya IPv4 adresi |
| `VDS_USER` | VDS dağıtım kullanıcısı |
| `VDS_PASSWORD` | Bu kullanıcının SSH giriş parolası |
| `SSH_KNOWN_HOSTS` | SSH sunucusunun güvenilir kanaldan doğrulanmış `known_hosts` satırı |

`SSH_HOST` ve `SSH_USER` zaten tanımlıysa yeniden adlandırmanız gerekmez. Workflow bunları da kabul eder. VDS’de SSH parola girişi etkin olmalıdır. Sunucu kimliğini doğrulamak için `SSH_KNOWN_HOSTS` zorunludur. VDS’nin güvenilir konsolunda, `SUNUCU_IP` yerine `VDS_HOST` değerini yazarak satırı alın.

```sh
printf '%s ' 'SUNUCU_IP'
cat /etc/ssh/ssh_host_ed25519_key.pub
```

Varsayılan dağıtım dizini SSH kullanıcısının `~/cashapp` dizinidir. Farklıysa GitHub Actions repository variable olarak `VDS_PROJECT_DIR` tanımlayıp mutlak yolu (örneğin `/opt/cashapp`) girin. Parolayı Git’e veya loglara yazmayın.

### Gelen SSH portu açmadan dağıtım

Cloudflare Tunnel’a ayrı bir SSH hostname ekleyin. Örneğin `ssh.ornek.com` servisini `ssh://host.docker.internal:22` olarak tanımlayın. Compose içindeki `host.docker.internal` eşlemesi Linux Docker host’una erişim içindir. VDS’de SSH servisi Docker köprüsünden erişilebilir olmalı, güvenlik duvarı internetten gelen SSH bağlantılarını engellemelidir.

SSH hostname’i için Cloudflare Access self-hosted uygulaması oluşturun. Yalnızca dağıtıma ayrılmış service token’ı kabul eden bir **Service Auth** politikası ekleyin. GitHub’a şu iki secret’ı da ekleyin.

| Secret | Değer |
| --- | --- |
| `CF_ACCESS_CLIENT_ID` | Access service token Client ID |
| `CF_ACCESS_CLIENT_SECRET` | Access service token Client Secret |

Bu iki secret tanımlanınca workflow SSH bağlantısını cloudflared üzerinden geçirir. `VDS_HOST` değerini SSH hostname olarak, `SSH_KNOWN_HOSTS` satırını da aynı hostname için ayarlayın. Alternatif olarak GitHub runner’ın erişebildiği mevcut özel ağ SSH bağlantısı kullanılabilir. Her iki durumda da SSH host key doğrulaması zorunludur.

## Dosyalar

Kart, IBAN içindeki banka kodunu yerel bir listeyle eşleştirir. Liste için [TCMB FAST katılımcıları](https://fast.tcmb.gov.tr/wps/wcm/connect/fast/katilimcilar) esas alınmıştır. Eşleşmeyen kodlarda banka adı yerine kod gösterilir. Çalışma sırasında dış servise istek yapılmaz.

- `index.html`, `style.css`, `payment.js` — statik arayüz ve URL işleme
- `nginx.conf`, `Dockerfile`, `compose.yaml` — container ve tunnel
- `payment.test.cjs` — bağımlılıksız testler
- `.github/workflows/deploy.yml` — test ve SSH dağıtımı
