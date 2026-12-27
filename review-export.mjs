
import fs from 'node:fs';
import prettier from 'prettier';
const echo=(name,b)=>{for(const line of b.toString('base64').match(/.{1,4000}/g))console.log("WILD_FILE_"+name+" "+line);console.log("WILD_END_"+name)};
for(const [i,f] of ["kit.ts","kit.css","encounters.ts","fieldArt.ts","campaign.ts","wildForms.ts","phase5.mjs","observations.ts","environment-audit.mjs","combat-views.mjs"].entries()){
const s=await prettier.format(fs.readFileSync(f,"utf8"),{filepath:f});
echo("f"+i,Buffer.from(s));
}
