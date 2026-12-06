# Returns off-site backup note

> Arabic owner options (no purchase): [`RETURNS-OFFSITE-BACKUP-OPTIONS-AR.md`](./RETURNS-OFFSITE-BACKUP-OPTIONS-AR.md)  
> Encrypt helper: `scripts/offsite-backup-encrypt.sh`

## On-server (do not delete)

- `/var/lib/rareoud/backups/rareoud-pre-returns-20261205T085125Z.dump`
- Size ~223K · taken 2026-12-05 08:51 UTC before returns migrate
- Outside the daily `backup-loop.sh` prune (`BACKUP_RETENTION_DAYS` default **7** for `daily-*` only)

## Off-site copy (required)

Copy **both**:

1. `rareoud-pre-returns-20261205T085125Z.dump`
2. Newest `rareoud-pre-release-*.dump` or newest `daily-*/db.dump`

Suggested local/off-server path (owner machine or separate storage):

`D:\RareOud-Offsite-Backups\returns\`

Commands (from admin laptop with the rareoud SSH key):

```powershell
New-Item -ItemType Directory -Force -Path "D:\RareOud-Offsite-Backups\returns" | Out-Null
scp -i $env:USERPROFILE\.ssh\id_ed25519_rareoud root@72.62.155.198:/var/lib/rareoud/backups/rareoud-pre-returns-20261205T085125Z.dump "D:\RareOud-Offsite-Backups\returns\"
# then copy the newest pre-release dump after listing:
# ssh ... "ls -lt /var/lib/rareoud/backups/rareoud-pre-release-*.dump | head"
```

Document the copy timestamp in this folder as `COPIED-AT.txt`.

## Rule

Never delete `rareoud-pre-returns-20261205T085125Z.dump` on the server until legal review of returns is closed and a newer verified restore drill exists.
