import os
import ssl
from ftplib import FTP_TLS
from pathlib import Path

host = os.environ["FTP_HOST"]
root = os.environ["FTP_DIR"].rstrip("/")

if host != "s9.domain.by" or root != "/www/resetbar.by":
    raise RuntimeError("Unexpected FTP destination")

groups = {
    "images": ["label-image.jpg", "label-image2.jpg"],
    "images/presentation": [
        *[f"offer{i}.png" for i in range(1, 11)],
        *[f"presentation{i}.png" for i in (2, 3, 5, 6)],
        "presentation1.jpg", "presentation4.jpg",
    ],
}

for directory, names in groups.items():
    for name in names:
        if (Path("dist-domain") / directory / name).exists():
            raise RuntimeError(f"Image still in use: {name}")

context = ssl.create_default_context(cafile=os.environ["FTPS_CA_FILE"])

with FTP_TLS(host, context=context, timeout=30) as ftp:
    ftp.login(os.environ["FTP_USERNAME"], os.environ["FTP_PASSWORD"])
    ftp.prot_p()
    for directory, names in groups.items():
        ftp.cwd(f"{root}/{directory}")
        existing = {Path(p).name for p in ftp.nlst()}
        for name in names:
            if name in existing:
                ftp.delete(name)
                print(f"Deleted: {directory}/{name}")
