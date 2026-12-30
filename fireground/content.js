/* All training content lives here so it can be updated without touching the app code. */
const ACT_URL='https://www.legislation.qld.gov.au/view/whole/html/inforce/current/act-1990-010';
const ACT_PDF='https://legislation.qld.gov.au/view/pdf/current/act-1990-010';
const VFM='https://www.mrfb.org.au/wp-content/uploads/2017/10/vfm170_pg.pdf';
const QFDLEG='https://www.fire.qld.gov.au/qfdlegislation';

/* g = growth, ff = first floor count allowed */
const TYPES=[
 {id:'house',name:'House',min:1,max:3,def:1,g:1.25,occ:'Detached house, families living in',con:'Timber frame, lightweight roof trusses',fire:'kitchen',people:[1,2],sys:[]},
 {id:'units',name:'Unit block',min:2,max:8,def:3,g:1.05,occ:'Residential units',con:'Brick and concrete, open stair',fire:'a unit lounge room',people:[1,3],sys:['FIP','Hydrants']},
 {id:'hrres',name:'High-rise residential',min:9,max:60,def:18,g:.85,occ:'Residential apartments',con:'Concrete frame, two fire-isolated stairs',fire:'an apartment',people:[1,3],sys:['FIP','Hydrants','Booster','Lifts','Stair pressurisation']},
 {id:'hroff',name:'High-rise office',min:9,max:60,def:24,g:.9,occ:'Offices',con:'Concrete frame, curtain wall',fire:'an open-plan office',people:[0,2],sys:['FIP','Hydrants','Booster','Sprinklers','Lifts','Stair pressurisation']},
 {id:'hotel',name:'Hotel or budget accommodation',min:2,max:30,def:4,g:1,occ:'Sleeping risk, guests unfamiliar with exits',con:'Concrete and masonry, central corridor',fire:'a guest room',people:[1,3],sys:['FIP','Hydrants']},
 {id:'shop',name:'Shops with units above',min:2,max:4,def:2,g:1.2,occ:'Shops at ground, people living above',con:'Older masonry, timber floors, shared roof space',fire:'a shop storeroom',people:[1,2],sys:[],low:true},
 {id:'factory',name:'Factory or warehouse',min:1,max:3,def:1,g:1.35,occ:'Industrial, high rack storage',con:'Steel portal frame, metal deck roof, tilt-up panels',fire:'the storage racks',people:[0,1],sys:['Hydrants'],low:true},
 {id:'school',name:'School',min:1,max:4,def:2,g:1.1,occ:'Classrooms, staff on site',con:'Brick with timber roof, common ceiling void',fire:'a classroom',people:[0,1],sys:['FIP','Hydrants']},
 {id:'care',name:'Aged care or hospital',min:1,max:12,def:2,g:.9,occ:'People who need help to move',con:'Masonry, fire-rated compartments',fire:'a resident room',people:[1,3],sys:['FIP','Hydrants','Sprinklers']},
 {id:'carpark',name:'Basement car park',min:3,max:40,def:8,g:1.05,occ:'Mixed use tower over a basement car park',con:'Concrete, one ramp, limited ventilation',fire:'several parked cars, one electric',people:[0,2],sys:['FIP','Hydrants','Booster','Lifts'],base:2},
 {id:'build',name:'Building under construction',min:2,max:30,def:6,g:1.3,occ:'Construction site, workers on site',con:'Formwork and scaffold, services incomplete',fire:'stored formwork and insulation',people:[0,2],sys:[]}
];

const EXTRA={control:'Control vehicle',senior:'Command officer',senior2:'Second command officer',senior3:'Third command officer',senior4:'Fourth command officer',rescue:'Rescue appliance',aerial:'Aerial appliance',bahaz:'BA/Hazmat unit',sci:'Scientific officer'};
const AGENCY={qas:'Ambulance (QAS)',qps:'Police (QPS)',power:'Electricity distributor',gas:'Gas supplier',fiu:'Fire investigation',council:'Council or structural engineer'};

