import { ImageResponse } from 'next/og';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

// Preview image shown when a page is shared: the logo on white, with the brand's three spine colours along the bottom.
export const alt = "Booker's Cafe: curated reading for India";
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const logo = `data:image/png;base64,${(await readFile(join(process.cwd(), 'public/brand/logo.png'))).toString('base64')}`;

export default function Image() {
  return new ImageResponse(
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: '#FFFFFF' }}>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 90px' }}>
        <img src={logo} width={612} height={145} alt="" />
        <div style={{ fontSize: 64, lineHeight: 1.15, marginTop: 48, color: '#3A3A3C' }}>Find your next book. By taste, by class, in your language.</div>
      </div>
      <div style={{ display: 'flex', height: 28 }}>
        <div style={{ flex: 1, background: '#39B54A' }} />
        <div style={{ flex: 1, background: '#F7941E' }} />
        <div style={{ flex: 1, background: '#0F75BC' }} />
      </div>
    </div>,
    size,
  );
}
