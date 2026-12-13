import io
from pathlib import Path


def extract_text(raw: bytes, filename: str) -> str:
    """Extract readable text from a PDF, DOCX, or plain-text upload."""
    suffix = Path(filename).suffix.lower()

    if suffix == ".pdf":
        try:
            from pypdf import PdfReader

            reader = PdfReader(io.BytesIO(raw))
            return "\n".join(page.extract_text() or "" for page in reader.pages)
        except Exception as exc:
            raise ValueError(
                "Could not read this PDF. Try a text-based PDF."
            ) from exc

    if suffix == ".docx":
        try:
            from docx import Document

            document = Document(io.BytesIO(raw))
            return "\n".join(paragraph.text for paragraph in document.paragraphs)
        except Exception as exc:
            raise ValueError("Could not read this DOCX file.") from exc

    if suffix == ".doc":
        raise ValueError("Legacy .doc files are not supported. Save the file as PDF or DOCX.")

    for encoding in ("utf-8", "latin-1"):
        try:
            return raw.decode(encoding)
        except UnicodeDecodeError:
            continue

    raise ValueError("Could not read text from this file.")