const TASKS=[
 {id:'attack',n:'Fire attack',ba:1,who:'ba',dur:99,fl:1,d:'Hoseline to the fire floor'},
 {id:'search',n:'Primary search and rescue',ba:1,who:'ba',dur:5,fl:1,d:'Search one floor'},
 {id:'search2',n:'Secondary search',ba:1,who:'ba',dur:6,fl:1,d:'Thorough check once fire is controlled'},
 {id:'evac',n:'Clear floors above',ba:1,who:'ba',dur:7,fl:1,d:'Move people out or protect in place'},
 {id:'standby',n:'BA safety team (BAST)',ba:1,who:'any',dur:0,d:'Dedicated, rigged and not committed'},
 {id:'init',n:'BA entry and initial BAST',who:'out',dur:0,d:'OIC and pump operator, until more crews arrive. One board, 4 wearers'},
 {id:'vent',n:'Ventilation',ba:1,who:'ba',dur:4,fl:1,d:'Coordinated with the attack crew'},
 {id:'baeco',n:'BA entry officer (BAEO)',who:'out',dur:0,d:'Dedicated. Up to three boards, 12 wearers'},
 {id:'hydrant',n:'Water supply from hydrant',who:'out',dur:3,d:'Secure continuous supply'},
 {id:'boost',n:'Boost building hydrants',who:'out',dur:4,d:'Needed for lines on level 3 and above'},
 {id:'panel',n:'Fire panel and building information',who:'out',dur:2,d:'Read the panel, talk to wardens'},
 {id:'power',n:'Isolate power',who:'out',dur:3,d:'Main supply, then solar, UPS and generators'},
 {id:'gas',n:'Isolate gas',who:'out',dur:2,d:'Meter, bottles or building valve'},
 {id:'decon',n:'Decontamination area',who:'out',dur:0,d:'Marked, with water, before BA teams come out'},
 {id:'staging',n:'Staging area',who:'out',dur:0,d:'Hold arriving crews ready'},
 {id:'hr2',n:'Forward point two floors below',who:'out',dur:0,hr:1,d:'BA entry, spare equipment and BAST base'},
 {id:'lift',n:'Lift operator',who:'out',dur:0,hr:1,d:'Stays in the lift with BA, radio and tools'},
 {id:'casualty',n:'Casualty care point',who:'out',dur:0,d:'Until QAS takes over'},
 {id:'expo',n:'Protect exposures',who:'any',dur:0,d:'Cover lines to neighbours and floors'},
 {id:'external',n:'External water stream',who:'any',dur:99,fl:1,d:'Defensive attack from outside'}
];

/* What the call is for. say = turnout wording, more = further information, sz = fire size on arrival, ground = always at ground level, where = seat of the fire */
const FURTHER=90;
const CALLS=[
 {id:'struct',name:'Structure fire',say:'Structure fire',more:'Caller can see smoke and fire at the building.',sz:38},
 {id:'afa',name:'Automatic fire alarm',say:'Automatic fire alarm',more:'A second detector has now activated. No calls from people at the building.',sz:16},
 {id:'smoke',name:'Reports of smoke issuing',say:'Reports of smoke issuing from a building',more:'Caller can see smoke coming from the building. No flames seen, and the source is not known.',sz:24},
 {id:'carin',name:'Car into a building, on fire',say:'Car into a building, car on fire',more:'Caller says a car has hit the building and is on fire. Flames are reaching the building.',sz:46,ground:1,where:'the car inside the front wall'},
 {id:'bin',name:'Bin on fire next to a building',say:'Bin on fire next to a building',more:'Caller says a large bin is on fire against the wall. Flames are close to the eaves and a window.',sz:46,ground:1,where:'the bin outside, now into the wall'},
 {id:'scoot',name:'E-scooter on fire in a building',say:'E-scooter on fire in a building',more:'Caller says an e-scooter was on charge and is now on fire inside. There is thick smoke and popping sounds.',sz:38,where:'an e-scooter on charge'},
 {id:'other',name:'Something else',say:'Incident',more:'The caller has not given any more detail.',sz:34}
];

