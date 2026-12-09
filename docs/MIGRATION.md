# Resetbar migration and QA

Base: Resetbar `f8317b4`. Reference: Exclusivebar `6232e5a` (committed snapshot;
not the local, unfinished refactoring). Shared architecture and tools, separate
branding/content/SEO/hosting variables. No Exclusivebar PHP mail handler:
Resetbar has no form or backend. Original public assets and verification files
are retained. WOFF2 font is retained; obsolete formats and Vue assets removed.
No content or pricing changes. The expired countdown and development banner
are retained; a future deadline can show a simple counter, not the legacy flip
animation. Swiper and its 3-second autoplay are retained, native dialog replaces
Vue lightbox. Exact visual parity requires browser comparison. `/admin/` is
still empty, noindex, and excluded from sitemap. Trailing slash is retained
for Nuxt-compatible directory exports. `.env` and `.git` are not modified.

## Before merge

1. `nvm use` (install the version in `.nvmrc` if absent), `npm ci`, `npm run check`.
2. Compare legacy/live and local preview at 375, 768, 1280 and 1920 px, especially
   banner height, fonts, hero spacing, six offers, 10 slides, both price tables,
   three sorbet sections, footer. Swipe, autoplay, pagination, click photos,
   keyboard arrows/Escape, mobile close, external and phone links. Check no
   hydration errors, failed assets or layout overflow. Confirm whether to remove
   the old development banner as a separate content change.
3. Push feature branch and inspect CI; do not merge until green.
4. Back up the current FTP site (including existing server rules). Confirm the
   exact Resetbar document root in domain.by and verify it is not Exclusivebar.
   Check existing `.htaccess` and canonical HTTPS redirects; the migration does
   not overwrite server rules. Check 404 handling after deployment.

## GitHub Actions configuration

Repository/environment variables: `DEPLOY_TARGET=domain-by`, `FTP_HOST=s9.domain.by`,
`FTP_DIR` = confirmed absolute Resetbar-specific FTP path; `AUTO_DEPLOY=false`
initially. Secrets: `FTP_USER`, `FTP_PASSWORD` (Resetbar-specific credentials
or properly scoped account). Existing `FTP_USERNAME` is not read by this workflow.
The workflow deliberately rejects a generic `/public_html/` or `/` path until
its scope is independently confirmed; update the guard only if the host uses a
separate chrooted account and that root is verified. Do not copy Exclusivebar's
FTP_DIR. Production deployment requires main, `DEPLOY_TARGET` and manual
`deploy=true` (or explicitly enabled AUTO_DEPLOY). It uses the Exclusivebar
verified TLS CA workflow and never disables certificate checks. It does not
perform remote deletion. After first manual deployment, check the smoke results
and website; enable AUTO_DEPLOY only after confirmation. Old `_nuxt` files can
be cleaned later after successful rollback window, not as part of this migration.
