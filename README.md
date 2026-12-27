# uc-atlas

ガンダムの宇宙世紀（U.C.0058〜0153）で、サイド、コロニー、要塞、月面都市がどこにあったかを年月ごとに見る地図。Canvas 2D の静的ページを Cloudflare Workers（Static Assets）で配信する。

ファンによる非公式の地図で、作品の権利者とは関係ない。

## 構成

```
index.html           画面
src/app/data.ts      拠点・年表のデータと、ある年月での状態を求める関数
src/app/main.ts      描画と操作
src/app/style.css    見た目
test/data.test.ts    全年月で勢力と位置が決まることなどを確かめる
```

## 使い方

```sh
npm install
npm test
npm run dev       # Vite
npm run preview   # ビルドして wrangler dev（http://localhost:8787）
npm run deploy    # ビルドして公開
```

main に push すると、テストのあと GitHub Actions が公開する。リポジトリに次の設定が必要。

- secret `CLOUDFLARE_API_TOKEN`
- variable `CLOUDFLARE_ACCOUNT_ID`

## データの扱い

- 月の公転に合わせて回る座標で、地球と月の距離を 100 とする。同じ L 点に集まる拠点どうしの間隔は、見やすいように広げている。
- 位置か時期を資料で確認できず仮に置いたものは、`State` の 5 番目を 1 にする。画面に「推定」と出る。
- 0079 年の各サイドの L 点と、ソロモン、ア・バオア・クー、ルナツーの位置は資料で確認した。戦後のサイド番号変更の時期は特定できず、0081 年 1 月に仮置きしている。
- 年表の月が不明な出来事は、月を 0 にする。画面には年だけが出て、地図では 1 月として扱う。
- 資料の一覧は画面のパネルにある。

## ライセンス

コードは [CC0 1.0](LICENSE)。作品名や作中の固有名詞などの権利は、各権利者に帰属する。
