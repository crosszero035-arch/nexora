import os
import sys
from urllib.parse import parse_qsl, urlencode

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if ROOT not in sys.path:
    sys.path.insert(0, ROOT)

from app import app  # noqa: E402,F401


class OriginalPathMiddleware:
    """Restore the browser URL path after Vercel rewrites requests to /api/index."""

    def __init__(self, wsgi_app):
        self.wsgi_app = wsgi_app

    def __call__(self, environ, start_response):
        query = parse_qsl(environ.get("QUERY_STRING", ""), keep_blank_values=True)
        original_paths = [value for key, value in query if key == "_nexora_path"]
        if original_paths:
            original_path = original_paths[-1]
            if original_path.startswith("/") and not original_path.startswith("//"):
                environ["PATH_INFO"] = original_path
            environ["QUERY_STRING"] = urlencode(
                [(key, value) for key, value in query if key != "_nexora_path"]
            )
        return self.wsgi_app(environ, start_response)


app.wsgi_app = OriginalPathMiddleware(app.wsgi_app)
