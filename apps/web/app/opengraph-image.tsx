import { ImageResponse } from 'next/og';

export const alt = 'Secret Hitler: play online with 5 to 10 friends';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

/** Social card: chamber ink, brass rules, enamel HITLER. No real Nazi symbols. */
export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          background: '#05070c',
          color: '#f2ead8',
          fontFamily: 'Georgia, serif',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 24,
            fontSize: 28,
            letterSpacing: 12,
            textTransform: 'uppercase',
            color: '#c9a227',
            fontWeight: 700,
          }}
        >
          <div style={{ width: 80, height: 1, background: '#c9a227' }} />
          Secret
          <div style={{ width: 80, height: 1, background: '#c9a227' }} />
        </div>
        <div
          style={{
            marginTop: 8,
            fontSize: 120,
            fontWeight: 900,
            letterSpacing: 6,
            textTransform: 'uppercase',
            color: '#b91c1c',
            lineHeight: 1,
          }}
        >
          Hitler
        </div>
        <div
          style={{
            marginTop: 36,
            fontSize: 28,
            color: '#a8a29a',
            textAlign: 'center',
            maxWidth: 720,
          }}
        >
          Play online with 5 to 10 friends. Share a code. Find Hitler.
        </div>
        <div
          style={{
            position: 'absolute',
            bottom: 40,
            fontSize: 20,
            letterSpacing: 4,
            textTransform: 'uppercase',
            color: '#c9a227',
          }}
        >
          Free · No ads · CC BY-NC-SA 4.0
        </div>
      </div>
    ),
    { ...size },
  );
}
