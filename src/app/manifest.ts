import { MetadataRoute } from 'next'
 
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'بصيرة | منصة الذكاء الاصطناعي العقاري',
    short_name: 'بصيرة AI',
    description: 'منصتك المتقدمة للاستخبارات العقارية والتسعير الآلي لمدينة جدة والمملكة المدعومة بمحركات الذكاء الاصطناعي.',
    start_url: '/',
    display: 'browser',
    // 'browser' prevents Android from auto-prompting PWA install
    // (which triggers Google Play Protect warnings for unsigned apps).
    // Switch back to 'standalone' once the app is published on Play Store.
    background_color: '#0f0f0f',
    theme_color: '#10b981',
    icons: [
      {
        src: '/favicon.ico',
        sizes: '16x16 32x32 64x64',
        type: 'image/x-icon',
      },
      {
        src: '/icon.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icon.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: '/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  }
}
