require('../logic.js'); require('../report.js');
const P=globalThis.PMO, R=globalThis.PMOReport, cfg=JSON.parse(JSON.stringify(P.DEF)), D=P.dn; let ok=0,fail=0;
const eq=(n,a,b)=>{const s=JSON.stringify(a)===JSON.stringify(b); s?ok++:fail++; console.log(s?'PASS':'FAIL',n,JSON.stringify(a),s?'':'!= '+JSON.stringify(b));};
const w=(k,s)=>{const p=R.period(k,D(s)); return [P.ds(p.a),P.ds(p.b),p.no,p.year];};
eq('tuần 52',w('tuan','2026-12-27'),['2026-12-21','2026-12-27',52,2026]);
eq('tuần 53 vắt năm',w('tuan','2027-01-02'),['2026-12-28','2027-01-03',53,2026]);
eq('tuần 1/2027',w('tuan','2027-01-04'),['2027-01-04','2027-01-10',1,2027]);
eq('tháng 2',w('thang','2027-02-10'),['2027-02-01','2027-02-28',2,2027]);
eq('kỳ trước của tháng 1',P.ds(R.prevOf(R.period('thang',D('2027-01-15'))).a),'2026-12-01');
eq('thứ Hai mở tuần vừa xong',P.ds(R.defaultDay('tuan',D('2026-12-28'))),'2026-12-21');
eq('thứ Năm mở tuần này',P.ds(R.defaultDay('tuan',D('2026-12-31'))),'2026-12-31');
eq('mùng 3 mở tháng trước',R.period('thang',R.defaultDay('thang',D('2027-01-03'))).name,'tháng 12/2026');
const b={outlet:'KALÀ KALÀ',bp:'Marketing',nhom:'Sự kiện & Show',uu:'P2',tt:'Đang xử lý'}, T=(id,o)=>({id,...b,...o});
const X=[
 T('a',{bdkh:'2026-12-15',dlkh:'2026-12-23',httt:'2026-12-22',tt:'Hoàn thành',tien:1}),
 T('b',{bdkh:'2026-12-15',dlkh:'2026-12-22',httt:'2026-12-24',tt:'Hoàn thành',tien:1}),
 T('c',{bdkh:'2026-12-10',dlkh:'2026-12-27',tien:.5}),
 T('d',{bdkh:'2026-12-01',dlkh:'2026-12-18',httt:'2026-12-28',tt:'Hoàn thành',tien:1,log:[{msg:'% Tiến độ: 60% → 100%; Trạng thái: Đang xử lý → Hoàn thành'}]}),
 T('e',{bdkh:'2026-12-20',dlkh:'2026-12-30',tien:.2}),
 T('f',{bdkh:'2026-12-28',dlkh:'2027-01-20'}),
 T('g',{bdkh:'2026-12-20',dlkh:'2026-12-24',tt:'Hủy'}),
 T('h',{bdkh:'2026-12-10',dlkh:'2026-12-16',httt:'2026-12-16',tt:'Hoàn thành',tien:1})];
const ids=x=>x.map(r=>r.t.id).sort().join('');
let c=R.compute(X,cfg,R.period('tuan',D('2026-12-21')),D('2026-12-28'));
eq('xong / quá hạn / đang làm',[ids(c.done),ids(c.od),ids(c.run),c.soon.length],['ab','cd','e',0]);
eq('đến hạn, đúng hạn',[ids(c.due),c.met],['abc',1]);
eq('việc xong sau kỳ lấy tiến độ từ nhật ký',c.od.find(r=>r.t.id==='d').d.tienHL,.6);
eq('kỳ tới',c.next.map(r=>[r.t.id,r.due,r.start]),[['f',false,true],['e',true,false]]);
eq('so kỳ trước',c.prev,{done:1,od:1,rate:.5}); // d đến hạn 18/12, lúc đó chưa xong
eq('xu hướng cột cuối',[c.trend.length,c.trend[5].ok,c.trend[5].late,c.trend[4].ok],[6,1,1,1]);
eq('tổng khớp theo outlet và bộ phận',[c.total,c.outlets.reduce((s,g)=>s+g.tot,0),c.bps.reduce((s,g)=>s+g.tot,0)],[5,5,5]);
c=R.compute(X,cfg,R.period('tuan',D('2026-12-28')),D('2026-12-30'));
eq('kỳ đang chạy: hạn hôm nay chưa tính trễ',[ids(c.due),ids(c.run),ids(c.od),ids(c.done)],['','ef','c','d']);
eq('không có script lọt vào',/<img/.test(R.sheet(R.compute([T('z',{ten:'<img src=x>',bdkh:'2026-12-01',dlkh:'2026-12-30'})],cfg,R.period('thang',D('2026-12-28')),D('2026-12-28')),cfg,{y:'<img>'})),false);
console.log(ok,'pass',fail,'fail'); if(fail) process.exit(1);
