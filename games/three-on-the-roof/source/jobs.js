/* ---- the five jobs. Cars run from the tail to the engine, one gap after each ---- */
const lineUp=l=>{let x=0;const cars=[],pins=[];for(const[k,L]of l){cars.push({k,x,L,z:k==='flat'||k==='gond'?LOW:HIGH,thin:k==='tank'});x+=L;pins.push(x);x++}return{cars,pins,end:x-1}};
const JOBS=[
 {name:'The Evening Mail',land:'dusk',goal:27,kind:'pin',turns:12,ask:'Ride forward and pull the pin at the front of the mail car',brief:'The mail goes over the Dry Fork at dusk. Cut the last car loose from the engine and the whole load is ours.',
  line:lineUp([['cab',5],['flat',6],['pass',7],['mail',6]]),crew:{bull:[3,1],gun:[1,2],rope:[1,0]},dir:0,
  foes:[['thug',7,1],['guard',11,1],['guard',15,0],['thug',17,2],['guard',22,1],['guard',25,2]],spawns:{3:['guard',18,0],4:['thug',14,1],6:['guard',22,2],7:['thug',26,1]},
  ev:{3:{k:'tunnel'},5:{k:'curve',s:1},7:{k:'tunnel'},9:{k:'curve',s:1},10:{k:'tunnel'}},things:[['chim',3,0],['crate',9,0],['crate',8,2],['barrel',10,2],['sky',16,1],['crate2',24,0]]},
 {name:'Payday at Long Pine',land:'pine',goal:5,kind:'bags',turns:14,ask:'Collect the three bags, then pull the pin at the caboose',brief:'Three bags of company pay are riding on the roofs. Fetch them, run back to the caboose and let the rest of the train go.',
  line:lineUp([['cab',5],['stock',6],['tank',5],['pass2',6]]),crew:{bull:[4,1],gun:[2,2],rope:[1,0]},dir:0,bags:[[10,0],[17,1],[22,2]],
  foes:[['guard',9,2],['thug',10,1],['hound',8,0],['guard',15,1],['guard',23,1],['hound',21,2]],spawns:{3:['guard',7,2],5:['thug',14,1],6:['hound',11,1]},
  ev:{2:{k:'arm',y:0},4:{k:'arm',y:2},5:{k:'curve',s:-1},7:{k:'arm',y:1},8:{k:'tunnel'},10:{k:'arm',y:0},12:{k:'curve',s:1}},things:[['chim',2,0],['crate',7,1],['sky',21,1],['barrel',24,0]]},
 {name:'A Friend in Irons',land:'night',goal:6,kind:'free',turns:11,ask:'Work back to the prison car, open the hatch, then pull the pin in front of it',brief:'Dutch Annie goes to the gallows in the morning. Drop in behind the engine, work your way back and bring the prison car home.',
  line:lineUp([['prison',6],['gond',5],['pass',7],['bank',5]]),crew:{bull:[23,1],gun:[25,2],rope:[25,0]},dir:2,cage:[2,1],
  foes:[['guard',21,0],['thug',18,2],['guard',16,0],['marks',13,1],['hound',10,2],['guard',8,0],['thug',4,1],['marks',1,0]],spawns:{3:['guard',17,2],5:['hound',9,1],6:['thug',5,2],8:['guard',0,2]},
  ev:{2:{k:'arm',y:2},3:{k:'tunnel'},5:{k:'curve',s:1},7:{k:'tunnel'},9:{k:'arm',y:1},10:{k:'curve',s:-1}},things:[['crate2',22,2],['sky',15,1],['lamp',19,0],['lamp',11,0],['crate',9,2],['lamp',5,0],['chim',0,1]]},
 {name:'The Gun Car',land:'snow',goal:19,kind:'ahead',turns:11,ask:'Get everyone past the gun, then pull the pin at the front of the gun car',brief:'The line has bought itself a machine gun. Get past it with everyone, and leave it standing in the snow.',
  line:lineUp([['cab',5],['flat',6],['gun',6],['armour',6]]),crew:{bull:[3,1],gun:[1,2],rope:[1,0],dutch:[0,1]},dir:0,
  foes:[['guard',7,0],['thug',10,1],['thug',14,1],['gat',18,1],['guard',16,2],['marks',22,1],['guard',21,0],['hound',20,2]],spawns:{3:['guard',9,2],4:['thug',21,1],6:['guard',23,2],7:['hound',22,0]},
  ev:{2:{k:'slide',a:0,b:4},4:{k:'slide',a:6,b:11},6:{k:'tunnel'},7:{k:'slide',a:13,b:18},9:{k:'slide',a:13,b:18}},things:[['chim',3,0],['crate',8,2],['crate',9,0],['sacks',15,0],['sacks',14,2],['sacks',17,2],['crate2',24,0]]},
 {name:"The Governor's Special",land:'storm',goal:29,kind:'brake',turns:11,ask:'Throw Inspector Ash off the train, then pull the brake behind the engine',brief:'Inspector Ash is dropping the cars behind you one by one, and the bridge ahead is down. Throw the inspector off and stop the train.',
  line:lineUp([['cab',4],['stock',5],['gond',5],['tank',4],['pres',7]]),crew:{bull:[2,1],gun:[1,2],rope:[1,0],dutch:[0,1]},dir:0,
  foes:[['thug',6,1],['guard',8,2],['hound',12,0],['guard',13,1],['thug',19,1],['guard',23,0],['guard',25,1],['ash',27,1]],spawns:{5:['thug',22,1],7:['guard',24,2]},
  ev:{2:{k:'drop',x:4},3:{k:'bolt',t:[[6,0],[7,2],[12,1],[13,2]]},4:{k:'drop',x:10},5:{k:'curve',s:-1},6:{k:'drop',x:16},7:{k:'bolt',t:[[22,1],[23,2],[24,0],[26,1]]},8:{k:'drop',x:21},9:{k:'curve',s:1},10:{k:'bolt',t:[[23,1],[25,0],[26,2],[27,1]]}},things:[['crate',7,0],['sacks',14,0],['sky',24,1],['chim',28,0]]}];
/* one thing kept from every haul */
const GIFTS=[{id:'far',who:'bull',nm:'Railman\u2019s boots',tx:'Bull shoves one tile farther'},{id:'two',who:'gun',nm:'Long cartridges',tx:'The shot goes through and hits a second person'},{id:'long',who:'rope',nm:'Forty feet of rope',tx:'Wren can rope someone three tiles farther away'},{id:'vest',who:'',nm:'Stove-plate vests',tx:'One more heart for everyone'},{id:'legs',who:'',nm:'Soft soles',tx:'Everyone moves one tile farther'},{id:'kick',who:'gun',nm:'Heavy barrel',tx:'The shot pushes two tiles'},{id:'blast',who:'dutch',nm:'Double sticks',tx:'Annie\u2019s blast throws people two tiles'}];
