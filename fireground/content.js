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

/* Totals at the scene, not extra appliances. ok:true = found in a public study source. */
const GARS_DEFAULT=[
 {n:1,pumps:3,ex:[],src:'Set by the pump response you choose'},
 {n:2,pumps:4,ex:['control','senior'],src:'Study flashcards, Brisbane Region',ok:true},
 {n:3,pumps:6,ex:['control','senior','aerial','bahaz','sci','senior2'],src:'Study flashcards, Brisbane Region',ok:true},
 {n:4,pumps:8,ex:['control','senior','aerial','bahaz','sci','senior2'],src:'Placeholder for training'},
 {n:5,pumps:10,ex:['control','senior','aerial','bahaz','sci','senior2'],src:'Placeholder for training'}
];
const EXTRA={control:'Control vehicle',senior:'Senior officer',senior2:'Second senior officer',aerial:'Aerial appliance',bahaz:'BA/Hazmat unit',sci:'Scientific officer'};
const AGENCY={qas:'Ambulance (QAS)',qps:'Police (QPS)',power:'Electricity distributor',gas:'Gas supplier',fiu:'Fire investigation',council:'Council or structural engineer'};

const TASKS=[
 {id:'attack',n:'Fire attack',ba:1,who:'ba',dur:99,fl:1,d:'Hoseline to the fire floor'},
 {id:'search',n:'Primary search and rescue',ba:1,who:'ba',dur:5,fl:1,d:'Search one floor'},
 {id:'search2',n:'Secondary search',ba:1,who:'ba',dur:6,fl:1,d:'Thorough check once fire is controlled'},
 {id:'evac',n:'Clear floors above',ba:1,who:'ba',dur:7,fl:1,d:'Move people out or protect in place'},
 {id:'standby',n:'Emergency BA team standing by',ba:1,who:'ba',dur:0,d:'Rigged and ready, not committed'},
 {id:'vent',n:'Ventilation',ba:1,who:'ba',dur:4,fl:1,d:'Coordinated with the attack crew'},
 {id:'baeco',n:'BA entry control',who:'out',dur:0,d:'Track teams, air and time'},
 {id:'hydrant',n:'Water supply from hydrant',who:'out',dur:3,d:'Secure continuous supply'},
 {id:'boost',n:'Boost building hydrants',who:'out',dur:4,d:'Needed for lines on level 3 and above'},
 {id:'panel',n:'Fire panel and building information',who:'out',dur:2,d:'Read the panel, talk to wardens'},
 {id:'power',n:'Isolate power and gas',who:'out',dur:3,d:'Building services off'},
 {id:'staging',n:'Staging area',who:'out',dur:0,d:'Hold arriving crews ready'},
 {id:'casualty',n:'Casualty care point',who:'out',dur:0,d:'Until QAS takes over'},
 {id:'expo',n:'Protect exposures',who:'any',dur:0,d:'Cover lines to neighbours and floors'},
 {id:'external',n:'External water stream',who:'any',dur:99,fl:1,d:'Defensive attack from outside'}
];

