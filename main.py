"""Serve the local Plusic app and open it in the default browser."""

import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import webbrowser


class PlusicHandler(SimpleHTTPRequestHandler):
    # Windows file associations can give modules a non-JavaScript MIME type.
    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        ".js": "text/javascript",
        ".mjs": "text/javascript",
        ".css": "text/css",
    }


def create_server(port):
    site = Path(__file__).resolve().parent / "plusic"
    handler = partial(PlusicHandler, directory=str(site))
    return ThreadingHTTPServer(("127.0.0.1", port), handler)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=8000, help="Local port (0 picks a free port)")
    parser.add_argument("--no-browser", action="store_true", help="Print the URL without opening it")
    args = parser.parse_args()
    try:
        server = create_server(args.port)
    except (OSError, OverflowError) as error:
        parser.error(f"{error}. Try --port 0 to choose a free port.")
    with server:
        url = f"http://127.0.0.1:{server.server_port}/"
        print(f"Plusic is running at {url}  Press Ctrl+C to stop.", flush=True)
        try:
            if not args.no_browser:
                webbrowser.open(url)
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
