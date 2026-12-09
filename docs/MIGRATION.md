# Resetbar migration and deployment

- Next.js App Router, React, TypeScript, Static Export.
- Native slider with autoplay and desktop/mobile gestures.
- 17 optimized WebP images.
- Development banner and countdown removed.
- SEO and verification files preserved.
- Empty /admin/ page remains noindex.

## GitHub Actions

Variables:
- DEPLOY_TARGET=domain-by
- FTP_HOST=s9.domain.by
- FTP_DIR=/www/resetbar.by/
- AUTO_DEPLOY=true

Secrets: FTP_USERNAME, FTP_PASSWORD.

Push to main triggers build, verified FTPS deployment,
smoke tests and targeted removal of 18 obsolete images.

Server configuration and .well-known are preserved.
Legacy Nuxt assets require separate cleanup.

## Local checks

npm ci
npm audit
npm run check
