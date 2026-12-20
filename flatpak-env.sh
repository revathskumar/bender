#!/bin/bash

sdk_version=${1:-51}
exec flatpak run \
  --filesystem="$PWD" \
  --filesystem="xdg-config/bender:ro" \
  --env=PATH=/usr/lib/sdk/node26/bin:/usr/bin \
  --command=bash \
  --share=ipc \
  --socket=fallback-x11 \
  --socket=wayland \
  --device=dri \
  --socket=session-bus \
  org.gnome.Sdk//$sdk_version
