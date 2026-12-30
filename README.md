# Velvet Lab · 女神异闻录 5 皇家版

## [国内站 ↗](http://47.111.8.243:8081/)　[国际站 ↗](https://velvet-lab.pages.dev/)

**选择网站语言**　[简体中文](https://velvet-lab.pages.dev/?lang=zh)　·　[English](https://velvet-lab.pages.dev/?lang=en)　·　[日本語](https://velvet-lab.pages.dev/?lang=ja)

[![Velvet Lab 首页，点击打开网站 · Open Velvet Lab](docs/home.jpg)](https://velvet-lab.pages.dev/)

| [合体计算器](https://velvet-lab.pages.dev/?lang=zh#buildPlanner) | [面具图鉴](https://velvet-lab.pages.dev/?lang=zh#archive) | [技能图鉴](https://velvet-lab.pages.dev/?lang=zh#skills) |
| :---: | :---: | :---: |
| [![义经八技能配装](docs/buildPlanner.jpg)](https://velvet-lab.pages.dev/?lang=zh#buildPlanner) | [![面具列表与塔罗牌筛选](docs/archive.jpg)](https://velvet-lab.pages.dev/?lang=zh#archive) | [![技能效果与消耗](docs/skills.jpg)](https://velvet-lab.pages.dev/?lang=zh#skills) |

想合出一只带「八艘跳跃」和「疾风吸收」的义经？在 [合体计算器](https://velvet-lab.pages.dev/?lang=zh#buildPlanner) 里点 **义经示例 → 计算路线**，就能看到先合哪两只、哪些技能要保留、何时需要升级。试用示例无需上传存档。

| 我想做什么 | 直接打开 |
| --- | --- |
| 根据自己的全书规划路线，指定面具、特性和八个技能 | [配装规划](https://velvet-lab.pages.dev/?lang=zh#buildPlanner) |
| 查两只面具的合体结果，或反查目标配方 | [基础合体](https://velvet-lab.pages.dev/?lang=zh#basic) |
| 对照 232 只面具的中英日名称、属性和技能 | [面具图鉴](https://velvet-lab.pages.dev/?lang=zh#archive) |
| 查找 525 项技能与特性的效果和来源 | [技能图鉴](https://velvet-lab.pages.dev/?lang=zh#skills) |
| 选一套现成配装，带入计算器再调整 | [28 套推荐配装](https://velvet-lab.pages.dev/?lang=zh#recommended) |
| 讨论攻略、分享配装或投稿 | [怪盗论坛（国内站）](http://47.111.8.243:8081/forum/) |

在线计算器可在浏览器内读取 PC / Steam 存档或全书 JSON。想用自己的素材时，先读取存档，再勾选「从我的全书出发」。计算前请核对 DLC 设置和面具解锁条件。

## English

[Open the planner](https://velvet-lab.pages.dev/?lang=en#buildPlanner) and select **Example → Plan** to try a Yoshitsune build without a save. For a custom route, load your Compendium, pick a Persona, a trait and eight skills, then follow the fusion and inheritance steps.

[Persona index](https://velvet-lab.pages.dev/?lang=en#archive) · [Skills and traits](https://velvet-lab.pages.dev/?lang=en#skills) · [Recommended builds](https://velvet-lab.pages.dev/?lang=en#recommended)

## 日本語

[合体計算](https://velvet-lab.pages.dev/?lang=ja#buildPlanner)で **「例」→「計算」** を選ぶと、セーブデータなしでヨシツネの合体手順を確認できます。自分の全書を使う場合は、データを読み込み、目標のペルソナ、特性、スキル8つを指定してください。

[ペルソナ図鑑](https://velvet-lab.pages.dev/?lang=ja#archive) · [スキルと特性](https://velvet-lab.pages.dev/?lang=ja#skills) · [おすすめ構成](https://velvet-lab.pages.dev/?lang=ja#recommended)

## 开发说明 · Development

本仓库收录中文版前端、全书 JSON 导入、合体规划和论坛源码。除上方网页截图外，游戏图片、音视频、原始存档解析组件、玩家数据和部署凭据均未收录。完整界面请使用上方网站入口。

This source snapshot includes the Chinese frontend, JSON import, planner and forum. Apart from the website screenshots above, game media, raw save parsing, player data and deployment credentials are excluded.

このリポジトリには中国語版の画面、全書JSONの読み込み、合体計算、掲示板のコードを収録しています。上記のサイト画面を除き、ゲーム素材、セーブデータ解析機能、利用者データ、認証情報は含みません。

<details>
<summary>本地检查与论坛启动 · Local checks · Node.js 24</summary>

在仓库根目录验证义经配装。运行成功后会显示面具、技能与特性、推荐配装的数量。

```sh
node check.cjs
```

启动本地论坛。首次运行会在 `forum/data` 下创建空数据库。

```sh
cd forum
node backend/server.mjs
```

启动后打开 [本机论坛](http://127.0.0.1:8082/forum/)。静态前端与论坛需要同源路由才能使用投稿等集成功能。

</details>

## 致谢 · Credits

Fusion and skill data adapt [chinhodado/persona5_calculator](https://github.com/chinhodado/persona5_calculator). See [Apache 2.0](site/fusion-license.txt) and the source file notices. The forum uses [jpeg-js](forum/backend/jpeg-js/LICENSE). Persona 5 Royal belongs to its respective rights holders. This fan project is independent of ATLUS and SEGA.
