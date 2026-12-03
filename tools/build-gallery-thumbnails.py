"""Embed card-size JPEGs in the built gallery so the titles and pictures arrive together."""

import argparse
import base64
import json
from io import BytesIO
from pathlib import Path

from PIL import Image, ImageCms, ImageOps


def gallery_thumbnail(path):
    with Image.open(path) as source:
        image = ImageOps.exif_transpose(source)
        image.thumbnail((384, 384), Image.Resampling.LANCZOS)
        profile = image.info.get("icc_profile")
        if "A" in image.getbands() or "transparency" in image.info:
            rgba = image.convert("RGBA")
            background = Image.new("RGB", image.size, "white")
            background.paste(rgba, mask=rgba.getchannel("A"))
            image = background
        if profile:
            image = ImageCms.profileToProfile(
                image, ImageCms.ImageCmsProfile(BytesIO(profile)),
                ImageCms.createProfile("sRGB"), outputMode="RGB"
            )
        else:
            image = image.convert("RGB")
        buffer = BytesIO()
        image.save(buffer, format="JPEG", quality=74, optimize=True)
    encoded = base64.b64encode(buffer.getvalue()).decode("ascii")
    return {"src": "data:image/jpeg;base64," + encoded,
            "width": image.width, "height": image.height}


def build(site):
    catalogue = site / "data" / "artworks.js"
    prefix = "window.CHER_WANG_ARTWORKS = "
    source = catalogue.read_text(encoding="utf-8").strip()
    if not source.startswith(prefix) or not source.endswith(";"):
        raise ValueError(f"Unexpected artwork catalogue format: {catalogue}")
    artworks = json.loads(source[len(prefix):-1])
    for work in artworks:
        work["thumbnail"] = gallery_thumbnail(site / work["image"])
    catalogue.write_text(prefix + json.dumps(artworks, ensure_ascii=False,
                         separators=(",", ":")) + ";\n", encoding="utf-8")
    print(f"Embedded {len(artworks)} gallery thumbnails ({catalogue.stat().st_size:,} bytes including artwork records).")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site", type=Path, help="Staging directory for the public site")
    build(parser.parse_args().site)
