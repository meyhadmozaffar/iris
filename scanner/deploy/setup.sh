#!/usr/bin/env bash
# Sets up the Iris scanner on a fresh Ubuntu 24.04 server, or updates it. Safe to run again.
#   sudo bash setup.sh scan.example.com
# The name must already point at this server. 8 GB of memory and 40 GB of disk are the minimum.
set -euo pipefail

HOST=${1:?Give the web address of this server, for example: sudo bash setup.sh scan.example.com}
[[ $HOST =~ ^[A-Za-z0-9]([A-Za-z0-9.-]*[A-Za-z0-9])?$ ]] || { echo "That is not a web address: $HOST"; exit 1; }
[[ $EUID -eq 0 ]] || { echo "Run this with sudo."; exit 1; }
REPO=${IRIS_REPO:-https://github.com/meyhadmozaffar/iris.git}
BRANCH=${IRIS_BRANCH:-main}
APP=/opt/iris
HOME_DIR=/var/lib/iris-scanner

echo "1/5 Installing programs"
export DEBIAN_FRONTEND=noninteractive
apt-get update -q
apt-get install -y -q git curl ca-certificates tesseract-ocr nodejs npm caddy
id iris >/dev/null 2>&1 || useradd --system --home-dir "$HOME_DIR" --create-home --shell /usr/sbin/nologin iris
as_iris() { runuser -u iris -- env HOME="$HOME_DIR" PATH="$HOME_DIR/.local/bin:$PATH" NODE_PATH="$HOME_DIR/tools/node_modules" "$@"; }

echo "2/5 Getting Iris"
install -d -o iris -g iris "$APP"
if [[ -d $APP/.git ]]; then
  as_iris git -C "$APP" fetch -q --depth 1 origin "$BRANCH"
  as_iris git -C "$APP" checkout -q --detach FETCH_HEAD
else
  as_iris git clone -q --depth 1 --branch "$BRANCH" "$REPO" "$APP"
fi

echo "3/5 Installing the scanner"
PY="$HOME_DIR/venv/bin/python"
[[ -x $HOME_DIR/tools/bin/uv ]] || { apt-get install -y -q python3-venv; as_iris python3 -m venv "$HOME_DIR/tools"; as_iris "$HOME_DIR/tools/bin/pip" install -q uv; }
[[ -x $PY ]] || as_iris "$HOME_DIR/tools/bin/uv" venv -q --python 3.13 "$HOME_DIR/venv"
as_iris "$HOME_DIR/tools/bin/uv" pip install -q --python "$PY" -r "$APP/scanner/requirements.txt"
as_iris npm install --silent --no-audit --no-fund --prefix "$HOME_DIR/tools" typescript@5

echo "4/5 Building the artwork library (the first time takes an hour or more)"
systemctl stop iris-scanner 2>/dev/null || true
cd "$APP/scanner"
as_iris "$PY" recognize.py --group artic 0 0 --group artic 0 1
[[ -n $(find data/museums -name europe.npz -print -quit) ]] || as_iris "$PY" recognize.py --europe
# One museum's website being down must not stop the rest. Run this script again to fill gaps.
for source in "modern.py moma" "modern.py whitney" "modern.py cma --limit 384" "modern.py nga --limit 256" \
              "modern.py nga-history --limit 256" "world.py build"; do
  as_iris "$PY" $source || echo "Skipped for now: $source"
done

echo "5/5 Starting"
cat > /etc/systemd/system/iris-scanner.service <<UNIT
[Unit]
Description=Iris artwork scanner
After=network-online.target
Wants=network-online.target

[Service]
User=iris
WorkingDirectory=$APP/scanner
Environment=HOME=$HOME_DIR NODE_PATH=$HOME_DIR/tools/node_modules HF_HUB_OFFLINE=1
Environment=IRIS_WEB_ORIGIN=https://meyhadmozaffar.github.io
ExecStart=$PY -m uvicorn server:app --host 127.0.0.1 --port 8765 --limit-concurrency 8 --no-access-log
Restart=always
RestartSec=5
NoNewPrivileges=yes
PrivateTmp=yes
ProtectHome=yes
ProtectSystem=strict
ReadWritePaths=$APP/scanner/data

[Install]
WantedBy=multi-user.target
UNIT
# Caddy gets and renews the https certificate. It keeps no request log by default.
cat > /etc/caddy/Caddyfile <<CADDY
$HOST {
	request_body {
		max_size 2MB
	}
	reverse_proxy 127.0.0.1:8765
}
CADDY
systemctl daemon-reload
systemctl enable --now iris-scanner caddy
systemctl restart iris-scanner
systemctl reload caddy
for _ in $(seq 1 60); do
  curl -sf http://127.0.0.1:8765/health && { echo; echo "Ready: https://$HOST"; exit 0; }
  sleep 5
done
echo "The scanner did not start. See: journalctl -u iris-scanner -n 50"
exit 1
