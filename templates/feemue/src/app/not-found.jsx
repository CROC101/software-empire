import A from '../components/A'
import {Styles} from '../components/Site'
export default function NotFound(){return <><Styles names={['base','studio']}/><main className="wrap" style={{padding:'20vh 24px'}}><h1>ไม่เจอหน้านี้</h1><p>ลิงก์อาจเปลี่ยนไปแล้ว</p><A className="pill solid" href="/explore">กลับไปดูงาน</A></main></>}
