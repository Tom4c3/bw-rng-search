const fs=require('node:fs')
const html=fs.readFileSync('index.html','utf8')
const marker=/const fixedBinary='[^']*'/
if(!marker.test(html))throw Error('Missing WASM placeholder')
const wasm=fs.readFileSync(process.argv[2])
if(!WebAssembly.validate(wasm))throw Error('Invalid WASM')
fs.writeFileSync('index.html',html.replace(marker,"const fixedBinary='"+wasm.toString('base64')+"'"))
