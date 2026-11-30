
import hashlib
from functools import lru_cache
from pathlib import Path

import cv2
from PIL import Image

from backend.schemas.results import ModuleResult


MODEL_ID = "agasta/virtus"

IMAGE_EXTENSIONS = {
    ".jpg",
    ".jpeg",
    ".png",
    ".bmp",
    ".webp",
    ".tif",
    ".tiff",
}

SUPPORTED_EXTENSIONS = IMAGE_EXTENSIONS | {".pdf"}

PROJECT_ROOT = Path(__file__).resolve().parents[3]

MODEL_PATH = PROJECT_ROOT / "data" / "models" / "virtus"

FACE_CASCADE_PATH = (
    PROJECT_ROOT
    / "data"
    / "models"
    / "haarcascade_frontalface_default.xml"
)


@lru_cache(maxsize=1)
def load_classifier():
    """Load the locally stored ViT classifier."""

    import torch

    from transformers import (
        ViTImageProcessorPil,
        AutoModelForImageClassification,
    )

    if not MODEL_PATH.is_dir():
        raise FileNotFoundError(
            "Local classifier model directory not found."
        )

    torch.set_num_threads(2)

    processor = ViTImageProcessorPil.from_pretrained(
        str(MODEL_PATH),
        local_files_only=True,
    )

    model = AutoModelForImageClassification.from_pretrained(
        str(MODEL_PATH),
        local_files_only=True,
    )

    model.eval()
    model.to("cpu")

    return processor, model, torch


def calculate_sha256(file_path):
    """Calculate SHA-256 hash of an evidence file."""

    sha256 = hashlib.sha256()

    with open(file_path, "rb") as file:
        for chunk in iter(lambda: file.read(1024 * 1024), b""):
            sha256.update(chunk)

    return sha256.hexdigest()


def detect_faces(image, return_status=False):
    """
    Detect possible faces using OpenCV Haar Cascade.

    When return_status=True, also returns whether the
    face detector successfully loaded.
    """

    if not FACE_CASCADE_PATH.is_file():
        return ([], False) if return_status else []

    detector = cv2.CascadeClassifier(str(FACE_CASCADE_PATH))

    if detector.empty():
        return ([], False) if return_status else []

    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)

    faces = detector.detectMultiScale(
        gray,
        scaleFactor=1.1,
        minNeighbors=5,
        minSize=(30, 30),
    )

    detected_faces = [
        {
            "x": int(x),
            "y": int(y),
            "width": int(w),
            "height": int(h),
            "area": int(w * h),
        }
        for x, y, w, h in faces
    ]

    if return_status:
        return detected_faces, True

    return detected_faces


def classify_face(face_image):
    """Run local ViT classification on one face crop."""

    processor, model, torch = load_classifier()

    pil_image = Image.fromarray(
        cv2.cvtColor(face_image, cv2.COLOR_BGR2RGB)
    )

    inputs = processor(
        images=pil_image,
        return_tensors="pt",
    )

    with torch.inference_mode():
        outputs = model(**inputs)

        probabilities = torch.softmax(
            outputs.logits,
            dim=-1,
        )[0]

    probability_values = probabilities.tolist()

    predicted_index = int(
        torch.argmax(probabilities).item()
    )

    labels = model.config.id2label

    predicted_label = labels.get(
        predicted_index,
        str(predicted_index),
    )

    return {
        "prediction": predicted_label,
        "confidence": round(
            probability_values[predicted_index] * 100,
            2,
        ),
        "probabilities": {
            labels.get(index, str(index)): round(
                probability * 100,
                2,
            )
            for index, probability in enumerate(
                probability_values
            )
        },
    }


