/** Integer-grid BFS for a small settlement, with 4-way movement and no diagonal corner cutting. */
export function findPath(start,end,blocked,{min=-62,max=62}={}){
 const width=max-min+1;
 const index=(x,z)=>(z-min)*width+x-min;
 const coords=i=>({x:i%width+min,z:Math.floor(i/width)+min});
 const inside=(x,z)=>x>=min&&x<=max&&z>=min&&z<=max;
 const from={x:Math.round(start.x),z:Math.round(start.z)};
 const to={x:Math.round(end.x),z:Math.round(end.z)};
 if(!inside(from.x,from.z)||!inside(to.x,to.z)||blocked(to.x,to.z))return [];
 const initial=index(from.x,from.z),goal=index(to.x,to.z);
 const came=new Int32Array(width*width).fill(-1),queue=[initial];
 came[initial]=initial;
 for(let head=0;head<queue.length;head++){
  const current=queue[head];
  if(current===goal){
   const path=[];let i=goal;
   while(i!==initial){path.push(coords(i));i=came[i];}
   return path.reverse();
  }
  const p=coords(current);
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const x=p.x+dx,z=p.z+dz;
   if(!inside(x,z)||blocked(x,z)||blocked(p.x+dx*.5,p.z+dz*.5))continue;
   const next=index(x,z);
   if(came[next]!==-1)continue;
   came[next]=current;queue.push(next);
  }
 }
 return [];
}
