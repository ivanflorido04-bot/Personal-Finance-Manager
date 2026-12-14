// Crea los archivos de configuración local (VS Code y hook de Git) si no existen.
// Se ejecuta automáticamente con `npm install` (script "prepare").
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'

const files = {
  '.husky/pre-commit': 'npx lint-staged\n',
  '.vscode/extensions.json': {
    recommendations: [
      'dbaeumer.vscode-eslint',
      'esbenp.prettier-vscode',
      'bradlc.vscode-tailwindcss',
      'vitest.explorer',
      'editorconfig.editorconfig',
    ],
  },
  '.vscode/settings.json': {
    'editor.formatOnSave': true,
    'editor.defaultFormatter': 'esbenp.prettier-vscode',
    'editor.codeActionsOnSave': { 'source.fixAll.eslint': 'explicit' },
    'typescript.tsdk': 'node_modules/typescript/lib',
    'typescript.preferences.importModuleSpecifier': 'non-relative',
    'files.associations': { '*.css': 'tailwindcss' },
    'tailwindCSS.classFunctions': ['cn', 'clsx'],
  },
}

for (const [path, content] of Object.entries(files)) {
  if (existsSync(path)) continue
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(
    path,
    typeof content === 'string' ? content : JSON.stringify(content, null, 2) + '\n',
  )
  console.log(`Creado ${path}`)
}

if (!existsSync('.git')) {
  console.log(
    'Aviso: no hay repositorio Git. Ejecuta `git init` y luego `npm run prepare` para activar el hook de commit.',
  )
}
