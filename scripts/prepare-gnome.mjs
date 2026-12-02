import fs from 'node:fs';import path from 'node:path';import {createHash} from 'node:crypto';
const manifest=JSON.parse(fs.readFileSync('source-assets/gnome/manifest.json'));
const hash=data=>createHash('sha256').update(data).digest('hex');
const chunks=manifest.parts.map(part=>{const data=fs.readFileSync(part.path);if(data.length!==part.bytes||hash(data)!==part.sha256)throw Error('Original animation part checksum mismatch');return data});
const gif=Buffer.concat(chunks);if(gif.length!==manifest.bytes||hash(gif)!==manifest.sha256)throw Error('Original animation checksum mismatch');
fs.mkdirSync(path.dirname(manifest.destination),{recursive:true});fs.writeFileSync(manifest.destination,gif);console.log('Original gnome animation restored byte-for-byte.');
