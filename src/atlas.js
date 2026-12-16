import {build} from './kinetics.js';
export const regions=['The Fractured Archive','The Choir Below','The Celestial Engine','The Horizon Garden','The Eclipse Tower'];
const S=(x,z,y=0)=>['start',x,z,y], G=(x,z,y=0)=>['goal',x,z,y],F=(x,z,y=0)=>['echo',x,z,y];
const R=(z,q)=>['slide',-2,z,0,q,0,4],L=(x,z,q,k='lift')=>[k,x,z,0,q,0,3];
const O=(r,q,lo,hi,div=8)=>['orbit',0,0,0,q,lo,hi,{r,div}];
const V=(x,z,q,ports=[0,1,2],y=0)=>['leaf',x,z,y,q,0,3,{ports,cycle:4}];
const pair=(...a)=>Object.fromEntries(a.flatMap((v,i)=>v?[[i+1,[[Math.abs(v),Math.sign(v)]]]]:[]));
const W=(x,z,y,q)=>['wheel',x,z,y,q,0,3,{cycle:x===0?4:0}];
const bend=[0,1];
export const levels=[
 build(0,'The Loose Page','A library built to follow the sun.','Step onto I. Slide the room until a new page unfolds.',
 [S(0,2),R(1,2),R(0,4),G(0,-1),F(-2,-1)],{}, {day:.03,record:'They recorded a shadow before they saw its star.'}),
 build(0,'The Binding','Every shelf has a distant twin.','The other gold rim moves with you. A pair must stop if either shelf reaches the end.',
 [S(-1,2),R(1,1),R(0,4),R(-1,3),G(1,-2)],pair(-3,-3,2),{day:.095}),
 build(0,'Palimpsest','One room can tow the next.','Move a pair together. You may have to ride past the first crossing.',
 [S(0,3),R(2,2),R(1,2),R(0,3),R(-1,4),G(-1,-2),F(2,-2)],pair(2,3,-1,-2),{day:.16,record:'In the margin, a child drew the sun with a door.'}),
 build(1,'The High Choir','The bells rise in pairs.','Lower or raise your floor. Side doors open only at matching heights.',
 [S(-1,1),L(0,1,0),L(0,0,2),L(1,0,0,'screw'),G(1,-1,3)],pair(-2,1,1),{day:.2}),
 build(1,'A Second Floor','The ceiling has a horizon of its own.','Walk back across a level you have already raised. Compare the notches beside the lifts.',
 [S(-1,2),L(-1,1,0),L(0,1,1),L(-1,0,0,'screw'),L(0,0,1),G(0,-1,2),F(-2,0,3)],pair(2,-3,-2,-1),{day:.46,invert:true,record:'The choir sang down into the sky. No echo ever came back.'}),
 build(1,'The Unstruck Bell','The whole nave is a counterweight.','Revisit the same column twice. The high exit is at the fourth notch.',
 [S(-1,2),L(-1,1,0),L(0,1,1),L(1,1,3,'screw'),L(0,0,0),L(1,0,2,'screw'),G(1,-1,3)],pair(-5,-3,0,1,2),{day:.59,invert:true}),
 build(1,'The Rose Carillon','The windows were made for walking.','Each quarter turn carries your floor to another point on a rose window. Change wheels at matching heights and sides.',
 [S(0,3),W(0,2,2,0),W(1,1,4,1),W(1,0,4,1),W(2,-1,2,2),W(1,-2,4,2),G(2,-3,4)],pair(2,5,-4,0,3),{day:.71,invert:true,rose:true}),
 build(2,'A Planet under Foot','The brass meridian is a road.','Ride the outer moon to a crossing. Match the radial lines of adjacent orbits.',
 [S(0,3.5),O(2.5,0,0,2),O(1.5,2,0,5),O(2.5,3,3,5),G(0,-3.5),F(3.5,0)],pair(3,0,2),{day:.52,record:'There were once two suns. One followed the others home.'}),
 build(2,'Parallax','The inner orbit can pull two moons apart.','Enter the innermost orbit and let the outer tracks travel without you.',
 [S(0,4.5),O(3.5,0,0,3),O(2.5,0,0,5),O(1.5,2,1,6),O(3.5,6,4,6),G(0,-4.5)],pair(2,4,2,3),{day:.68}),
 build(2,'The Thirteenth Hour','An empty hour on the dial.','Two interrupted tracks share one intact inner orbit. Use the inner moon to cross the gap.',
 [S(0,4.5),O(3.5,0,0,3,12),O(2.5,2,1,3,12),O(1.5,2,2,7,12),O(2.5,6,4,7,12),O(3.5,5,5,7,12),G(0,-4.5)],pair(-2,4,0,-1,-4),{day:.84}),
 build(3,'The Dry River','A path can carry water as well as footsteps.','Turn the canals from inside. The spring must be connected to the tree when you arrive.',
 [S(0,2),V(0,1,1),V(1,1,0,bend),V(1,0,1,bend),V(0,0,3),G(0,-1),F(2,1)],pair(-2,0,2,2),{day:.38,water:true,record:'A seed was sealed into every star chart.'}),
 build(3,'The Rain Stair','Leave the river whole behind you.','Keep a continuous blue stream from the near bank to the far tree. Use the far petals to move the near ones.',
 [S(-1,2),V(-1,1,2,bend),V(0,1,0),V(-1,0,2),V(0,0,2,bend),V(1,0,3,bend),G(1,-1)],pair(-5,3,2,-2),{day:.2,water:true}),
 build(4,'The West Wind','The library turns inside the garden.','Carry a chamber across the canal. The tower needs a traveler, so the water may break behind you.',
 [S(-1,2),['slide',-1,1,0,0,0,2],V(-1,0,2),V(0,0,1),V(1,0,0),['slide',-1,-1,0,1,0,2],G(1,-2),F(2,0)],pair(5,0,0,-1,-1),{day:.63,record:'The last keeper called the constellations a map of the missing.'}),
 build(4,'The Weaver','The last window draws the canal across the sky.','The first wheel brings a floor to either side of the track. The next wheel is its counterweight. Observe both before boarding the library.',
 [S(0,3),W(0,2,2,0),['slide',-1,1,2,0,0,3],W(2,0,2,0),W(1,-1,4,1),V(1,-2,3,undefined,2),G(1,-3,2)],pair(3,-5,-1,3,-4),{day:.78,rose:true}),
 build(4,'The House of Dawn','The sun is waiting for a way home.','Carry the moon to the rising tower. Its crown holds a sliding gallery and two hinged petals.',
 [S(0,3.3),O(2.3,0,0,2,6),O(1.3,1,1,5,6),L(0,-2.3,3,'screw'),['slide',-1,-3.3,3,3,0,3],V(-1,-4.3,2,bend,3),V(0,-4.3,0,bend,3),G(0,-5.3,3)],{1:[[3,-1]],2:[[4,-1],[3,-1]],3:[[6,1]],4:[[3,1]],5:[[6,1]]},{day:.91,final:true})
];
