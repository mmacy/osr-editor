"""The repository's Open Game License copy and the license route stay osrlib's text."""

from importlib.resources import files
from pathlib import Path

from fastapi.testclient import TestClient

from osreditor.app import create_app

REPO_ROOT = Path(__file__).resolve().parent.parent
LICENSE_OGL = REPO_ROOT / "LICENSE-OGL.md"
BODY_START = "DESIGNATION OF PRODUCT IDENTITY\n"


def _osrlib_license() -> str:
    return (files("osrlib.data") / "LICENSE-OGL.md").read_text(encoding="utf-8")


def _body(text: str) -> str:
    start = text.index(BODY_START)
    return text[start:]


def test_repository_license_body_matches_the_installed_osrlib_copy() -> None:
    # The header above the body is osr-editor's own section 8 designation; from
    # Necrotic Gnome's designations through END OF LICENSE, the text is osrlib's.
    repository = LICENSE_OGL.read_text(encoding="utf-8")
    assert _body(repository) == _body(_osrlib_license())
    assert repository.rstrip().endswith("END OF LICENSE")


def test_license_route_serves_the_installed_osrlib_copy_verbatim() -> None:
    response = TestClient(create_app()).get("/api/catalogs/license")
    assert response.status_code == 200
    assert response.json() == {"text": _osrlib_license()}
