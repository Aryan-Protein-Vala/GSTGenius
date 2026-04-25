#!/bin/bash

echo "🧹 Clearing Next.js cache and rebuilding..."
echo ""

cd "$(dirname "$0")"

# Stop any running dev server (if applicable)
echo "Stopping any running dev servers..."
pkill -f "next dev" 2>/dev/null || true

# Remove .next directory
echo "Removing .next directory..."
rm -rf .next

# Clear node_modules/.cache if it exists
if [ -d "node_modules/.cache" ]; then
  echo "Clearing node_modules cache..."
  rm -rf node_modules/.cache
fi

echo ""
echo "✅ Cache cleared!"
echo ""
echo "Next steps:"
echo "1. Restart your dev server: npm run dev"
echo "2. Hard refresh your browser (Cmd+Shift+R on Mac, Ctrl+Shift+R on Windows)"
echo "3. Test the CA payment again"
