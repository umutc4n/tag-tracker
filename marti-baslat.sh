#!/bin/bash
# Önceki server varsa kapat
lsof -ti:8181 | xargs kill -9 2>/dev/null

# Server başlat
cd "$(dirname "$0")"
python3 -m http.server 8181 --bind 127.0.0.1 &
SERVER_PID=$!
echo "Server başladı (PID: $SERVER_PID) → http://localhost:8181"

sleep 0.8
open "http://localhost:8181"

# Script kapanınca server'ı da kapat
trap "kill $SERVER_PID 2>/dev/null" EXIT
wait $SERVER_PID
