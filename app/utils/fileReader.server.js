import fs from 'fs/promises';
import path from 'path';

const LIBRARY_PATH = path.join(process.cwd(), 'extensions', 'section-library');

export async function readSectionFiles(blockHandle) {
  const files = { liquid: '', css: '', js: '' };
  
  try {
    const liquidPath = path.join(LIBRARY_PATH, 'blocks', `${blockHandle}.liquid`);
    try { files.liquid = await fs.readFile(liquidPath, 'utf-8'); } catch (e) {}
    
    const cssPath = path.join(LIBRARY_PATH, 'assets', `${blockHandle}.css`);
    try { files.css = await fs.readFile(cssPath, 'utf-8'); } catch (e) {}
    
    const jsPath = path.join(LIBRARY_PATH, 'assets', `${blockHandle}.js`);
    try { files.js = await fs.readFile(jsPath, 'utf-8'); } catch (e) {}
    
    return files;
  } catch (error) {
    console.error('Error reading section files:', error);
    throw error;
  }
}
