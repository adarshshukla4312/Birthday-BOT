$env:NVIDIA_NIM_API_KEY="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"
$env:VAPID_PUBLIC_KEY="BBsadUvnePk_reQEys0CZuWK7vQuG-z2bXjM-PrEaqNcHt2xFyGrGk23zEbQYfAxB_BZveep1-eUXYY1vM9cYxE"
$env:VAPID_PRIVATE_KEY="o6UG-0YtQ1Vfc13i2DvoCfn0--8q8R8HeHAXRPMFtOo"
$env:VAPID_SUBJECT="mailto:admin@example.com"

Write-Output $env:NVIDIA_NIM_API_KEY | npx wrangler secret put NVIDIA_NIM_API_KEY
Write-Output $env:VAPID_PUBLIC_KEY | npx wrangler secret put VAPID_PUBLIC_KEY
Write-Output $env:VAPID_PRIVATE_KEY | npx wrangler secret put VAPID_PRIVATE_KEY
Write-Output $env:VAPID_SUBJECT | npx wrangler secret put VAPID_SUBJECT