/* Injects: b = index of the best option */
const INJECTS=[
 {id:'mum',at:3,who:'Occupant',t:'A resident runs to you and says someone is still inside on the fire floor.',o:['Ask who, where and when last seen, then task a search and tell Firecom','Tell them to wait for police','Send your crew in without telling BA entry control'],b:0,w:'Specific information shapes the search. Firecom needs to know that people are reported missing.'},
 {id:'warden',at:4,sys:'FIP',who:'Chief warden',t:'The warden says a second detector has activated on the floor above.',o:['Ignore it, detectors above always go off','Treat it as possible spread, get a crew to check and update the plan','Order every crew to that floor'],b:1,w:'A second activation may be smoke travel or fire spread. One crew confirms it without stripping the attack.'},
 {id:'lift',at:6,sys:'Lifts',who:'Fire panel crew',t:'The panel shows one lift stopped between floors.',o:['Assume it is empty','Force the doors with the attack crew','Treat as possibly occupied, make contact by intercom and assign a crew'],b:2,w:'Treat a stopped lift as occupied until you know otherwise, and keep the attack crew on the fire.'},
 {id:'water',at:7,who:'Pump operator',t:'Pressure is dropping on the hydrant supply.',o:['Tell interior crews, secure a second supply and withdraw them if water is lost','Tell no one until it fails','Turn the lines off and wait'],b:0,w:'Crews inside rely on that water. They need to know early enough to leave.'},
 {id:'red',at:9,who:'Interior crew',t:'"Red Red Red." A team has lost contact with one member on the fire floor.',crit:1,o:['Keep normal radio traffic going','Clear the channel, commit the emergency team, account for all crews and upgrade','Send whoever is closest without tracking them'],b:1,w:'Clear air, a ready team, a head count and more resources. The missing member has since been found and is out.'},
 {id:'press',at:11,who:'Police',t:'Media and onlookers are moving inside the hose lines.',o:['Leave it, the fire is the priority','Give the media a detailed interview now','Ask police to set a wider cordon and nominate a media point'],b:2,w:'Police can hold the cordon. Section 149I also lets an authorised fire officer keep people out of an area around the danger.'},
 {id:'cyl',at:8,not:['hroff','hrres'],who:'Crew outside',t:'There are gas cylinders close to the fire.',o:['Set an exclusion zone, cool from a protected position and tell all crews','Have a firefighter carry them out','Note it for later'],b:0,w:'Heated cylinders can fail without warning. Distance, cooling and telling everyone come first.'},
 {id:'crack',at:13,who:'Safety observation',t:'A crew reports a sagging ceiling and cracking sounds on the fire floor.',crit:1,o:['Withdraw interior crews, count them out and review the strategy','Tell crews to be careful','Send in more crews to finish quickly'],b:0,w:'Signs of failure mean getting crews out first. The strategy may need to change to defensive.'},
 {id:'tired',at:16,who:'BA entry control',t:'Your first teams are due out and no relief teams are ready.',o:['Ask them to stretch their air','Set up a rotation, upgrade if you have no spare crews','Leave the fire floor without a line'],b:1,w:'Plan relief before you need it. Having no crews in reserve is a clear reason to upgrade.'},
 {id:'ev',at:6,only:['carpark'],who:'Panel crew',t:'CCTV shows an electric car involved, with jetting flame under it.',o:['Treat it like any car','Plan for long water supply, toxic smoke and re-ignition, and ask for specialist advice','Close the ramp doors and leave'],b:1,w:'Battery fires can need a lot of water and can re-ignite. Smoke in a basement is a serious hazard to crews.'},
 {id:'rack',at:7,only:['factory'],who:'Site manager',t:'The manager says the racks hold pool chlorine and solvents.',o:['Ask for the manifest, warn crews and request hazmat and scientific support','Attack harder to finish before it spreads','Wait for a senior officer to decide'],b:0,w:'The manifest tells you what you have. Run-off and mixed chemicals change the plan and the exclusion zone.'},
 {id:'carers',at:5,only:['care'],who:'Duty nurse',t:'Eleven residents near the fire compartment cannot walk.',o:['Evacuate the whole building at once','Move them sideways through fire doors to the next compartment first','Leave them until the fire is out'],b:1,w:'Moving people sideways into the next fire compartment is faster and safer than carrying them outside.'}
];

/* DRAFT practice criteria. check = automatic evidence from the exercise. */
const CRIT_DEFAULT={
 note:'Draft practice criteria written for this app. This is not the QFD Station Officer Program marking guide.',
 3:[
  ['Turnout','Tells Firecom the type of response and confirms channels','respond'],
  ['Arrival and size-up','Gives an arrival message promptly','arrival'],
  ['Arrival and size-up','Describes the building and conditions accurately','sizeup'],
  ['Arrival and size-up','Takes command and says so','command'],
  ['Plan','States the mode of operation and it suits the conditions','mode'],
  ['Plan','Sets clear objectives with life first','plan'],
  ['Plan','Gathers information from the panel, wardens or occupants','info'],
  ['Resources','Upgrades through GARS before crews run out','gars'],
  ['Resources','Requests the other agencies needed','agency'],
  ['Tasking','Gets a hoseline to the fire','attack'],
  ['Tasking','Secures a water supply that suits the building','water'],
  ['Tasking','Searches the fire floor','search'],
  ['Tasking','Accounts for everyone reported missing','missing'],
  ['Tasking','Protects people above the fire','above'],
  ['Crew safety','Has BA entry control in place when teams enter','baeco'],
  ['Crew safety','Has an emergency BA team ready','standby'],
  ['Crew safety','Manages air and relief','air'],
  ['Communication','Sends situation reports on time','sitrep'],
  ['Communication','Responds soundly to new information','injects'],
  ['Close out','Completes a secondary search','second'],
  ['Close out','Sends under control and stop messages','stop']
 ],
 4:[
  ['Command structure','Divides the incident into sectors','sectors'],
  ['Command structure','Keeps span of control to five or fewer','span'],
  ['Command structure','Appoints a safety officer','safety'],
  ['Command structure','Sets up staging for arriving crews','staging'],
  ['Command structure','Briefs the senior officer in a clear order','handover']
 ]
};

