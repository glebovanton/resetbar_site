#!/usr/bin/env python3
"""Exercise real OpenSSL chain verification with offline synthetic certificates.

Only the unauthenticated FTPS probe and CA download are mocked. No network,
production credentials, or remote writes. Requires OpenSSL 3.
"""
import os
from pathlib import Path
import subprocess
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
SCRIPT = ROOT / "scripts/prepare-ftps-ca.sh"
HOST = "s9.domain.by"


def openssl(*args):
    return subprocess.run(["openssl", *map(str, args)], check=True,
                          capture_output=True, text=True, timeout=15)


class FTPSCATests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.temp = tempfile.TemporaryDirectory()
        cls.addClassCleanup(cls.temp.cleanup)
        cls.root = Path(cls.temp.name)
        cls.bin = cls.root / "bin"
        cls.bin.mkdir()
        # The probe sees only a test certificate chain. The CA downloader checks
        # that the request has the restricted HTTPS URL and original root bundle.
        mocks = {
            "timeout": '''#!/usr/bin/env bash
set -eu
[[ "$*" == '30s openssl s_client -starttls ftp -connect s9.domain.by:21 -servername s9.domain.by -showcerts' ]]
cat "$MOCK_PEER"
''',
            "curl": '''#!/usr/bin/env bash
set -eu
[[ "$1" == -q ]]
[[ " $* " == *" --proto =https "* ]]
[[ " $* " == *" --cacert $MOCK_SYSTEM_CA "* ]]
[[ " $* " != *' --insecure '* && " $* " != *' --location '* ]]
while [[ $# -gt 1 ]]; do
  if [[ "$1" == --output ]]; then out=$2; shift; fi
  shift
done
[[ "$1" == "$MOCK_ISSUER_URL" ]]
printf '%s' "$1" > "$MOCK_REQUEST"
cp "$MOCK_ISSUER" "$out"
''',
        }
        for name, body in mocks.items():
            path = cls.bin / name
            path.write_text(body)
            path.chmod(0o700)
        cls.ca = cls.make_root("trusted-root")
        cls.untrusted = cls.make_root("untrusted-root")
        cls.issuer = cls.make_cert("issuer", cls.ca, ca=True)
        cls.next_issuer = cls.make_cert("next-issuer", cls.ca, ca=True)
        cls.bad_issuer = cls.make_cert("bad-issuer", cls.untrusted, ca=True)
        cls.leaf = cls.make_cert("leaf", cls.issuer)
        cls.rotated = cls.make_cert("rotated", cls.next_issuer, aia="newca.crt")
        cls.wrong_host = cls.make_cert("wrong-host", cls.issuer, hostname="other.domain.by")
        cls.wrong_url = cls.make_cert("wrong-url", cls.issuer, aia="https://example.net/issuer.crt")
        cls.bad_leaf = cls.make_cert("bad-leaf", cls.bad_issuer)

    @classmethod
    def make_root(cls, name):
        key, cert = cls.root / f"{name}.key", cls.root / f"{name}.pem"
        openssl("req", "-x509", "-newkey", "ec", "-pkeyopt", "ec_paramgen_curve:prime256v1",
                "-nodes", "-keyout", key, "-out", cert, "-days", "30", "-subj", f"/CN={name}",
                "-addext", "basicConstraints=critical,CA:TRUE",
                "-addext", "keyUsage=critical,keyCertSign,cRLSign")
        return cert

    @classmethod
    def make_cert(cls, name, issuer, ca=False, hostname=HOST, aia="oldca.crt"):
        key, csr, cert, ext = [cls.root / f"{name}.{suffix}" for suffix in ("key", "csr", "pem", "ext")]
        openssl("req", "-new", "-newkey", "ec", "-pkeyopt", "ec_paramgen_curve:prime256v1",
                "-nodes", "-keyout", key, "-out", csr, "-subj", f"/CN={name if ca else hostname}")
        if ca:
            ext.write_text("basicConstraints=critical,CA:TRUE,pathlen:0\nkeyUsage=critical,keyCertSign,cRLSign\nsubjectKeyIdentifier=hash\nauthorityKeyIdentifier=keyid,issuer\n")
        else:
            uri = aia if "://" in aia else f"http://secure.globalsign.com/cacert/{aia}"
            ext.write_text(f"basicConstraints=critical,CA:FALSE\nkeyUsage=critical,digitalSignature\nextendedKeyUsage=serverAuth\nsubjectAltName=DNS:{hostname}\nauthorityInfoAccess=caIssuers;URI:{uri}\n")
        openssl("x509", "-req", "-in", csr, "-CA", issuer, "-CAkey", issuer.with_suffix(".key"),
                "-CAcreateserial", "-days", "10", "-extfile", ext, "-out", cert)
        return cert

    def run_probe(self, leaf, issuer, *, chain=False, url="oldca.crt", success=True, downloaded=True, host=HOST):
        with tempfile.TemporaryDirectory(dir=self.root) as d:
            d = Path(d)
            peer, bundle, request, der = [d / name for name in ("peer", "bundle.pem", "request", "issuer.crt")]
            peer.write_bytes(leaf.read_bytes() + (issuer.read_bytes() if chain else b""))
            openssl("x509", "-in", issuer, "-outform", "DER", "-out", der)
            env = dict(os.environ, PATH=str(self.bin) + os.pathsep + os.environ["PATH"],
                       FTP_HOST=host, RUNNER_TEMP=str(d), MOCK_PEER=str(peer),
                       MOCK_SYSTEM_CA=str(self.ca), MOCK_ISSUER=str(der), MOCK_REQUEST=str(request),
                       MOCK_ISSUER_URL=f"https://secure.globalsign.com/cacert/{url}")
            result = subprocess.run(["bash", str(SCRIPT), str(self.ca), str(bundle)], env=env,
                                    capture_output=True, text=True, timeout=20)
            self.assertEqual(result.returncode == 0, success, result.stdout + result.stderr)
            self.assertEqual(request.exists(), downloaded, result.stdout + result.stderr)
            self.assertEqual(bundle.exists(), success)
            self.assertFalse(list(d.glob("resetbar-ca.*")))
            if success:
                self.assertEqual(bundle.read_bytes(), self.ca.read_bytes() + (issuer.read_bytes() if downloaded else b""))
                self.assertEqual(bundle.stat().st_mode & 0o777, 0o600)

    def test_complete_chain_uses_system_roots(self):
        self.run_probe(self.leaf, self.issuer, chain=True, downloaded=False)

    def test_missing_intermediate(self):
        self.run_probe(self.leaf, self.issuer)

    def test_renewal_with_new_issuer_url(self):
        self.run_probe(self.rotated, self.next_issuer, url="newca.crt")

    def test_wrong_hostname_fails_closed(self):
        self.run_probe(self.wrong_host, self.issuer, success=False)

    def test_untrusted_issuer_fails_closed(self):
        self.run_probe(self.bad_leaf, self.bad_issuer, success=False)

    def test_wrong_intermediate_fails_closed(self):
        self.run_probe(self.leaf, self.next_issuer, success=False)

    def test_arbitrary_aia_url_is_rejected(self):
        self.run_probe(self.wrong_url, self.issuer, success=False, downloaded=False)

    def test_unexpected_host_is_rejected(self):
        self.run_probe(self.leaf, self.issuer, host="other.domain.by", success=False, downloaded=False)


if __name__ == "__main__":
    unittest.main(verbosity=2)
