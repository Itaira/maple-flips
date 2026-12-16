import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from flipbot.cloud import CloudApp
from flipbot.web import make_handler

# Vercel only recognizes the entrypoint when it is written as a class named handler.
class handler(make_handler(CloudApp())):
    pass
