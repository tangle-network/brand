// pnpm looks:css path/to/sheet.json > look.css
import { readFile } from 'node:fs/promises'
import { compileSheet, sheetStyles } from '../src/design-sheet.mjs'
const sheet = compileSheet(JSON.parse(await readFile(process.argv[2], 'utf8')))
for (const warning of sheet.warnings) console.error(warning)
process.stdout.write(sheetStyles(sheet) + '\n')
