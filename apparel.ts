import * as T from "three";
import type {traveller} from "./traveller.ts";
import type {Survival,Slot} from "./provisions.ts";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
export function apparel(r:ReturnType<typeof traveller>,l:Survival){
 const cloth=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.76});
 type Band=[number,number,number,number,number,number,number,number];
 const layers:{slot:Slot,mesh:T.Mesh,key:string}[]=[];
 function layer(slot:Slot,key:string,parent:T.Object3D,...bands:Band[]){
 const geometry=mergeGeometries(bands.map(([x,y,z,t,b,h,d,tint])=>{
 const shape=new T.CylinderGeometry(t,b,h,10).scale(1,1,d).translate(x,y,z);
 const col=new T.Color(tint),rgb=[];
 for(let i=0;i<shape.attributes.position.count;i++)rgb.push(col.r,col.g,col.b);
 shape.setAttribute("color",new T.Float32BufferAttribute(rgb,3));return shape
 }));
 const mesh=new T.Mesh(geometry,cloth);mesh.castShadow=true;parent.add(mesh);layers.push({slot,key,mesh})
 }
 const gilt=0xd49a50,iron=0x435868,hide=0x764a2c;
 layer("head","helm",r.neck,[0,.29,0,.108,.226,.2,1.09,iron],[0,.2,0,.227,.234,.037,1.1,gilt],[0,.33,0,.13,.165,.12,1.18,iron]);
 layer("neck","charm",r.spine,[0,.13,.225,.052,.008,.14,.57,0xe4d7af]);
 for(const [id,col]of [["furCape",0xbba281],["mantle",0x4d6841],["shellCape",0x406f7d]] as const)
 layer("cloak",id,r.spine,[0,.22,-.09,.32,.419,.15,.61,col],[0,-.12,-.235,.32,.385,.61,.32,col],[0,-.42,-.24,.39,.39,.025,.32,gilt]);
 for(const j of r.limbs){
 for(const [id,col]of [["greaves",0xad743e],["wraps",0x536957]] as const)
 layer("legs",id,j.shin,[0,-.126,0,.124,.08,.25,1.09,col],[0,-.024,0,.125,.128,.041,1.1,id==="greaves"?gilt:hide]);
 for(const [id,col]of [["bracer",hide],["gauntlet",iron]] as const)
 layer("hands",id,j.elbow,[0,-.18,0,.113,.081,.19,1.05,col],[0,-.1,0,.116,.117,.03,1.05,gilt]);
 }
 let prior="";
 return ()=>{const sig=[l.gear.cloak,l.gear.head,l.gear.legs,l.gear.hands,l.gear.neck].join("/");
 if(prior!==sig){prior=sig;for(const {slot,key,mesh}of layers)mesh.visible=l.gear[slot]===key}}
}