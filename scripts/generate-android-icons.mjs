import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const root = process.cwd();
const svgPath = path.join(root, "assets", "app-icon.svg");
const svg = fs.readFileSync(svgPath);
const androidRes = path.join(root, "android-res");
const sizes = { mdpi:48, hdpi:72, xhdpi:96, xxhdpi:144, xxxhdpi:192 };
for (const [density, size] of Object.entries(sizes)) {
  const dir = path.join(androidRes, `mipmap-${density}`);
  fs.mkdirSync(dir, { recursive: true });
  const png = await sharp(svg).resize(size, size).png().toBuffer();
  await fs.promises.writeFile(path.join(dir, "ic_launcher.png"), png);
  await fs.promises.writeFile(path.join(dir, "ic_launcher_round.png"), png);
}
const drawable = path.join(androidRes, "drawable");
fs.mkdirSync(drawable, { recursive: true });
await sharp(svg).resize(432, 432).png().toFile(path.join(drawable, "ic_launcher_foreground.png"));
const values = path.join(androidRes, "values");
fs.mkdirSync(values, { recursive: true });
await fs.promises.writeFile(
  path.join(values, "ic_launcher_colors.xml"),
  `<?xml version="1.0" encoding="utf-8"?>
<resources>
  <color name="ic_launcher_background">#0877D9</color>
</resources>`
);
const anydpi = path.join(androidRes, "mipmap-anydpi-v26");
fs.mkdirSync(anydpi, { recursive: true });
const adaptive = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
  <background android:drawable="@color/ic_launcher_background"/>
  <foreground android:drawable="@drawable/ic_launcher_foreground"/>
</adaptive-icon>`;
await fs.promises.writeFile(path.join(anydpi, "ic_launcher.xml"), adaptive);
await fs.promises.writeFile(path.join(anydpi, "ic_launcher_round.xml"), adaptive);
const publicDir = path.join(root, "public");
await sharp(svg).resize(192,192).png().toFile(path.join(publicDir, "icon-192.png"));
await sharp(svg).resize(512,512).png().toFile(path.join(publicDir, "icon-512.png"));
console.log("Generated Android launcher icons and PWA icons.");
