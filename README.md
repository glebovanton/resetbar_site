# Reset Classic Bar

Static Next.js App Router site for https://resetbar.by, migrated from Nuxt 3.
Reference: Exclusivebar commit `6232e5a`. Node and dependencies are pinned by
`.nvmrc` and `package-lock.json`; Swiper 11.1.14 is retained from Resetbar.

## Local development

```sh
nvm install
nvm use
npm ci
npm run check
npm run dev
```

Development: http://localhost:4000. For the actual static output run `npm run
preview` after `npm run build` (http://127.0.0.1:3000). `npm run prepare:domain`
creates a static-only `dist-domain/` directory. No Node or PHP server is needed.

## Production deployment

See [deployment and QA](docs/MIGRATION.md). Keep deploy disabled until the
actual FTP root has been confirmed and a backup of production taken.
