
import os

from fastapi.responses import JSONResponse
from PIL import Image, UnidentifiedImageError
from pypdf import PdfReader


# Upload limits
MAX_UPLOAD_SIZE_BYTES = 20 * 1024 * 1024
MAX_REQUEST_BODY_BYTES = 21 * 1024 * 1024

MAX_IMAGE_PIXELS = 25_000_000
MAX_IMAGE_DIMENSION = 10_000
MAX_PDF_PAGES = 100
UPLOAD_CHUNK_SIZE = 1024 * 1024


class RequestBodyTooLarge(Exception):
    """Raised when an incoming request exceeds the configured limit."""


class UploadRequestSizeLimitMiddleware:
    """
    Limits request-body size for the evidence upload endpoint.

    Checks Content-Length when available and also counts streamed
    request-body bytes to protect requests without that header.
    """

    def __init__(self, app, max_body_bytes=MAX_REQUEST_BODY_BYTES):
        self.app = app
        self.max_body_bytes = max_body_bytes

    async def __call__(self, scope, receive, send):
        if (
            scope["type"] != "http"
            or scope.get("method") != "POST"
            or scope.get("path") != "/api/v1/analyze"
        ):
            await self.app(scope, receive, send)
            return

        headers = {
            key.decode("latin-1").lower(): value.decode("latin-1")
            for key, value in scope.get("headers", [])
        }

        content_length = headers.get("content-length")

        if content_length:
            try:
                declared_size = int(content_length)
            except ValueError:
                response = JSONResponse(
                    status_code=400,
                    content={"detail": "Invalid Content-Length header."},
                )
                await response(scope, receive, send)
                return

            if declared_size < 0:
                response = JSONResponse(
                    status_code=400,
                    content={"detail": "Invalid Content-Length header."},
                )
                await response(scope, receive, send)
                return

            if declared_size > self.max_body_bytes:
                response = JSONResponse(
                    status_code=413,
                    content={"detail": "Request body exceeds the 21 MB limit."},
                )
                await response(scope, receive, send)
                return

        total_bytes = 0
        response_started = False

        async def limited_receive():
            nonlocal total_bytes

            message = await receive()

            if message["type"] == "http.request":
                total_bytes += len(message.get("body", b""))

                if total_bytes > self.max_body_bytes:
                    raise RequestBodyTooLarge()

            return message

        async def tracked_send(message):
            nonlocal response_started

            if message["type"] == "http.response.start":
                response_started = True

            await send(message)

        try:
            await self.app(scope, limited_receive, tracked_send)

        except RequestBodyTooLarge:
            if not response_started:
                response = JSONResponse(
                    status_code=413,
                    content={"detail": "Request body exceeds the 21 MB limit."},
                )
                await response(scope, receive, send)


def validate_upload_file(file_path: str, extension: str):
    """
    Validate the actual file format and its structural limits.

    Raises ValueError when the file is invalid or exceeds configured limits.
    """

    extension = extension.lower()

    if not os.path.isfile(file_path):
        raise ValueError("Uploaded file could not be accessed.")

    file_size = os.path.getsize(file_path)

    if file_size <= 0:
        raise ValueError("The uploaded file is empty.")

    if file_size > MAX_UPLOAD_SIZE_BYTES:
        raise ValueError("File exceeds the 20 MB upload limit.")

    if extension == ".pdf":
        try:
            reader = PdfReader(file_path, strict=True)

            if reader.is_encrypted:
                raise ValueError("Encrypted PDF files are not supported.")

            page_count = len(reader.pages)

            if page_count == 0:
                raise ValueError("The PDF contains no pages.")

            if page_count > MAX_PDF_PAGES:
                raise ValueError("PDF exceeds the 100-page limit.")

            return {
                "format": "PDF",
                "page_count": page_count,
            }

        except ValueError:
            raise
        except Exception as exc:
            raise ValueError(
                "The uploaded PDF is invalid or unreadable."
            ) from exc

    expected_formats = {
        ".jpg": "JPEG",
        ".jpeg": "JPEG",
        ".png": "PNG",
        ".webp": "WEBP",
    }

    expected_format = expected_formats.get(extension)

    if expected_format is None:
        raise ValueError("Unsupported file extension.")

    try:
        with Image.open(file_path) as image:
            actual_format = image.format

            if actual_format != expected_format:
                raise ValueError(
                    "File content does not match its extension."
                )

            width, height = image.size

            if width <= 0 or height <= 0:
                raise ValueError("Image dimensions are invalid.")

            if (
                width > MAX_IMAGE_DIMENSION
                or height > MAX_IMAGE_DIMENSION
            ):
                raise ValueError(
                    "Image dimensions exceed the 10,000-pixel limit."
                )

            if width * height > MAX_IMAGE_PIXELS:
                raise ValueError(
                    "Image exceeds the 25-megapixel limit."
                )

            image.verify()

        # Reopen and fully decode only after checking dimensions.
        with Image.open(file_path) as image:
            image.load()

        return {
            "format": expected_format,
            "width": width,
            "height": height,
            "pixel_count": width * height,
        }

    except ValueError:
        raise
    except (
        UnidentifiedImageError,
        Image.DecompressionBombError,
        Image.DecompressionBombWarning,
        OSError,
    ) as exc:
        raise ValueError(
            "The uploaded image is invalid or unreadable."
        ) from exc
    except Exception as exc:
        raise ValueError("Image validation failed.") from exc
