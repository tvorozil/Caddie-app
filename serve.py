"""Tiny static server for the Caddie PWA (correct MIME for .webmanifest, no-cache for shell files).
Usage: python3 serve.py [port]   (serves this folder, binds 127.0.0.1)"""
import http.server, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
class H(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".webmanifest": "application/manifest+json", ".js": "text/javascript", ".json": "application/json", ".svg": "image/svg+xml"}
    def __init__(self, *a, **k): super().__init__(*a, directory=HERE, **k)
    def end_headers(self):
        p = self.path.split("?")[0]
        self.send_header("Cache-Control", "no-cache" if p in ("/", "/index.html", "/sw.js", "/manifest.webmanifest") else "public, max-age=300")
        super().end_headers()
    def do_GET(self):
        if self.path.split("?")[0] in ("/make_icons.py", "/build_data.py", "/serve.py"): self.send_error(404); return
        super().do_GET()
    def log_message(self, f, *a): sys.stderr.write("%s %s\n" % (self.log_date_time_string(), f % a))
if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
    http.server.ThreadingHTTPServer(("127.0.0.1", port), H).serve_forever()
