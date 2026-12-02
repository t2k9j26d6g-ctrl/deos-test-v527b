const assert=require('node:assert/strict');
const {reminders,previousWeek,displayGroups}=require('../tools/comdir-med.js');
const e={id:'a',title:'COMDIR MED',date:'2026-12-09',startTime:'15:00'},data={agenda:[e],meetingPreparations:[]};
assert.equal(reminders(data,new Date('2026-12-08T08:59:00Z'))[0].due,false);
assert.equal(reminders(data,new Date('2026-12-08T09:00:00Z'))[0].due,true);
assert.equal(reminders(data,new Date('2026-12-15T09:00:00Z'))[0].due,true);
const key=reminders(data)[0].key;
assert.equal(reminders({...data,meetingPreparations:[{kind:'comdir-med-reminder',reminderKey:key,completedAt:'yes'}]}).length,0);
assert.equal(reminders({...data,agenda:[{...e,date:'2026-12-10'}],meetingPreparations:[{kind:'comdir-med-reminder',reminderKey:key,completedAt:'yes'}]}).length,1);
assert.equal(reminders({...data,agenda:[{...e,status:'cancelled'},{...e,title:'Brief Comdir : RH'},{...e,title:'Remplir fichiers COMDIR'},{...e,attendees:[{self:true,responseStatus:'declined'}]}]}).length,0);
assert.deepEqual(previousWeek('2027-01-04'),{start:'2026-12-28',end:'2027-01-03',currentStart:'2027-01-04',currentEnd:'2027-01-10'});
assert.equal(reminders({...data,agenda:[{...e,date:'2026-07-09'}]},new Date('2026-07-08T08:00:00Z'))[0].due,true);
assert.equal(reminders({...data,externalCalendarEvents:[e]}).length,1);
console.log('PASS COMDIR MED: heure Paris été/hiver, S-1, rattrapage, report, doublons, annulation et refus.');

const groups=displayGroups([{date:"2026-09-01"},{date:"2026-11-26"},{date:"2026-12-09"},{date:"2026-12-17"}],"2026-12-01");assert.equal(groups.primary.date,"2026-12-09");assert.equal(groups.history.length,2);assert.equal(groups.history[0].date,"2026-11-26");
