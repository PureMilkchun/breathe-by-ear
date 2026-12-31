"""Trim the original local spoken guidance for the one-question shoot."""
from pathlib import Path
import base64
import json
import subprocess

root = Path(__file__).resolve().parents[1] / "assets" / "media"
raw = (root / "samples.js").read_text(encoding="utf-8")
samples = json.loads(raw.split("window.BEA_SOUNDS=")[1].strip().rstrip(";"))
cuts = {}
for key, asset, start, end in [
    ("shotAsk", "ask", 0, 2.34),
    ("shotEar", "ear", 0, 2.40),
    ("shotThumbs", "hold", 2.21, 5.98),
]:
    audio = subprocess.check_output(
        ["ffmpeg", "-v", "error", "-i", "pipe:0", "-ss", str(start), "-t", str(end-start),
         "-ac", "1", "-b:a", "112k", "-map_metadata", "-1", "-f", "mp3", "pipe:1"],
        input=base64.b64decode(samples[asset]))
    cuts[key] = base64.b64encode(audio).decode("ascii")
(root / "short.js").write_text("// Local voice excerpts. Rebuild with tools/cut_dialogue.py\nObject.assign(window.BEA_SOUNDS," +
                              json.dumps(cuts, separators=(",", ":")) + ")\n", encoding="utf-8")
