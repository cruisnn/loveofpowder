# Love of Powder

A concept site for [Love of Powder](https://www.instagram.com/loveofpowder/): one screen, one mountain, room to ski.

- Live: https://cruisnn.github.io/loveofpowder/
- Send someone their name in the snow: add `?to=Name` to the link

## How it is made

Plain HTML, CSS and JavaScript modules. No framework, no build step, no tracking. Serve the folder with any web server and open it.

| File | What it does |
| --- | --- |
| `js/content.js` | Every word and link on the page. Start here to change text. |
| `js/app.js` | Time of day, weather, camera, touch and sharing |
| `js/scene.js`, `js/snow.js` | The mountain, sky, trees and the snow you ski through (WebGL) |
| `js/skier.js`, `js/glyphs.js` | The skier, and how names are carved |
| `js/ui.js`, `js/panels.js` | Signs, panels and the name bar |
| `tools/` | Scripts that made the mountain data and the fonts |

Quotes in `js/content.js` are exact, taken from public posts. Please keep them that way.

## Credits

- Mountain shape: 地理院タイル（標高タイル（基盤地図情報数値標高モデル））を加工して作成. Made by processing [elevation tiles](https://maps.gsi.go.jp/development/ichiran.html) from the Geospatial Information Authority of Japan.
- Weather: [Open-Meteo](https://open-meteo.com/), CC BY 4.0
- Text: [Zen Kaku Gothic New](https://fonts.google.com/specimen/Zen+Kaku+Gothic+New), SIL Open Font License 1.1 (licence in `assets/fonts`)
- Films by [Blaize Kelly](https://www.youtube.com/@BlaizeKelly), played from YouTube

The Love of Powder name, logo and story belong to Love of Powder.