/* Injects: b = index of the best option */
const INJECTS=[
 {id:'keys',at:5,when:c=>c.mgmt==='no'&&c.sec==='no',who:'Pump operator',t:'Part of the building is locked. There is no management or security here to let you in.',o:['Wait outside until someone with keys turns up','Ask Firecom to contact a keyholder, look for keys or a key box, and force entry if there are signs of fire or people inside','Force every door in the building'],b:1,w:'Get the keyholder coming, but do not let a locked door hold up a rescue or a fire. Only cause the damage you need to.'},
 {id:'reset',at:4,call:'afa',when:c=>!(c.mgmt==='no'&&c.sec==='no'),who:'Site staff',t:'A staff member wants to silence the alarm and reset the panel. They say it goes off all the time.',o:['Let them reset it and see if it comes back','Leave the panel as it is until a crew has checked the area that activated','Send the other pumps home'],b:1,w:'Resetting wipes the best information you have. Check the area that activated first, and treat it as a fire until you know.'},
 {id:'source',at:4,call:'smoke',who:'Interior crew',t:'Light smoke on more than one floor and the crew cannot find where it is coming from.',o:['Open every window and wait','Tell crews to take off BA because it is only light smoke','Keep BA on with a line ready, and check floor by floor with a thermal imaging camera'],b:2,w:'Smoke with no clear source can be a hidden fire in a void, duct or shaft. Search in order and stay protected.'},
 {id:'prop',at:4,call:'carin',who:'Pump operator',t:'The car has pushed in part of the front wall and the floor above is sagging over it.',crit:1,o:['Pull the car out with a winch straight away','Keep people clear of that area, set a collapse zone and ask for a structural engineer','Send a crew under the damage to check the car'],b:1,w:'The car may be holding the building up. Set the zone, fight the fire from a safe position, and get advice before anything is moved.'},
 {id:'eaves',at:4,call:'bin',who:'Crew outside',t:'The bin is knocked down, but smoke is now coming from the eaves above it.',o:['Treat it as a fire in the building, and send a BA crew to check the wall, ceiling and roof space','Keep wetting the bin until the smoke stops','Send the stop message'],b:0,w:'An outside fire can get into a wall or roof space unseen. Check inside and above before you call it out.'},
 {id:'batt',at:4,call:'scoot',who:'Interior crew',t:'The scooter battery is hissing, jetting flame and giving off thick white vapour.',crit:1,o:['Carry the scooter out through the building','Treat it as a normal contents fire once the flames drop','Stay in BA, keep water on it, ventilate, and watch for it to re-ignite'],b:2,w:'The vapour is toxic and can ignite. Lithium batteries can re-ignite after the flames are out, so keep cooling and keep watching.'},
 {id:'mum',at:3,who:'Occupant',t:'A resident runs to you and says someone is still inside on the fire floor.',o:['Ask who, where and when last seen, then task a search and tell Firecom','Tell them to wait for police','Send your crew in without telling the BAEO'],b:0,w:'Specific information shapes the search. Firecom needs to know that people are reported missing.'},
 {id:'warden',at:4,sys:'FIP',who:'Chief warden',t:'The warden says a second detector has activated on the floor above.',o:['Ignore it, detectors above always go off','Treat it as possible spread, get a crew to check and update the plan','Order every crew to that floor'],b:1,w:'A second activation may be smoke travel or fire spread. One crew confirms it without stripping the attack.'},
 {id:'lift',at:6,sys:'Lifts',who:'Fire panel crew',t:'The panel shows one lift stopped between floors.',o:['Assume it is empty','Force the doors with the attack crew','Treat as possibly occupied, make contact by intercom and assign a crew'],b:2,w:'Treat a stopped lift as occupied until you know otherwise, and keep the attack crew on the fire.'},
 {id:'water',at:7,who:'Pump operator',t:'Pressure is dropping on the hydrant supply.',o:['Tell interior crews, secure a second supply and withdraw them if water is lost','Tell no one until it fails','Turn the lines off and wait'],b:0,w:'Crews inside rely on that water. They need to know early enough to leave.'},
 {id:'red',at:9,who:'Interior crew',t:'“Mayday, Mayday, Mayday. BA team 1, fire floor. One firefighter trapped, low on air.”',crit:1,o:['Some Mayday actions were missed or unsafe','A full Mayday response'],b:1,w:'Acknowledge, clear the air, account for everyone, send the BAST through the BAEO, tell Firecom, get QAS and more crews, and keep the fire contained. Then close the Mayday properly.'},
 {id:'press',at:11,who:'Police',t:'Media and onlookers are moving inside the hose lines.',o:['Leave it, the fire is the priority','Give the media a detailed interview now','Ask police to set a wider cordon and nominate a media point'],b:2,w:'Police can hold the cordon. Section 149I also lets an authorised fire officer keep people out of an area around the danger.'},
 {id:'cyl',at:8,not:['hroff','hrres'],who:'Crew outside',t:'There are gas cylinders close to the fire.',o:['Set an exclusion zone, cool from a protected position and tell all crews','Have a firefighter carry them out','Note it for later'],b:0,w:'Heated cylinders can fail without warning. Distance, cooling and telling everyone come first.'},
 {id:'crack',at:13,who:'Safety observation',t:'A crew reports a sagging ceiling and cracking sounds on the fire floor.',crit:1,o:['Withdraw interior crews, count them out and review the strategy','Tell crews to be careful','Send in more crews to finish quickly'],b:0,w:'Signs of failure mean getting crews out first. The strategy may need to change to defensive.'},
 {id:'tired',at:16,who:'BA entry officer',t:'Your first teams are due out and no relief teams are ready.',o:['Ask them to stretch their air','Set up a rotation, upgrade if you have no spare crews','Leave the fire floor without a line'],b:1,w:'Plan relief before you need it. Having no crews in reserve is a clear reason to upgrade.'},
 {id:'ev',at:6,only:['carpark'],who:'Panel crew',t:'CCTV shows an electric car involved, with jetting flame under it.',o:['Treat it like any car','Plan for long water supply, toxic smoke and re-ignition, and ask for specialist advice','Close the ramp doors and leave'],b:1,w:'Battery fires can need a lot of water and can re-ignite. Smoke in a basement is a serious hazard to crews.'},
 {id:'rack',at:7,only:['factory'],when:c=>c.mgmt!=='no',who:'Site manager',t:'The manager says the racks hold pool chlorine and solvents.',o:['Ask for the manifest, warn crews and request hazmat and scientific support','Attack harder to finish before it spreads','Wait for a senior officer to decide'],b:0,w:'The manifest tells you what you have. Run-off and mixed chemicals change the plan and the exclusion zone.'},
 {id:'carers',at:5,only:['care'],who:'Duty nurse',t:'Eleven residents near the fire compartment cannot walk.',o:['Evacuate the whole building at once','Move them sideways through fire doors to the next compartment first','Leave them until the fire is out'],b:1,w:'Moving people sideways into the next fire compartment is faster and safer than carrying them outside.'}
];

