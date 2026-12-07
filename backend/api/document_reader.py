"""Bounded, read-only PDF/image inspection. The API invokes this in a subprocess."""
import io
import json
import os
import re
import shutil
import subprocess
import sys
from datetime import datetime

DATE = r"\b(?:\d{4}-\d{2}-\d{2}|\d{1,2}[./-]\d{1,2}[./-]\d{4}|\d{1,2}[ -](?:Jan\w*|Feb\w*|Mar\w*|Apr\w*|May|Jun\w*|Jul\w*|Aug\w*|Sep\w*|Oct\w*|Nov\w*|Dec\w*)[ -]\d{4})\b"
LABELS = {
    "issue_date": r"\b(?:issu(?:e(?:d)?(?:\s+(?:date|on))?|ance)|valid\s+(?:from|since)|date of issue|effective date)\b",
    "expiry_date": r"\b(?:expir(?:y(?:\s+date)?|ation(?:\s+date)?|es(?:\s+on)?)|valid\s+(?:until|till|through|to)|date of expiry|validity end)\b",
}
if __package__:
    from .document_types import CATEGORIES
else:
    from document_types import CATEGORIES


def normalized_date(value):
    for fmt in ("%Y-%m-%d", "%d/%m/%Y", "%d-%m-%Y", "%d.%m.%Y", "%d %b %Y", "%d %B %Y", "%d-%b-%Y", "%d-%B-%Y"):
        try:
            return datetime.strptime(value, fmt).date().isoformat()
        except ValueError:
            pass
    return None


def extract_fields(text):
    text = text[:48000]
    category = next((name for name, words in CATEGORIES.items() if any(word in text.lower() for word in words)), "Other")
    result = {"category": category, "issue_date": None, "expiry_date": None, "amount": None, "currency": None,
              "related_asset": None, "evidence": [], "ambiguous_fields": [], "confidence": "manual_review", "method": "label_matching"}
    for key, label in LABELS.items():
        candidates = set()
        uncertain = False
        for match in re.finditer(r"(" + label + r")\s*[:=–-]?\s*(" + DATE + ")", text, re.I):
            raw = match.group(2)
            value = normalized_date(raw)
            if value:
                candidates.add(value)
            # Indian day-first defaults are common but cannot settle ambiguous documents.
            numeric = re.fullmatch(r"(\d{1,2})[./-](\d{1,2})[./-]\d{4}", raw)
            if value is None or (numeric and 0 < int(numeric[1]) <= 12 and int(numeric[1]) != int(numeric[2])):
                uncertain = True
            if len(result["evidence"]) < 8:
                result["evidence"].append(" ".join(match.group().split())[:140])
        if len(candidates) == 1 and not uncertain:
            result[key] = candidates.pop()
        elif candidates or uncertain:
            result["ambiguous_fields"].append(key)
    amounts = re.findall(r"\b(?:total(?:\s+(?:premium|amount))?|premium(?:\s+amount)?)\s*[:=–-]?\s*(?:INR|Rs\.?|₹)\s*([\d,]+(?:\.\d{1,2})?)\b", text, re.I)
    if len(set(amounts)) == 1:
        result.update(amount=amounts[0].replace(",", ""), currency="INR")
    if len(set(amounts)) > 1:
        result["ambiguous_fields"].append("amount")
    if result["issue_date"] and result["expiry_date"] and result["issue_date"] > result["expiry_date"]:
        result["ambiguous_fields"] += ["issue_date", "expiry_date"]
        result.update(issue_date=None, expiry_date=None)
    if result["expiry_date"] and not result["ambiguous_fields"]:
        result["confidence"] = "labelled_date"
    # Candidate labels let a reviewer or an opt-in model map less common date fields.
    # Remove unrelated lines; never persist full document text.
    candidates = []
    for line in text.splitlines():
        for match in re.finditer(DATE, line, re.I):
            label = line[max(0, match.start()-44):match.start()].strip()
            if len(candidates) < 10:
                candidates.append({"label": label, "raw_date": match.group(), "value": normalized_date(match.group())})
    result["candidates"] = candidates
    return result


def ocr(image):
    if not shutil.which("tesseract"):
        return ""
    data = io.BytesIO()
    image.save(data, format="PNG")
    try:
        proc = subprocess.run(["tesseract", "stdin", "stdout", "--psm", "6"], input=data.getvalue(),
                              stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, timeout=7, check=True)
        return proc.stdout.decode("utf8", "replace")[:16000]
    except (subprocess.TimeoutExpired, subprocess.CalledProcessError):
        return ""


def inspect_bytes(data, preview=False):
    import pymupdf
    from PIL import Image, ImageOps
    if data.startswith(b"%PDF-"):
        with pymupdf.open(stream=data, filetype="pdf") as doc:
            if doc.needs_pass or not 1 <= len(doc) <= 150:
                raise ValueError("PDF requires a password or exceeds the page limit")
            content = []
            for page in range(min(len(doc), 6)):
                obj = doc[page]
                text = "" if preview else obj.get_text()[:16000]
                if preview or (len(text.strip()) < 8 and page < 2):
                    scale = min(2, 1500 / max(1, obj.rect.width, obj.rect.height))
                    pix = obj.get_pixmap(matrix=pymupdf.Matrix(scale, scale), colorspace=pymupdf.csRGB, alpha=False)
                    img = Image.frombytes("RGB", (pix.width, pix.height), pix.samples)
                    if preview:
                        return png_preview(img)
                    text += "\n" + ocr(img)
                content.append(text)
            return {"mime": "application/pdf", "extraction": extract_fields("\n".join(content))}
    with Image.open(io.BytesIO(data), formats=("JPEG", "PNG")) as image:
        if image.width * image.height > 16000000 or getattr(image, "n_frames", 1) != 1:
            raise ValueError("Image dimensions or frame count exceed limit")
        mime = Image.MIME[image.format]
        image.load()
        image = ImageOps.exif_transpose(image).convert("RGB")
        if preview:
            return png_preview(image)
        image.thumbnail((2200, 2200))
        return {"mime": mime, "extraction": extract_fields(ocr(image))}


def png_preview(image):
    image.thumbnail((1200, 1500))
    output = io.BytesIO()
    image.save(output, format="PNG")
    return output.getvalue()


if __name__ == "__main__":
    if os.name == "posix":
        import resource
        resource.setrlimit(resource.RLIMIT_CORE, (0, 0))
        resource.setrlimit(resource.RLIMIT_NOFILE, (64, 64))
        resource.setrlimit(resource.RLIMIT_FSIZE, (4 * 1024**2, 4 * 1024**2))
        resource.setrlimit(resource.RLIMIT_CPU, (20, 20))
        resource.setrlimit(resource.RLIMIT_AS, (900 * 1024**2, 900 * 1024**2))
    try:
        data = sys.stdin.buffer.read(10 * 1024**2 + 1)
        if len(data) > 10 * 1024**2:
            raise ValueError("Input exceeds limit")
        result = inspect_bytes(data, "--preview" in sys.argv)
        sys.stdout.buffer.write(result if isinstance(result, bytes) else json.dumps(result).encode())
    except Exception:
        sys.exit(2)
