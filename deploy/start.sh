#!/bin/sh
set -e

mkdir -p "$DATA_DIR"

# When started as root, a mounted data volume belongs to root; let Apache's user write to it.
# Hosts that run the container as a non-root user skip this.
if [ "$(id -u)" = "0" ]; then
    chown -R www-data:www-data "$DATA_DIR"
fi

exec apache2-foreground
