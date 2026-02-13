// Generate simple PNG icons for the ClassPulse Chrome extension
// Uses only Node.js built-in modules (no external dependencies)

const zlib = require('zlib');
const fs = require('fs');
const path = require('path');

// CRC32 implementation
function crc32(buf) {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) {
      c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[i] = c;
  }
  let crc = 0xFFFFFFFF;
  for (let i = 0; i < buf.length; i++) {
    crc = table[(crc ^ buf[i]) & 0xFF] ^ (crc >>> 8);
  }
  return (crc ^ 0xFFFFFFFF) >>> 0;
}

function makeChunk(type, data) {
  const typeBuffer = Buffer.from(type, 'ascii');
  const lenBuffer = Buffer.alloc(4);
  lenBuffer.writeUInt32BE(data.length);
  const combined = Buffer.concat([typeBuffer, data]);
  const crcValue = crc32(combined);
  const crcBuffer = Buffer.alloc(4);
  crcBuffer.writeUInt32BE(crcValue);
  return Buffer.concat([lenBuffer, combined, crcBuffer]);
}

function createIcon(size) {
  // PNG signature
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  // IHDR
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(size, 0);  // width
  ihdrData.writeUInt32BE(size, 4);  // height
  ihdrData.writeUInt8(8, 8);        // bit depth
  ihdrData.writeUInt8(6, 9);        // color type: RGBA
  ihdrData.writeUInt8(0, 10);       // compression
  ihdrData.writeUInt8(0, 11);       // filter
  ihdrData.writeUInt8(0, 12);       // interlace
  const ihdr = makeChunk('IHDR', ihdrData);

  // Pixel data: create a circular icon with ClassPulse purple
  const rowBytes = 1 + size * 4; // filter byte + RGBA per pixel
  const rawData = Buffer.alloc(size * rowBytes);

  const cx = size / 2;
  const cy = size / 2;
  const outerR = size * 0.45;
  const innerR = size * 0.32;

  // Colors
  const purple = [108, 92, 231];  // #6c5ce7
  const green = [46, 204, 113];   // #2ecc71
  const white = [255, 255, 255];

  for (let y = 0; y < size; y++) {
    const rowStart = y * rowBytes;
    rawData[rowStart] = 0; // no filter

    for (let x = 0; x < size; x++) {
      const px = rowStart + 1 + x * 4;
      const dx = x - cx + 0.5;
      const dy = y - cy + 0.5;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist <= outerR) {
        // Outer circle: purple
        let r, g, b, a;
        if (dist <= innerR) {
          // Inner area: draw a simple pulse/wave icon
          // Three small circles for the three flags
          const dotR = size * 0.06;
          const dotY = cy;
          const dotSpacing = size * 0.18;

          const d1 = Math.sqrt((x - (cx - dotSpacing) + 0.5) ** 2 + (y - dotY + 0.5) ** 2);
          const d2 = Math.sqrt((x - cx + 0.5) ** 2 + (y - dotY + 0.5) ** 2);
          const d3 = Math.sqrt((x - (cx + dotSpacing) + 0.5) ** 2 + (y - dotY + 0.5) ** 2);

          if (d1 <= dotR) {
            [r, g, b] = [231, 76, 60]; // red
            a = 255;
          } else if (d2 <= dotR) {
            [r, g, b] = green;
            a = 255;
          } else if (d3 <= dotR) {
            [r, g, b] = [52, 152, 219]; // blue
            a = 255;
          } else {
            [r, g, b] = white;
            a = 255;
          }
        } else {
          // Ring area
          [r, g, b] = purple;
          a = 255;
        }

        // Anti-aliasing at edges
        if (dist > outerR - 1) {
          a = Math.round(a * (outerR - dist + 1));
        }

        rawData[px] = r;
        rawData[px + 1] = g;
        rawData[px + 2] = b;
        rawData[px + 3] = Math.max(0, Math.min(255, a));
      } else {
        // Transparent
        rawData[px] = 0;
        rawData[px + 1] = 0;
        rawData[px + 2] = 0;
        rawData[px + 3] = 0;
      }
    }
  }

  const compressed = zlib.deflateSync(rawData);
  const idat = makeChunk('IDAT', compressed);

  // IEND
  const iend = makeChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([signature, ihdr, idat, iend]);
}

// Generate icons
const iconsDir = path.join(__dirname, '..', 'extension', 'icons');
fs.mkdirSync(iconsDir, { recursive: true });

for (const size of [16, 48, 128]) {
  const png = createIcon(size);
  const filepath = path.join(iconsDir, `icon${size}.png`);
  fs.writeFileSync(filepath, png);
  console.log(`Generated ${filepath} (${png.length} bytes)`);
}
