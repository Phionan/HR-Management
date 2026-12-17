#!/bin/sh
set -e

# The data volume is mounted as root; let Apache's user write the database to it.
mkdir -p "$DATA_DIR"
chown -R www-data:www-data "$DATA_DIR"

exec apache2-foreground
