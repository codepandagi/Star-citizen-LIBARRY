import {writeFileSync} from 'node:fs';
import {RSI_BOOKMARK_VERSION,scanRSIAssets} from '../public/rsi-bookmark.js';

const source=`// Generated from public/rsi-bookmark.js by build-scanner.mjs.\nconst DSA_RSI_SCANNER_VERSION=${RSI_BOOKMARK_VERSION};\nconst scanDSARSIAssets=${scanRSIAssets.toString()};\n`;
writeFileSync(new URL('./scanner.js',import.meta.url),source);
