"""Validate public activation settings without printing secrets."""
import argparse
from pathlib import Path
import re
import sys
from urllib.parse import urlsplit

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--public', action='store_true')
args = parser.parse_args()
path = Path(__file__).resolve().parent / '.env'
values = {}
for line in path.read_text(encoding='utf-8').splitlines():
    if line and not line.startswith('#') and '=' in line:
        key, value = line.split('=', 1)
        values[key] = value.strip('"')
if args.public:
    for field in ['KROMA_STORE_URL', 'KROMA_WORDPRESS_URL']:
        parsed = urlsplit(values.get(field, ''))
        if parsed.scheme != 'https' or not parsed.hostname or not re.fullmatch(r'[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}', parsed.hostname):
            sys.exit('Activación pública requiere dos orígenes HTTPS con dominios confirmados.')
    if not values.get('KROMA_TLS_EMAIL'):
        sys.exit('Falta KROMA_TLS_EMAIL para activar Caddy.')
print('Public activation settings valid.' if args.public else 'Settings read.')
