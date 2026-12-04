// Counties that publish their doorplate positions on data.gov.tw. A county
// that republishes under a new dataset each period is found by searching for
// its title; the newest period wins.
//
// format: 'csv' is the MOI's eleven-column layout, 'json' the same fields as
// objects, and 'no-place-csv' the CSV layout without its 地區 column.
// A county whose server refuses automated downloads is packed by hand with
// manual.mjs and read from ./manual; it is only as new as its last packing.
// Its date is the data's own (date) or, when the county names none, its
// upload (updated).
export const SOURCES = [
  { county: '臺北市', dataset: 155472 },
  { county: '新北市', dataset: 168887 },
  { county: '桃園市', dataset: 157689 },
  // Taichung lists a Google Drive file per month on its own portal; the
  // dataset is per year, so this index moves when a new year's set appears.
  {
    county: '臺中市',
    driveIndex: 'https://newdatacenter.taichung.gov.tw/api/v1/no-auth/resource.download?rid=7090c8eb-fcc7-4cb8-8d0e-843f0654ad95',
  },
  { county: '臺南市', dataset: 120044 },
  // Its file server (data.kcg.gov.tw) refuses connections from outside Taiwan,
  // GitHub's runners included. Downloaded 2026-12-02 from the dataset titled
  // 高雄市115年門牌坐標資料-TWD97 (115年6月門牌坐標資料).
  { county: '高雄市', manual: './manual/高雄市.csv.gz', date: '115-6' },
  { county: '基隆市', page: 'https://www.klcg.gov.tw/tw/civil/2209-292163.html', format: 'no-place-csv' },
  // Its file server (odws.hccg.gov.tw) refuses connections from outside Taiwan.
  // Downloaded 2026-12-02 from dataset 157547, uploaded 115-6-23.
  { county: '新竹市', manual: './manual/新竹市.csv.gz', updated: '115-6-23' },
  // Its file server (ws.hsinchu.gov.tw) refuses connections from outside Taiwan.
  // Downloaded 2026-12-02 from dataset 172380, uploaded 115-5-6.
  { county: '新竹縣', manual: './manual/新竹縣.csv.gz', updated: '115-5-6' },
  {
    county: '苗栗縣',
    search: '苗栗縣門牌點位維護系統門牌座標資料',
    title: /^苗栗縣迄(\d+)年(\d+)月(\d+)日門牌點位維護系統門牌座標資料$/u,
  },
  { county: '彰化縣', dataset: 170727 },
  { county: '南投縣', dataset: 179397 },
  // Downloaded 2026-11-04 from dataset 166201 (資料日期 1140505).
  { county: '雲林縣', manual: './manual/雲林縣.csv.gz', date: '114-5-5' },
  { county: '嘉義市', dataset: 179401 },
  // Its file server (ws-tm.cyhg.gov.tw) refuses connections from outside Taiwan.
  // Downloaded 2026-12-02 from dataset 172873, uploaded 115-3-30.
  { county: '嘉義縣', manual: './manual/嘉義縣.csv.gz', updated: '115-3-30' },
  // Its file server (www-ws.pthg.gov.tw) refuses connections from outside Taiwan.
  // Downloaded 2026-12-02 from dataset 170847 (更新日期：1150914).
  { county: '屏東縣', manual: './manual/屏東縣.csv.gz', date: '115-9-14' },
  // Its file server (ttone.taitung.gov.tw) refuses connections from outside Taiwan.
  // Downloaded 2026-12-02 from dataset 165619, uploaded 114-5-20.
  { county: '臺東縣', manual: './manual/臺東縣.csv.gz', updated: '114-5-20' },
  { county: '花蓮縣', dataset: 175221 },
  // Its file server (opendata.penghu.gov.tw) refuses connections from outside Taiwan.
  // Downloaded 2026-12-02 from dataset 170852, uploaded 115-10-5.
  { county: '澎湖縣', manual: './manual/澎湖縣.csv.gz', updated: '115-10-5' },
  { county: '金門縣', dataset: 171571, format: 'json' },
];
