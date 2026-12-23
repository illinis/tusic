"""Check the browser launcher without opening a real tab."""

import threading
import unittest
from unittest.mock import patch
from urllib.error import HTTPError
from urllib.request import urlopen

import main


class BrowserTests(unittest.TestCase):
    def test_launcher_opens_the_bound_port(self):
        with patch("sys.argv", ["main.py", "--port", "0"]), \
                patch("main.webbrowser.open") as open_tab, \
                patch.object(main.ThreadingHTTPServer, "serve_forever", autospec=True) as serve:
            main.main()
        server = serve.call_args.args[0]
        open_tab.assert_called_once_with(f"http://127.0.0.1:{server.server_port}/")

    def test_serves_plusic_without_exposing_the_repository(self):
        with main.create_server(0) as server:
            self.assertEqual(server.server_address[0], "127.0.0.1")
            url = f"http://127.0.0.1:{server.server_port}/"
            thread = threading.Thread(target=server.serve_forever, kwargs={"poll_interval": 0.05})
            thread.start()
            try:
                with urlopen(url, timeout=5) as page:
                    self.assertIn(b'./app.mjs', page.read())
                for script in ("app.mjs", "shared/theme.js"):
                    with urlopen(url + script, timeout=5) as response:
                        self.assertEqual(response.headers.get_content_type(), "text/javascript")
                        self.assertTrue(response.read())
                with self.assertRaises(HTTPError) as error:
                    urlopen(url + "main.py", timeout=5)
                self.assertEqual(error.exception.code, 404)
            finally:
                server.shutdown()
                thread.join()
