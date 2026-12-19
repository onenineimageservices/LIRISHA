"""
CORS (Cross-Origin Resource Sharing) Configuration Extension.

Allowlist only: origins come from the CORS_ORIGINS environment variable
(parsed in app.config.config, with production + localhost defaults when
unset). Arbitrary origins are never reflected, and "*" is never honoured,
because responses allow credentials / Authorization headers.
"""
from flask import Flask, request, make_response
from flask_cors import CORS

_ALLOWED_METHODS = "GET, POST, PUT, PATCH, DELETE, OPTIONS"
_ALLOWED_HEADERS = (
    "Content-Type, Authorization, X-Requested-With, Accept, Origin, "
    "Cache-Control, Pragma"
)


def init_cors(app: Flask) -> None:
    origins = list(app.config.get("CORS_ORIGINS") or [])
    allowed = {origin.rstrip("/") for origin in origins if origin and origin != "*"}

    CORS(
        app,
        resources={r"/api/.*": {"origins": sorted(allowed)}},
        supports_credentials=True,
        allow_headers=[h.strip() for h in _ALLOWED_HEADERS.split(",")],
        methods=[m.strip() for m in _ALLOWED_METHODS.split(",")],
        max_age=86400,
    )

    def _allowed_origin():
        origin = (request.headers.get("Origin") or "").rstrip("/")
        return origin if origin in allowed else None

    @app.before_request
    def handle_preflight_options():
        if request.method == "OPTIONS":
            response = make_response("", 204)
            origin = _allowed_origin()
            if origin:
                response.headers["Access-Control-Allow-Origin"] = origin
                response.headers["Access-Control-Allow-Credentials"] = "true"
                response.headers["Access-Control-Allow-Methods"] = _ALLOWED_METHODS
                response.headers["Access-Control-Allow-Headers"] = _ALLOWED_HEADERS
                response.headers["Access-Control-Max-Age"] = "86400"
                response.headers["Vary"] = "Origin"
            return response

    @app.after_request
    def add_cors_headers_after_request(response):
        origin = _allowed_origin()
        if origin:
            # Echo only the allowlisted origin (never reflect arbitrary ones),
            # including on error responses.
            response.headers["Access-Control-Allow-Origin"] = origin
            response.headers["Access-Control-Allow-Credentials"] = "true"
            response.headers["Access-Control-Allow-Methods"] = _ALLOWED_METHODS
            if "Access-Control-Allow-Headers" not in response.headers:
                response.headers["Access-Control-Allow-Headers"] = _ALLOWED_HEADERS
            response.headers["Access-Control-Max-Age"] = "86400"
            vary = response.headers.get("Vary", "")
            if "Origin" not in vary:
                response.headers["Vary"] = f"{vary}, Origin".strip(", ")
        else:
            # Strip anything Flask-CORS may have added for a disallowed origin.
            for header in (
                "Access-Control-Allow-Origin",
                "Access-Control-Allow-Credentials",
                "Access-Control-Allow-Methods",
                "Access-Control-Allow-Headers",
            ):
                response.headers.pop(header, None)
        return response
