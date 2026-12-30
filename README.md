# Velvet Lab

[中文](https://velvet-lab.pages.dev/?lang=zh) · [English](https://velvet-lab.pages.dev/?lang=en) · [日本語](https://velvet-lab.pages.dev/?lang=ja)

## 中文

《女神异闻录 5 皇家版》非官方玩家工具。选定目标面具、特性和八个技能，查看每一步需要的素材和继承选择。也可以从 28 套推荐配装开始，或浏览面具和技能图鉴。

本仓库包含中文版前端、全书 JSON 导入、合体计算与论坛代码。未附带游戏图片、音视频、原始存档解析组件、用户数据和部署凭据。本地界面会缺少素材，完整体验请访问上面的在线版。

## English

An unofficial Persona 5 Royal toolkit. Pick a Persona, a trait and eight skills to plan a fusion route, or start with one of 28 builds. Browse the compendium and look up skills.

This snapshot includes the Chinese frontend, compendium JSON import, fusion planner and forum code. Game artwork, media, raw save parsing, user data and deployment credentials are excluded. Use the links above for the full visual experience.

## 日本語

『ペルソナ５ ザ・ロイヤル』の非公式ファンツールです。ペルソナ、特性、スキル8つを指定し、合体手順と継承内容を確認できます。おすすめ構成28件や図鑑からも探せます。

収録内容は中国語版フロントエンド、全書JSONの読み込み、合体計算、掲示板のコードです。ゲーム画像、映像、音声、セーブデータ解析機能、ユーザーデータ、認証情報は含みません。素材を含む画面は上記のサイトでご覧ください。

## Local checks

Run with Node.js 24 from the repository root.

    node check.cjs

Start a local forum with an empty database in forum/data.

    cd forum
    node backend/server.mjs

Open http://127.0.0.1:8082/forum/ for the forum. The static frontend and the forum require same-origin routing for integrated features.

## Credits

Fusion and skill data adapt [chinhodado/persona5_calculator](https://github.com/chinhodado/persona5_calculator). See [Apache 2.0](site/fusion-license.txt) and the source file notices. The forum uses [jpeg-js](forum/backend/jpeg-js/LICENSE). Persona 5 Royal belongs to its respective rights holders. This fan project is independent of ATLUS and SEGA.