const ACT_VER='Checked against the Act as in force 30 April 2026';
const ACT=[
 ['Using your powers',[
  ['149H','Authorised fire officers','The commissioner may authorise fire officers to use powers under the Act.'],
  ['149I','Powers in dangerous situations','An authorised fire officer may take reasonable measures to protect people and property from fire or hazardous materials danger. This includes shutting off gas or electricity, requiring an occupier to help or give information, keeping people out of an area, and removing someone who will not leave using reasonably necessary force. Read the full list in the Act.'],
  ['149J','Property you take for safekeeping','Property taken because the owner could not be found must go promptly to the authorised person.'],
  ['149X','People acting under your direction','A person acting under an officer’s direction can use the officer’s powers, and it counts as the officer’s action.'],
  ['149Y','Following directions and codes','All powers must be used in line with the commissioner’s directions and codes of practice.'],
  ['149Z','Asking someone to decontaminate','You may ask a person exposed to a chemical to decontaminate. They can refuse.']]],
 ['Entry and investigation',[
  ['149K','Preventive or investigative entry','Officers may enter premises to prevent fire, check compliance or find a cause. A home needs the occupier’s approval, except during or after a fire there to find its cause.'],
  ['149M','Seizing evidence','Officers may seize things reasonably believed to be evidence or at risk of being hidden or destroyed.'],
  ['149U','Fire inquiries','Officers may look into the cause of a fire and require reasonable help from people who know about it.']]],
 ['Offences you may meet at an incident',[
  ['150A','Interfering with fire equipment','Covers interfering with alarms or firefighting equipment, blocking a hydrant or hiding its marker.'],
  ['150B','False calls','Covers requesting a fire service when it is not needed or giving a false alarm.'],
  ['150BA','Assault','Covers assaulting someone performing functions under the Act.'],
  ['150C','Obstruction','Covers obstructing an authorised person without a reasonable excuse. The person must be warned first.'],
  ['150D','Refusing to help','Covers failing to comply with a requirement to help or give information under section 149I.']]],
 ['Building fire safety',[
  ['146L','Means of escape','The occupier must keep ways out clear at all times.'],
  ['146M','Fire safety installations','The occupier must maintain required installations so they work in a fire.'],
  ['146N','Monitored alarm systems','The occupier must maintain monitored systems so unwanted alarms are not signalled too often.'],
  ['146O','Fire and evacuation plan','The occupier must have a plan and give people adequate instructions.']]]
];
const LAWS=[
 ['Building Fire Safety Regulation 2008','Evacuation routes, plans and maintenance of installations','https://www.legislation.qld.gov.au/view/whole/html/inforce/current/sl-2008-0160'],
 ['Fire Services Regulation 2011 and other QFD laws','QFD’s own legislation page',QFDLEG],
 ['Work Health and Safety Act 2011','Duties to workers and others','https://www.legislation.qld.gov.au/view/whole/html/inforce/current/act-2011-018'],
 ['Work Health and Safety Regulation 2011','Detailed safety requirements','https://www.legislation.qld.gov.au/view/whole/html/inforce/current/sl-2011-0240'],
 ['QFES Firefighter Minimum Skills manual, 2017','A public manual on basic skills',VFM]
];
