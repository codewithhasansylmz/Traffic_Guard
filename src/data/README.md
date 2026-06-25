Bu klasör demo amaçlı örnek veriler içerir (`mockData.ts`).

Gerçek bir kaza/veri seti ile çalıştırmak için öneriler:

- Örnek kaynaklar:
  - Kaggle: "US Accidents (3.0)" gibi açık kaza veri setleri (CSV)
  - Yerel resmi kaynaklar: TÜİK veya KGM tarafından sağlanan karayolu kaza verileri (CSV/JSON)

- Nasıl entegre edilir:
  1. Gerçek veri dosyasını indirin ve `src/data/real_dataset.json` veya `src/data/real_dataset.csv` olarak workspace'e koyun.
  2. `src/data/mockData.ts` içindeki `RISK_ZONES`, `HOURLY_RISK_DATA` ve `WEEKLY_STATS` sabitlerini, indirdiğiniz veriyle eşleyecek şekilde dönüştürün.
  3. Veri dönüşümü için `src/services/dataService.ts` gibi bir modül oluşturup, CSV → JSON dönüşümü ve alan eşlemesini burada uygulayın.
  4. Daha sonra `RiskContext` içinde `INITIAL_ALERTS` veya `RISK_ZONES` yerine dönüştürülmüş veriyi kullanın.

- Örnek alan eşlemeleri:
  - latitude, longitude → `coordinate`
  - severity / accidents_count → `baseRisk` (0-100 aralığına ölçekleyin)
  - road_type → `type` (kavşak/otoyol/şehir merkezi/okul/...) gibi kategorilere eşleyin

Güvenlik notu: Gerçek kullanıcı verileri veya kişisel veriler (PII) kullanıyorsanız, yerel yasalara ve gizlilik gereksinimlerine uyun.

İsterseniz sizin için `src/services/dataService.ts` ve örnek bir dönüştürücü şablonu oluşturabilirim.
