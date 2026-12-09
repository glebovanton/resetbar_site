"""Read-only smoke test of the public Resetbar static deployment."""
from urllib.request import urlopen
from urllib.error import HTTPError

BASE = "https://resetbar.by"
for path, marker in [("/", "RESET CLASSIC BAR"), ("/robots.txt", "Sitemap: https://resetbar.by/sitemap.xml"), ("/sitemap.xml", "https://resetbar.by/")]:
    with urlopen(BASE + path, timeout=30) as response:
        body = response.read().decode("utf-8")
        assert response.status == 200 and marker in body, path
for path in ["/favicon.ico", "/googled61f449bc882774a.html", "/BingSiteAuth.xml", "/yandex_7f5c672f7691b37f.html", "/fonts/TTDrugs-Thin.woff2"]:
    with urlopen(BASE + path, timeout=30) as response:
        assert response.status == 200, path
try:
    with urlopen(BASE + "/resetbar-smoke-not-found-9e72", timeout=30):
        raise AssertionError("Unknown URL must not return success")
except HTTPError as error:
    assert error.code == 404, error.code
images = ["images/label-image.webp"]
images += [f"images/presentation/offer{i}.webp" for i in range(1, 11)]
images += [f"images/presentation/presentation{i}.webp" for i in range(1, 7)]
for image in images:
    with urlopen(f"{BASE}/{image}", timeout=30) as response:
        assert response.status == 200, image
        assert response.headers.get_content_type() == "image/webp", image
print("Resetbar live smoke checks OK")
