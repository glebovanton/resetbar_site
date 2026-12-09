#!/usr/bin/env bash
# Complete a missing GlobalSign intermediate without disabling TLS verification.
# Linux CI runner; no FTP credentials are required or used by this probe.
set -euo pipefail
umask 077

host=${FTP_HOST:-}
system_ca=${1:?System CA bundle required}
output=${2:?Output CA bundle required}
if [[ "$host" != s9.domain.by || ! -s "$system_ca" || "$output" == "$system_ca" ]]; then
    echo 'Unexpected FTPS host or CA bundle settings.' >&2
    exit 1
fi
work=$(mktemp -d "${RUNNER_TEMP:-${TMPDIR:-/tmp}}/resetbar-ca.XXXXXXXX")
trap 'rm -rf -- "$work"' EXIT

# This unauthenticated probe is used ONLY to collect public certificates.
# No certificate from this connection is trusted until independently verified.
if ! timeout 30s openssl s_client -starttls ftp -connect "$host:21" \
    -servername "$host" -showcerts </dev/null > "$work/peer.txt" 2> "$work/probe.log"; then
    echo 'Unable to obtain FTPS server certificate.' >&2
    exit 1
fi
awk -v dir="$work" '
    /-----BEGIN CERTIFICATE-----/ { n++; active=1 }
    active { print > (dir "/cert-" n ".pem") }
    /-----END CERTIFICATE-----/ { active=0 }
' "$work/peer.txt"
leaf="$work/cert-1.pem"
test -s "$leaf"
: > "$work/chain.pem"
for cert in "$work"/cert-*.pem; do
    if [[ "$cert" != "$leaf" ]]; then cat "$cert" >> "$work/chain.pem"; fi
done

# Verify using ONLY the runner's trusted roots. Presented certificates are
# untrusted chain-building material, not trust anchors.
verify=(openssl verify -CAfile "$system_ca" -no-CApath -no-CAstore)
verify_leaf() {
    local chain=$1
    local options=()
    if [[ -s "$chain" ]]; then options=(-untrusted "$chain"); fi
    "${verify[@]}" -purpose sslserver -verify_hostname "$host" \
        "${options[@]}" "$leaf"
}

if verify_leaf "$work/chain.pem" > "$work/verify.log" 2>&1; then
    cp -- "$system_ca" "$work/bundle.pem"
    echo 'FTPS server chain is trusted by the system CA bundle.'
else
    # Recover only a missing issuer from the official GlobalSign repository.
    # Reject arbitrary certificate-provided URLs, redirects and non-HTTPS downloads.
    aia=$(openssl x509 -in "$leaf" -noout -ext authorityInfoAccess |
        awk '/CA Issuers - URI:/ {sub(/^.*CA Issuers - URI:/, ""); print; exit}')
    if [[ ! "$aia" =~ ^https?://secure\.globalsign\.com/cacert/([A-Za-z0-9_-]+\.crt)$ ]]; then
        cat "$work/verify.log" >&2
        echo 'No supported GlobalSign issuer URL; hosting provider must fix the chain.' >&2
        exit 1
    fi
    issuer_url="https://secure.globalsign.com/cacert/${BASH_REMATCH[1]}"
    curl -q --fail --silent --show-error --proto '=https' \
        --cacert "$system_ca" --connect-timeout 10 --max-time 30 \
        --max-filesize 65536 --output "$work/issuer.crt" "$issuer_url"
    if ! openssl x509 -inform DER -in "$work/issuer.crt" -out "$work/issuer.pem" 2>/dev/null; then
        openssl x509 -in "$work/issuer.crt" -out "$work/issuer.pem"
    fi
    openssl x509 -in "$work/issuer.pem" -noout -ext basicConstraints | grep -q 'CA:TRUE'
    # The intermediate itself must be rooted in system trust, and the complete
    # leaf chain must validate (including validity dates and hostname).
    "${verify[@]}" "$work/issuer.pem"
    cat "$work/issuer.pem" >> "$work/chain.pem"
    verify_leaf "$work/chain.pem"
    cat "$system_ca" "$work/issuer.pem" > "$work/bundle.pem"
    echo 'Missing GlobalSign intermediate recovered and verified.'
fi

# The clients still validate TLS independently on every authenticated connection.
install -m 600 "$work/bundle.pem" "$output"
