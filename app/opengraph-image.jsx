import { ImageResponse } from 'next/og';

// Preview image shown when a page is shared.
export const alt = 'Bookerscafe: curated reading for India';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function Image() {
  return new ImageResponse(
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: 90, background: '#1F4D3A', color: '#F4F1EA' }}>
      <div style={{ fontSize: 48, color: '#F3C26B' }}>bookerscafe</div>
      <div style={{ fontSize: 84, lineHeight: 1.1, marginTop: 28 }}>Find your next book. By taste, by class, in your language.</div>
    </div>,
    size,
  );
}
