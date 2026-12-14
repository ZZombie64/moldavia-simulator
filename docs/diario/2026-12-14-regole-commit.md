# Controllo prima dei commit e diario dei lavori

- **Chi:** Phil, con Claude
- **Ramo:** `regole-commit`
- **Cosa cambia per chi gioca:** niente
- **Cosa cambia per chi sviluppa:** prima di ogni commit fatto da Claude parte `scripts/prima-del-commit.mjs`, che lo
  ferma se si è su `main`, se su `main` qualcuno ha cambiato gli stessi file o se manca la voce nel diario; avvisa se si
  toccano righe di altri o file su cui un altro ramo sta lavorando.
- **File toccati:** `scripts/prima-del-commit.mjs`, `.claude/settings.json`, `package.json`, `CLAUDE.md`,
  `docs/ARCHITETTURA.md`, `docs/diario/`
- **Lavoro di altri:** nessuno
- **Provato:** due finti colleghi in repo di prova; il blocco vero in Claude Code su Windows
- **Non provato:** Mac e Linux
