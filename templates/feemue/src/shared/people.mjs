// Demo content only. All offers and ratings below are sample data.
export const people = [
 ['narin','Narin Kittikul','นักประพันธ์เพลง','Sound Composer','Bangkok','ออกแบบดนตรีประกอบภาพยนตร์และโฆษณา ตั้งแต่เสียงเปียโนตัวแรกไปจนถึงออร์เคสตราเต็มวง','ดนตรีประกอบภาพยนตร์สั้นและโฆษณา','Film Scoring,Sound Design,Original Score',15000,104,45,4.9,'Beyond the Horizon'],
 ['butterday','Butterday Studio','นักออกแบบแพ็กเกจจิ้ง','Packaging Designer','Bangkok','ทำงานกับแบรนด์เครื่องดื่มจากคอนเซปต์จนถึงแพ็กเกจที่วางบนชั้นขายจริง','ออกแบบแพ็กเกจจิ้งเครื่องดื่มพร้อมไฟล์พิมพ์','Packaging,Branding,Art Direction',8900,58,25,5,'Fresh Press'],
 ['mild-film','Mild Rada','ช่างภาพแฟชั่น','Photographer','Bangkok','ชอบแสงคม สีชัด และเสี้ยววินาทีที่คนหน้ากล้องได้เป็นตัวเอง','ถ่ายภาพแฟชั่นสำหรับแคมเปญและลุคบุ๊ก','Fashion,Portrait,Retouch',12000,92,41,4.9,'Electric Blue'],
 ['sato-room','Koji Sato','นักออกแบบภายใน','Interior Designer','Osaka','ออกแบบพื้นที่อยู่อาศัยให้ความอบอุ่นด้วยวัสดุท้องถิ่นและแสงธรรมชาติ','ออกแบบภายในพร้อมภาพสามมิติ','Interior,3D Rendering,Architecture',34000,35,13,5,'House in Osaka'],
 ['plum','Plum Studio','นักวาดภาพประกอบ','3D Artist','Chiang Mai','ปั้นคาแรกเตอร์จากจินตนาการให้กลายเป็นเพื่อนตัวน้อยประจำแบรนด์','ออกแบบมาสคอต 3D สำหรับแบรนด์','3D Art,Character,Illustration',6500,87,48,4.8,'Little Lemon'],
 ['june-cut','June T.','นักตัดต่อวิดีโอ','Video Editor','Bangkok','ตัดต่อหนังโฆษณาและมิวสิกวิดีโอ สร้างจังหวะให้คนดูหยุดเลื่อนหน้าจอ','ตัดต่อวิดีโอโฆษณาพร้อมเกรดสี','Editing,Motion,Color Grading',7500,128,68,4.9,'Keep Moving'],
 ['bolder','Bold Studio','นักออกแบบเว็บไซต์','Web Developer','Bangkok','ออกแบบดิจิทัลโปรดักต์และเว็บไซต์สำหรับแบรนด์อิสระ ดูแลทั้งประสบการณ์ผู้ใช้และโค้ด','ออกแบบและพัฒนาเว็บไซต์แบบ Responsive','UI Design,Next.js,Astro',25000,118,74,5,'Studio Index'],
 ['phu-ai','Phu Wong','นักพัฒนา AI','AI Automation','Chiang Rai','เปลี่ยนข้อมูลจากการสำรวจพื้นที่ให้กลายเป็นระบบอัตโนมัติสำหรับแบรนด์ท่องเที่ยว','วางระบบ AI และเชื่อมข้อมูลธุรกิจ','Automation,n8n,Data',9600,61,19,4.8,'Alpine Field Notes'],
 ['nuna','Nuna Tran','ช่างภาพงานแต่ง','Wedding Photographer','Ho Chi Minh','เก็บภาพงานแต่งในบรรยากาศเป็นกันเอง ให้ทุกครั้งที่เปิดดูรู้สึกเหมือนได้กลับไปวันนั้น','ถ่ายภาพงานแต่งงานเต็มวัน','Photography,Wedding,Documentary',22000,130,43,4.9,'A Day in May']
].map(([id,name,role,job,city,bio,service,tags,price,sales,rehires,rating,project],i)=>({id,name,role,job,city,bio,service,tags:tags.split(','),price,sales,rehires,rating,project,i,profile:'/user/'+id,gig:'/user/'+id+'/gigs/'+id+'-studio',post:'/user/'+id+'/posts/'+id+'-portfolio'}))
export const tabIds=[0,2,5,1,7,6]
export const money=(n)=>'฿'+Number(n).toLocaleString('en-US')
export const tile=(i)=>((i%3)*50)+'% '+(Math.floor(i/3)%3*50)+'%'
export const reviews=[
 ['Pim','เก็บรายละเอียดตามบรีฟครบ และมีตัวเลือกใหม่ที่ช่วยให้งานลงตัวขึ้นด้วย',1],
 ['Ken','ส่งตัวอย่างมาให้ดูก่อนทุกขั้น งานเสร็จไวและคุยง่ายมากครับ',6],
 ['Lin','จ้างเป็นครั้งที่สองแล้ว รอบนี้ได้งานตรงกับภาพที่วางไว้ตั้งแต่แบบแรก',8]
]

// Every person has a second service and project. Its picture is number i+9.
const second={
 narin:['แต่งเพลงเปิดรายการพอดแคสต์','Night Ferry'],
 butterday:['ออกแบบถุงและฉลากกาแฟ','Hill No. 4'],
 'mild-film':['ถ่ายลุคบุ๊กแบบจัดวาง','Soft Armor'],
 'sato-room':['วางผังห้องขนาดเล็ก','Six Mat Room'],
 plum:['วาดสติกเกอร์ชุดตัวละคร','Pepper Pals'],
 'june-cut':['ตัดคลิปสั้นตามจังหวะเพลง','Cut on Beat'],
 bolder:['ออกแบบแอปร้านค้า','Corner Shop'],
 'phu-ai':['วางระบบตอบแชตหน้าร้าน','Front Desk Bot'],
 nuna:['ออกแบบการ์ดและจดหมายเชิญ','Letters from Hue'],
}
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-')
for(const p of people){
 const [service,project]=second[p.id]
 p.more={service,project,gig:p.profile+'/gigs/'+slug(project),post:p.profile+'/posts/'+slug(project)}
}
export const works=[...people.map(p=>p.project),...people.map(p=>p.more.project)]
export const personFor=id=>people.find(p=>p.id===id)??people[0]
export const galleryFor=(item,p)=>[p.more.gig,p.more.post].includes(item.path)?[p.i+9,p.i]:[p.i,p.i+9]
