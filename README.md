# Webプログラミング期末レポート

収支管理、旅行先記録、予定確認カレンダーのソースコードと仕様書を掲載しています。

## 提出用仕様書

| 対象 | 仕様書 | 内容 |
|---|---|---|
| 開発者 | [収支管理システム](spec.md#1-収支管理システム) | 収支データ、期間別の集計、画面遷移とREST API |
| 開発者 | [旅行先記録システム](spec.md#2-旅行先記録システム) | 旅行先データ、訪問済み地図、画面遷移とREST API |
| 開発者 | [予定確認カレンダー](spec.md#3-予定確認カレンダー) | 予定データ、月間・日付別表示、画面遷移とREST API |
| 管理者 | [3システム共通の管理者向け仕様書](admin.md) | インストール、起動、停止、トラブル対処 |
| 利用者 | [旅行先記録システムの利用者向け仕様書](user-guide.md) | 画面写真付きの操作手順 |

初めて起動する場合は、[管理者向け仕様書のインストール手順](admin.md#インストール)から進めてください。

## 授業内サンプル（app5.js）
## jankenについて
## ファイル一覧
ファイル名 |　説明
-|-
app5.js| プログラム本体
public/janken.html|ジャンケンの開始画面
views/janken.ejs|ジャンケンのテンプレートファイル

1. ファイルWebpro_06を開いて```node app5.js```でプログラムを起動する
1. Webブラウザでlocalhost:8080/public/janken.htmlにアクセスする
1. 自分の手を入力する
```mermaid
flowchart TD;
start["開始"];
end1["終了"]
if{"条件に合うか"}
win["勝ち"]
loose["負け"]

start --> if
if -->|yes| win
win --> end1
if -->|no| loose
loose --> end1
```
## chooseについて
##　 ファイル一覧
ファイル名 | 説明
-|-
app5.js| プログラム本体
public/choose.html| ドアを選ぶ画面のファイル
views/choose.ejs| 正解か不正解を表示する画面のファイル

1. ファイルWebpro_06を開いて```node app5.js```でプログラムを起動する
1. Webブラウザでlocalhost:8080/public/choose.htmlにアクセスする
1. 右か左のドアを選択する
1. 右か左と入力し選択したドアがコンピュータが選んだドアと同じなら正解と表示される
1. コンピュータと違うドアなら不正解と表示される

```mermaid
flowchart TD;
start["開始"];
end1["終了"]
if{"コンピュータが選んだドアと同じドアを選べるか"}
correct["正解"]
false["不正解"]

start --> if
if -->|yes| correct
correct --> end1
if -->|no| false
false --> end1
```

## numberについて
## ファイル一覧
ファイル名 |　説明
-|-
app5.js|プログラム本体
public/number.html|数字を選択する画面のファイル
views/number.ejs|正解か不正解と正解の数字を表示する画面のファイル

1. ファイルWebpro_06を開いて```node app5.js```でプログラムを起動する
1. Webブラウザでlocalhost:8080/public/number.htmlにアクセスする
1. 1~5の中から数字を選ぶ
1. コンピュータが選んだ数字と一致すれば正解と表示される
1. コンピュータが選んだ数字と一致しなければ不正解と表示される

```mermaid
flowchart TD;
start["開始"];
end1["終了"]
if{"コンピュータが選んだ数字と同じ数字を選べるか"}
correct["正解"]
false["不正解"]

start --> if
if -->|yes| correct
correct --> end1
if -->|no| false
false --> end1
```