def analyze_synthetic_media(file_path):
    """Analyze image evidence using the local experimental ViT model."""

    file_path = Path(file_path)
    extension = file_path.suffix.lower()

    # 1. Confirm that the evidence file exists.
    if not file_path.is_file():
        return ModuleResult(
            status="failed",
            findings=["Evidence file does not exist."],
            details={
                "classifier_loaded": False,
                "classifier_status": "file_not_found",
                "face_detector_available": False,
                "detection_model_available": False,
                "deepfake_detection_performed": False,
                "overall_risk": "INCONCLUSIVE",
            },
        )

    # 2. Calculate the evidence fingerprint.
    try:
        sha256 = calculate_sha256(file_path)
        file_size = file_path.stat().st_size

    except OSError:
        return ModuleResult(
            status="failed",
            findings=[
                "Evidence file could not be read or fingerprinted."
            ],
            details={
                "classifier_loaded": False,
                "classifier_status": "evidence_read_failed",
                "face_detector_available": False,
                "detection_model_available": False,
                "deepfake_detection_performed": False,
                "overall_risk": "INCONCLUSIVE",
            },
        )

    # 3. Preserve evidence metadata for unsupported formats.
    if extension not in IMAGE_EXTENSIONS:
        return ModuleResult(
            status="completed",
            findings=[
                "Evidence fingerprint calculated successfully.",
                "Synthetic media classification is currently "
                "supported for image evidence only.",
                "No authenticity conclusion was established.",
            ],
            details={
                "model_name": MODEL_ID,
                "model_source": "local",
                "file_extension": extension,
                "file_size_bytes": file_size,
                "sha256": sha256,
                "supported_format": extension in SUPPORTED_EXTENSIONS,
                "classifier_loaded": False,
                "face_detector_available": False,
                "detection_model_available": False,
                "classifier_status": "unsupported_file_type",
                "deepfake_detection_performed": False,
                "overall_risk": "INCONCLUSIVE",
            },
        )

    # 4. Decode image evidence.
    image = cv2.imread(str(file_path))

    if image is None:
        return ModuleResult(
            status="failed",
            findings=[
                "The evidence image could not be decoded."
            ],
            details={
                "file_extension": extension,
                "file_size_bytes": file_size,
                "sha256": sha256,
                "classifier_loaded": False,
                "face_detector_available": False,
                "detection_model_available": False,
                "classifier_status": "image_decode_failed",
                "deepfake_detection_performed": False,
                "overall_risk": "INCONCLUSIVE",
            },
        )

    height, width = image.shape[:2]

    # 5. Detect possible face regions.
    faces, face_detector_available = detect_faces(
        image,
        return_status=True,
    )

    findings = [
        f"Evidence image dimensions: {width}x{height}.",
        f"Detected {len(faces)} possible face region(s).",
    ]

    details = {
        "model_name": MODEL_ID,
        "model_source": "local",
        "file_extension": extension,
        "file_size_bytes": file_size,
        "sha256": sha256,
        "face_detector_available": face_detector_available,
        "classifier_loaded": False,
        "detection_model_available": False,
        "classifier_status": "not_started",
        "deepfake_detection_performed": False,
        "classified_face_count": 0,
        "detected_face_count": len(faces),
        "classifier_scope": "largest_detected_face",
        "image_width": width,
        "image_height": height,
        "overall_risk": "INCONCLUSIVE",
        "limitations": [
            "The model prediction is experimental.",
            "Model confidence is not validated detection accuracy.",
            "A prediction is not proof of authenticity or manipulation.",
            "Only the largest detected face is classified.",
            "Face detection does not establish a person's identity.",
        ],
    }

    # 6. Face detector unavailable.
    if not face_detector_available:
        findings.append(
            "The face detection model is unavailable. "
            "Synthetic media classification was not performed."
        )

        details["classifier_status"] = "face_detector_unavailable"

        return ModuleResult(
            status="completed",
            findings=findings,
            details=details,
        )

    # 7. No face detected.
    if not faces:
        findings.append(
            "No face regions were detected. "
            "Synthetic media classification was not performed."
        )

        details["classifier_status"] = "no_face_detected"

        return ModuleResult(
            status="completed",
            findings=findings,
            details=details,
        )

    # 8. Select the largest detected face.
    largest_face = max(
        faces,
        key=lambda face: face["area"],
    )

    x = largest_face["x"]
    y = largest_face["y"]
    w = largest_face["width"]
    h = largest_face["height"]

    face_crop = image[y:y + h, x:x + w]

    # 9. Load the classifier and run experimental ViT inference.
    classifier_loaded = False

    try:
        # Load the model explicitly so its availability is tracked
        # separately from whether inference succeeds.
        load_classifier()
        classifier_loaded = True

        details.update({
            "classifier_loaded": True,
            "detection_model_available": True,
            "classifier_status": "running",
        })

        prediction = classify_face(face_crop)

        details.update({
            "classifier_loaded": True,
            "detection_model_available": True,
            "classifier_status": "completed",
            "deepfake_detection_performed": True,
            "classified_face_count": 1,
            "prediction": prediction["prediction"],
            "model_confidence": prediction["confidence"],
            "probabilities": prediction["probabilities"],
        })

        findings.append(
            "Experimental ViT classifier prediction: "
            f"{prediction['prediction']} "
            f"({prediction['confidence']}% model confidence)."
        )

        findings.append(
            "This prediction is an experimental model output "
            "and must not be treated as proof of manipulation."
        )

        return ModuleResult(
            status="completed",
            findings=findings,
            details=details,
        )

    # 10. Model loading or classifier inference failed.
    except Exception:
        details.update({
            "classifier_loaded": classifier_loaded,
            "detection_model_available": classifier_loaded,
            "classifier_status": "failed",
            "deepfake_detection_performed": False,
            "classifier_error": (
                "The experimental classifier encountered "
                "an inference error."
            ),
        })

        findings.append(
            "The experimental synthetic media classifier "
            "could not complete inference."
        )

        return ModuleResult(
            status="completed",
            findings=findings,
            details=details,
        )
