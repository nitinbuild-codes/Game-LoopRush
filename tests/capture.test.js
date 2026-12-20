import test from 'node:test';
import assert from 'node:assert/strict';
import {createGrid,getCell,setCell,territoryPercent} from '../src/grid.js';
import {closeLoop} from '../src/capture.js';
function closedSquare(grid,id,left,top,right,bottom){
 const cells=[];
 for(let x=left;x<=right;x++){cells.push({x,y:top},{x,y:bottom});}
 for(let y=top+1;y<bottom;y++){cells.push({x:left,y},{x:right,y});}
 for(const c of cells)setCell(grid,c.x,c.y,{owner:-1,trail:id});
 return cells;
}
test('closed loop claims enclosed territory and preserves live trails',()=>{
 const g=createGrid(7,7),trail=closedSquare(g,0,1,1,5,5);
 setCell(g,3,3,{owner:-1,trail:1});
 closeLoop(g,0,trail);
 assert.equal(getCell(g,2,2).owner,0);
 assert.equal(getCell(g,3,3).trail,1);
 assert.ok(territoryPercent(g,0)>0);
});
test('edge touching loop still captures its enclosed cells',()=>{
 const g=createGrid(7,7),cells=[];
 for(let y=1;y<=5;y++)cells.push({x:0,y});
 for(let x=1;x<=5;x++)cells.push({x,y:5});
 for(let y=2;y<5;y++)cells.push({x:5,y});
 for(let x=4;x>=1;x--)cells.push({x,y:1});
 for(const c of cells)setCell(g,c.x,c.y,{owner:-1,trail:0});
 closeLoop(g,0,cells);
 assert.equal(getCell(g,2,3).owner,0);
 assert.equal(getCell(g,6,3).owner,-1);
});
