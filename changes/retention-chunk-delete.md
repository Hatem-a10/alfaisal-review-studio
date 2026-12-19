Fixed: backup cleanup deletes in chunks of 1000 files, because Cloudflare rejects larger deletes and the first production run only removed 160 of 4,163.
