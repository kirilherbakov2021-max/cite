import {build} from 'esbuild';
await build({
  entryPoints:['effects.js','world.jsx'],outdir:'../assets/3d',
  external:['./world.js'],bundle:true,format:'esm',target:'es2020',jsx:'automatic',
  define:{'process.env.NODE_ENV':'"production"'},minify:true,legalComments:'eof'
});
await build({
  stdin:{contents:['style','motion','cinema','transitions','scenes'].map(n=>'@import "../'+n+'.css";').join('\n'),resolveDir:process.cwd(),loader:'css'},
  bundle:true,external:['assets/*','fonts/*','*.webp','*.woff2','*.jpg'],minify:true,outfile:'../page.css'
});
