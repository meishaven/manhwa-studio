"""YuzuMarker font/color/style detection on text blocks."""

from __future__ import annotations

import asyncio
import logging
import threading
from collections.abc import Sequence
from typing import Annotated, Final

from fastapi import APIRouter, File, Form, HTTPException, UploadFile, status

from core.device import build_device_payload, get_device_info
from PIL import Image
from pydantic import TypeAdapter

from models.detection.font_style import YuzuFontStyleDetector
from models.detection.font_style.storage import (
    ensure_font_style_model_installed,
    font_style_runtime_ready,
)
from routers._boundary import parse_json_form_field, read_rgb_upload
from schemas.font_style import FontStyleDetectResponse, FontStyleRegion

logger = logging.getLogger(__name__)
router = APIRouter(tags=["font-style"])

_REGIONS_ADAPTER: Final = TypeAdapter(list[FontStyleRegion])
_MAX_TOP_K: Final = 10

_detector_lock = threading.Lock()
_detector: YuzuFontStyleDetector | None = None
# YuzuFontStyleDetector does not document thread-safety and GPU inference
# serialises anyway, so one inference at a time is the correct default.
_inference_lock = threading.Lock()


def _get_detector() -> YuzuFontStyleDetector:
    global _detector
    if _detector is None:
        with _detector_lock:
            if _detector is None:
                _detector = YuzuFontStyleDetector()
    return _detector


def _detect_blocking(
    crops: Sequence[Image.Image], *, original_widths: Sequence[int], top_k: int
):  # noqa: ANN202 — return type owned by YuzuFontStyleDetector.detect
    # The classifier currently uses the PyTorch CPU backend. Process one
    # crop at a time so activation memory stays predictable on older PCs.
    predictions = []
    detector = _get_detector()
    with _inference_lock:
        for start in range(0, len(crops), 1):
            stop = min(start + 1, len(crops))
            predictions.extend(
                detector.detect(
                    list(crops[start:stop]),
                    original_widths=list(original_widths[start:stop]),
                    top_k=top_k,
                )
            )
    return predictions


_MIN_AVAILABLE_RAM_GB: Final = 1.5


def _require_style_model_memory_headroom() -> float:
    """Refuse the optional PyTorch model when the host is already memory-constrained."""
    payload = build_device_payload(get_device_info())
    available = payload.get("ram_available_gb")
    if not isinstance(available, (int, float)):
        raise HTTPException(
            status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Could not determine free system RAM. Source style matching was not started.",
        )
    available_gb = float(available)
    if available_gb < _MIN_AVAILABLE_RAM_GB:
        raise HTTPException(
            status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=(
                f"Source style matching needs at least {_MIN_AVAILABLE_RAM_GB:.1f} GB of free RAM. "
                f"Only {available_gb:.2f} GB is currently available. Close other apps and try again; "
                "no model download or inference was started."
            ),
        )
    return available_gb


@router.get("/font-style/status")
async def font_style_status() -> dict[str, bool]:
    return {"available": font_style_runtime_ready()}


@router.post("/font-style/detect", response_model=FontStyleDetectResponse)
async def detect_font_style(
    file: Annotated[UploadFile, File()],
    regions_json: Annotated[str, Form()] = "[]",
    top_k: Annotated[int, Form(ge=1, le=_MAX_TOP_K)] = 1,
) -> FontStyleDetectResponse:
    # Check before either downloading or loading the optional PyTorch model.
    # This runs on every request because other apps may consume RAM between uses.
    _require_style_model_memory_headroom()

    if not font_style_runtime_ready():
        try:
            # The ~145 MB checkpoint is downloaded only on the first explicit
            # style-match request, not during install or app startup.
            await asyncio.to_thread(ensure_font_style_model_installed)
        except Exception as exc:  # noqa: BLE001 — expose a useful API boundary error
            logger.exception("font_style_model_install_failed")
            raise HTTPException(
                status.HTTP_503_SERVICE_UNAVAILABLE,
                detail=f"Could not install the optional source-lettering model: {exc}",
            ) from exc
        if not font_style_runtime_ready():
            raise HTTPException(
                status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="The source-lettering model installation finished but its files are incomplete.",
            )

    _, rgb_image = await read_rgb_upload(file)
    regions = parse_json_form_field(regions_json, _REGIONS_ADAPTER, field_name="regions_json") or []
    if not regions:
        return FontStyleDetectResponse(predictions=[])

    page_image = Image.fromarray(rgb_image)
    page_w, page_h = page_image.size

    crops: list[Image.Image] = []
    kept_regions: list[FontStyleRegion] = []
    for region in regions:
        x1, y1 = max(0, region.x), max(0, region.y)
        x2, y2 = min(region.x + region.w, page_w), min(region.y + region.h, page_h)
        if x2 <= x1 or y2 <= y1:
            continue
        crops.append(page_image.crop((x1, y1, x2, y2)))
        kept_regions.append(region)

    if not crops:
        return FontStyleDetectResponse(predictions=[])

    # The detector scales font/stroke dimensions relative to each crop.
    # Passing the full page width here inflated lettering size on wide pages.
    predictions = await asyncio.to_thread(
        _detect_blocking,
        crops,
        original_widths=[crop.width for crop in crops],
        top_k=top_k,
    )
    return FontStyleDetectResponse(
        predictions=[
            {"region_id": region.id, **prediction.to_dict()}
            for region, prediction in zip(kept_regions, predictions, strict=True)
        ]
    )
