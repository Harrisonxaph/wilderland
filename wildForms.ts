import type { model } from "./fieldArt.ts";
import { beasts, type Species } from "./bestiary.ts";
import { risks } from "./danger.ts";
import type {Zone} from "./world.ts";
type Sculpt=ReturnType<typeof model>;
type V=[number,number,number];
const dark=0x29222a, ivory=0xffdfa5;
export function wildForm({shape,rod,tri,finish}:Sculpt,id:Species){
  const {form,fur,trim}=beasts[id];
  const hare=form==="hare", ram=form==="ram", boar=form==="boar", reptile=form==="drake", crab=form==="crab";
  const h=hare?.47:ram?.94:reptile?.58:crab?.46:.75;
  const r=hare?.23:crab?.72:ram||boar?.44:reptile?.34:.292;
  const len=hare?.51:crab?.68:reptile?.91:.78;
  const face=hare?.77:ram?1.27:reptile?.73:boar?.82:1.1;
  const a=hare?.43:reptile?.91:.77;
  const depth=crab?.34:boar||ram?.47:r*1.08;
  const stripe=id==="ember"?0x482130:reptile?0x15323d:dark;
  shape([[0,h,-len,r*.42,depth*.44],[0,h,-len*.58,r,depth],[0,h-.03,0,r*.88,depth*.85],[0,h,len*.52,r*1.04,depth],[0,h,len*.9,r*.54,depth*.56]],fur,10,"z");
  if(!crab){
    shape([[0,h-.14,len*.53,r*.85,r*.74],[0,h+.16,len*.57,r*.93,r*.73],[0,face+.05,a,r*.59,r*.51]],fur,8);
    const mouth=reptile?.55:boar?.43:ram?.34:.25;
    shape([[0,face,a-.2,r*.55,.16],[0,face,a,r*.86,hare?.18:.245],[0,face-.042,a+.17,r*.65,.16],[0,face-.1,a+mouth,r*.42,.089]],fur,8,"z");
    shape([[0,face-.15,a,r*.54,.11],[0,face-.18,a+mouth,r*.4,.037]],ivory,6,"z");
    rod([0,face-.09,a+mouth-.04],[0,face-.08,a+mouth+.033],boar?.126:.068,dark);
    if(reptile){
      shape([[0,.29,-2.12,.012,.012],[0,.22,-1.48,.088,.07],[0,.36,-.84,.205,.21],[0,h,-.4,.23,.24]],fur,7,"z");
    } else if(hare) rod([0,h,-.4],[0,h+.06,-.59],.128,ivory,.07);
    else{
      rod([0,h,-.61],[.1,h-.29,-.96],.08,fur,.071);
      rod([.1,h-.29,-.96],[.18,h-.21,-1.3],.087,trim,.025);
    }
  }
  for(const s of [-1,1]){
    if(crab){
      for(let j=0;j<4;j++){
        const z=-.52+j*.24, knee:V=[s*(.95+.08*Math.sin(j)),.53,z];
        rod([s*.42,h,z*.8],knee,.118,fur,.069);
        rod(knee,[s*1.17,.015,z*1.43],.09,trim,.012);
      }
      rod([s*.19,.58,.22],[s*.25,.83,.49],.063,fur);
      rod([s*.25,.83,.49],[s*.26,.85,.54],.091,dark);
      rod([s*.26,.86,.582],[s*.26,.86,.633],.035,ivory);
      rod([s*.36,.41,.28],[s*.81,.59,.87],.132,fur,.188);
      for(const side of [-1,1]){
        rod([s*.8,.59,.83],[s*.71,.59+side*.15,1.06],.154,trim,.11);
        rod([s*.71,.59+side*.15,1.06],[s*.55,.59+side*.065,1.33],.112,trim,.009);
      }
      for(let j=0;j<5;j++)rod([s*.5,h+.13,.45-j*.2],[s*.86,h+.27,.28-j*.2],.11,trim,.001,5);
      continue;
    }
    for(const k of [-1,1]){
      const z=k*len*.57,x=s*r*.63,knee=z-k*.134,w=hare&&k<0?.158:r*.4;
      shape([[x,.06,z,.06,.069],[x,.22,z-.067,.053,.065],[x*1.16,h*.51,knee,w*.69,w*.78],[x*1.1,h*.85,z,w,w*1.08],[x,h+.085,z,w*.76,w*.92]],fur,6);
      shape([[x,.013,z+.064,.079,.122],[x,.12,z,.064,.08]],stripe,6);
      rod([x,.17,z-.041],[x,.223,z-.064],.069,trim,.061);
    }
    const ex=r*.61;
    rod([s*ex,face+.056,a+.108],[s*(ex+.054),face+.046,a+.146],.065,dark,.053);
    rod([s*(ex+.046),face+.059,a+.154],[s*(ex+.072),face+.059,a+.174],.032,hare?ivory:0xffc154,.023);
    rod([s*ex*.64,face+.19,a+.02],[s*ex*1.39,face+.09,a+.16],.059,trim,.019);
    if(ram){
      let prev:V=[s*.16,face+.16,a];
      for(let j=0;j<=9;j++){
        const t=j*.57;
        const end:V=[s*(.34+j*.021),face+.11+Math.cos(t)*(.36-j*.016),a-.05-Math.sin(t)*(.36-j*.016)];
        rod(prev,end,.138-j*.012,j%3===0?trim:ivory,.126-j*.012);
        prev=end;
      }
      for(let j=0;j<3;j++)rod([s*(.15+j*.06),h+.21,.56-j*.2],[s*(.54+j*.057),h+.69-j*.094,.33-j*.24],.137,trim,.012,5);
    } else if(boar) {
      rod([s*.13,.6,1.01],[s*.325,.7,1.24],.084,ivory,.052);
      rod([s*.325,.7,1.24],[s*.32,.98,1.26],.054,ivory,.008);
      for(let j=0;j<6;j++)rod([s*.12,1,.48-j*.18],[s*.24,1.39-.036*j,.27-j*.2],.124,trim,.007,5);
    } else if(reptile) {
      for(let j=0;j<5;j++)rod([s*.16,face+.08,a],[s*(.34+.056*j),face+.52-.12*j,a-.3],.088,trim,.004,5);
      for(let j=0;j<8;j++){
        const z=.67-j*.23,t=.25+.21*Math.sin(j*.39),b=h+.22-Math.max(0,j-4)*.116;
        tri([0,b,z+.14],[s*.08,b+t,z-.2],[0,b,z-.18],trim);
        rod([0,b,z+.14],[s*.08,b+t,z-.2],.043,fur,.008,4);
      }
    } else {
      const end:V=[s*(hare?.25:.31),face+(hare?.73:.51),a-(hare?.22:.12)];
      rod([s*.094,face+.085,a],[s*.188,face+.35,a-.063],.1,fur,.077);
      rod([s*.188,face+.35,a-.063],end,.083,hare?fur:dark,.015);
      tri([s*.12,face+.18,a+.061],end,[s*.244,face+.26,a+.038],trim);
      if(!hare) for(let j=0;j<3;j++){
        rod([s*.142,face-.035,a+.12],[s*(.39+.03*j),face-.19-j*.082,a-.02],.122,trim,.009);
        rod([s*.13,face-.146,a+.218],[s*.114,face-.33,a+.224],.047,ivory,.008);
      }
    }
    for(let j=0;j<6;j++){
      const z=-len*.45+j*len*.16;
      const edge:V=[s*r*(.93+.14*Math.abs(z/len)),h+.036,z];
      tri([s*r*.52,h+depth*.82,z-.092],edge,[s*r*.56,h+depth*.89,z+.055],j%2?trim:stripe);
    }
  }
  return finish();
}

