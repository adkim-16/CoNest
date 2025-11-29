#!/bin/bash
# Script to generate PWA icons from existing home.png
# Requires ImageMagick: brew install imagemagick (macOS) or apt-get install imagemagick (Linux)

cd "$(dirname "$0")/src/static/img"

# Check if ImageMagick is installed
if ! command -v convert &> /dev/null; then
    echo "ImageMagick not found. Please install it first:"
    echo "  macOS: brew install imagemagick"
    echo "  Linux: sudo apt-get install imagemagick"
    echo ""
    echo "Or use an online tool to create:"
    echo "  - icon-192.png (192x192 pixels)"
    echo "  - icon-512.png (512x512 pixels)"
    exit 1
fi

# Check if home.png exists
if [ ! -f "home.png" ]; then
    echo "Error: home.png not found in $(pwd)"
    exit 1
fi

# Generate icons
echo "Generating PWA icons from home.png..."
convert home.png -resize 192x192 -background white -gravity center -extent 192x192 icon-192.png
convert home.png -resize 512x512 -background white -gravity center -extent 512x512 icon-512.png

echo "✅ Icons generated successfully!"
echo "  - icon-192.png (192x192)"
echo "  - icon-512.png (512x512)"

