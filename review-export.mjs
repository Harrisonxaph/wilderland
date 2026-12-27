
import fs from 'node:fs';
import prettier from 'prettier';
const echo=(name,b)=>{for(const line of b.toString('base64').match(/.{1,4000}/g))console.log("WILD_FILE_"+name+" "+line);console.log("WILD_END_"+name)};
for(const [i,f] of ["bestiary.ts","equipment.ts","provisions.ts","backups.ts","professions.mjs","local-expedition.mjs","danger.ts","encounters.ts","main.ts","kit.css","kit.ts","fieldArt.ts","campaign.ts","phase2.mjs","ambience.ts","wildForms.ts","combat-views.mjs","phase5.mjs"].entries()){
const s=await prettier.format(fs.readFileSync(f,"utf8"),{filepath:f});
echo("f"+i,Buffer.from(s));
}
