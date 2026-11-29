const {Money,D,F,emptyState,sanitize}=require('../src/core.js');
const a=require('assert');
// money parsing
a.deepEqual(Money.parse('1,234.5'),{ok:true,value:123450});
a.equal(Money.parse('0.1').value,10); a.equal(Money.parse('.05').value,5);
a.equal(Money.parse('1.234').err,'amountDecimals'); a.equal(Money.parse('-5').err,'amountInvalid');
a.equal(Money.parse('0').err,'amountPositive'); a.equal(Money.parse('0',true).value,0);
a.equal(Money.parse('1000000000').err,'amountTooLarge'); a.equal(Money.parse('RM 12').value,1200);
a.equal(Money.fmt(-123456),'−RM 1,234.56'); a.equal(Money.fmt(5),'RM 0.05');
// 0.1+0.2 exactness
a.equal(Money.parse('0.10').value+Money.parse('0.20').value,30);
a.equal(D.addMonths('2026-11',3),'2027-02'); a.equal(D.addMonths('2026-01',-1),'2025-12'); a.equal(D.dim('2028-02'),29);
a.ok(!D.valid('2026-02-30')); a.equal(D.dayIn('2026-02',31),'2026-02-28');
// scenario
const s=emptyState(); s.settings.plannedSavings=50000; s.settings.openingSavings=100000;
s.recurring.push({id:'r1',type:'expense',name:'Rent',amount:120000,day:5,start:'2026-01',end:null,catId:'c_housing'});
s.recurring.push({id:'r2',type:'expense',name:'Phone',amount:8000,day:25,start:'2026-01',end:null,catId:'c_telco'});
s.recurring.push({id:'r3',type:'income',name:'Salary',amount:500000,day:25,start:'2026-01',end:null,srcId:'s_salary'});
const T=(o)=>s.tx.push(Object.assign({id:'t'+s.tx.length,catId:null,srcId:null,goalId:null,recId:null,period:null,note:''},o));
T({type:'income',amount:500000,date:'2026-11-01',srcId:'s_salary',recId:'r3',period:'2026-11'});
T({type:'expense',amount:120000,date:'2026-11-05',catId:'c_housing',recId:'r1',period:'2026-11'});
T({type:'expense',amount:30050,date:'2026-11-10',catId:'c_food'});
T({type:'save',amount:20000,date:'2026-11-11'});
const m=F.summary(s,'2026-11','2026-11-20');
console.log(m);
a.equal(m.income,500000); a.equal(m.expense,150050); a.equal(m.commitTotal,128000); a.equal(m.unpaid,8000);
a.equal(m.toSpend,500000-50000);
a.equal(m.afterSpending,500000-150050);
a.equal(m.remaining,500000-150050-8000-Math.max(50000,20000));
// identity: remaining = toSpend - all commitments - day-to-day spending (when actual savings <= target)
a.equal(m.remaining,m.toSpend-m.commitTotal-m.dayToDay);
a.equal(m.accumulated,120000); a.equal(m.rate,4);
a.equal(m.expectedPending,0);
// projection
const p=F.project(100000,50000,12,0); a.equal(p.balance,700000); a.equal(p.interest,0);
const p2=F.project(0,10000,12,12); console.log(p2.balance,p2.interest);
// sanitize roundtrip + invalid drop
const bad=JSON.parse(JSON.stringify(s)); bad.tx.push({id:'x',type:'expense',amount:1.5,date:'2026-11-01'}); bad.tx.push({id:'t0',type:'income',amount:1,date:'2026-11-01'});
const r=sanitize(bad); a.equal(r.report.dropped,2); a.equal(r.state.tx.length,4);
a.equal(F.findDuplicate(s,{id:'n',type:'expense',amount:30050,date:'2026-11-10',catId:'c_food',note:''}).id,'t2');
// savings above target: remaining uses actual savings
const s2=JSON.parse(JSON.stringify(s)); s2.tx.push({id:'big',type:'save',amount:100000,date:'2026-11-12',catId:null,srcId:null,goalId:null,recId:null,period:null,note:''});
const m2=F.summary(s2,'2026-11','2026-11-20'); a.equal(m2.remaining,500000-150050-8000-120000); a.equal(m2.savingsOutstanding,0);
// negative remaining -> daily 0
const s3=JSON.parse(JSON.stringify(s)); s3.tx.push({id:'huge',type:'expense',amount:900000,date:'2026-11-13',catId:'c_food',srcId:null,goalId:null,recId:null,period:null,note:''});
const m3=F.summary(s3,'2026-11','2026-11-20'); a.ok(m3.remaining<0); a.equal(m3.daily,0);
// buckets
a.equal(F.buckets('day','2026-02').length,28); a.equal(F.buckets('week','2026-11','2026-11-20')[11].from,'2026-11-16'); a.equal(F.buckets('year','2026-11')[0].key,'2022');
a.equal(F.series(s,'month','2026-11','2026-11-20')[11].expense,150050);
const dsum=F.daySums(s,'2026-11','expense'); a.equal(dsum[9],30050); a.equal(dsum.reduce((x,y)=>x+y),150050);
const g=F.savingsGrowth(s,'2026-11','2026-11-20'); a.equal(g.actual[11].value,120000); a.equal(g.proj[0].value,170000); a.equal(g.proj[0].key,'2026-12');
a.equal(D.weekStart('2026-11-30'),'2026-11-30'); a.equal(D.weekStart('2026-11-29'),'2026-11-23');
// migration v1 -> v2 keeps records, adds icons + new categories
const v1={schema:1,meta:{},settings:{lang:'ms',plannedSavings:500},categories:[{id:'c_food',key:'food'},{id:'c_x',name:'Kucing'},{id:'c_other',key:'other'}],sources:[{id:'s_salary',key:'salary'}],tx:[{id:'a',type:'expense',amount:100,date:'2026-11-01',catId:'c_x'}],recurring:[],budgets:{c_x:500},goals:[]};
const mg=sanitize(v1).state; a.equal(mg.schema,2); a.equal(mg.tx[0].catId,'c_x'); a.equal(mg.budgets.c_x,500);
a.equal(mg.categories.find(c=>c.id==='c_food').icon,'utensils'); a.equal(mg.categories.find(c=>c.id==='c_x').icon,'dots');
a.ok(['c_fuel','c_electricity','c_water'].every(id=>mg.categories.some(c=>c.id===id))); a.equal(mg.categories[mg.categories.length-1].key,'other');
a.equal(mg.settings.lang,'ms');
console.log('ALL CORE TESTS PASS');
