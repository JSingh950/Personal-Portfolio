"""Export all Byte poses using the website's native pixel renderer.

Run against a static server serving dist, with Python Playwright and Chrome:
  python scripts/bake-byte-sprite-sheet.py http://127.0.0.1:4186
"""

import argparse
import base64
from pathlib import Path

from playwright.sync_api import sync_playwright


parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("base_url", help="URL of the local dist server")
args = parser.parse_args()
destination = Path(__file__).resolve().parents[1] / "dist/assets/byte-sprite-sheet.png"

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(channel="chrome")
    page = browser.new_page()
    page.goto(args.base_url)
    encoded = page.evaluate("""async () => {
      const { createPetPortrait } = await import('/pet-portrait.js');
      const { clips, columns, frameWidth, frameHeight, sampleClip } = await import('/pet-poses.js');
      const sprite = document.createElement('canvas');
      sprite.width = frameWidth;
      sprite.height = frameHeight;
      const draw = await createPetPortrait(sprite);
      const sheet = document.createElement('canvas');
      sheet.width = columns * frameWidth;
      sheet.height = Object.keys(clips).length * frameHeight;
      const context = sheet.getContext('2d');
      for (const [name, clip] of Object.entries(clips)) {
        for (let index = 0; index < clip.frames; index += 1) {
          const pose = name === 'speech' ? { mouth: index } :
            sampleClip(name, clip.duration * index / (clip.frames - 1));
          draw(pose);
          context.drawImage(sprite, index * frameWidth, clip.row * frameHeight);
        }
      }
      return sheet.toDataURL('image/png').split(',')[1];
    }""")
    browser.close()

destination.write_bytes(base64.b64decode(encoded, validate=True))
print(destination)
