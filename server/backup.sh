#!/bin/bash
# Daily SQLite backup for mengchong-game-api. Keeps 7 days.
set -euo pipefail
DB="${DB_PATH:-/var/lib/game-api/game.db}"
DEST="${BACKUP_DIR:-/var/lib/game-api/backups}"
mkdir -p "$DEST"
if [ ! -f "$DB" ]; then
  echo "no db at $DB" >&2
  exit 0
fi
ts=$(date +%Y%m%d)
tmp="$DEST/game-$ts.db.tmp"
# online-safe backup
sqlite3 "$DB" ".backup '$tmp'"
mv -f "$tmp" "$DEST/game-$ts.db"
# drop backups older than 7 days
find "$DEST" -type f -name 'game-*.db' -mtime +7 -delete
echo "backed up $DEST/game-$ts.db"