export function terrainRisk({rod,tri,shape,finish}:Sculpt,region:Zone){
  const tone=risks[region].tone;
  for(let j=0;j<27;j++){
    const t=j*2.4,r=.26+Math.sqrt(j/27)*1.1,x=r*Math.sin(t),z=r*Math.cos(t);
    const y=.25+.17*Math.sin(j*.76)**2;
    if(region==="Woodland"){
      rod([x,-.18,z],[x,y,z],.043,0xd7b696);
      shape([[x,y-.09,z,.18,.18],[x,y,z,.17,.17],[x,y+.108,z,.061,.061]],j%3?tone:0x92292a,6);
    }else if(region==="Marshlands"){
      rod([x,-.18,z],[x+.07,y+.28,z],.024,0x717238);
      rod([x+.05,y+.126,z],[x+.1,y+.34,z],.061,tone,.026);
    }else{
      rod([x,-.16,z],[x*1.12,y,z*1.1],region==="Mountains"?.157:.079,region==="Meadows"?0x49331d:0x45415b,.02,5);
      rod([x*1.1,y*.72,z*1.07],[x*1.18,y+.123,z*1.16],.048,tone,.003,5);
      if(region==="Meadows")tri([x,0,z],[x+.18,.26,z-.1],[x,y,z],0x718340);
    }
  }
  return finish();
}