const SRC_M='Public QFES manual, 2017',SRC_G='General practice, check QFD procedure',SRC_S='Study flashcards, check QFD procedure';
const DOCTRINE=[
 {h:'Arrival and size-up',s:SRC_M,u:VFM,b:['The first crew on scene does the size-up. Crews report facts, not opinions.','The first arriving Incident Controller sends Firecom an arrival message with an arrival code and a short description.','Later appliances announce arrival with Code 8.','Ask: How big is it? What colour is the smoke? Where is it going? Who or what is threatened? Where is the water? What help do I need?']},
 {h:'Priorities and strategy',s:SRC_M,u:VFM,b:['Life first, then property, then everything else.','Strategies are extinguish, contain or observe.','Tactics are offensive or defensive.','State your mode of operation in your messages.']},
 {h:'Situation reports',s:SRC_M,u:VFM,b:['Send the first description as soon as practical.','Follow up once crews are tasked and size-up is complete.','After that, report about every 20 minutes or when something changes.','Reportable changes include injuries, a search starting or finishing, missing people accounted for, under control, and stop.']},
 {h:'Red Red Red',s:SRC_M,u:VFM,b:['Use it to break into radio traffic with a life-critical message.','A crew can start it. Only Firecom can declare or lift Code Red.','Everyone else keeps radio silence until Firecom lifts it.']},
 {h:'Incident management (AIIMS)',s:SRC_M,u:VFM,b:['One Incident Controller, management by objectives, span of control and delegation.','Level 1: local or initial resources, usually controlled in an hour or two.','Level 2: more resources, sectors and some functional roles filled.','Level 3: large, long or complex, with a full incident management team.']},
 {h:'Briefing with SMEACS',s:SRC_M,u:VFM,b:['Situation: what has happened, what is happening now, what may happen.','Mission: the objective in one sentence.','Execution: who is doing what and where.','Administration and logistics: water, air, relief, equipment.','Command and communications: structure, channels, command point.','Safety: hazards, exclusion zones, emergency signals.']},
 {h:'Radio codes',s:'Public QFES manual and scanner wiki. Older sources, check the current list',u:VFM,b:['Code 2: arrived, incident in evidence, followed by a short description.','Code 4: leaving the incident and available.','Code 6: malicious false alarm, available.','Code 8: arrived, incident already being managed.','Code 30: proceeding under normal road rules.']},
 {h:'Asking for more help',s:SRC_M,u:VFM,b:['GARS is used early in an incident to ask for resources. It is not for long campaign events and is not a wildfire warning level.','Your request names the alarm level and any extra resources needed.','The Incident Controller decides what is needed to work safely.']},
 {h:'High-rise fires',s:SRC_G,b:['Get information from the fire panel, wardens and building staff before committing crews above.','Do not take a lift to the fire floor. Stop below it and use the stairs.','Set up a forward point below the fire floor with spare air, hose and a relief team.','Boost the building hydrants. A pump tank will not supply upper floors.','Decide which stair is for attack and which is for people leaving.','Crews tire fast. Plan relief from the start.']},
 {h:'BA and crew safety',s:SRC_G,b:['Set up entry control before teams go in, and record names, air and time.','Teams stay together, carry a radio and take a charged line where there is fire.','Keep an emergency team rigged and uncommitted.','Bring teams out with air in reserve. Relief goes in before the old team leaves.']},
 {h:'Signs the building may fail',s:SRC_G,b:['Sagging floors or roof, cracks opening, doors that no longer fit, creaking or popping.','Lightweight trusses and unprotected steel can fail early.','If in doubt, get crews out, count them, then decide.']},
 {h:'Basement and car park fires',s:SRC_G,b:['Crews enter from above, through heat and smoke.','Find another way in and a way for smoke to get out first.','Expect long travel distances, poor radio coverage and heavy air use.','Electric cars can re-ignite. Plan for extended cooling and monitoring.']}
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
 ['QFES Firefighter Minimum Skills manual, 2017','The public manual used for parts of the Doctrine tab',VFM]
];
