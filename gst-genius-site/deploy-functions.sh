#!/bin/bash

echo "🚀 Deploying Firebase Functions..."
echo ""
echo "This will deploy the updated payment verification logic that:"
echo "  ✅ Automatically sets role to 'ca' when CA Plan is paid"
echo "  ✅ Generates invite code for CA accounts"
echo "  ✅ Removes wantsToBeCA flag after payment"
echo ""

cd "$(dirname "$0")"

firebase deploy --only functions

echo ""
echo "✅ Deployment complete!"
echo ""
echo "Next steps:"
echo "1. Visit /fix-ca-role to fix your current account"
echo "2. Your invite code will be generated"
echo "3. Refresh dashboard to see CA Dashboard"
