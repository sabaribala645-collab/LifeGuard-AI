"""Exercise real SMTP serialization against an ephemeral loopback-only test inbox."""
from email import message_from_bytes
from email.policy import default
from socketserver import StreamRequestHandler, TCPServer
from threading import Thread
from types import SimpleNamespace
from uuid import uuid4

from backend.worker.delivery import send_mail


def test_reminder_arrives_in_local_smtp_sink(monkeypatch):
    messages = []

    class Sink(StreamRequestHandler):
        def answer(self, text):
            self.wfile.write(text + b"\r\n")

        def handle(self):
            self.answer(b"220 localhost synthetic test inbox")
            while line := self.rfile.readline(8192):
                command = line.split(maxsplit=1)[0].upper()
                if command in {b"EHLO", b"HELO", b"MAIL", b"RCPT"}:
                    self.answer(b"250 localhost")
                elif command == b"DATA":
                    self.answer(b"354 end with a dot")
                    parts = []
                    while part := self.rfile.readline(8192):
                        if part == b".\r\n":
                            break
                        parts.append(part)
                    messages.append(message_from_bytes(b"".join(parts), policy=default))
                    self.answer(b"250 accepted in memory")
                elif command == b"QUIT":
                    self.answer(b"221 closing")
                    break
                else:
                    self.answer(b"502 unsupported test command")

    with TCPServer(("127.0.0.1", 0), Sink) as server:
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            monkeypatch.setenv("SMTP_HOST", "127.0.0.1")
            monkeypatch.setenv("SMTP_PORT", str(server.server_address[1]))
            monkeypatch.setenv("SMTP_STARTTLS", "false")
            monkeypatch.delenv("SMTP_USER", raising=False)
            recipient = SimpleNamespace(email="recipient@example.test")
            delivery = SimpleNamespace(id=str(uuid4()))
            send_mail(recipient, delivery)
        finally:
            server.shutdown()
            thread.join(timeout=3)
    assert len(messages) == 1
    assert messages[0]["To"] == "recipient@example.test"
    assert messages[0]["Subject"] == "LifeGuard AI reminder"
    assert messages[0]["Message-ID"] == f"<{delivery.id}@lifeguard.invalid>"
    assert "Sign in" in messages[0].get_content()
