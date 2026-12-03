// Original single-headed interpretation of the tapered Rutgers campus lantern
// in the reviewed Old Queens banner photograph. Placement is not surveyed.
import * as THREE from 'three';

export function addCampusLamp({box,add},{x,z,rotation=0}){
 const metal='@campusMetal',glass='#b9c2b6';
 const place=(g,mat)=>{g.rotateY(rotation);g.translate(x,0,z);add(g,mat);};
 const cylinder=(rt,rb,h,y,mat=metal,n=12)=>{const g=new THREE.CylinderGeometry(rt,rb,h,n);g.translate(0,y,0);place(g,mat);};
 // A turned pedestal and gently tapered shaft remain slender at walking scale.
 const profile=[[.2,0],[.2,.1],[.17,.14],[.17,.29],[.14,.36],[.12,.48],[.105,.53],[.09,.64],[.075,4.4],[.115,4.43],[.115,4.54]];
 place(new THREE.LatheGeometry(profile.map(q=>new THREE.Vector2(...q)),16),metal);
 for(const [y,r,h]of [[.14,.19,.045],[.48,.14,.06],[4.36,.11,.08]])cylinder(r,r,h,y);
 // Square frusta are authored as actual sloping surfaces, including UVs.
 function frustum(bottom,top,y0,y1,mat){
  const vertices=[[-bottom,y0,-bottom],[bottom,y0,-bottom],[bottom,y0,bottom],[-bottom,y0,bottom],[-top,y1,-top],[top,y1,-top],[top,y1,top],[-top,y1,top]],positions=[],uv=[];
  for(const[a,b,c,d]of[[0,4,5,1],[1,5,6,2],[2,6,7,3],[3,7,4,0]])for(const[i,u,v]of[[a,0,0],[b,0,1],[c,1,1],[a,0,0],[c,1,1],[d,1,0]]){positions.push(...vertices[i]);uv.push(u,v);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();place(g,mat);
 }
 frustum(.08,.22,4.53,4.76,metal);
 frustum(.21,.29,4.76,5.43,glass);
 // Four angled corner mullions make the glass enclosure read as a lantern.
 for(const sx of[-1,1])for(const sz of[-1,1]){
  const a=new THREE.Vector3(sx*.215,4.74,sz*.215),b=new THREE.Vector3(sx*.298,5.45,sz*.298),delta=b.clone().sub(a),g=new THREE.CylinderGeometry(.025,.025,delta.length(),6);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize()));g.translate(...a.add(b).multiplyScalar(.5).toArray());place(g,metal);
 }
 for(const[y,w,h]of[[4.76,.47,.055],[5.43,.64,.075],[5.49,.66,.05]])box(x,y,z,w,h,w,metal,rotation);
 frustum(.33,.13,5.51,5.7,metal);
 cylinder(.13,.13,.055,5.72,metal,12);
 cylinder(.035,.075,.1,5.79,metal,10);
 const finial=new THREE.SphereGeometry(.055,10,6);finial.translate(0,5.845,0);place(finial,metal);
 // Height <=5.9m, maximum diagonal width <.94m; callers own trunk collision.
}
