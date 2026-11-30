import fs from 'node:fs'
import path from 'node:path'
import { deflateRawSync } from 'node:zlib'

const root = process.cwd()
const dist = path.join(root, 'dist')
const walk = dir => fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)])
const files = walk(dist).sort()
if (!fs.existsSync(path.join(dist, 'index.html'))) throw Error('Missing index.html')
const total = files.reduce((n, f) => n + fs.statSync(f).size, 0)
if (files.length > 1500 || total > 50 * 1024 * 1024) throw Error('Build size limit exceeded')
for (const file of files.filter(f => /\.(html|css|js)$/.test(f))) {
  const text = fs.readFileSync(file, 'utf8')
  if (/['"`(]\/assets\//.test(text)) throw Error(`Absolute asset URL in ${file}`)
  if (/menu_background\.png/.test(text)) throw Error(`Missing background reference in ${file}`)
  if (/fonts\.googleapis\.com|fonts\.gstatic\.com/.test(text)) throw Error('External font dependency remains')
  for (const match of text.matchAll(/\.\/assets\/([a-zA-Z0-9_./-]+\.(?:png|woff2?|css|js))/g)) {
    if (!fs.existsSync(path.join(dist, 'assets', match[1]))) throw Error(`Missing bundled file: ${match[0]}`)
  }
}

const html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8')
const firstScript = html.match(/<script\b[^>]*>/)?.[0] || ''
if (!firstScript.includes('https://bridge.playgama.com/v2/stable/playgama-bridge.js') || /async|defer/.test(firstScript)) throw Error('Bridge must be the first blocking script')
const config = JSON.parse(fs.readFileSync(path.join(dist, 'playgama-bridge-config.json'), 'utf8'))
if (!config.advertisement?.interstitial?.placements?.length) throw Error('Missing interstitial placements')
for (const file of files.filter(f => f.endsWith('.js'))) {
 const source = fs.readFileSync(file, 'utf8')
 if (/localStorage|sessionStorage|indexedDB|sdk\.crazygames/.test(source)) throw Error('Direct persistence or CrazyGames SDK in build')
}
// Standard ZIP with deflate and CRC32, no platform-specific archive dependency.
const table = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0 })
function crc32(data) { let crc = 0xffffffff; for (const b of data) crc = table[(crc ^ b) & 255] ^ (crc >>> 8); return (crc ^ 0xffffffff) >>> 0 }
const local = [], central = []
let offset = 0
for (const file of files) {
  const name = Buffer.from(path.relative(dist, file).replaceAll('\\', '/'))
  const data = fs.readFileSync(file), compressed = deflateRawSync(data), crc = crc32(data)
  const header = Buffer.alloc(30)
  header.writeUInt32LE(0x04034b50, 0); header.writeUInt16LE(20, 4); header.writeUInt16LE(8, 8)
  header.writeUInt16LE(33, 12); header.writeUInt32LE(crc, 14); header.writeUInt32LE(compressed.length, 18); header.writeUInt32LE(data.length, 22); header.writeUInt16LE(name.length, 26)
  local.push(header, name, compressed)
  const entry = Buffer.alloc(46)
  entry.writeUInt32LE(0x02014b50, 0); entry.writeUInt16LE(20, 4); entry.writeUInt16LE(20, 6); entry.writeUInt16LE(8, 10)
  entry.writeUInt16LE(33, 14); entry.writeUInt32LE(crc, 16); entry.writeUInt32LE(compressed.length, 20); entry.writeUInt32LE(data.length, 24); entry.writeUInt16LE(name.length, 28); entry.writeUInt32LE(offset, 42)
  central.push(entry, name)
  offset += header.length + name.length + compressed.length
}
const directory = Buffer.concat(central), end = Buffer.alloc(22)
end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(directory.length, 12); end.writeUInt32LE(offset, 16)
fs.mkdirSync(path.join(root, 'release'), { recursive: true })
const output = path.join(root, 'release/singularity-playgama.zip')
fs.writeFileSync(output, Buffer.concat([...local, directory, end]))
const report = { files: files.length, downloadBytes: total, zipBytes: fs.statSync(output).size, entrypoint: 'index.html', sdk: 'Playgama Bridge v2 stable: initialization, Storage, lifecycle, audio, interstitials', ads: true, mobileEligibilitySizePass: total <= 20 * 1024 * 1024 }
fs.writeFileSync(path.join(root, 'release/build-report.json'), JSON.stringify(report, null, 2) + '\n')
console.log(JSON.stringify(report, null, 2))
console.log(`Created ${output}`)
