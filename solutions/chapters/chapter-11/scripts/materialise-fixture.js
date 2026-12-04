import { mkdir,writeFile } from 'node:fs/promises';
const dir=new URL('../test/fixtures/',import.meta.url);await mkdir(dir,{recursive:true});await writeFile(new URL('valid-cover.png',dir),Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a3ioAAAAASUVORK5CYII=','base64'));
