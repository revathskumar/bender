#!/bin/bash

sdk_version=${1:-49}
exec flatpak run \
  --filesystem="$PWD" \
  --filesystem="xdg-config/bender:ro" \
  --env=PATH=/usr/lib/sdk/node24/bin:/usr/bin \
  --command=bash \
  --share=ipc \
  --socket=fallback-x11 \
  --socket=wayland \
  --device=dri \
  --socket=session-bus \
  org.gnome.Sdk//$sdk_version
