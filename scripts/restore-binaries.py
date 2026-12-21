#!/usr/bin/env python3
"""Ricostruisce asset binari e HTML release dai chunk testuali in repository."""
import base64,gzip,hashlib,json,pathlib,sys
root=pathlib.Path(__file__).resolve().parents[1]
man=json.loads((root/"binary-assets/manifest.json").read_text())
blob=gzip.decompress(base64.b64decode(b"".join((root/p).read_bytes() for p in man["parts"])))
for f in man["files"]:
    data=blob[f["offset"]:f["offset"]+f["length"]]
    assert len(data)==f["size"] and hashlib.sha256(data).hexdigest()==f["sha256"], f["path"]
    d=root/f["path"]; d.parent.mkdir(parents=True,exist_ok=True); d.write_bytes(data)
parts=sorted((root/"release").glob("scheda-interattiva.html.part*"))
if parts:
    (root/"release/scheda-interattiva.html").write_bytes(b"".join(p.read_bytes() for p in parts))
print(f"Ripristinati {len(man['files'])} asset binari e release HTML")
