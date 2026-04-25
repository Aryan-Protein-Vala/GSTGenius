#!/bin/bash

# Refactor all view files from JSX to TSX with Next.js imports

cd "/Users/aryansharma/Desktop/GST Extension/gst-genius-site"

# Process each .jsx file in components/app/views
for file in components/app/views/*.jsx; do
  if [ -f "$file" ]; then
    filename=$(basename "$file" .jsx)
    echo "Processing $filename..."
    
    # Create .tsx version
    tsx_file="${file%.jsx}.tsx"
    
    # Add 'use client' and fix imports
    {
      echo "'use client';"
      echo ""
      
      # Read original file and fix imports
      sed -E \
        -e "s|from ['\"]\.\.\/firebaseConfig['\"]|from '@/lib/firebaseConfig'|g" \
        -e "s|from ['\"]\.\.\/components\/ui\/([^'\"]+)['\"]|from '@/components/ui/\L\1'|g" \
        -e "s|from ['\"]\.\.\/components\/([^'\"]+)['\"]|from '@/components/\L\1'|g" \
        -e "s|from ['\"]\.\.\/utils\/([^'\"]+)['\"]|from '@/lib/utils/\1'|g" \
        "$file"
    } > "$tsx_file"
    
    echo "✅ Created $tsx_file"
  fi
done

# Process util files
for file in lib/utils/*.js; do
  if [ -f "$file" ]; then
    filename=$(basename "$file" .js)
    echo "Processing util: $filename..."
    
    ts_file="${file%.js}.ts"
    
    # Fix imports in utils
    sed -E \
      -e "s|from ['\"]\.\.\/firebaseConfig['\"]|from '@/lib/firebaseConfig'|g" \
      "$file" > "$ts_file"
    
    echo "✅ Created $ts_file"
  fi
done

echo ""
echo "🎉 Refactoring complete!"
echo "Next: Manually apply landing page styling to key components"
