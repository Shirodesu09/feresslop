import assert from 'node:assert/strict'
import {fanPath,solveArm,thumbAndFingers,fanDuration} from '../src/handKinematics.ts'

const distance=(x,y,z)=>Math.hypot(x,y,z)
let samples=0
for(let i=0;i<=120*fanDuration;i++){
 const t=i/120,p=fanPath(t)
 const {ex,ey,ez,wx,wy,wz}=solveArm(627,402,p.x,p.y,p.z,p.pole)
 assert.ok(Math.abs(distance(ex-627,ey-402,ez)-195)<1e-6)
 assert.ok(Math.abs(distance(wx-ex,wy-ey,wz-ez)-186)<1e-6)
 assert.ok(Math.hypot(wx-p.x,wy-p.y)<1e-6)
 if(p.open>0)assert.ok(p.held&&p.close===1,'Fan opens only under a closed grip')
 if(p.held)assert.equal(p.close,1,'No release in flight')
 for(const [finger,points] of thumbAndFingers(p.close,p.spread,.14,0,.15).entries()){
   for(let j=0;j<3;j++){
     const [x,y,z]=points[j],q=points[j+1]
     const length=finger===4?[30,24,20][j]:[35,22,17][j]*[1,1.07,.975,.806][finger]
     assert.ok(Math.abs(distance(q[0]-x,q[1]-y,q[2]-z)-length)<1e-6)
   }
 }
 samples++
}
for(const t of [2.69,6.88]){
 const p=fanPath(t)
 assert.equal(p.x,p.anchorX)
 assert.equal(p.y,p.anchorY)
 assert.equal(p.angle,p.anchorAngle)
 assert.equal(p.close,1)
 assert.equal(p.open,0)
}
console.log(samples,'samples with fixed limb and digit lengths. Grip before opening, fold before release, both contact points aligned.')
