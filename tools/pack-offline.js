'use strict';
// Run with node tools/pack-offline.js. Keep the shareable copy outside the repository.
const fs = require('node:fs');
const path = require('node:path');
const site = path.join(__dirname, '..', 'site');
const output = path.resolve(__dirname, '..', '..', '天台对决-离线试玩版-v5-消失的学费.html');
const read = file => fs.readFileSync(path.join(site, file), 'utf8');
const types = {'.webp':'image/webp', '.png':'image/png', '.woff2':'font/woff2', '.mp3':'audio/mpeg', '.m4a':'audio/mp4'};
function embed(file) {
  file = file.split('?')[0]; // 浏览器缓存版本号不属于本地文件名。
  const type = types[path.extname(file)];
  if (!type) throw new Error('Unknown asset type ' + file);
  return 'data:' + type + ';base64,' + fs.readFileSync(path.join(site, file), 'base64');
}

// Preserve game.js sprite indices and voice IDs, including differently named audio files.
const source = read('game.js');
const files = JSON.parse(source.match(/^const files=(\[[\s\S]*?\]);/m)?.[1]);
const voices = JSON.parse(source.match(/^const voiceFiles=(\{.*\});/m)?.[1]);
if (!files.length || !Object.keys(voices).length) throw new Error('Check game.js asset declarations');
const sprites = files.map(file => file && embed(file));
for (const id of Object.keys(voices)) voices[id] = embed(voices[id]);
const game = source
  .replace(/^const files=\[[\s\S]*?\];$/m, () => 'const files=' + JSON.stringify(sprites) + ';')
  .replace(/^const voiceFiles=.*;$/m, () => 'const voiceFiles=' + JSON.stringify(voices) + ';');

const html = read('index.html')
  .replace('</title>', ' · 离线试玩版 v5</title>')
  .replace('url(font.woff2)', () => 'url(' + embed('font.woff2') + ')')
  .replace(/<link rel="stylesheet" href="(practice|guide)\.css">/g, (_, name) => '<style>\n' + read(name+'.css') + '\n</style>')
  .replace(/<script async src="https:[^"]*workbuddy-analytics[^"]*"><\/script>/, '')
  .replace('<script src="net.js"></script>', '')
  .replace(/<script src="([\w-]+)\.js"><\/script>/g, (_, name) => {
    const script = name === 'game' ? game : read(name + '.js');
    return '<script>\n' + script.replace(/<\/script/gi, '<\\/script') + '\n</script>';
  })
  .replace('</body>', () => '<script type="text/plain" id="font-license">\n' + read('FONT-LICENSE.txt') + '\n</script>\n</body>');

if (/<(?:link|script|img)\b[^>]*(?:src|href)=|url\((?!data:)|['"](?:audio|assets)\//i.test(html)
    || !html.includes('data:font/woff2') || !html.includes('data:image/webp') || !html.includes('data:audio/')) {
  throw new Error('Offline package is missing inline assets or still depends on external files');
}
fs.writeFileSync(output, html, 'utf8');
console.log(output, fs.statSync(output).size, 'bytes,', sprites.filter(Boolean).length, 'images,', Object.keys(voices).length, 'audio clips');
